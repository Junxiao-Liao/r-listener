import { Box, Typography } from '@mui/material';
import AlbumRoundedIcon from '@mui/icons-material/AlbumRounded';
import GraphicEqRoundedIcon from '@mui/icons-material/GraphicEqRounded';
import MusicNoteRoundedIcon from '@mui/icons-material/MusicNoteRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded';
import { artworkPalette, type ArtworkKind } from './palette';

const trackIcons = [MusicNoteRoundedIcon, AlbumRoundedIcon, GraphicEqRoundedIcon] as const;

type GeneratedArtworkProps = {
	kind: ArtworkKind;
	seed: string;
	label: string;
	size: number;
	shape?: 'rounded' | 'circle';
};

export function GeneratedArtwork({ kind, seed, label, size, shape = 'rounded' }: GeneratedArtworkProps) {
	const palette = artworkPalette(seed, kind);
	const TrackIcon = trackIcons[(palette.hash >>> 3) % trackIcons.length] ?? MusicNoteRoundedIcon;
	const Icon = kind === 'playlist' ? QueueMusicRoundedIcon : kind === 'artist' ? PersonRoundedIcon : TrackIcon;
	const initial = kind === 'artist' ? Array.from(label.trim())[0]?.toUpperCase() : undefined;
	const circle = shape === 'circle';

	return (
		<Box
			component="span"
			role="img"
			aria-label={label}
			data-artwork-kind={kind}
			data-artwork-seed={seed}
			sx={{
				position: 'relative',
				width: size,
				height: size,
				borderRadius: circle ? '50%' : size > 100 ? '24px' : '10px',
				display: 'grid',
				placeItems: 'center',
				overflow: 'hidden',
				isolation: 'isolate',
				flexShrink: 0,
				color: 'rgba(255,255,255,0.96)',
				background: `linear-gradient(135deg, ${palette.start} 0%, ${palette.end} 100%)`,
				boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.16)',
				'&::before': {
					content: '""',
					position: 'absolute',
					width: '82%',
					height: '82%',
					right: '-26%',
					top: '-28%',
					borderRadius: '50%',
					background: `radial-gradient(circle, color-mix(in srgb, ${palette.glow} 34%, transparent) 0%, transparent 68%)`,
					zIndex: 0
				},
				'&::after': {
					content: '""',
					position: 'absolute',
					zIndex: 0,
					...(kind === 'track'
						? {
							left: '14%',
							right: '14%',
							bottom: '10%',
							height: '20%',
							borderRadius: 999,
							background: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.30) 0 3px, transparent 3px 9px)',
							opacity: size > 72 ? 1 : 0.55
						}
						: kind === 'artist'
							? {
								inset: '9%',
								borderRadius: '50%',
								border: '1px solid rgba(255,255,255,0.20)',
								background: 'radial-gradient(circle at 28% 20%, rgba(255,255,255,0.18), transparent 36%)'
							}
							: {
								left: '15%',
								right: '15%',
								bottom: '13%',
								height: '30%',
								borderTop: '2px solid rgba(255,255,255,0.24)',
								borderBottom: '2px solid rgba(255,255,255,0.16)',
								borderRadius: 2
							})
				}
			}}
		>
			<Box
				component="span"
				sx={{
					position: 'absolute',
					inset: 0,
					background: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 42%, rgba(0,0,0,0.18) 100%)',
					zIndex: 0
				}}
			/>
			{initial ? (
				<Typography
					component="span"
					sx={{
						position: 'relative',
						zIndex: 1,
						fontSize: size * 0.42,
						fontWeight: 800,
						lineHeight: 1,
						letterSpacing: '-0.04em',
						textShadow: '0 2px 12px rgba(0,0,0,0.28)'
					}}
				>
					{initial}
				</Typography>
			) : (
				<Icon sx={{ position: 'relative', zIndex: 1, fontSize: size * 0.45, filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.28))' }} />
			)}
		</Box>
	);
}
