import { z } from 'zod';

export const homeQuerySchema = z.object({
	limit: z.coerce.number().int().min(1).max(20).default(8)
});

export type HomeQuery = z.infer<typeof homeQuerySchema>;
