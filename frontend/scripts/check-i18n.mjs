import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const catalogs = await Promise.all(
	['en', 'zh'].map(async (locale) => [
		locale,
		JSON.parse(await readFile(path.join(root, 'src/i18n', `${locale}.json`), 'utf8'))
	])
);

let failed = false;
const [baseLocale, base] = catalogs[0];
for (const [locale, catalog] of catalogs.slice(1)) {
	const missing = Object.keys(base).filter((key) => !(key in catalog));
	const extra = Object.keys(catalog).filter((key) => !(key in base));
	if (missing.length || extra.length) {
		failed = true;
		console.error(`${locale} differs from ${baseLocale}`);
		if (missing.length) console.error(`missing: ${missing.join(', ')}`);
		if (extra.length) console.error(`extra: ${extra.join(', ')}`);
	}
}

for (const [locale, catalog] of catalogs) {
	for (const [key, value] of Object.entries(catalog)) {
		if (typeof value !== 'string' || value.length === 0) {
			failed = true;
			console.error(`${locale}.${key} is empty or not a string`);
		}
		if (/\{[A-Za-z_][A-Za-z0-9_]*\}/.test(value) && !/\{\{[A-Za-z_][A-Za-z0-9_]*\}\}/.test(value)) {
			failed = true;
			console.error(`${locale}.${key} uses unconverted interpolation`);
		}
	}
}

if (failed) process.exit(1);
console.log(`Validated ${Object.keys(base).length} i18n keys in ${catalogs.length} locales`);
