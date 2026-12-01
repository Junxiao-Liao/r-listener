import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import LibraryMusicRoundedIcon from '@mui/icons-material/LibraryMusicRounded';
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded';
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded';
import UploadRoundedIcon from '@mui/icons-material/UploadRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';

export const browseNavItems = [
	{ to: '/', labelKey: 'nav_home', icon: HomeRoundedIcon },
	{ to: '/search', labelKey: 'search_title', icon: SearchRoundedIcon },
	{ to: '/library', labelKey: 'nav_library', icon: LibraryMusicRoundedIcon },
	{ to: '/playlists', labelKey: 'nav_playlists', icon: QueueMusicRoundedIcon },
	{ to: '/artists', labelKey: 'nav_artists', icon: PeopleAltRoundedIcon }
] as const;

export const uploadNavItem = { to: '/upload', labelKey: 'nav_upload', icon: UploadRoundedIcon } as const;

export function activeNavPath(pathname: string, items: readonly { to: string }[]) {
	return items.find((item) => pathname === item.to || (item.to !== '/' && pathname.startsWith(`${item.to}/`)))?.to ?? false;
}
