import { Link as RouterLink } from 'react-router';
import { Box, Card, CardActionArea, CardContent, Typography } from '@mui/material';
import { PlaylistArtwork } from '../../components/media/PlaylistArtwork';
import type { PlaylistDto } from '../../api/client';
import { formatDuration } from '../../components/player/format';

export function PlaylistRail({ playlists }: { playlists: PlaylistDto[] }) {
	return (
		<Box sx={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: { xs: 168, md: 190 }, gap: 2, overflowX: 'auto', pb: 1 }}>
			{playlists.map((playlist) => (
				<Card key={playlist.id}>
					<CardActionArea component={RouterLink} to={`/playlists/${playlist.id}`} sx={{ p: 1.5, height: '100%' }}>
						<PlaylistArtwork id={playlist.id} name={playlist.name} size={150} mobileSize={140} />
						<CardContent sx={{ px: 0, pb: 0, pt: 1.5, '&:last-child': { pb: 0 } }}>
							<Typography variant="body2" noWrap sx={{ fontWeight: 650 }}>{playlist.name}</Typography>
							<Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
								{playlist.trackCount} tracks · {formatDuration(playlist.totalDurationMs)}
							</Typography>
						</CardContent>
					</CardActionArea>
				</Card>
			))}
		</Box>
	);
}
