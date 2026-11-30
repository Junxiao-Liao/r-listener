import { create } from 'zustand';

export type PlayerUiStore = {
	fullPlayerOpen: boolean;
	queueOpen: boolean;
	setFullPlayerOpen(open: boolean): void;
	setQueueOpen(open: boolean): void;
};

export const usePlayerUiStore = create<PlayerUiStore>()((set) => ({
	fullPlayerOpen: false,
	queueOpen: false,
	setFullPlayerOpen: (fullPlayerOpen) => set({ fullPlayerOpen }),
	setQueueOpen: (queueOpen) => set({ queueOpen })
}));
