import { GeneratedArtwork } from './GeneratedArtwork';
import { useArtworkSize } from './useArtworkSize';

export function ArtistAvatar({ id, name, size, mobileSize }: { id: string; name: string; size: number; mobileSize?: number }) {
	const resolvedSize = useArtworkSize(size, mobileSize);
	return <GeneratedArtwork kind="artist" seed={id || name} label={name} size={resolvedSize} shape="circle" />;
}
