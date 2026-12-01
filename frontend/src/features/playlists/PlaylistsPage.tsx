import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Box, Button, Card, CardActionArea, IconButton, Stack, TextField, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { PlaylistArtwork } from '../../components/media/PlaylistArtwork';
import { useTranslation } from 'react-i18next';
import { QueryState } from '../../components/QueryState';
import { CardRailSkeleton } from '../../components/skeletons';
import { formatDuration } from '../../components/player/format';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { usePlaylistsQuery } from '../../queries/playlists';
import { useSessionQuery } from '../../queries/session';
import { AlphaIndex } from '../../components/navigation/AlphaIndex';
import { alphaLeaders, optionalAlphaAnchorId, presentLetters } from '../../components/navigation/alpha-index';
import { PlaylistFormDialog } from './PlaylistFormDialog';

export function PlaylistsPage() {
	const { t } = useTranslation();
	const [filter, setFilter] = useState('');
	const [createOpen, setCreateOpen] = useState(false);
	const q = useDebouncedValue(filter.trim());
	const query = usePlaylistsQuery(q);
	const session = useSessionQuery();
	const membership = session.data?.tenants.find((tenant) => tenant.tenantId === session.data?.activeTenantId);
	const canEdit = Boolean(session.data?.user.isAdmin || membership?.role === 'owner' || membership?.role === 'member');
	const playlists = useMemo(() => query.data?.items ?? [], [query.data]);
	const leaders = useMemo(() => alphaLeaders(playlists, (playlist) => playlist.name), [playlists]);
	const letters = useMemo(() => presentLetters(playlists, (playlist) => playlist.name), [playlists]);

	return (
		<Stack spacing={3}>
			<Box>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
					<Typography variant="h4" sx={{ flex: 1 }}>{t('playlists_title')}</Typography>
					{canEdit ? (
						<>
							<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setCreateOpen(true)} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
								{t('playlists_create')}
							</Button>
							<IconButton color="primary" aria-label={t('playlists_create')} onClick={() => setCreateOpen(true)} sx={{ display: { xs: 'inline-flex', sm: 'none' }, bgcolor: 'primary.main', color: 'primary.contrastText', width: 44, height: 44, '&:hover': { bgcolor: 'primary.dark' } }}>
								<AddRoundedIcon />
							</IconButton>
						</>
					) : null}
				</Box>
				<TextField label={t('playlists_search_placeholder')} value={filter} onChange={(event) => setFilter(event.target.value)} size="small" fullWidth />
			</Box>
			<QueryState
				isPending={query.isPending}
				isError={query.isError}
				error={query.error}
				data={query.data}
				loading={<CardRailSkeleton cards={5} />}
				empty={(query.data?.items.length ?? 0) === 0}
				emptyState={
					<Box sx={{ py: 7, textAlign: 'center' }}>
						<Typography variant="h6">{t('playlists_empty_title')}</Typography>
						<Typography color="text.secondary" sx={{ mb: 2 }}>{t('playlists_empty_hint')}</Typography>
						{canEdit ? <Button variant="contained" onClick={() => setCreateOpen(true)}>{t('playlists_create')}</Button> : null}
					</Box>
				}
				onRetry={() => void query.refetch()}
			>
				{(result) => (
					<>
						<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(auto-fill, minmax(190px, 1fr))' }, gap: { xs: 1.5, sm: 2 } }}>
							{result.items.map((playlist, index) => (
							<Card key={playlist.id} id={optionalAlphaAnchorId('playlists', leaders[index])} sx={{ transition: 'transform 180ms ease, border-color 180ms ease', '&:hover': { transform: 'translateY(-2px)' } }}>
								<CardActionArea component={RouterLink} to={`/playlists/${playlist.id}`} sx={{ p: { xs: 1.25, sm: 1.75 }, height: '100%' }}>
									<Box sx={{ mb: 1.5 }}>
										<PlaylistArtwork id={playlist.id} name={playlist.name} size={148} mobileSize={108} />
									</Box>
									<Typography noWrap sx={{ fontWeight: 720 }}>{playlist.name}</Typography>
									<Typography variant="body2" color="text.secondary">
										{t('playlists_track_count', { count: playlist.trackCount })} · {formatDuration(playlist.totalDurationMs)}
									</Typography>
								</CardActionArea>
							</Card>
							))}
						</Box>
						{result.items.length >= 12 ? <AlphaIndex scope="playlists" letters={letters} /> : null}
					</>
				)}
			</QueryState>
			<PlaylistFormDialog open={createOpen} onClose={() => setCreateOpen(false)} />
		</Stack>
	);
}
