import type { PropsWithChildren } from 'react';
import { CssBaseline, InitColorSchemeScript } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { theme } from './theme';
import { modeStorageManager } from './mode-storage';

export function AppThemeProvider({ children }: PropsWithChildren) {
	return (
		<>
			<InitColorSchemeScript defaultMode="system" modeStorageKey="r-listener-mui-mode" />
			<ThemeProvider
				theme={theme}
				defaultMode="system"
				modeStorageKey="r-listener-mui-mode"
				storageManager={modeStorageManager}
				disableTransitionOnChange
			>
				<CssBaseline enableColorScheme />
				{children}
			</ThemeProvider>
		</>
	);
}
