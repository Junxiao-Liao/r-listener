import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, Box, Button, FormControl, InputAdornment, InputLabel, MenuItem, Paper, Select, Stack, TextField, Typography } from '@mui/material';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ShuffleRoundedIcon from '@mui/icons-material/ShuffleRounded';
import UploadRoundedIcon from '@mui/icons-material/UploadRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { alphaCss } from '../../theme/color-mix';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useTracksInfiniteQuery, type TrackSort } from '../../queries/tracks';
import { useSessionQuery } from '../../queries/session';
import { usePlayerStore } from '../../stores/player/player-store';
import { QueryState } from '../../components/QueryState';
import { TrackListSkeleton } from '../../components/skeletons';
import { CoverArt } from '../../components/player/CoverArt';
import { TrackList } from './TrackList';
import { AlphaIndex } from '../../components/navigation/AlphaIndex';
import { alphaLeaders, presentLetters, scrollToAlphaAnchor } from '../../components/navigation/alpha-index';

const sortOptions: { value: TrackSort; label: string }[] = [
	{ value: 'createdAt:desc', label: 'Recently added' },
	{ value: 'createdAt:asc', label: 'Oldest first' },
	{ value: 'title:asc', label: 'Title A–Z' },
	{ value: 'title:desc', label: 'Title Z–A' },
	{ value: 'album:asc', label: 'Album A–Z' },
	{ value: 'album:desc', label: 'Album Z–A' },
	{ value: 'durationMs:asc', label: 'Shortest first' },
	{ value: 'durationMs:desc', label: 'Longest first' }
];

export function LibraryPage() {
	const { t } = useTranslation();
	const session = useSessionQuery();
	const preferredSort = session.data?.preferences.defaultLibrarySort;
	const [sortOverride, setSortOverride] = useState<TrackSort | null>(null);
	const preferredValidSort = preferredSort === 'title:asc' || preferredSort === 'album:asc' ? preferredSort : null;
	const sort = sortOverride ?? preferredValidSort ?? 'createdAt:desc';
	const [filter, setFilter] = useState('');
	const [pendingAlphaLetter, setPendingAlphaLetter] = useState<string | null>(null);
	const q = useDebouncedValue(filter.trim());
	const query = useTracksInfiniteQuery({ q, sort, persistent: true });
	const playTracks = usePlayerStore((state) => state.playTracks);
	const shuffle = usePlayerStore((state) => state.shuffle);
	const toggleShuffle = usePlayerStore((state) => state.toggleShuffle);
	const tracks = useMemo(() => {
		const byId = new Map<string, NonNullable<typeof query.data>['pages'][number]['items'][number]>();
		for (const track of query.data?.pages.flatMap((page) => page.items) ?? []) byId.set(track.id, track);
		return Array.from(byId.values());
	}, [query.data]);
	const membership = session.data?.tenants.find((tenant) => tenant.tenantId === session.data?.activeTenantId);
	const canEdit = Boolean(session.data?.user.isAdmin || membership?.role === 'owner' || membership?.role === 'member');
	const alphaLeaderLetters = useMemo(() => alphaLeaders(tracks, (track) => track.title), [tracks]);
	const letters = useMemo(() => presentLetters(tracks, (track) => track.title), [tracks]);

	useEffect(() => {
		if (!query.data || !query.hasNextPage || query.isFetching || query.isError) return undefined;
		const timer = window.setTimeout(() => void query.fetchNextPage(), 80);
		return () => window.clearTimeout(timer);
	}, [query.data, query.hasNextPage, query.isFetching, query.isError, query.fetchNextPage]);

	useEffect(() => {
		if (!pendingAlphaLetter) return;
		if (scrollToAlphaAnchor('library', pendingAlphaLetter)) {
			setPendingAlphaLetter(null);
			return;
		}
		if (!query.hasNextPage && !query.isFetching) setPendingAlphaLetter(null);
	}, [pendingAlphaLetter, tracks, query.hasNextPage, query.isFetching]);

	const loadMore = useCallback(() => {
		if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
	}, [query.hasNextPage, query.isFetchingNextPage, query.fetchNextPage]);

	function playLibrary(nextShuffle: boolean) {
		if (tracks.length === 0) return;
		if (shuffle !== nextShuffle) toggleShuffle();
		playTracks(tracks);
	}

	function selectAlphaLetter(letter: string) {
		if (sort !== 'title:asc') {
			setSortOverride('title:asc');
			setPendingAlphaLetter(letter);
			return;
		}
		if (!scrollToAlphaAnchor('library', letter)) setPendingAlphaLetter(letter);
	}

	return (
		<Stack spacing={{ xs: 2.5, md: 3 }}>
			<Paper
				elevation={0}
				sx={(theme) => ({
					position: 'relative',
					overflow: 'hidden',
					borderRadius: { xs: '22px', md: '28px' },
					p: { xs: 2, md: 4 },
					border: '1px solid var(--rl-hairline)',
					bgcolor: alphaCss(theme.vars.palette.background.paper, 0.78),
					backgroundImage: 'radial-gradient(circle at 88% 0%, color-mix(in srgb, var(--rl-accent) 9%, transparent) 0%, transparent 32rem)'
				})}
			>
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) auto' }, gap: 3, alignItems: 'center' }}>
					<Box sx={{ minWidth: 0 }}>
						<Typography variant="h4">{t('nav_library')}</Typography>
						<Typography color="text.secondary" sx={{ mt: 0.75, maxWidth: 620, display: { xs: 'none', sm: 'block' } }}>
							{t('library_collection_subtitle')}
						</Typography>
						<Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontWeight: 700 }}>
							{t('playlists_track_count', { count: tracks.length })}
						</Typography>
						<Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 2.5 }}>
							<Button variant="contained" startIcon={<PlayArrowRoundedIcon />} disabled={tracks.length === 0} onClick={() => playLibrary(false)}>
								{t('library_play_all')}
							</Button>
							<Button variant="outlined" startIcon={<ShuffleRoundedIcon />} disabled={tracks.length === 0} onClick={() => playLibrary(true)}>
								{t('library_shuffle_all')}
							</Button>
							{canEdit ? (
								<Button component={RouterLink} to="/upload" startIcon={<UploadRoundedIcon />}>
									{t('library_upload')}
								</Button>
							) : null}
						</Stack>
					</Box>
					{tracks.length > 0 ? (
						<Box
							aria-hidden
							sx={{
								display: { xs: 'none', md: 'grid' },
								gridTemplateColumns: 'repeat(2, 72px)',
								gap: 1,
								transform: 'rotate(3deg)',
								filter: 'drop-shadow(0 18px 28px rgba(0, 0, 0, 0.18))'
							}}
						>
							{tracks.slice(0, 4).map((track) => (
								<CoverArt key={track.id} url={track.coverUrl} title={track.title} seed={track.id} size={72} />
							))}
						</Box>
					) : null}
				</Box>
			</Paper>

			<Paper
				elevation={0}
				sx={(theme) => ({
					position: 'sticky',
					top: 'calc(65px + var(--rl-safe-top))',
					zIndex: 10,
					display: 'flex',
					flexDirection: 'row',
					gap: 1.5,
					p: 1.25,
					borderRadius: '22px',
					border: `1px solid ${alphaCss(theme.vars.palette.divider, 0.7)}`,
					bgcolor: alphaCss(theme.vars.palette.background.paper, 0.86),
					backdropFilter: 'blur(22px) saturate(1.25)',
					WebkitBackdropFilter: 'blur(22px) saturate(1.25)'
				})}
			>
				<TextField
					label={t('library_search_placeholder')}
					value={filter}
					onChange={(event) => setFilter(event.target.value)}
					fullWidth
					size="small"
					slotProps={{
						input: {
							startAdornment: (
								<InputAdornment position="start">
									<SearchRoundedIcon fontSize="small" />
								</InputAdornment>
							)
						}
					}}
				/>
				<FormControl size="small" sx={{ width: { xs: 132, sm: 218 }, flexShrink: 0 }}>
					<InputLabel id="library-sort-label">Sort</InputLabel>
					<Select
						labelId="library-sort-label"
						label="Sort"
						value={sort}
						onChange={(event) => setSortOverride(event.target.value as TrackSort)}
					>
						{sortOptions.map((option) => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
					</Select>
				</FormControl>
			</Paper>

			<QueryState
				isPending={query.isPending && tracks.length === 0}
				isError={query.isError && tracks.length === 0}
				error={query.error}
				data={tracks}
				loading={<TrackListSkeleton rows={10} />}
				empty={tracks.length === 0}
				emptyState={
					<Alert severity="info" action={canEdit ? <Button component={RouterLink} to="/upload">{t('library_upload')}</Button> : undefined}>
						No tracks match this view. Upload music or adjust the filter.
					</Alert>
				}
				onRetry={() => void query.refetch()}
			>
				{() => (
					<Box sx={{ position: 'relative' }}>
						{query.isError && tracks.length > 0 ? (
							<Alert severity="warning" sx={{ mb: 1.5 }} action={<Button color="inherit" size="small" onClick={() => void query.refetch()}>{t('state_retry')}</Button>}>
								{t('library_offline_cache')}
							</Alert>
						) : null}
						<TrackList tracks={tracks} onEndReached={query.hasNextPage ? loadMore : undefined} alphaIndex={{ scope: 'library', leaders: alphaLeaderLetters }} />
						{tracks.length >= 12 ? <AlphaIndex scope="library" letters={letters} onSelect={selectAlphaLetter} /> : null}
					</Box>
				)}
			</QueryState>
		</Stack>
	);
}
