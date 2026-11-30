import { Box, Card, Skeleton, Stack } from '@mui/material';

export function TrackListSkeleton({ rows = 8 }: { rows?: number }) {
	return (
		<Stack spacing={1}>
			{Array.from({ length: rows }, (_, index) => (
				<Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1 }}>
					<Skeleton variant="rounded" width={48} height={48} />
					<Box sx={{ flex: 1 }}>
						<Skeleton width="42%" />
						<Skeleton width="24%" />
					</Box>
					<Skeleton width={44} />
				</Box>
			))}
		</Stack>
	);
}

export function CardRailSkeleton({ cards = 5 }: { cards?: number }) {
	return (
		<Box sx={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 180, gap: 2, overflow: 'hidden' }}>
			{Array.from({ length: cards }, (_, index) => (
				<Card key={index} sx={{ p: 1.5 }}>
					<Skeleton variant="rounded" height={150} />
					<Skeleton sx={{ mt: 1 }} />
					<Skeleton width="60%" />
				</Card>
			))}
		</Box>
	);
}
