import { useMemo, useState } from 'react';
import { Alert, Box, Button, FormControl, InputLabel, MenuItem, Select, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useTracksInfiniteQuery, type TrackSort } from '../../queries/tracks';
import { useSessionQuery } from '../../queries/session';
import { QueryState } from '../../components/QueryState';
import { TrackListSkeleton } from '../../components/skeletons';
import { TrackList } from './TrackList';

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
	const [sort, setSort] = useState<TrackSort>(
		preferredSort === 'title:asc' || preferredSort === 'album:asc' ? preferredSort : 'createdAt:desc'
	);
	const [filter, setFilter] = useState('');
	const q = useDebouncedValue(filter.trim());
	const query = useTracksInfiniteQuery({ q, sort });
	const tracks = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);

	return (
		<Stack spacing={3}>
			<Box sx={{ display: 'flex', alignItems: { xs: 'stretch', md: 'center' }, gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
				<Box sx={{ flex: 1 }}>
					<Typography variant="h4">{t('nav_library')}</Typography>
					<Typography color="text.secondary">{tracks.length} tracks</Typography>
				</Box>
				<TextField
					label={t('library_search_placeholder')}
					value={filter}
					onChange={(event) => setFilter(event.target.value)}
					sx={{ width: { xs: '100%', md: 320 } }}
				/>
				<FormControl sx={{ width: { xs: '100%', md: 220 } }}>
					<InputLabel id="library-sort-label">Sort</InputLabel>
					<Select
						labelId="library-sort-label"
						label="Sort"
						value={sort}
						onChange={(event) => setSort(event.target.value as TrackSort)}
					>
						{sortOptions.map((option) => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
					</Select>
				</FormControl>
			</Box>
			<QueryState
				isPending={query.isPending}
				isError={query.isError}
				error={query.error}
				data={tracks}
				loading={<TrackListSkeleton rows={10} />}
				empty={tracks.length === 0}
				emptyState={
					<Alert severity="info">
						No tracks match this view. Upload music or adjust the filter.
					</Alert>
				}
				onRetry={() => void query.refetch()}
			>
				{() => (
					<>
						<TrackList tracks={tracks} onEndReached={query.hasNextPage && !query.isFetchingNextPage ? () => void query.fetchNextPage() : undefined} />
						{query.isFetchingNextPage ? <TrackListSkeleton rows={3} /> : null}
						{!query.hasNextPage && tracks.length > 0 ? (
							<Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>End of library</Typography>
						) : null}
						{query.isError ? <Button onClick={() => void query.refetch()}>Retry</Button> : null}
					</>
				)}
			</QueryState>
		</Stack>
	);
}
