import { useMemo, useState } from 'react';
import { Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, List, ListItem, ListItemText, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import KeyRoundedIcon from '@mui/icons-material/KeyRounded';
import GroupRoundedIcon from '@mui/icons-material/GroupRounded';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { QueryState } from '../../components/QueryState';
import { TrackListSkeleton } from '../../components/skeletons';
import { formatDuration } from '../../components/player/format';
import { TenantMembersDialog } from './TenantMembersDialog';
import { UserEditDialog } from './UserEditDialog';
import { useAdminBulkDeleteTracksMutation, useAdminCreateTenantMutation, useAdminCreateUserMutation, useAdminDeleteTenantMutation, useAdminDeleteUserMutation, useAdminResetPasswordMutation, useAdminTenantsQuery, useAdminTracksQuery, useAdminUpdateTenantMutation, useAdminUpdateUserMutation, useAdminUsersQuery } from '../../queries/admin';

export function AdminPage() {
	const { t } = useTranslation();
	const [tab, setTab] = useState(0);
	const [filter, setFilter] = useState('');
	const q = useDebouncedValue(filter.trim());
	const users = useAdminUsersQuery(q);
	const tenants = useAdminTenantsQuery(q);
	const tracks = useAdminTracksQuery(q);
	const createUser = useAdminCreateUserMutation();
	const updateUser = useAdminUpdateUserMutation();
	const deleteUser = useAdminDeleteUserMutation();
	const resetPassword = useAdminResetPasswordMutation();
	const createTenant = useAdminCreateTenantMutation();
	const updateTenant = useAdminUpdateTenantMutation();
	const deleteTenant = useAdminDeleteTenantMutation();
	const bulkDeleteTracks = useAdminBulkDeleteTracksMutation();
	const [createUserOpen, setCreateUserOpen] = useState(false);
	const [createTenantOpen, setCreateTenantOpen] = useState(false);
	const [membersTenant, setMembersTenant] = useState<(typeof tenantItems)[number] | null>(null);
	const [resetUserId, setResetUserId] = useState<string | null>(null);
	const [editingUser, setEditingUser] = useState<(typeof userItems)[number] | null>(null);
	const [editingTenant, setEditingTenant] = useState<(typeof tenantItems)[number] | null>(null);
	const [tenantEditName, setTenantEditName] = useState('');
	const [deleteUserTarget, setDeleteUserTarget] = useState<(typeof userItems)[number] | null>(null);
	const [deleteTenantTarget, setDeleteTenantTarget] = useState<(typeof tenantItems)[number] | null>(null);
	const [confirmTrackDelete, setConfirmTrackDelete] = useState(false);
	const [selectedTracks, setSelectedTracks] = useState<Set<string>>(new Set());
	const [userForm, setUserForm] = useState({ username: '', password: '', isAdmin: false });
	const [tenantForm, setTenantForm] = useState({ name: '', ownerUserId: '' });
	const [password, setPassword] = useState('');
	const userItems = useMemo(() => users.data?.pages.flatMap((page) => page.items) ?? [], [users.data]);
	const tenantItems = useMemo(() => tenants.data?.pages.flatMap((page) => page.items) ?? [], [tenants.data]);
	const trackItems = useMemo(() => tracks.data?.pages.flatMap((page) => page.items) ?? [], [tracks.data]);
	const selectedTrackSize = `${Math.round(trackItems.filter((track) => selectedTracks.has(track.id)).reduce((sum, track) => sum + track.sizeBytes, 0) / 1024 / 1024 * 10) / 10} MB`;
	const activeQuery = tab === 0 ? users : tab === 1 ? tenants : tracks;
	const error = createUser.error ?? updateUser.error ?? deleteUser.error ?? resetPassword.error ?? createTenant.error ?? updateTenant.error ?? deleteTenant.error ?? bulkDeleteTracks.error;

	return (
		<Stack
			spacing={2}
			data-admin-panel
			sx={{
				'& .MuiList-root': {
					py: 0,
					borderTop: '1px solid var(--rl-hairline)',
					borderBottom: '1px solid var(--rl-hairline)',
					bgcolor: 'color-mix(in srgb, var(--rl-surface-nav) 68%, transparent)'
				},
				'& .MuiListItem-root': {
					minHeight: 48,
					py: 0.75,
					borderBottom: '1px solid var(--rl-hairline)'
				},
				'& .MuiListItem-root:last-of-type': { borderBottom: 0 },
				'& .MuiListItemText-root': { my: 0 },
				'& .MuiListItemText-primary': { fontSize: '0.88rem', fontWeight: 680 },
				'& .MuiListItemText-secondary': {
					fontFamily: 'var(--rl-font-mono)',
					fontVariantNumeric: 'tabular-nums',
					fontSize: '0.72rem'
				},
				'& .MuiTab-root': { minHeight: 40, py: 0.75 },
				'& .MuiChip-root': { height: 20 }
			}}
		>
			<Box sx={{ display: 'flex', gap: 2, alignItems: { xs: 'stretch', md: 'center' }, flexDirection: { xs: 'column', md: 'row' } }}>
				<Box sx={{ flex: 1 }}><Typography variant="h4">{t('admin_dashboard_title')}</Typography></Box>
				<TextField label={t('admin_search')} value={filter} onChange={(event) => setFilter(event.target.value)} sx={{ width: { xs: '100%', md: 320 } }} />
			</Box>
			{error ? <Alert severity="error">{error.message}</Alert> : null}
			<Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>
				<Tab label={t('admin_users')} />
				<Tab label={t('admin_tenants')} />
				<Tab label={t('admin_tracks')} />
			</Tabs>
			{tab === 0 ? <Button variant="contained" sx={{ alignSelf: 'flex-start' }} onClick={() => setCreateUserOpen(true)}>Create user</Button> : null}
			{tab === 1 ? <Button variant="contained" sx={{ alignSelf: 'flex-start' }} onClick={() => setCreateTenantOpen(true)}>{t('admin_create_tenant')}</Button> : null}
			{tab === 2 && selectedTracks.size > 0 ? (
				<Button color="error" variant="contained" sx={{ alignSelf: 'flex-start' }} disabled={bulkDeleteTracks.isPending} onClick={() => setConfirmTrackDelete(true)}>
					{t('admin_tracks_delete')} ({selectedTracks.size})
				</Button>
			) : null}
			<QueryState isPending={activeQuery.isPending} isError={activeQuery.isError} error={activeQuery.error} data={activeQuery.data} loading={<TrackListSkeleton rows={8} />} onRetry={() => void activeQuery.refetch()}>
				{() => tab === 0 ? (
					<List>
						{userItems.map((user) => (
							<ListItem key={user.id} sx={{ flexDirection: 'row', alignItems: 'center', gap: 1, py: 1.5 }}>
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<ListItemText
										primary={<>{user.username} {user.isAdmin ? <Chip size="small" color="primary" label="admin" /> : null} {!user.isActive ? <Chip size="small" label="inactive" /> : null}</>}
										secondary={t('admin_user_summary', { count: user.workspaceCount, status: user.isActive ? t('admin_user_status_active') : t('admin_user_status_inactive') })}
									/>
								</Box>
								<Stack direction="row" sx={{ justifyContent: 'flex-end', flexShrink: 0 }}>
									<IconButton aria-label={t('admin_reset_password')} onClick={() => { setResetUserId(user.id); setPassword(''); }}><KeyRoundedIcon /></IconButton>
									<IconButton aria-label={t('admin_edit_user')} onClick={() => setEditingUser(user)}><EditRoundedIcon /></IconButton>
									<IconButton aria-label={t('admin_delete_user')} color="error" onClick={() => setDeleteUserTarget(user)}><DeleteOutlineRoundedIcon /></IconButton>
								</Stack>
							</ListItem>
						))}
					</List>
				) : tab === 1 ? (
					<List>
						{tenantItems.map((tenant) => (
							<ListItem key={tenant.id} sx={{ flexDirection: 'row', alignItems: 'center', gap: 1, py: 1.5 }}>
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<ListItemText primary={tenant.name} secondary={t('admin_tenant_summary', { members: tenant.memberCount, tracks: tenant.trackCount })} />
								</Box>
								<Stack direction="row" sx={{ justifyContent: 'flex-end', flexShrink: 0 }}>
									<IconButton aria-label={t('admin_edit_tenant')} onClick={() => { setEditingTenant(tenant); setTenantEditName(tenant.name); }}><EditRoundedIcon /></IconButton>
									<IconButton aria-label={t('admin_manage_members')} onClick={() => setMembersTenant(tenant)}><GroupRoundedIcon /></IconButton>
									<IconButton aria-label={t('admin_delete_tenant')} color="error" onClick={() => setDeleteTenantTarget(tenant)}><DeleteOutlineRoundedIcon /></IconButton>
								</Stack>
							</ListItem>
						))}
					</List>
				) : (
					<List>
						{trackItems.map((track) => (
							<ListItem key={track.id} sx={{ alignItems: 'flex-start' }}>
								<Checkbox sx={{ flexShrink: 0 }} slotProps={{ input: { 'aria-label': t('admin_select_track') } }} checked={selectedTracks.has(track.id)} onChange={(event) => setSelectedTracks((current) => {
									const next = new Set(current);
									if (event.target.checked) next.add(track.id);
									else next.delete(track.id);
									return next;
								})} />
								<ListItemText
									sx={{ minWidth: 0 }}
									primary={<>{track.title} {track.isDeleted ? <Chip size="small" color="error" label={t('admin_track_soft_deleted')} /> : null}</>}
									secondary={`${track.tenantName} · ${track.artists.map((artist) => artist.name).join(', ')} · ${formatDuration(track.durationMs)} · ${Math.round(track.sizeBytes / 1024 / 1024 * 10) / 10} MB`}
								/>
							</ListItem>
						))}
					</List>
				)}
			</QueryState>
			{activeQuery.hasNextPage ? <Button onClick={() => void activeQuery.fetchNextPage()} disabled={activeQuery.isFetchingNextPage}>{t('admin_load_more')}</Button> : null}
			<Dialog open={createUserOpen} onClose={() => setCreateUserOpen(false)} fullWidth maxWidth="xs">
				<DialogTitle>Create user</DialogTitle>
				<DialogContent>
					<Stack spacing={2} sx={{ pt: 1 }}>
						<TextField label={t('settings_username')} value={userForm.username} onChange={(event) => setUserForm({ ...userForm, username: event.target.value })} />
						<TextField label="Password" type="password" value={userForm.password} onChange={(event) => setUserForm({ ...userForm, password: event.target.value })} />
						<FormControlLabel control={<Checkbox checked={userForm.isAdmin} onChange={(event) => setUserForm({ ...userForm, isAdmin: event.target.checked })} />} label="Platform admin" />
					</Stack>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setCreateUserOpen(false)}>{t('action_cancel')}</Button>
					<Button variant="contained" disabled={!userForm.username || !userForm.password || createUser.isPending} onClick={() => void createUser.mutateAsync(userForm).then(() => setCreateUserOpen(false))}>{t('admin_create')}</Button>
				</DialogActions>
			</Dialog>
			<Dialog open={createTenantOpen} onClose={() => setCreateTenantOpen(false)} fullWidth maxWidth="xs">
				<DialogTitle>{t('admin_create_tenant')}</DialogTitle>
				<DialogContent>
					<Stack spacing={2} sx={{ pt: 1 }}>
						<TextField label={t('admin_tenant_name')} value={tenantForm.name} onChange={(event) => setTenantForm({ ...tenantForm, name: event.target.value })} />
						<TextField label={t('admin_owner_user_id')} value={tenantForm.ownerUserId} onChange={(event) => setTenantForm({ ...tenantForm, ownerUserId: event.target.value })} />
					</Stack>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setCreateTenantOpen(false)}>{t('action_cancel')}</Button>
					<Button variant="contained" disabled={!tenantForm.name.trim() || !tenantForm.ownerUserId.trim() || createTenant.isPending} onClick={() => void createTenant.mutateAsync({ name: tenantForm.name.trim(), ownerUserId: tenantForm.ownerUserId.trim() }).then(() => setCreateTenantOpen(false))}>{t('admin_create')}</Button>
				</DialogActions>
			</Dialog>
			<Dialog open={editingTenant !== null} onClose={() => setEditingTenant(null)} fullWidth maxWidth="xs">
				<DialogTitle>{t('admin_edit_tenant')}</DialogTitle>
				<DialogContent><TextField fullWidth label={t('admin_tenant_name')} value={tenantEditName} onChange={(event) => setTenantEditName(event.target.value)} sx={{ mt: 1 }} /></DialogContent>
				<DialogActions>
					<Button onClick={() => setEditingTenant(null)}>{t('action_cancel')}</Button>
					<Button variant="contained" disabled={!tenantEditName.trim() || updateTenant.isPending} onClick={() => { if (editingTenant) void updateTenant.mutateAsync({ id: editingTenant.id, name: tenantEditName.trim() }).then(() => setEditingTenant(null)); }}>{t('admin_save')}</Button>
				</DialogActions>
			</Dialog>
			<UserEditDialog user={editingUser} open={editingUser !== null} onClose={() => setEditingUser(null)} />
			<TenantMembersDialog tenant={membersTenant} open={membersTenant !== null} onClose={() => setMembersTenant(null)} />
			<Dialog open={deleteUserTarget !== null} onClose={() => setDeleteUserTarget(null)}>
				<DialogTitle>{t('admin_delete_user')}</DialogTitle>
				<DialogContent><Typography>{t('admin_delete_user_description')}</Typography></DialogContent>
				<DialogActions>
					<Button onClick={() => setDeleteUserTarget(null)}>{t('action_cancel')}</Button>
					<Button color="error" variant="contained" disabled={deleteUser.isPending} onClick={() => { if (deleteUserTarget) void deleteUser.mutateAsync(deleteUserTarget.id).then(() => setDeleteUserTarget(null)); }}>{t('admin_delete_user')}</Button>
				</DialogActions>
			</Dialog>
			<Dialog open={deleteTenantTarget !== null} onClose={() => setDeleteTenantTarget(null)}>
				<DialogTitle>{t('admin_delete_tenant')}</DialogTitle>
				<DialogContent><Typography>{t('admin_delete_tenant_description')}</Typography></DialogContent>
				<DialogActions>
					<Button onClick={() => setDeleteTenantTarget(null)}>{t('action_cancel')}</Button>
					<Button color="error" variant="contained" disabled={deleteTenant.isPending} onClick={() => { if (deleteTenantTarget) void deleteTenant.mutateAsync(deleteTenantTarget.id).then(() => setDeleteTenantTarget(null)); }}>{t('admin_delete_tenant')}</Button>
				</DialogActions>
			</Dialog>
			<Dialog open={confirmTrackDelete} onClose={() => setConfirmTrackDelete(false)}>
				<DialogTitle>{t('admin_tracks_delete_confirm_title')}</DialogTitle>
				<DialogContent><Typography>{t('admin_tracks_delete_confirm_description', { count: selectedTracks.size, size: selectedTrackSize })}</Typography></DialogContent>
				<DialogActions>
					<Button onClick={() => setConfirmTrackDelete(false)}>{t('action_cancel')}</Button>
					<Button color="error" variant="contained" disabled={bulkDeleteTracks.isPending} onClick={() => void bulkDeleteTracks.mutateAsync(Array.from(selectedTracks)).then(() => { setSelectedTracks(new Set()); setConfirmTrackDelete(false); })}>{t('admin_tracks_delete')}</Button>
				</DialogActions>
			</Dialog>
			<Dialog open={resetUserId !== null} onClose={() => setResetUserId(null)} fullWidth maxWidth="xs">
				<DialogTitle>{t('admin_reset_password')}</DialogTitle>
				<DialogContent><TextField fullWidth type="password" label="New password" value={password} onChange={(event) => setPassword(event.target.value)} sx={{ mt: 1 }} /></DialogContent>
				<DialogActions>
					<Button onClick={() => setResetUserId(null)}>{t('action_cancel')}</Button>
					<Button variant="contained" disabled={!password || resetPassword.isPending} onClick={() => { if (resetUserId) void resetPassword.mutateAsync({ id: resetUserId, newPassword: password }).then(() => setResetUserId(null)); }}>{t('admin_save')}</Button>
				</DialogActions>
			</Dialog>
		</Stack>
	);
}
