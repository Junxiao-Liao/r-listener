import type { SvgIconProps } from '@mui/material/SvgIcon';
import SvgIcon from '@mui/material/SvgIcon';

export function BrandMark(props: SvgIconProps) {
	return (
		<SvgIcon viewBox="0 0 64 64" {...props}>
			<rect width="64" height="64" rx="18" fill="currentColor" opacity="0.14" />
			<path
				d="M20 47V17h14.5a11 11 0 0 1 0 22H20"
				fill="none"
				stroke="currentColor"
				strokeWidth="6"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path
				d="M30 35l13 12"
				fill="none"
				stroke="currentColor"
				strokeWidth="6"
				strokeLinecap="round"
			/>
		</SvgIcon>
	);
}
