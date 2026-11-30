import { useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';

export function useArtworkSize(size: number, mobileSize?: number) {
	const theme = useTheme();
	const mobile = useMediaQuery(theme.breakpoints.down('md'));
	return mobile ? mobileSize ?? size : size;
}
