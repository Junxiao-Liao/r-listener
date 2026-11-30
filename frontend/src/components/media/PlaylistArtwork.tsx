import { GeneratedArtwork } from './GeneratedArtwork';
import { useArtworkSize } from './useArtworkSize';

export function PlaylistArtwork({ id, name, size, mobileSize }: { id: string; name: string; size: number; mobileSize?: number }) {
	const resolvedSize = useArtworkSize(size, mobileSize);
	return <GeneratedArtwork kind="playlist" seed={id || name} label={name} size={resolvedSize} />;
}
