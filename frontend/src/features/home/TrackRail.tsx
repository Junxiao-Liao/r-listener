import { Box, Card, CardActionArea, CardContent, Typography } from '@mui/material';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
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
		<Box
			sx={{
				display: 'grid',
				gridAutoFlow: 'column',
				gridAutoColumns: { xs: 172, md: 194 },
				gap: 2,
				overflowX: 'auto',
				px: 0.25,
				py: 0.75,
				scrollSnapType: 'x proximity',
				scrollbarWidth: 'thin'
			}}
		>
			{items.map((item) => (
				<Card
					key={`${item.track.id}-${item.positionMs ?? 0}`}
					sx={{
						scrollSnapAlign: 'start',
						transition: 'transform 180ms ease, box-shadow 180ms ease',
						'&:hover': { transform: 'translateY(-3px)' }
					}}
				>
					<CardActionArea onClick={() => playTracks([item.track], 0, item.positionMs)} sx={{ p: 1.25, height: '100%' }}>
						<Box sx={{ position: 'relative', width: 'fit-content', mx: 'auto' }}>
							<CoverArt url={item.track.coverUrl} title={item.track.title} seed={item.track.id} size={158} mobileSize={146} />
							<Box
								className="play-affordance"
								sx={{
									position: 'absolute',
									right: 8,
									bottom: 8,
									width: 42,
									height: 42,
									borderRadius: '50%',
									display: 'grid',
									placeItems: 'center',
									bgcolor: 'primary.main',
									color: 'primary.contrastText',
									boxShadow: 4,
									opacity: 0,
									transform: 'translateY(7px)',
									transition: 'opacity 160ms ease, transform 160ms ease',
									'@media (hover: none)': { opacity: 0.96, transform: 'none' },
									'.MuiCardActionArea-root:hover &, .MuiCardActionArea-root:focus-visible &': { opacity: 1, transform: 'none' }
								}}
							>
								<PlayArrowRoundedIcon />
							</Box>
						</Box>
						<CardContent sx={{ px: 0.25, pb: 0, pt: 1.25, '&:last-child': { pb: 0 } }}>
							<Typography variant="body2" noWrap sx={{ fontWeight: 720 }}>{item.track.title}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mt: 0.25 }}>
								{item.subtitle ?? `${item.track.artists.map((artist) => artist.name).join(', ')} · ${formatDuration(item.track.durationMs)}`}
							</Typography>
						</CardContent>
					</CardActionArea>
				</Card>
			))}
		</Box>
	);
}
