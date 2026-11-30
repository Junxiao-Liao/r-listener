import { Alert, Box, Button, Card, Chip, Container, Divider, IconButton, Slider, Stack, Switch, TextField, Typography } from '@mui/material';
import { BrandMark } from '../../brand/BrandMark';
import { CardRailSkeleton, TrackListSkeleton } from '../../components/skeletons';

export function DesignGallery() {
	return (
		<Container maxWidth="lg" sx={{ py: 5 }}>
			<Stack spacing={5}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
					<BrandMark color="primary" sx={{ fontSize: 56 }} />
					<Box>
						<Typography variant="h4">R Listener design system</Typography>
						<Typography color="text.secondary">Material components, states, motion, and density.</Typography>
					</Box>
				</Box>
				<Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
					<Button variant="contained">Primary</Button>
					<Button variant="outlined">Outlined</Button>
					<Button variant="text">Text</Button>
					<Chip label="Ready" color="primary" />
					<Chip label="Pending" variant="outlined" />
					<Switch defaultChecked />
				</Stack>
				<Card sx={{ p: 3 }}>
					<Stack spacing={3}>
						<Typography variant="h6">Inputs and feedback</Typography>
						<TextField label="Search music" fullWidth />
						<Slider defaultValue={64} aria-label="Volume" />
						<Alert severity="info">Playback resumes where you left off.</Alert>
					</Stack>
				</Card>
				<Box>
					<Typography variant="h6" sx={{ mb: 2 }}>Track loading state</Typography>
					<TrackListSkeleton rows={4} />
				</Box>
				<Box>
					<Typography variant="h6" sx={{ mb: 2 }}>Rail loading state</Typography>
					<CardRailSkeleton cards={4} />
				</Box>
				<Divider />
				<IconButton color="primary" aria-label="Brand"><BrandMark /></IconButton>
			</Stack>
		</Container>
	);
}
