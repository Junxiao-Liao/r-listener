import { Box } from '@mui/material';
import { GeneratedArtwork } from '../media/GeneratedArtwork';
import { useArtworkSize } from '../media/useArtworkSize';

type CoverArtProps = {
	url: string | null;
	title: string;
	seed?: string;
	size?: number;
	mobileSize?: number;
};

export function CoverArt({ url, title, seed, size = 56, mobileSize }: CoverArtProps) {
	const resolvedSize = useArtworkSize(size, mobileSize);
	if (url) {
		return (
			<Box
				component="img"
				src={url}
				alt={title}
				loading="lazy"
				decoding="async"
				sx={{ width: resolvedSize, height: resolvedSize, borderRadius: resolvedSize > 100 ? '24px' : '10px', objectFit: 'cover', display: 'block', flexShrink: 0 }}
			/>
		);
	}
	return <GeneratedArtwork kind="track" seed={seed ?? title} label={title} size={resolvedSize} />;
}
