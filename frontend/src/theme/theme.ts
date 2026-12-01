import { alpha, createTheme } from '@mui/material/styles';

export const theme = createTheme({
	cssVariables: {
		colorSchemeSelector: 'data-mui-color-scheme'
	},
	colorSchemes: {
		light: {
			palette: {
				primary: {
					main: '#6d5bd0',
					dark: '#5142ad',
					light: '#9a8cff',
					contrastText: '#ffffff'
				},
				secondary: {
					main: '#008f8c',
					dark: '#006d6b',
					light: '#50c7c3',
					contrastText: '#ffffff'
				},
				background: {
					default: '#f7f6fb',
					paper: '#ffffff'
				},
				text: {
					primary: '#191722',
					secondary: '#686474'
				}
			}
		},
		dark: {
			palette: {
				primary: {
					main: '#b7a8ff',
					dark: '#8f7be4',
					light: '#d5cbff',
					contrastText: '#171024'
				},
				secondary: {
					main: '#70d7d1',
					dark: '#3aa9a4',
					light: '#a6ece8',
					contrastText: '#062725'
				},
				background: {
					default: '#100e16',
					paper: '#191622'
				},
				text: {
					primary: '#f2effa',
					secondary: '#aaa4b8'
				}
			}
		}
	},
	shape: {
		borderRadius: 14
	},
	typography: {
		fontFamily: [
			'Inter',
			'ui-sans-serif',
			'-apple-system',
			'BlinkMacSystemFont',
			'Segoe UI',
			'Roboto',
			'sans-serif'
		].join(','),
		h4: { fontWeight: 800, fontSize: 'clamp(1.78rem, 5vw, 2.25rem)', lineHeight: 1.08, letterSpacing: '-0.045em' },
		h5: { fontWeight: 780, fontSize: 'clamp(1.34rem, 3.8vw, 1.58rem)', lineHeight: 1.16, letterSpacing: '-0.032em' },
		h6: { fontWeight: 730, fontSize: 'clamp(1.06rem, 2.8vw, 1.22rem)', lineHeight: 1.28, letterSpacing: '-0.02em' },
		button: { fontWeight: 720, letterSpacing: '-0.005em' }
	},
	components: {
		MuiCssBaseline: {
			styleOverrides: {
				':root': {
					'--rl-safe-top': 'env(safe-area-inset-top, 0px)',
					'--rl-safe-right': 'env(safe-area-inset-right, 0px)',
					'--rl-safe-bottom': 'env(safe-area-inset-bottom, 0px)',
					'--rl-safe-left': 'env(safe-area-inset-left, 0px)'
				},
				html: {
					minHeight: '100%',
					backgroundColor: 'var(--mui-palette-background-default)'
				},
				body: {
					minHeight: '100%',
					WebkitFontSmoothing: 'antialiased',
					textRendering: 'optimizeLegibility'
				},
				'#root': {
					minHeight: '100dvh'
				},
				'::selection': {
					backgroundColor: 'var(--mui-palette-primary-main)',
					color: 'var(--mui-palette-primary-contrastText)'
				},
				'::-webkit-scrollbar': {
					width: 10,
					height: 10
				},
				'::-webkit-scrollbar-thumb': {
					backgroundColor: 'var(--mui-palette-action-selected)',
					borderRadius: 999,
					border: '3px solid transparent',
					backgroundClip: 'content-box'
				}
			}
		},
		MuiButton: {
			defaultProps: { disableElevation: true },
			styleOverrides: {
				root: {
					borderRadius: 999,
					minHeight: 40,
					paddingInline: 18,
					textTransform: 'none',
					fontWeight: 720,
					transition: 'transform 160ms ease, background-color 160ms ease, border-color 160ms ease, color 160ms ease',
					'&:active': { transform: 'scale(0.98)' }
				}
			}
		},
		MuiIconButton: {
			styleOverrides: {
				root: {
					transition: 'transform 160ms ease, background-color 160ms ease, color 160ms ease',
					'&:active': { transform: 'scale(0.94)' }
				}
			}
		},
		MuiPaper: {
			styleOverrides: {
				root: { backgroundImage: 'none' }
			}
		},
		MuiCard: {
			styleOverrides: {
				root: ({ theme: currentTheme }) => ({
					borderRadius: 22,
					border: `1px solid ${alpha(currentTheme.palette.divider, 0.72)}`,
					boxShadow: currentTheme.palette.mode === 'dark'
						? '0 12px 34px rgba(0, 0, 0, 0.22)'
						: '0 8px 28px rgba(58, 48, 94, 0.075)'
				})
			}
		},
		MuiDialog: {
			styleOverrides: {
				paper: {
					borderRadius: 26,
					backgroundImage: 'none',
					'&.MuiDialog-paperFullScreen': {
						borderRadius: 0
					}
				}
			}
		},
		MuiDrawer: {
			styleOverrides: {
				paper: { borderTopLeftRadius: 24, borderBottomLeftRadius: 24 }
			}
		},
		MuiOutlinedInput: {
			styleOverrides: {
				root: ({ theme: currentTheme }) => ({
					borderRadius: 18,
					backgroundColor: alpha(currentTheme.palette.background.paper, currentTheme.palette.mode === 'dark' ? 0.48 : 0.78),
					'& fieldset': { borderColor: alpha(currentTheme.palette.divider, 0.82) },
					'&:hover fieldset': { borderColor: alpha(currentTheme.palette.primary.main, 0.5) }
				})
			}
		},
		MuiInputLabel: {
			styleOverrides: {
				root: { fontWeight: 600 }
			}
		},
		MuiListItemButton: {
			styleOverrides: {
				root: {
					borderRadius: 16,
					transition: 'background-color 140ms ease, transform 140ms ease',
					'&:active': { transform: 'scale(0.995)' }
				}
			}
		},
		MuiBottomNavigation: {
			styleOverrides: {
				root: ({ theme: currentTheme }) => ({
					backgroundColor: alpha(currentTheme.palette.background.paper, 0.86),
					backdropFilter: 'blur(24px) saturate(1.25)',
					WebkitBackdropFilter: 'blur(24px) saturate(1.25)'
				})
			}
		},
		MuiBottomNavigationAction: {
			styleOverrides: {
				root: {
					minWidth: 0,
					paddingLeft: 2,
					paddingRight: 2,
					'& .MuiBottomNavigationAction-label': {
						maxWidth: '100%',
						overflow: 'hidden',
						textOverflow: 'ellipsis',
						whiteSpace: 'nowrap',
						fontSize: '0.69rem',
						fontWeight: 650,
						lineHeight: 1.2
					}
				}
			}
		},
		MuiTabs: {
			styleOverrides: {
				indicator: { borderRadius: 999, height: 3 }
			}
		},
		MuiSlider: {
			styleOverrides: {
				root: {
					'& .MuiSlider-thumb': {
						transition: 'transform 140ms ease, box-shadow 140ms ease',
						'&:hover, &.Mui-focusVisible': { transform: 'scale(1.12)' }
					}
				}
			}
		},
		MuiAlert: {
			styleOverrides: {
				root: { borderRadius: 18 }
			}
		}
	}
});
