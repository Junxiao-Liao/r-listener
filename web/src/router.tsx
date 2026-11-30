import { createBrowserRouter } from 'react-router';
import { AppShell } from './layout/AppShell';
import { RequireAuth } from './layout/RequireAuth';
import { PlaceholderPage } from './features/placeholder/PlaceholderPage';
import { DesignGallery } from './features/design/DesignGallery';

function page(title: string) {
	return <PlaceholderPage title={title} />;
}

export const router = createBrowserRouter([
	{
		path: '/signin',
		element: page('Sign in')
	},
	{
		path: '/design',
		element: <DesignGallery />
	},
	{
		path: '/',
		element: (
			<RequireAuth>
				<AppShell />
			</RequireAuth>
		),
		children: [
			{ index: true, element: page('Home') },
			{ path: 'library', element: page('Library') },
			{ path: 'library/:trackId', element: page('Track') },
			{ path: 'artists', element: page('Artists') },
			{ path: 'artists/:artistId', element: page('Artist') },
			{ path: 'playlists', element: page('Playlists') },
			{ path: 'playlists/:playlistId', element: page('Playlist') },
			{ path: 'search', element: page('Search') },
			{ path: 'upload', element: page('Upload') },
			{ path: 'settings', element: page('Settings') },
			{ path: 'tenants', element: page('Workspaces') },
			{ path: 'admin', element: page('Admin') },
			{ path: '*', element: page('Not found') }
		]
	}
]);
