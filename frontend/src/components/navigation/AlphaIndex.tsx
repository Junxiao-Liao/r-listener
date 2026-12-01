import { Box, ButtonBase } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { alphabet, scrollToAlphaAnchor } from './alpha-index';

export function AlphaIndex({
	scope,
	letters,
	onSelect
}: {
	scope: string;
	letters: ReadonlySet<string>;
	onSelect?: ((letter: string) => void) | undefined;
}) {
	const { t } = useTranslation();
	if (letters.size < 2) return null;
	const orderedLetters = letters.has('#') ? [...alphabet, '#'] : alphabet;

	function select(letter: string) {
		if (onSelect) onSelect(letter);
		else scrollToAlphaAnchor(scope, letter);
	}

	return (
		<Box
			component="nav"
			aria-label={t('alpha_index_label')}
			sx={{
				position: 'fixed',
				right: 'calc(5px + var(--rl-safe-right))',
				top: '50%',
				transform: 'translateY(-50%)',
				zIndex: 24,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				py: 0.45,
				px: 0.25,
				borderRadius: 999,
				border: '1px solid var(--rl-hairline)',
				bgcolor: 'color-mix(in srgb, var(--rl-surface-elevated) 78%, transparent)',
				backdropFilter: 'blur(18px)',
				WebkitBackdropFilter: 'blur(18px)'
			}}
		>
			{orderedLetters.map((letter) => {
				const enabled = letters.has(letter);
				return (
					<ButtonBase
						key={letter}
						disabled={!enabled}
						onClick={() => select(letter)}
						className="rl-numeric"
						sx={{
							width: 22,
							height: 15,
							borderRadius: 999,
							fontSize: '0.61rem',
							fontWeight: 800,
							lineHeight: 1,
							color: enabled ? 'text.secondary' : 'text.disabled',
							opacity: enabled ? 0.9 : 0.24,
							transition: 'color 120ms ease, background-color 120ms ease, transform 120ms ease',
							'&:hover': enabled ? { color: 'var(--rl-accent)', bgcolor: 'action.hover' } : undefined,
							'&:active': enabled ? { transform: 'scale(1.14)' } : undefined
						}}
					>
						{letter}
					</ButtonBase>
				);
			})}
		</Box>
	);
}
