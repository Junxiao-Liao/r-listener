import { useState } from 'react';
import {
	Alert,
	Box,
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Drawer,
	Divider,
	IconButton,
	List,
	ListItem,
	ListItemButton,
	ListItemText,
	Stack,
	Typography,
	useMediaQuery
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded';
import GraphicEqRoundedIcon from '@mui/icons-material/GraphicEqRounded';
import { useTranslation } from 'react-i18next';
import { usePlayerStore } from '../../stores/player/player-store';
import { usePlayerUiStore } from '../../stores/ui/player-ui';
import { CoverArt } from './CoverArt';
import { formatDuration } from './format';

export function QueuePanel() {
	const { t } = useTranslation();
	const theme = useTheme();
	const mobile = useMediaQuery(theme.breakpoints.down('md'));
	const open = usePlayerUiStore((state) => state.queueOpen);
	const setOpen = usePlayerUiStore((state) => state.setQueueOpen);
	const queue = usePlayerStore((state) => state.queue);
	const currentItemId = usePlayerStore((state) => state.currentItemId);
	const playItem = usePlayerStore((state) => state.playItem);
	const removeItem = usePlayerStore((state) => state.removeItem);
	const moveItem = usePlayerStore((state) => state.moveItem);
	const clearQueue = usePlayerStore((state) => state.clearQueue);
	const [dragId, setDragId] = useState<string | null>(null);
	const [overId, setOverId] = useState<string | null>(null);
	const [confirmClear, setConfirmClear] = useState(false);

	function drop(targetId: string) {
		if (!dragId || dragId === targetId) return;
		const from = queue.findIndex((item) => item.id === dragId);
		const target = queue.findIndex((item) => item.id === targetId);
		if (from < 0 || target < 0) return;
		moveItem(dragId, from < target ? target - 1 : target);
		setDragId(null);
		setOverId(null);
	}

	return (
		<>
			<Drawer
				anchor={mobile ? 'bottom' : 'right'}
				open={open}
				onClose={() => setOpen(false)}
				sx={{
					'& .MuiDrawer-paper': {
						width: mobile ? '100vw' : 420,
						height: mobile ? 'min(84dvh, 720px)' : '100dvh',
						maxWidth: '100vw',
						borderTopLeftRadius: mobile ? 20 : 0,
						borderTopRightRadius: mobile ? 20 : 0,
						borderLeft: mobile ? '0' : '1px solid var(--rl-hairline)',
						bgcolor: 'var(--rl-surface-nav)',
						backgroundImage: 'none',
						pt: mobile ? 0 : 'var(--rl-safe-top)',
						pb: 'var(--rl-safe-bottom)'
					}
				}}
			>
				<Box sx={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
					{mobile ? (
						<Box sx={{ display: 'grid', placeItems: 'center', pt: 1, pb: 0.5 }}>
							<Box sx={{ width: 42, height: 5, borderRadius: 999, bgcolor: 'action.selected' }} />
						</Box>
					) : null}
					<Stack direction="row" spacing={1} sx={{ alignItems: 'center', p: 2, pt: mobile ? 1 : 2, borderBottom: 1, borderColor: 'divider' }}>
						<Box sx={{ flex: 1 }}>
							<Typography variant="h6">{t('queue_title')}</Typography>
							<Typography variant="body2" color="text.secondary" className="rl-numeric">{queue.length} tracks</Typography>
						</Box>
						<Button color="error" disabled={queue.length === 0} onClick={() => setConfirmClear(true)}>
							{t('queue_clear')}
						</Button>
						<IconButton onClick={() => setOpen(false)} aria-label={t('player_back')}>
							<CloseRoundedIcon />
						</IconButton>
					</Stack>
					{queue.length === 0 ? (
						<Box sx={{ flex: 1, display: 'grid', placeItems: 'center', p: 4, textAlign: 'center' }}>
							<Box>
								<GraphicEqRoundedIcon color="disabled" sx={{ fontSize: 56, mb: 1 }} />
								<Typography color="text.secondary">{t('queue_empty')}</Typography>
							</Box>
						</Box>
					) : (
						<List sx={{ flex: 1, overflow: 'auto', p: 1 }}>
							{queue.map((item, index) => {
								const current = item.id === currentItemId;
								return (
									<Box key={item.id}>
										<ListItem
											disablePadding
											draggable
											onDragStart={(event) => {
												setDragId(item.id);
												event.dataTransfer.effectAllowed = 'move';
											}}
											onDragOver={(event) => {
												event.preventDefault();
												setOverId(item.id);
											}}
											onDragLeave={() => setOverId((value) => (value === item.id ? null : value))}
											onDrop={(event) => {
												event.preventDefault();
												drop(item.id);
											}}
											onDragEnd={() => {
												setDragId(null);
												setOverId(null);
											}}
											sx={{
												borderRadius: 3,
												bgcolor: dragId === item.id ? 'action.selected' : overId === item.id && dragId !== item.id ? 'action.hover' : undefined,
												boxShadow: overId === item.id && dragId !== item.id ? 'inset 0 2px 0 var(--rl-accent)' : 'none',
												opacity: dragId === item.id ? 0.58 : 1,
												transition: 'background-color 130ms ease, box-shadow 130ms ease, opacity 130ms ease'
											}}
											secondaryAction={
												<IconButton edge="end" onClick={() => removeItem(item.id)} aria-label={t('queue_remove')}>
													<DeleteOutlineRoundedIcon />
												</IconButton>
											}
										>
											<ListItemButton onClick={() => playItem(item.id)} selected={current} sx={{ py: { xs: 1, sm: 1.5 }, pr: { xs: 6, sm: 7 }, alignItems: 'center' }}>
												<DragIndicatorRoundedIcon color="disabled" sx={{ mr: 1, cursor: 'grab', opacity: { xs: 0.72, sm: 0 }, transition: 'opacity 130ms ease', '@media (hover: none)': { opacity: 0.72 }, '.MuiListItem-root:hover &, .MuiListItem-root:focus-within &': { opacity: 0.72 } }} aria-label={t('queue_reorder_handle')} />
												<CoverArt url={item.track.coverUrl} title={item.track.title} seed={item.track.id} size={44} />
												<ListItemText
													sx={{ ml: 1.5, minWidth: 0 }}
													primary={item.track.title}
													secondary={`${item.track.artists.map((artist) => artist.name).join(', ') || 'Unknown artist'} · ${formatDuration(item.track.durationMs)}`}
													slotProps={{ primary: { noWrap: true, sx: { fontWeight: current ? 700 : 400 } }, secondary: { noWrap: true } }}
												/>
												{current ? <GraphicEqRoundedIcon color="primary" sx={{ ml: 1 }} /> : null}
											</ListItemButton>
										</ListItem>
										{index < queue.length - 1 ? <Divider variant="inset" component="li" /> : null}
									</Box>
								);
							})}
						</List>
					)}
				</Box>
			</Drawer>
			<Dialog open={confirmClear} onClose={() => setConfirmClear(false)}>
				<DialogTitle>{t('queue_clear')}</DialogTitle>
				<DialogContent>
					<Alert severity="warning">{t('queue_clear_confirm')}</Alert>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setConfirmClear(false)}>{t('action_cancel')}</Button>
					<Button
						color="error"
						variant="contained"
						onClick={() => {
							clearQueue();
							setConfirmClear(false);
						}}
					>
						{t('queue_clear')}
					</Button>
				</DialogActions>
			</Dialog>
		</>
	);
}
