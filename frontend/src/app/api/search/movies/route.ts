import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = process.env.INTERNAL_API_URL || 'http://localhost:5000';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';

    if (!q.trim()) {
      return NextResponse.json({ results: [] });
    }

    const res = await fetch(`${API_BASE_URL}/api/search?q=${encodeURIComponent(q)}`, {
      headers: {
        Accept: 'application/json'
      }
    });

    if (!res.ok) {
      return NextResponse.json({ results: [] }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json({ results: data.results || [] });
  } catch (error: any) {
    console.error('Movies search proxy error:', error);
    return NextResponse.json({ results: [] }, { status: 500 });
  }
}
