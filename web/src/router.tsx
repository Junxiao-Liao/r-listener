import { createBrowserRouter } from 'react-router';
import { AppShell } from './layout/AppShell';
import { RequireAuth } from './layout/RequireAuth';
import { PlaceholderPage } from './features/placeholder/PlaceholderPage';
import { DesignGallery } from './features/design/DesignGallery';
import { SigninPage } from './features/auth/SigninPage';
import { ChangePasswordPage } from './features/auth/ChangePasswordPage';
import { LibraryPage } from './features/library/LibraryPage';
import { HomePage } from './features/home/HomePage';
import { SearchPage } from './features/search/SearchPage';
import { ArtistsPage } from './features/artists/ArtistsPage';
import { ArtistDetailPage } from './features/artists/ArtistDetailPage';
import { PlaylistsPage } from './features/playlists/PlaylistsPage';
import { PlaylistDetailPage } from './features/playlists/PlaylistDetailPage';
import { UploadPage } from './features/upload/UploadPage';
import { TrackDetailPage } from './features/tracks/TrackDetailPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { TenantsPage } from './features/tenants/TenantsPage';
import { AdminPage } from './features/admin/AdminPage';

function page(title: string) {
	return <PlaceholderPage title={title} />;
}

export const router = createBrowserRouter([
	{
		path: '/signin',
		element: <SigninPage />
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
			{ index: true, element: <HomePage /> },
			{ path: 'library', element: <LibraryPage /> },
			{ path: 'library/:trackId', element: <TrackDetailPage /> },
			{ path: 'artists', element: <ArtistsPage /> },
			{ path: 'artists/:artistId', element: <ArtistDetailPage /> },
			{ path: 'playlists', element: <PlaylistsPage /> },
			{ path: 'playlists/:playlistId', element: <PlaylistDetailPage /> },
			{ path: 'search', element: <SearchPage /> },
			{ path: 'upload', element: <UploadPage /> },
			{ path: 'settings', element: <SettingsPage /> },
			{ path: 'settings/change-password', element: <ChangePasswordPage /> },
			{ path: 'tenants', element: <TenantsPage /> },
			{ path: 'admin', element: <AdminPage /> },
			{ path: '*', element: page('Not found') }
		]
	}
]);
