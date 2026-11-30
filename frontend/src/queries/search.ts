import { useQuery } from '@tanstack/react-query';
import { api, parseApiResponse, type SearchResultsDto } from '../api/client';

export function useSearchQuery(q: string, limit = 8) {
	return useQuery({
		queryKey: ['search', q, limit] as const,
		queryFn: () =>
			api.search
				.$get({ query: { q, limit: String(limit) } })
				.then((response) => parseApiResponse<SearchResultsDto>(response)),
		enabled: q.trim().length > 0
	});
}
