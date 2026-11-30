import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppThemeProvider } from './theme/AppThemeProvider';
import './i18n';
import { DesignGallery } from './features/design/DesignGallery';

const root = document.getElementById('root');
if (!root) throw new Error('Root element missing.');

createRoot(root).render(
	<StrictMode>
		<AppThemeProvider>
			<DesignGallery />
		</AppThemeProvider>
	</StrictMode>
);
