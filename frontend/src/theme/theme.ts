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
		h4: { fontWeight: 700, fontSize: 'clamp(1.72rem, 4.8vw, 2.125rem)', lineHeight: 1.18 },
		h5: { fontWeight: 700, fontSize: 'clamp(1.32rem, 3.7vw, 1.5rem)', lineHeight: 1.24 },
		h6: { fontWeight: 650, fontSize: 'clamp(1.08rem, 3vw, 1.25rem)', lineHeight: 1.32 }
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
		},
		MuiBottomNavigationAction: {
			styleOverrides: {
				root: {
					minWidth: 0,
					paddingLeft: 4,
					paddingRight: 4,
					'& .MuiBottomNavigationAction-label': {
						maxWidth: '100%',
						overflow: 'hidden',
						textOverflow: 'ellipsis',
						whiteSpace: 'nowrap',
						fontSize: '0.69rem',
						lineHeight: 1.2
					}
				}
			}
		}
	}
});
