import { expect, test } from '@playwright/test';
import { signInThroughWorkspace } from './helpers/api';

test('admin can sign in, choose a workspace, and reach the discovery surface', async ({ page }) => {
	await signInThroughWorkspace(page, 'admin');
	await expect(page.getByText('Default')).toBeVisible();
});
