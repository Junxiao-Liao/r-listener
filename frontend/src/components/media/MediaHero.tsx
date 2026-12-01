import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { artworkPalette, type ArtworkKind } from './palette';

type MediaHeroProps = {
	artwork: ReactNode;
	title: string;
	subtitle?: ReactNode;
	description?: ReactNode;
	meta?: ReactNode;
	actions?: ReactNode;
	accentSeed?: string;
	accentKind?: ArtworkKind;
	mobileCentered?: boolean;
};

export function MediaHero({ artwork, title, subtitle, description, meta, actions, accentSeed, accentKind = 'track', mobileCentered = false }: MediaHeroProps) {
	const palette = artworkPalette(accentSeed ?? title, accentKind);

	return (
		<Box
			sx={(theme) => ({
				position: 'relative',
				overflow: 'hidden',
				borderRadius: { xs: '28px', md: '36px' },
				px: { xs: 2, sm: 3, md: 4 },
				py: { xs: 2.5, sm: 3, md: 4 },
				border: `1px solid ${alpha(theme.palette.divider, 0.7)}`,
				bgcolor: alpha(theme.palette.background.paper, theme.palette.mode === 'dark' ? 0.66 : 0.78),
				boxShadow: theme.palette.mode === 'dark'
					? '0 20px 56px rgba(0, 0, 0, 0.25)'
					: '0 18px 52px rgba(58, 48, 94, 0.09)',
				backdropFilter: 'blur(18px)',
				WebkitBackdropFilter: 'blur(18px)',
				'&::before': {
					content: '""',
					position: 'absolute',
					inset: 0,
					background: [
						`radial-gradient(circle at ${mobileCentered ? '50%' : '12%'} 0%, ${alpha(palette.glow, theme.palette.mode === 'dark' ? 0.28 : 0.22)} 0%, transparent 46%)`,
						`radial-gradient(circle at 96% 82%, ${alpha(palette.end, theme.palette.mode === 'dark' ? 0.2 : 0.13)} 0%, transparent 44%)`
					].join(', '),
					pointerEvents: 'none'
				}
			})}
		>
			<Box
				sx={{
					position: 'relative',
					zIndex: 1,
					display: 'grid',
					gridTemplateColumns: {
						xs: mobileCentered ? '1fr' : 'auto minmax(0, 1fr)',
						md: 'auto minmax(0, 1fr) auto'
					},
					gap: { xs: 2, md: 3 },
					alignItems: { xs: mobileCentered ? 'center' : 'center', md: 'end' },
					justifyItems: { xs: mobileCentered ? 'center' : 'stretch', md: 'stretch' },
					textAlign: { xs: mobileCentered ? 'center' : 'left', md: 'left' }
				}}
			>
				<Box sx={{ flexShrink: 0, filter: 'drop-shadow(0 18px 28px rgba(0, 0, 0, 0.20))' }}>{artwork}</Box>
				<Box sx={{ minWidth: 0 }}>
					<Typography variant="h4" sx={{ overflowWrap: 'anywhere', fontSize: { xs: mobileCentered ? '1.62rem' : '1.38rem', sm: '1.8rem', md: '2.125rem' }, lineHeight: 1.12 }}>{title}</Typography>
					{subtitle ? (
						<Typography variant="h6" color="text.secondary" sx={{ overflowWrap: 'anywhere', mt: 0.5 }}>
							{subtitle}
						</Typography>
					) : null}
					{description ? <Typography color="text.secondary" variant="body2" sx={{ overflowWrap: 'anywhere', mt: 0.5 }}>{description}</Typography> : null}
					{meta ? <Typography color="text.secondary" variant="body2" sx={{ mt: 0.75, fontWeight: 600 }}>{meta}</Typography> : null}
				</Box>
				{actions ? (
					<Box
						sx={{
							gridColumn: { xs: '1 / -1', md: 'auto' },
							display: 'flex',
							flexWrap: 'wrap',
							gap: 1,
							alignItems: 'center',
							justifyContent: { xs: mobileCentered ? 'center' : 'flex-start', md: 'flex-end' },
							'& .MuiButton-root': { flexShrink: 0 }
						}}
					>
						{actions}
					</Box>
				) : null}
			</Box>
		</Box>
	);
}
