import { NextRequest } from 'next/server';
import { apiOk, apiError } from '@/lib/api/v1Response';
import { resolvePerson } from '@/lib/db/resolvers';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get('id')?.trim() || '';
    const rawType = (request.nextUrl.searchParams.get('type') || 'tmdb').trim().toLowerCase();
    const name = request.nextUrl.searchParams.get('name')?.trim();

    if (!id && !name) {
      return apiError('INVALID_INPUT', 'id or name query parameter is required', 400);
    }

    const source =
      rawType === 'music' || rawType === 'itunes'
        ? 'itunes'
        : rawType === 'author' || rawType === 'openlibrary'
        ? 'openlibrary'
        : 'tmdb';

    const person = await resolvePerson(id || name || '', { source, nameHint: name });
    if (!person) return apiError('NOT_FOUND', 'Person not found', 404);

    return apiOk({ person });
  } catch (err: any) {
    return apiError('INTERNAL_ERROR', err?.message || 'Failed to resolve person', 500);
  }
}

