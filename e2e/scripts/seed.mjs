import { createHash } from 'node:crypto';

const password = process.env.E2E_PASSWORD ?? 'SeedAdmin123!';
const iterations = 50000;
const salt = new Uint8Array(16).fill(7);

async function hashPassword(value) {
	const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(value), 'PBKDF2', false, ['deriveBits']);
	const bits = await crypto.subtle.deriveBits(
		{ name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
		keyMaterial,
		256
	);
	const hex = Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, '0')).join('');
	const saltHex = Array.from(salt, (byte) => byte.toString(16).padStart(2, '0')).join('');
	return `pbkdf2-sha256$${iterations}$${saltHex}$${hex}`;
}

const now = Math.floor(Date.now() / 1000);
const hash = await hashPassword(password);
const tenants = [
	['tnt_00000000-0000-7000-8000-000000000001', 'Default'],
	['tnt_00000000-0000-7000-8000-000000000002', 'Secondary']
];
const users = [
	['usr_00000000-0000-7000-8000-000000000001', 'admin', 1, tenants[0][0]],
	['usr_00000000-0000-7000-8000-000000000002', 'member', 0, tenants[0][0]],
	['usr_00000000-0000-7000-8000-000000000003', 'viewer', 0, tenants[0][0]],
	['usr_00000000-0000-7000-8000-000000000004', 'demo', 0, tenants[0][0]]
];
const memberships = [
	['mem_00000000-0000-7000-8000-000000000001', users[0][0], tenants[0][0], 'owner'],
	['mem_00000000-0000-7000-8000-000000000002', users[1][0], tenants[0][0], 'member'],
	['mem_00000000-0000-7000-8000-000000000003', users[2][0], tenants[0][0], 'viewer'],
	['mem_00000000-0000-7000-8000-000000000004', users[3][0], tenants[0][0], 'viewer'],
	['mem_00000000-0000-7000-8000-000000000005', users[0][0], tenants[1][0], 'owner'],
	['mem_00000000-0000-7000-8000-000000000006', users[1][0], tenants[1][0], 'viewer']
];

const lines = [];
for (const [id, name] of tenants) {
	lines.push(`INSERT INTO tenants (id, name, created_at, updated_at) VALUES ('${id}', '${name}', ${now}, ${now});`);
}
for (const [id, username, isAdmin, tenantId] of users) {
	lines.push(`INSERT INTO users (id, username, password_hash, is_admin, is_active, last_active_tenant_id, created_at, updated_at) VALUES ('${id}', '${username}', '${hash}', ${isAdmin}, 1, '${tenantId}', ${now}, ${now});`);
	lines.push(`INSERT INTO user_preferences (user_id, updated_at) VALUES ('${id}', ${now});`);
}
for (const [id, userId, tenantId, role] of memberships) {
	lines.push(`INSERT INTO memberships (id, user_id, tenant_id, role, created_at, updated_at) VALUES ('${id}', '${userId}', '${tenantId}', '${role}', ${now}, ${now});`);
}
const sessionTokens = [
	['e2e-admin-session-token', users[0][0]],
	['e2e-member-session-token', users[1][0]],
	['e2e-viewer-session-token', users[2][0]],
	['e2e-demo-session-token', users[3][0]]
];
for (const [token, userId] of sessionTokens) {
	const tokenHash = createHash('sha256').update(token).digest('hex');
	lines.push(`INSERT INTO sessions (token_hash, user_id, active_tenant_id, expires_at, last_refreshed_at, created_at) VALUES ('${tokenHash}', '${userId}', '${tenants[0][0]}', ${now + 2592000}, ${now}, ${now});`);
}
console.log(lines.join('\n'));
