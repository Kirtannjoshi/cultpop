import { z } from 'zod';

export const NormalizedMediaItemSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  title: z.string().min(1),
  creators: z.array(z.string()).default([]),
  cover: z.string().default(''),
  releaseDate: z.string().default(''),
  rank: z.number().nullable().optional(),
  chart: z.string().default('trending'),
  region: z.string().default('global'),
  fetchedAt: z.coerce.date().default(() => new Date()),
  extra: z.record(z.string(), z.any()).optional().default({}),
});

export type NormalizedMediaItem = z.infer<typeof NormalizedMediaItemSchema>;

export type MediaType = 'music' | 'games' | 'books';

