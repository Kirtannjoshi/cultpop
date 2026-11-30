import { NextResponse } from 'next/server';

export function apiOk<T>(data: T, status = 200) {
  return NextResponse.json(
    {
      ok: true,
      data,
      meta: {
        version: 'v1',
        timestamp: new Date().toISOString(),
      },
    },
    { status }
  );
}

export function apiError(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
      meta: {
        version: 'v1',
        timestamp: new Date().toISOString(),
      },
    },
    { status }
  );
}

