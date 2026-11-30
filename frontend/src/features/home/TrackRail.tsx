import { Box, Card, CardActionArea, CardContent, Typography } from '@mui/material';
import type { TrackDto } from '../../api/client';
import { usePlayerStore } from '../../stores/player/player-store';
import { CoverArt } from '../../components/player/CoverArt';
import { formatDuration } from '../../components/player/format';

export type TrackRailItem = {
	track: TrackDto;
	positionMs?: number;
	subtitle?: string;
};

export function TrackRail({ items }: { items: TrackRailItem[] }) {
	const playTracks = usePlayerStore((state) => state.playTracks);

	return (
		<Box sx={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: { xs: 168, md: 190 }, gap: 2, overflowX: 'auto', pb: 1, scrollSnapType: 'x mandatory' }}>
			{items.map((item) => (
				<Card key={`${item.track.id}-${item.positionMs ?? 0}`} sx={{ scrollSnapAlign: 'start' }}>
					<CardActionArea onClick={() => playTracks([item.track], 0, item.positionMs)} sx={{ p: 1.5, height: '100%' }}>
						<CoverArt url={item.track.coverUrl} title={item.track.title} seed={item.track.id} size={150} mobileSize={140} />
						<CardContent sx={{ px: 0, pb: 0, pt: 1.5, '&:last-child': { pb: 0 } }}>
							<Typography variant="body2" noWrap sx={{ fontWeight: 650 }}>{item.track.title}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
								{item.subtitle ?? `${item.track.artists.map((artist) => artist.name).join(', ')} · ${formatDuration(item.track.durationMs)}`}
							</Typography>
						</CardContent>
					</CardActionArea>
				</Card>
			))}
		</Box>
	);
}
