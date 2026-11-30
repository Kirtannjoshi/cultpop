import { NextRequest } from 'next/server';
import { apiOk, apiError } from '@/lib/api/v1Response';
import { resolveMedia } from '@/lib/db/resolvers';
import { parseMediaKind, parseMediaSource } from '@/lib/db/validators';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const rawSource = request.nextUrl.searchParams.get('source');
    const id = request.nextUrl.searchParams.get('id')?.trim();
    const rawType = request.nextUrl.searchParams.get('type');

    if (!rawSource || !id) {
      return apiError('INVALID_INPUT', 'source and id query parameters are required', 400);
    }

    const source = parseMediaSource(rawSource);
    const mediaType = rawType ? parseMediaKind(rawType) || undefined : undefined;
    const media = await resolveMedia(source, id, { mediaType });

    if (!media) return apiError('NOT_FOUND', 'Media not found', 404);
    return apiOk({ media });
  } catch (err: any) {
    return apiError('INTERNAL_ERROR', err?.message || 'Failed to resolve media', 500);
  }
}

