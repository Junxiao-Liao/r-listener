import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { usePlayerUiStore } from '../stores/ui/player-ui';

const edgeWidthPx = 20;
const commitDistancePx = 12;
const finishDistancePx = 72;
const finishVelocityPxPerMs = 0.45;

type SwipeGesture = {
	identifier: number;
	startX: number;
	startY: number;
	startedAt: number;
	horizontal: boolean;
};

function fallbackPath(pathname: string) {
	if (/^\/library\/[^/]+$/.test(pathname)) return '/library';
	if (/^\/artists\/[^/]+$/.test(pathname)) return '/artists';
	if (/^\/playlists\/[^/]+$/.test(pathname)) return '/playlists';
	if (pathname === '/settings/change-password') return '/settings';
	if (pathname === '/upload') return '/library';
	if (pathname === '/settings' || pathname === '/tenants' || pathname === '/admin') return '/';
	return null;
}

function touchByIdentifier(touches: TouchList, identifier: number) {
	return Array.from(touches).find((touch) => touch.identifier === identifier) ?? null;
}

function interactiveTextControl(target: EventTarget | null) {
	return target instanceof Element && Boolean(target.closest('input, textarea, select, [role="slider"], [contenteditable="true"]'));
}

export function useEdgeSwipeBack() {
	const location = useLocation();
	const navigate = useNavigate();

	useEffect(() => {
		let gesture: SwipeGesture | null = null;

		const closePlaybackOverlay = () => {
			const playerUi = usePlayerUiStore.getState();
			if (playerUi.queueOpen) {
				playerUi.setQueueOpen(false);
				return true;
			}
			if (playerUi.fullPlayerOpen) {
				playerUi.setFullPlayerOpen(false);
				return true;
			}
			return false;
		};

		const navigateBack = () => {
			if (closePlaybackOverlay()) return;
			if (location.key !== 'default') {
				navigate(-1);
				return;
			}
			const fallback = fallbackPath(location.pathname);
			if (fallback) navigate(fallback, { replace: true });
		};

		const canNavigateBack = () => {
			const playerUi = usePlayerUiStore.getState();
			return playerUi.queueOpen || playerUi.fullPlayerOpen || location.key !== 'default' || Boolean(fallbackPath(location.pathname));
		};

		const start = (event: TouchEvent) => {
			if (event.touches.length !== 1) {
				gesture = null;
				return;
			}
			if (interactiveTextControl(event.target) || !canNavigateBack()) return;
			const touch = event.touches[0];
			if (!touch || touch.clientX > edgeWidthPx) return;
			gesture = {
				identifier: touch.identifier,
				startX: touch.clientX,
				startY: touch.clientY,
				startedAt: event.timeStamp,
				horizontal: false
			};
			event.preventDefault();
		};

		const move = (event: TouchEvent) => {
			if (!gesture) return;
			const touch = touchByIdentifier(event.touches, gesture.identifier);
			if (!touch) {
				gesture = null;
				return;
			}
			const dx = touch.clientX - gesture.startX;
			const dy = touch.clientY - gesture.startY;
			if (!gesture.horizontal) {
				if (dx > commitDistancePx && dx > Math.abs(dy) * 1.2) gesture.horizontal = true;
				else if (Math.abs(dy) > commitDistancePx && Math.abs(dy) > dx) {
					gesture = null;
					return;
				}
			}
			event.preventDefault();
		};

		const end = (event: TouchEvent) => {
			if (!gesture) return;
			const touch = touchByIdentifier(event.changedTouches, gesture.identifier);
			if (!touch) {
				gesture = null;
				return;
			}
			const dx = touch.clientX - gesture.startX;
			const elapsedMs = Math.max(event.timeStamp - gesture.startedAt, 1);
			const velocity = dx / elapsedMs;
			const completed = gesture.horizontal && (dx >= finishDistancePx || (dx >= finishDistancePx * 0.55 && velocity >= finishVelocityPxPerMs));
			gesture = null;
			if (completed) navigateBack();
		};

		const cancel = () => {
			gesture = null;
		};

		document.addEventListener('touchstart', start, { passive: false, capture: true });
		document.addEventListener('touchmove', move, { passive: false, capture: true });
		document.addEventListener('touchend', end, { capture: true });
		document.addEventListener('touchcancel', cancel, { capture: true });
		return () => {
			document.removeEventListener('touchstart', start, { capture: true });
			document.removeEventListener('touchmove', move, { capture: true });
			document.removeEventListener('touchend', end, { capture: true });
			document.removeEventListener('touchcancel', cancel, { capture: true });
		};
	}, [location.key, location.pathname, navigate]);
}
