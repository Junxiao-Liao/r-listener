import { createTheme } from '@mui/material/styles';
import { alphaCss } from './color-mix';

export const monoFontFamily = [
	'JetBrains Mono',
	'SFMono-Regular',
	'Menlo',
	'Consolas',
	'Liberation Mono',
	'monospace'
].join(',');

const sansFontFamily = [
	'Inter',
	'ui-sans-serif',
	'-apple-system',
	'BlinkMacSystemFont',
	'Segoe UI',
	'PingFang SC',
	'Hiragino Sans GB',
	'Noto Sans SC',
	'Microsoft YaHei',
	'Roboto',
	'sans-serif'
].join(',');

const focusRing = 'color-mix(in srgb, var(--rl-accent) 25%, transparent)';

export const theme = createTheme({
	cssVariables: {
		colorSchemeSelector: 'data-mui-color-scheme'
	},
	colorSchemes: {
		light: {
			palette: {
				primary: {
					main: '#4f46e5',
					dark: '#3730a3',
					light: '#818cf8',
					contrastText: '#ffffff'
				},
				secondary: {
					main: '#0f766e',
					dark: '#115e59',
					light: '#2dd4bf',
					contrastText: '#ffffff'
				},
				success: { main: '#16a34a' },
				warning: { main: '#d97706' },
				error: { main: '#dc2626' },
				background: {
					default: '#f7f7f9',
					paper: '#ffffff'
				},
				divider: 'rgba(9, 9, 11, 0.1)',
				text: {
					primary: '#18181b',
					secondary: '#52525b',
					disabled: '#a1a1aa'
				}
			}
		},
		dark: {
			palette: {
				primary: {
					main: '#6366f1',
					dark: '#4f46e5',
					light: '#818cf8',
					contrastText: '#ffffff'
				},
				secondary: {
					main: '#8b5cf6',
					dark: '#7c3aed',
					light: '#a78bfa',
					contrastText: '#ffffff'
				},
				success: { main: '#22c55e' },
				warning: { main: '#f59e0b' },
				error: { main: '#ef4444' },
				info: { main: '#38bdf8' },
				background: {
					default: '#09090b',
					paper: '#141418'
				},
				divider: 'rgba(255, 255, 255, 0.09)',
				text: {
					primary: '#f4f4f5',
					secondary: '#a1a1aa',
					disabled: '#52525b'
				},
				action: {
					hover: 'rgba(255, 255, 255, 0.055)',
					selected: 'rgba(99, 102, 241, 0.16)',
					focus: 'rgba(255, 255, 255, 0.25)',
					disabled: 'rgba(255, 255, 255, 0.24)',
					disabledBackground: 'rgba(255, 255, 255, 0.08)'
				}
			}
		}
	},
	shape: {
		borderRadius: 12
	},
	typography: {
		fontFamily: sansFontFamily,
		fontSize: 14,
		body1: { lineHeight: 1.55 },
		body2: { lineHeight: 1.5 },
		h4: { fontWeight: 760, fontSize: 'clamp(1.72rem, 4.8vw, 2.2rem)', lineHeight: 1.1, letterSpacing: '-0.04em' },
		h5: { fontWeight: 740, fontSize: 'clamp(1.32rem, 3.6vw, 1.56rem)', lineHeight: 1.18, letterSpacing: '-0.03em' },
		h6: { fontWeight: 720, fontSize: 'clamp(1.04rem, 2.5vw, 1.18rem)', lineHeight: 1.28, letterSpacing: '-0.018em' },
		button: { fontWeight: 700, letterSpacing: '-0.005em' }
	},
	components: {
		MuiCssBaseline: {
			styleOverrides: {
				':root': {
					'--rl-safe-top': 'env(safe-area-inset-top, 0px)',
					'--rl-safe-right': 'env(safe-area-inset-right, 0px)',
					'--rl-safe-bottom': 'env(safe-area-inset-bottom, 0px)',
					'--rl-safe-left': 'env(safe-area-inset-left, 0px)',
					'--rl-accent': '#6366f1',
					'--rl-accent-contrast': '#ffffff',
					'--rl-font-mono': monoFontFamily,
					'--rl-sidebar-width': '264px'
				},
				"[data-mui-color-scheme='dark']": {
					'--rl-surface-base': '#09090b',
					'--rl-surface-nav': '#0e0e11',
					'--rl-surface-elevated': '#141418',
					'--rl-hairline': 'rgba(255, 255, 255, 0.09)',
					'--rl-hairline-strong': 'rgba(255, 255, 255, 0.12)'
				},
				"[data-mui-color-scheme='light']": {
					'--rl-surface-base': '#f7f7f9',
					'--rl-surface-nav': '#ffffff',
					'--rl-surface-elevated': '#ffffff',
					'--rl-hairline': 'rgba(9, 9, 11, 0.09)',
					'--rl-hairline-strong': 'rgba(9, 9, 11, 0.14)'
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
					backgroundColor: 'var(--rl-accent)',
					color: '#ffffff'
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
				},
				'.rl-numeric': {
					fontFamily: 'var(--rl-font-mono)',
					fontVariantNumeric: 'tabular-nums',
					fontFeatureSettings: '"tnum" 1'
				}
			}
		},
		MuiButton: {
			defaultProps: { disableElevation: true },
			styleOverrides: {
				root: {
					borderRadius: 999,
					minHeight: 38,
					paddingInline: 17,
					textTransform: 'none',
					fontWeight: 700,
					transition: 'transform 140ms ease, background-color 140ms ease, border-color 140ms ease, color 140ms ease',
					'&:active': { transform: 'scale(0.98)' },
					'&.Mui-focusVisible': { boxShadow: `0 0 0 3px ${focusRing}` }
				},
				outlined: ({ theme: currentTheme }) => ({
					borderColor: alphaCss(currentTheme.vars.palette.divider, 1),
					'&:hover': { borderColor: alphaCss(currentTheme.vars.palette.text.secondary, 0.55) }
				})
			}
		},
		MuiIconButton: {
			styleOverrides: {
				root: {
					transition: 'transform 140ms ease, background-color 140ms ease, color 140ms ease',
					'&:active': { transform: 'scale(0.94)' },
					'&.Mui-focusVisible': { boxShadow: `0 0 0 3px ${focusRing}` }
				}
			}
		},
		MuiPaper: {
			styleOverrides: {
				root: {
					backgroundImage: 'none'
				}
			}
		},
		MuiCard: {
			styleOverrides: {
				root: ({ theme: currentTheme }) => ({
					borderRadius: 18,
					border: `1px solid ${alphaCss(currentTheme.vars.palette.divider, 0.9)}`,
					boxShadow: 'none'
				})
			}
		},
		MuiDialog: {
			styleOverrides: {
				paper: ({ theme: currentTheme }) => ({
					borderRadius: 20,
					border: `1px solid ${alphaCss(currentTheme.vars.palette.divider, 0.95)}`,
					backgroundImage: 'none',
					boxShadow: '0 24px 80px rgba(0, 0, 0, 0.32)',
					'&.MuiDialog-paperFullScreen': {
						borderRadius: 0,
						border: 0
					}
				})
			}
		},
		MuiPopover: {
			styleOverrides: {
				paper: ({ theme: currentTheme }) => ({
					border: `1px solid ${alphaCss(currentTheme.vars.palette.divider, 0.95)}`,
					boxShadow: '0 18px 54px rgba(0, 0, 0, 0.28)'
				})
			}
		},
		MuiOutlinedInput: {
			styleOverrides: {
				root: ({ theme: currentTheme }) => ({
					borderRadius: 12,
					backgroundColor: alphaCss(currentTheme.vars.palette.background.paper, 0.72),
					'& fieldset': { borderColor: alphaCss(currentTheme.vars.palette.divider, 1) },
					'&:hover fieldset': { borderColor: alphaCss(currentTheme.vars.palette.text.secondary, 0.5) },
					'&.Mui-focused fieldset': { borderColor: 'var(--rl-accent)', boxShadow: `0 0 0 3px ${focusRing}` }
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
					borderRadius: 10,
					transition: 'background-color 130ms ease, transform 130ms ease',
					'&:active': { transform: 'scale(0.995)' },
					'&.Mui-focusVisible': { boxShadow: `inset 0 0 0 2px ${focusRing}` }
				}
			}
		},
		MuiBottomNavigation: {
			styleOverrides: {
				root: ({ theme: currentTheme }) => ({
					backgroundColor: alphaCss(currentTheme.vars.palette.background.paper, 0.9),
					backdropFilter: 'blur(24px) saturate(1.2)',
					WebkitBackdropFilter: 'blur(24px) saturate(1.2)'
				})
			}
		},
		MuiBottomNavigationAction: {
			styleOverrides: {
				root: {
					minWidth: 0,
					paddingLeft: 2,
					paddingRight: 2,
					'&.Mui-selected': { color: 'var(--rl-accent)' },
					'& .MuiBottomNavigationAction-label': {
						maxWidth: '100%',
						overflow: 'hidden',
						textOverflow: 'ellipsis',
						whiteSpace: 'nowrap',
						fontSize: '0.68rem',
						fontWeight: 650,
						lineHeight: 1.2
					}
				}
			}
		},
		MuiTabs: {
			styleOverrides: {
				indicator: { borderRadius: 999, height: 3, backgroundColor: 'var(--rl-accent)' }
			}
		},
		MuiTab: {
			styleOverrides: {
				root: {
					textTransform: 'none',
					'&.Mui-selected': { color: 'var(--rl-accent)' }
				}
			}
		},
		MuiSlider: {
			styleOverrides: {
				root: {
					color: 'var(--rl-accent)',
					'& .MuiSlider-rail': { opacity: 0.22 },
					'& .MuiSlider-thumb': {
						transition: 'transform 130ms ease, box-shadow 130ms ease',
						'&:hover, &.Mui-focusVisible': { transform: 'scale(1.1)', boxShadow: `0 0 0 6px ${focusRing}` }
					}
				}
			}
		},
		MuiLinearProgress: {
			styleOverrides: {
				root: {
					backgroundColor: 'color-mix(in srgb, var(--rl-accent) 15%, transparent)',
					'& .MuiLinearProgress-bar': { backgroundColor: 'var(--rl-accent)' }
				}
			}
		},
		MuiAlert: {
			styleOverrides: {
				root: ({ theme: currentTheme }) => ({
					borderRadius: 14,
					border: `1px solid ${alphaCss(currentTheme.vars.palette.divider, 0.8)}`
				})
			}
		},
		MuiChip: {
			styleOverrides: {
				root: {
					fontFamily: 'var(--rl-font-mono)',
					fontVariantNumeric: 'tabular-nums'
				}
			}
		}
	}
});
