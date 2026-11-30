import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { createRequire } from 'node:module';

const root = process.cwd();
const require = createRequire(path.join(root, 'backend', 'package.json'));
const ts = require('typescript');

const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts']);
const styleExtensions = new Set(['.css', '.html']);
const skippedDirectoryNames = new Set([
	'.git',
	'.svelte-kit',
	'.wrangler',
	'build',
	'coverage',
	'dist',
	'node_modules',
	'tmp'
]);

const args = process.argv.slice(2);
const includeLegacy = args.includes('--include-legacy');
const targets = args.filter((arg) => !arg.startsWith('--'));

function isSkippedDirectory(filePath, protectLegacy) {
	const parts = filePath.split(path.sep);
	if (parts.some((part) => skippedDirectoryNames.has(part))) return true;
	return protectLegacy && !includeLegacy && parts.includes('frontend');
}

async function collectFiles(target, protectLegacy, isTargetRoot = true) {
	const absoluteTarget = path.resolve(root, target);
	const info = await stat(absoluteTarget);
	if (info.isFile()) {
		const extension = path.extname(absoluteTarget);
		return sourceExtensions.has(extension) || styleExtensions.has(extension) ? [absoluteTarget] : [];
	}
	if (!info.isDirectory()) return [];
	if (!isTargetRoot && isSkippedDirectory(absoluteTarget, protectLegacy)) return [];
	const entries = await readdir(absoluteTarget, { withFileTypes: true });
	const nested = await Promise.all(
		entries.map((entry) => collectFiles(path.join(absoluteTarget, entry.name), protectLegacy, false))
	);
	return nested.flat();
}

function lineStarts(text) {
	const starts = [0];
	for (let index = 0; index < text.length; index += 1) {
		if (text.charCodeAt(index) === 10) starts.push(index + 1);
	}
	return starts;
}

function locationAt(starts, index) {
	let low = 0;
	let high = starts.length - 1;
	while (low <= high) {
		const middle = Math.floor((low + high) / 2);
		if (starts[middle] <= index) low = middle + 1;
		else high = middle - 1;
	}
	const lineIndex = Math.max(0, high);
	return { line: lineIndex + 1, column: index - starts[lineIndex] + 1 };
}

function scanTypeScript(filePath, text) {
	const extension = path.extname(filePath);
	const variant = extension === '.tsx' || extension === '.jsx' ? ts.LanguageVariant.JSX : ts.LanguageVariant.Standard;
	const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, variant, text);
	const violations = [];

	function record(token) {
		if (token === ts.SyntaxKind.SingleLineCommentTrivia || token === ts.SyntaxKind.MultiLineCommentTrivia) {
			violations.push({ index: scanner.getTokenPos(), kind: 'typescript' });
		}
	}

	function scanTemplateExpression() {
		let braceDepth = 0;
		for (;;) {
			const token = scanner.scan();
			if (token === ts.SyntaxKind.EndOfFileToken) return;
			record(token);
			if (token === ts.SyntaxKind.TemplateHead) scanTemplateExpression();
			else if (token === ts.SyntaxKind.OpenBraceToken) braceDepth += 1;
			else if (token === ts.SyntaxKind.CloseBraceToken) {
				if (braceDepth === 0) {
					const continuation = scanner.reScanTemplateToken(false);
					if (continuation === ts.SyntaxKind.TemplateMiddle) scanTemplateExpression();
					return;
				}
				braceDepth -= 1;
			}
		}
	}

	for (;;) {
		const token = scanner.scan();
		if (token === ts.SyntaxKind.EndOfFileToken) break;
		record(token);
		if (token === ts.SyntaxKind.TemplateHead) scanTemplateExpression();
	}
	return violations;
}

function scanCss(text) {
	const violations = [];
	let state = 'normal';
	let quote = '';
	let escaped = false;
	for (let index = 0; index < text.length; index += 1) {
		const charCode = text.charCodeAt(index);
		const nextCharCode = text.charCodeAt(index + 1);
		if (state === 'comment') {
			if (charCode === 42 && nextCharCode === 47) {
				state = 'normal';
				index += 1;
			}
			continue;
		}
		if (state === 'string') {
			if (escaped) escaped = false;
			else if (charCode === 92) escaped = true;
			else if (charCode === quote.charCodeAt(0)) state = 'normal';
			continue;
		}
		if (charCode === 34 || charCode === 39) {
			state = 'string';
			quote = text[index];
			escaped = false;
			continue;
		}
		if (charCode === 47 && nextCharCode === 42) {
			violations.push({ index, kind: 'css' });
			state = 'comment';
			index += 1;
		}
	}
	return violations;
}

function scanHtml(text) {
	const violations = [];
	const marker = '<!' + '--';
	let index = text.indexOf(marker);
	while (index !== -1) {
		violations.push({ index, kind: 'html' });
		index = text.indexOf(marker, index + marker.length);
	}
	return violations;
}

function scanFile(filePath, text) {
	const extension = path.extname(filePath);
	if (sourceExtensions.has(extension)) return scanTypeScript(filePath, text);
	if (extension === '.css') return scanCss(text);
	return scanHtml(text);
}

const selectedTargets = targets.length > 0 ? targets : [root];
const fileGroups = await Promise.all(selectedTargets.map((target) => collectFiles(target, targets.length === 0)));
const files = [...new Set(fileGroups.flat())].sort();
const results = await Promise.all(
	files.map(async (filePath) => {
		const text = await readFile(filePath, 'utf8');
		const starts = lineStarts(text);
		return scanFile(filePath, text).map((violation) => ({ filePath, text, starts, ...violation }));
	})
);
const violations = results.flat();

for (const violation of violations) {
	const location = locationAt(violation.starts, violation.index);
	const relativePath = path.relative(root, violation.filePath) || violation.filePath;
	console.error(`${relativePath}:${location.line}:${location.column} ${violation.kind} comment`);
}

if (violations.length > 0) {
	console.error(`${violations.length} comment violation${violations.length === 1 ? '' : 's'} found`);
	process.exitCode = 1;
} else {
	console.log(`No comments found in ${files.length} scanned files`);
}
