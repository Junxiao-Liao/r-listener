import { expect, test } from '@playwright/test';
import { apiUrl, authenticatePage, createApiSession, uploadTrack } from './helpers/api';

test('settings persist preferences, workspace switching round-trips, and password validation is enforced', async ({ page }) => {
	await authenticatePage(page, 'admin');
	const reset = await page.request.patch(apiUrl('/api/me/preferences'), {
		data: { language: 'en', theme: 'system', autoPlayNext: true, defaultLibrarySort: 'createdAt:desc' }
	});
	expect(reset.status(), await reset.text()).toBe(200);
	await page.goto('/settings');
	await page.getByRole('combobox', { name: 'Language' }).click();
	await page.getByRole('option', { name: '中文' }).click();
	await page.getByRole('combobox', { name: 'Theme' }).click();
	await page.getByRole('option', { name: 'Dark' }).click();
	await page.getByRole('switch', { name: 'Auto-play next track' }).click();
	await page.getByRole('combobox', { name: 'Default sort order' }).click();
	await page.getByRole('option', { name: 'Title' }).click();
	await page.getByRole('button', { name: 'Save preferences' }).click();
	await expect(page.getByText('偏好已保存。')).toBeVisible();

	const sessionResponse = await page.request.get(apiUrl('/api/auth/session'));
	const session = await sessionResponse.json();
	expect(session.preferences.language).toBe('zh');
	expect(session.preferences.theme).toBe('dark');
	expect(session.preferences.autoPlayNext).toBe(false);
	expect(session.preferences.defaultLibrarySort).toBe('title:asc');

	const restore = await page.request.patch(apiUrl('/api/me/preferences'), {
		data: { language: 'en', theme: 'system', autoPlayNext: true, defaultLibrarySort: 'createdAt:desc' }
	});
	expect(restore.status(), await restore.text()).toBe(200);
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();

	await page.getByRole('button', { name: 'Switch workspace' }).click();
	await expect(page).toHaveURL(/\/tenants$/);
	await page.locator('.MuiCardActionArea-root').filter({ hasText: 'Secondary' }).click();
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByRole('navigation', { name: 'Primary navigation' }).getByText('Secondary')).toBeVisible();
	await page.goto('/tenants');
	await page.locator('.MuiCardActionArea-root').filter({ hasText: 'Default' }).click();
	await expect(page.getByRole('navigation', { name: 'Primary navigation' }).getByText('Default')).toBeVisible();

	await page.goto('/settings/change-password');
	await page.getByLabel('Current password').fill('SeedAdmin123!');
	await page.getByRole('textbox', { name: 'New password', exact: true }).fill('weak');
	await page.getByRole('textbox', { name: 'Confirm new password' }).fill('different');
	await expect(page.getByText('Password is too weak.')).toBeVisible();
	await expect(page.getByText('Passwords do not match.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled();
});

test('admin can manage users, tenants, memberships, passwords, and bulk track cleanup', async ({ page }) => {
	await authenticatePage(page, 'admin');
	const stamp = Date.now();
	const username = `e2e-user-${stamp}`;
	const renamed = `e2e-user-renamed-${stamp}`;
	const password = `E2eUser${stamp}!`;
	const tenantName = `Admin Tenant ${stamp}`;
	const renamedTenant = `Admin Tenant Renamed ${stamp}`;
	const api = await createApiSession('admin');
	const track = await uploadTrack(api, { title: `Admin Cleanup ${stamp}`, artist: 'Cleanup Artist' });
	await api.dispose();

	await page.goto('/admin');
	await expect(page.getByRole('heading', { name: 'Admin' })).toBeVisible();
	await page.getByRole('button', { name: 'Create user' }).click();
	const createUserDialog = page.getByRole('dialog');
	await createUserDialog.getByLabel('Username').fill(username);
	await createUserDialog.getByLabel('Password').fill(password);
	await createUserDialog.getByRole('button', { name: 'Create' }).click();
	await page.getByRole('textbox', { name: 'Search' }).fill(username);
	await expect(page.getByText(username)).toBeVisible();

	const usersResponse = await page.request.get(apiUrl(`/api/admin/users?q=${encodeURIComponent(username)}`));
	expect(usersResponse.status()).toBe(200);
	const usersBody = await usersResponse.json();
	const createdUser = usersBody.items.find((user: { username: string }) => user.username === username);
	expect(createdUser).toBeTruthy();

	const userRow = page.locator('li').filter({ hasText: username }).first();
	await userRow.getByRole('button', { name: 'Edit user' }).click();
	const editUserDialog = page.getByRole('dialog');
	await editUserDialog.getByLabel('Username').fill(renamed);
	await editUserDialog.getByRole('button', { name: 'Save' }).click();
	await page.getByRole('textbox', { name: 'Search' }).fill(renamed);
	await expect(page.getByText(renamed)).toBeVisible();

	await page.locator('li').filter({ hasText: renamed }).getByRole('button', { name: 'Reset password' }).click();
	const resetDialog = page.getByRole('dialog');
	await resetDialog.getByLabel('New password').fill(`Reset${stamp}!`);
	await resetDialog.getByRole('button', { name: 'Save' }).click();
	await expect(resetDialog).toBeHidden();

	await page.getByRole('tab', { name: 'Tenants' }).click();
	await page.getByRole('button', { name: 'Create tenant' }).click();
	const tenantDialog = page.getByRole('dialog');
	await tenantDialog.getByLabel('Tenant name').fill(tenantName);
	await tenantDialog.getByLabel('Owner user ID').fill(createdUser.id);
	await tenantDialog.getByRole('button', { name: 'Create' }).click();
	await page.getByRole('textbox', { name: 'Search' }).fill(tenantName);
	const createdTenantRow = page.locator('li').filter({ hasText: tenantName }).first();
	await expect(createdTenantRow).toBeVisible();
	await createdTenantRow.getByRole('button', { name: 'Edit tenant' }).click();
	const editTenantDialog = page.getByRole('dialog');
	await editTenantDialog.getByLabel('Tenant name').fill(renamedTenant);
	await editTenantDialog.getByRole('button', { name: 'Save' }).click();
	await page.getByRole('textbox', { name: 'Search' }).fill(renamedTenant);
	const tenantRow = page.locator('li').filter({ hasText: renamedTenant }).first();
	await expect(tenantRow).toBeVisible();
	await tenantRow.getByRole('button', { name: 'Manage members' }).click();
	const membersDialog = page.getByRole('dialog');
	await membersDialog.getByRole('combobox', { name: 'Add member' }).click();
	await page.getByRole('option', { name: 'member' }).click();
	await membersDialog.getByRole('combobox', { name: 'Role' }).click();
	await page.getByRole('option', { name: 'Viewer' }).click();
	await membersDialog.getByRole('button', { name: 'Add' }).click();
	const memberRow = membersDialog.locator('li').filter({ hasText: 'member' }).first();
	await expect(memberRow).toBeVisible();
	await memberRow.locator('.MuiSelect-select').click();
	await page.getByRole('option', { name: 'Member', exact: true }).click();
	await memberRow.getByRole('button', { name: 'Remove member' }).click();
	await expect(memberRow).toBeHidden();
	await membersDialog.getByRole('button', { name: 'Cancel' }).click();
	await tenantRow.getByRole('button', { name: 'Delete tenant' }).click();
	const deleteTenantDialog = page.getByRole('dialog');
	await deleteTenantDialog.getByRole('button', { name: 'Delete tenant', exact: true }).click();
	await expect(page.getByText(renamedTenant)).toBeHidden();

	await page.getByRole('tab', { name: 'Users' }).click();
	await page.getByRole('textbox', { name: 'Search' }).fill(renamed);
	await page.locator('li').filter({ hasText: renamed }).getByRole('button', { name: 'Delete user' }).click();
	const deleteUserDialog = page.getByRole('dialog');
	await deleteUserDialog.getByRole('button', { name: 'Delete user', exact: true }).click();
	await expect(page.getByText(renamed)).toBeHidden();

	await page.getByRole('tab', { name: 'Tracks' }).click();
	await page.getByRole('textbox', { name: 'Search' }).fill(track.title);
	const trackRow = page.locator('li').filter({ hasText: track.title }).first();
	await trackRow.getByRole('checkbox', { name: 'Select track' }).check();
	await page.getByRole('button', { name: /Hard delete/ }).click();
	const deleteDialog = page.getByRole('dialog');
	await deleteDialog.getByRole('button', { name: 'Hard delete', exact: true }).click();
	await expect(page.getByText(track.title)).toBeHidden();
	const gone = await page.request.get(apiUrl(`/api/tracks/${track.id}`));
	expect(gone.status()).toBe(404);
});
