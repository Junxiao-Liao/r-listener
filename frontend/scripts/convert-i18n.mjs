import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const sourceDir = path.resolve(root, '../frontend/messages');
const targetDir = path.join(root, 'src/i18n');

const convertValue = (value) => value.replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g, '{{$1}}');

await mkdir(targetDir, { recursive: true });
for (const locale of ['en', 'zh']) {
	const source = JSON.parse(await readFile(path.join(sourceDir, `${locale}.json`), 'utf8'));
	const converted = Object.fromEntries(
		Object.entries(source)
			.filter(([key]) => key !== '$schema')
			.map(([key, value]) => [key, convertValue(value)])
	);
	await writeFile(path.join(targetDir, `${locale}.json`), `${JSON.stringify(converted, null, '\t')}\n`);
}
