import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Box, Card, CardActionArea, Stack, TextField, Typography } from '@mui/material';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useArtistsQuery } from '../../queries/artists';
import { QueryState } from '../../components/QueryState';
import { CardRailSkeleton } from '../../components/skeletons';

export function ArtistsPage() {
	const { t } = useTranslation();
	const [filter, setFilter] = useState('');
	const q = useDebouncedValue(filter.trim());
	const query = useArtistsQuery(q);

	return (
		<Stack spacing={3}>
			<Box sx={{ display: 'flex', gap: 2, alignItems: { xs: 'stretch', md: 'center' }, flexDirection: { xs: 'column', md: 'row' } }}>
				<Box sx={{ flex: 1 }}>
					<Typography variant="h4">{t('artists_title')}</Typography>
				</Box>
				<TextField label={t('artists_search_placeholder')} value={filter} onChange={(event) => setFilter(event.target.value)} sx={{ width: { xs: '100%', md: 320 } }} />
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
					<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 2 }}>
						{result.items.map((artist) => (
							<Card key={artist.id}>
								<CardActionArea component={RouterLink} to={`/artists/${artist.id}`} sx={{ p: 2, textAlign: 'center' }}>
									<Box sx={{ width: 72, height: 72, mx: 'auto', mb: 1.5, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: 'primary.contrastText' }}>
										<PersonRoundedIcon sx={{ fontSize: 42 }} />
									</Box>
									<Typography noWrap sx={{ fontWeight: 650 }}>{artist.name}</Typography>
								</CardActionArea>
							</Card>
						))}
					</Box>
				)}
			</QueryState>
		</Stack>
	);
}
