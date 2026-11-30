import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
	cssVariables: {
		colorSchemeSelector: 'data-mui-color-scheme'
	},
	colorSchemes: {
		light: true,
		dark: true
	},
	shape: {
		borderRadius: 12
	},
	typography: {
		fontFamily: [
			'Inter',
			'Roboto',
			'-apple-system',
			'BlinkMacSystemFont',
			'Segoe UI',
			'sans-serif'
		].join(','),
		h4: { fontWeight: 700 },
		h5: { fontWeight: 700 },
		h6: { fontWeight: 650 }
	},
	components: {
		MuiButton: {
			defaultProps: { disableElevation: true },
			styleOverrides: {
				root: { borderRadius: 999, textTransform: 'none', fontWeight: 650 }
			}
		},
		MuiCard: {
			styleOverrides: {
				root: { borderRadius: 20 }
			}
		},
		MuiDialog: {
			styleOverrides: {
				paper: { borderRadius: 24 }
			}
		},
		MuiDrawer: {
			styleOverrides: {
				paper: { borderTopLeftRadius: 24, borderBottomLeftRadius: 24 }
			}
		},
		MuiListItemButton: {
			styleOverrides: {
				root: { borderRadius: 999 }
			}
		}
	}
});
