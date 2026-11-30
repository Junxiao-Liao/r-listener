import { Box } from '@mui/material';
import MusicNoteRoundedIcon from '@mui/icons-material/MusicNoteRounded';

export function CoverArt({ url, title, size = 56 }: { url: string | null; title: string; size?: number }) {
	if (url) {
		return (
			<Box
				component="img"
				src={url}
				alt={title}
				sx={{ width: size, height: size, borderRadius: size > 100 ? 4 : 2, objectFit: 'cover', display: 'block', flexShrink: 0 }}
			/>
		);
	}
	return (
		<Box
			sx={{
				width: size,
				height: size,
				borderRadius: size > 100 ? 4 : 2,
				display: 'grid',
				placeItems: 'center',
				bgcolor: 'action.selected',
				color: 'text.secondary',
				flexShrink: 0
			}}
		>
			<MusicNoteRoundedIcon sx={{ fontSize: size * 0.45 }} />
		</Box>
	);
}
