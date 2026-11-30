import { execFileSync, spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const e2eRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.resolve(e2eRoot, '..');
const backendRoot = path.join(root, 'backend');
const frontendRoot = path.join(root, 'frontend');
const workdir = mkdtempSync(path.join(tmpdir(), 'r-listener-e2e-'));
const stateDir = path.join(workdir, 'state');
const seedPath = path.join(workdir, 'seed.sql');
const backendLogPath = path.join(workdir, 'backend.log');
const frontendLogPath = path.join(workdir, 'web.log');
mkdirSync(stateDir, { recursive: true });

const processes = [];
let exitCode = 1;

function run(command, args, cwd) {
	execFileSync(command, args, { cwd, stdio: 'inherit' });
}

function start(command, args, cwd, logPath) {
	const child = spawn(command, args, {
		cwd,
		detached: true,
		env: { ...process.env, CI: '1' },
		stdio: ['ignore', 'pipe', 'pipe']
	});
	const output = createWriteStream(logPath);
	child.stdout.on('data', (chunk) => output.write(chunk));
	child.stderr.on('data', (chunk) => output.write(chunk));
	processes.push(child);
	return child;
}


function signal(child, type) {
	if (child.exitCode !== null || child.signalCode !== null) return false;
	try {
		process.kill(-child.pid, type);
		return true;
	} catch {
		try {
			child.kill(type);
			return true;
		} catch {
			return false;
		}
	}
}

function waitForExit(child, timeoutMs) {
	if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve(true);
	return new Promise((resolve) => {
		const timer = setTimeout(() => resolve(false), timeoutMs);
		child.once('exit', () => {
			clearTimeout(timer);
			resolve(true);
		});
	});
}

async function waitForUrl(url, timeoutMs = 30000) {
	const started = Date.now();
	while (Date.now() - started < timeoutMs) {
		try {
			const response = await fetch(url);
			if (response.status < 500) return;
		} catch {
		}
		await new Promise((resolve) => setTimeout(resolve, 250));
	}
	throw new Error(`Timed out waiting for ${url}`);
}

let cleaned = false;
async function cleanup() {
	if (cleaned) return;
	cleaned = true;
	for (const child of processes) signal(child, 'SIGTERM');
	await Promise.all(processes.map((child) => waitForExit(child, 2500)));
	for (const child of processes) signal(child, 'SIGKILL');
	await Promise.all(processes.map((child) => waitForExit(child, 1000)));
	if (!process.env.E2E_KEEP_STATE) rmSync(workdir, { recursive: true, force: true });
}

process.on('SIGINT', () => void cleanup().then(() => process.exit(130)));
process.on('SIGTERM', () => void cleanup().then(() => process.exit(143)));

try {
	run('npx', ['wrangler', 'd1', 'migrations', 'apply', 'r-listener', '--local', '--persist-to', stateDir, '--force'], backendRoot);
	writeFileSync(seedPath, execFileSync('node', [path.join(e2eRoot, 'scripts', 'seed.mjs')], { encoding: 'utf8', cwd: root }));
	run('npx', ['wrangler', 'd1', 'execute', 'r-listener', '--local', '--persist-to', stateDir, '--file', seedPath], backendRoot);

	const assetsDir = path.join(root, 'frontend', 'dist');
	mkdirSync(assetsDir, { recursive: true });
	const assetsIndex = path.join(assetsDir, 'index.html');
	if (!existsSync(assetsIndex)) writeFileSync(assetsIndex, '<!doctype html><title>e2e</title>');

	start('npx', ['wrangler', 'dev', '--local', '--port', '8787', '--persist-to', stateDir, '--var', 'SESSION_SECRET:e2e-secret', '--var', 'API_RATE_LIMIT_MAX:10000', '--var', 'AUTH_RATE_LIMIT_MAX:1000', '--log-level', 'warn'], backendRoot, backendLogPath);
	await waitForUrl('http://127.0.0.1:8787/api/health');
	start('npm', ['run', 'dev', '--', '--host', '127.0.0.1'], frontendRoot, frontendLogPath);
	await waitForUrl('http://127.0.0.1:5173/signin');

	const playwright = spawn('npx', ['playwright', 'test', ...process.argv.slice(2)], {
		cwd: e2eRoot,
		env: {
			...process.env,
			E2E_BASE_URL: 'http://127.0.0.1:5173',
			E2E_API_URL: 'http://127.0.0.1:8787'
		},
		stdio: 'inherit'
	});
	exitCode = await new Promise((resolve) => playwright.on('exit', resolve));
	if (exitCode !== 0) {
		for (const [label, file] of [['backend', backendLogPath], ['frontend', frontendLogPath]]) {
			if (existsSync(file)) {
				const lines = readFileSync(file, 'utf8').split('\n').slice(-80).join('\n');
				console.error(`\n${label} log tail:\n${lines}`);
			}
		}
	}
} catch (error) {
	console.error(error);
}

await cleanup();
process.exitCode = exitCode;
