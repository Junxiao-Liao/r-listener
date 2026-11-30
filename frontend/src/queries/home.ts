import { useQuery } from '@tanstack/react-query';
import { api, parseApiResponse, type HomeDto } from '../api/client';

export function useHomeQuery(limit = 8) {
	return useQuery({
		queryKey: ['home', limit] as const,
		queryFn: () => api.home.$get({ query: { limit: String(limit) } }).then((response) => parseApiResponse<HomeDto>(response))
	});
}
