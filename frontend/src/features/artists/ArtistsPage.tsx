import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Box, Card, CardActionArea, Stack, TextField, Typography } from '@mui/material';
import { ArtistAvatar } from '../../components/media/ArtistAvatar';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useArtistsQuery } from '../../queries/artists';
import { QueryState } from '../../components/QueryState';
import { CardRailSkeleton } from '../../components/skeletons';
import { AlphaIndex } from '../../components/navigation/AlphaIndex';
import { alphaLeaders, optionalAlphaAnchorId, presentLetters } from '../../components/navigation/alpha-index';

export function ArtistsPage() {
	const { t } = useTranslation();
	const [filter, setFilter] = useState('');
	const q = useDebouncedValue(filter.trim());
	const query = useArtistsQuery(q);
	const artists = useMemo(() => query.data?.items ?? [], [query.data]);
	const leaders = useMemo(() => alphaLeaders(artists, (artist) => artist.name), [artists]);
	const letters = useMemo(() => presentLetters(artists, (artist) => artist.name), [artists]);

	return (
		<Stack spacing={3}>
			<Box sx={{ display: 'flex', gap: 2, alignItems: { xs: 'stretch', md: 'center' }, flexDirection: { xs: 'column', md: 'row' } }}>
				<Box sx={{ flex: 1 }}>
					<Typography variant="h4">{t('artists_title')}</Typography>
				</Box>
				<TextField label={t('artists_search_placeholder')} value={filter} onChange={(event) => setFilter(event.target.value)} size="small" sx={{ width: { xs: '100%', md: 320 } }} />
			</Box>
			<QueryState
				isPending={query.isPending}
				isError={query.isError}
				error={query.error}
				data={query.data}
				loading={<CardRailSkeleton cards={5} />}
				empty={(query.data?.items.length ?? 0) === 0}
				emptyState={<Typography color="text.secondary">{t('artists_empty')}</Typography>}
				onRetry={() => void query.refetch()}
			>
				{(result) => (
					<>
						<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(auto-fill, minmax(170px, 1fr))' }, gap: { xs: 1.5, sm: 2 } }}>
							{result.items.map((artist, index) => (
							<Card key={artist.id} id={optionalAlphaAnchorId('artists', leaders[index])} sx={{ transition: 'transform 180ms ease, border-color 180ms ease', '&:hover': { transform: 'translateY(-2px)' } }}>
								<CardActionArea component={RouterLink} to={`/artists/${artist.id}`} sx={{ p: 2, textAlign: 'center' }}>
									<Box sx={{ mx: 'auto', mb: 1.25, width: 'fit-content' }}>
										<ArtistAvatar id={artist.id} name={artist.name} size={88} mobileSize={76} />
									</Box>
									<Typography noWrap sx={{ fontWeight: 720 }}>{artist.name}</Typography>
								</CardActionArea>
							</Card>
							))}
						</Box>
						{result.items.length >= 12 ? <AlphaIndex scope="artists" letters={letters} /> : null}
					</>
				)}
			</QueryState>
		</Stack>
	);
}
