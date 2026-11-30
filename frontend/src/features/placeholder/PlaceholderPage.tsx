import { Box, Typography } from '@mui/material';

export function PlaceholderPage({ title, subtitle }: { title: string; subtitle?: string }) {
	return (
		<Box sx={{ py: 6 }}>
			<Typography variant="h4" sx={{ mb: 1 }}>{title}</Typography>
			<Typography color="text.secondary">{subtitle ?? 'This surface is being rebuilt.'}</Typography>
		</Box>
	);
}
