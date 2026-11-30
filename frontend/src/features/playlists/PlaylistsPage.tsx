import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Box, Button, Card, CardActionArea, Stack, TextField, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded';
import { useTranslation } from 'react-i18next';
import { QueryState } from '../../components/QueryState';
import { CardRailSkeleton } from '../../components/skeletons';
import { formatDuration } from '../../components/player/format';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { usePlaylistsQuery } from '../../queries/playlists';
import { PlaylistFormDialog } from './PlaylistFormDialog';

export function PlaylistsPage() {
	const { t } = useTranslation();
	const [filter, setFilter] = useState('');
	const [createOpen, setCreateOpen] = useState(false);
	const q = useDebouncedValue(filter.trim());
	const query = usePlaylistsQuery(q);

	return (
		<Stack spacing={3}>
			<Box sx={{ display: 'flex', gap: 2, alignItems: { xs: 'stretch', md: 'center' }, flexDirection: { xs: 'column', md: 'row' } }}>
				<Box sx={{ flex: 1 }}>
					<Typography variant="h4">{t('playlists_title')}</Typography>
				</Box>
				<TextField label={t('playlists_search_placeholder')} value={filter} onChange={(event) => setFilter(event.target.value)} sx={{ width: { xs: '100%', md: 300 } }} />
				<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setCreateOpen(true)}>{t('playlists_create')}</Button>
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
						<Button variant="contained" onClick={() => setCreateOpen(true)}>{t('playlists_create')}</Button>
					</Box>
				}
				onRetry={() => void query.refetch()}
			>
				{(result) => (
					<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 2 }}>
						{result.items.map((playlist) => (
							<Card key={playlist.id}>
								<CardActionArea component={RouterLink} to={`/playlists/${playlist.id}`} sx={{ p: 2 }}>
									<Box sx={{ width: 72, height: 72, borderRadius: 4, display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: 'primary.contrastText', mb: 2 }}>
										<QueueMusicRoundedIcon sx={{ fontSize: 42 }} />
									</Box>
									<Typography noWrap sx={{ fontWeight: 650 }}>{playlist.name}</Typography>
									<Typography variant="body2" color="text.secondary">
										{t('playlists_track_count', { count: playlist.trackCount })} · {formatDuration(playlist.totalDurationMs)}
									</Typography>
								</CardActionArea>
							</Card>
						))}
					</Box>
				)}
			</QueryState>
			<PlaylistFormDialog open={createOpen} onClose={() => setCreateOpen(false)} />
		</Stack>
	);
}
