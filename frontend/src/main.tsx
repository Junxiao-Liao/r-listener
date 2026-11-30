import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppThemeProvider } from './theme/AppThemeProvider';
import { router } from './router';
import './i18n';

const root = document.getElementById('root');
if (!root) throw new Error('Root element missing.');

const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 30_000,
			refetchOnWindowFocus: false
		}
	}
});

createRoot(root).render(
	<StrictMode>
		<QueryClientProvider client={queryClient}>
			<AppThemeProvider>
				<RouterProvider router={router} />
			</AppThemeProvider>
		</QueryClientProvider>
	</StrictMode>
);
