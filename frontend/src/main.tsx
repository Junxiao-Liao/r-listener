import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { AppThemeProvider } from './theme/AppThemeProvider';
import { queryClient, queryPersistence } from './queries/query-client';
import { router } from './router';
import './i18n';

const root = document.getElementById('root');
if (!root) throw new Error('Root element missing.');

createRoot(root).render(
	<StrictMode>
		<PersistQueryClientProvider client={queryClient} persistOptions={queryPersistence}>
			<AppThemeProvider>
				<RouterProvider router={router} />
			</AppThemeProvider>
		</PersistQueryClientProvider>
	</StrictMode>
);
