import { NextRequest, NextResponse } from 'next/server';
import { resolvePerson } from '@/lib/db/resolvers';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get('id')?.trim() || '';
    const rawType = (request.nextUrl.searchParams.get('type') || 'tmdb').trim().toLowerCase();
    const name = request.nextUrl.searchParams.get('name')?.trim();

    if (!id && !name) {
      return NextResponse.json({ error: 'id or name query param is required' }, { status: 400 });
    }

    const source =
      rawType === 'music' || rawType === 'itunes'
        ? 'itunes'
        : rawType === 'author' || rawType === 'openlibrary'
        ? 'openlibrary'
        : 'tmdb';

    const person = await resolvePerson(id || name || '', { source, nameHint: name });
    if (!person) {
      return NextResponse.json({ error: 'Person not found' }, { status: 404 });
    }

    return NextResponse.json({ person });
  } catch (error: any) {
    console.error('[GET /api/person/unified]', error?.message);
    return NextResponse.json({ error: 'Failed to resolve unified person' }, { status: 500 });
  }
}
