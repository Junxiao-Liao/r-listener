import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { createRequire } from 'node:module';

const root = process.cwd();
const require = createRequire(path.join(root, 'backend', 'package.json'));
const ts = require('typescript');

const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts']);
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
const unitTestFilePattern = /\.(test|spec)\.[^.]+$/;
const unitTestModules = new Set([
	'vitest',
	'vitest/config',
	'jest',
	'jest-cli',
	'node:test',
	'bun:test',
	'@testing-library/react',
	'@testing-library/svelte',
	'@testing-library/vue',
	'@testing-library/dom',
	'@vitest/expect',
	'@vitest/runner'
]);

const args = process.argv.slice(2);
const targets = args.filter((arg) => !arg.startsWith('--'));

function isSkippedDirectory(filePath) {
	const parts = filePath.split(path.sep);
	return parts.some((part) => skippedDirectoryNames.has(part));
}

async function collectFiles(target, isTargetRoot = true) {
	const absoluteTarget = path.resolve(root, target);
	const info = await stat(absoluteTarget);
	if (info.isFile()) {
		return sourceExtensions.has(path.extname(absoluteTarget)) ? [absoluteTarget] : [];
	}
	if (!info.isDirectory()) return [];
	if (!isTargetRoot && isSkippedDirectory(absoluteTarget)) return [];
	const entries = await readdir(absoluteTarget, { withFileTypes: true });
	const nested = await Promise.all(
		entries.map((entry) => collectFiles(path.join(absoluteTarget, entry.name), false))
	);
	return nested.flat();
}

function importedModules(filePath, text) {
	const sourceFile = ts.createSourceFile(
		filePath,
		text,
		ts.ScriptTarget.Latest,
		true,
		filePath.endsWith('.tsx') || filePath.endsWith('.jsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
	);
	const modules = new Set();

	function visit(node) {
		if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
			modules.add(node.moduleSpecifier.text);
		}
		if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
			modules.add(node.moduleSpecifier.text);
		}
		if (ts.isCallExpression(node)) {
			const [first] = node.arguments;
			if (first && ts.isStringLiteral(first)) {
				if (node.expression.kind === ts.SyntaxKind.ImportKeyword) modules.add(first.text);
				if (ts.isIdentifier(node.expression) && node.expression.text === 'require') modules.add(first.text);
			}
		}
		ts.forEachChild(node, visit);
	}

	visit(sourceFile);
	return modules;
}

function isUnitTestModule(moduleName) {
	return unitTestModules.has(moduleName) || moduleName.startsWith('@testing-library/');
}

const selectedTargets = targets.length > 0 ? targets : [root];
const fileGroups = await Promise.all(selectedTargets.map((target) => collectFiles(target)));
const files = [...new Set(fileGroups.flat())].sort();
const violations = [];

await Promise.all(
	files.map(async (filePath) => {
		const relativePath = path.relative(root, filePath) || filePath;
		if (unitTestFilePattern.test(path.basename(filePath))) {
			violations.push({ filePath: relativePath, reason: 'unit test filename' });
		}
		const text = await readFile(filePath, 'utf8');
		for (const moduleName of importedModules(filePath, text)) {
			if (isUnitTestModule(moduleName)) {
				violations.push({ filePath: relativePath, reason: `imports ${moduleName}` });
			}
		}
	})
);

violations.sort((a, b) => `${a.filePath}:${a.reason}`.localeCompare(`${b.filePath}:${b.reason}`));
for (const violation of violations) {
	console.error(`${violation.filePath} ${violation.reason}`);
}

if (violations.length > 0) {
	console.error(`${violations.length} unit test violation${violations.length === 1 ? '' : 's'} found`);
	process.exitCode = 1;
} else {
	console.log(`No unit tests found in ${files.length} scanned files`);
}
