import { z } from 'zod';

export class ApiClientError extends Error {
  public statusCode?: number;
  public source: string;
  public isTimeout: boolean;
  public url: string;
  public details?: unknown;

  constructor({
    message,
    statusCode,
    source,
    isTimeout = false,
    url,
    details,
  }: {
    message: string;
    statusCode?: number;
    source: string;
    isTimeout?: boolean;
    url: string;
    details?: unknown;
  }) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.source = source;
    this.isTimeout = isTimeout;
    this.url = sanitizeUrl(url);
    this.details = details;
  }
}

/**
 * Strips secret tokens and keys from URLs to prevent credential leakage in logs
 */
export function sanitizeUrl(rawUrl: string): string {
  try {
    const urlObj = new URL(rawUrl);
    const sensitiveKeys = ['key', 'api_key', 'apikey', 'secret', 'token', 'client_secret'];
    for (const key of sensitiveKeys) {
      if (urlObj.searchParams.has(key)) {
        urlObj.searchParams.set(key, '[REDACTED]');
      }
    }
    return urlObj.toString();
  } catch {
    return rawUrl.replace(/(key|secret|token|apikey|api_key)=([^&]+)/gi, '$1=[REDACTED]');
  }
}

export interface FetchWithRetryOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
  backoffMs?: number;
  source?: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchWithRetry<T>(
  url: string,
  options: FetchWithRetryOptions = {},
  schema?: z.ZodType<T>
): Promise<T> {
  const {
    timeoutMs = 8000,
    retries = 3,
    backoffMs = 500,
    source = 'external-api',
    ...fetchOptions
  } = options;

  let lastError: any = null;

  for (let attempt = 0; attempt < retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        const isRetryable =
          response.status === 429 ||
          (response.status >= 500 && response.status <= 504);

        if (isRetryable && attempt < retries - 1) {
          const jitter = Math.floor(Math.random() * 200);
          const delay = backoffMs * Math.pow(2, attempt) + jitter;
          await sleep(delay);
          continue;
        }

        throw new ApiClientError({
          message: `API request to ${source} failed with HTTP ${response.status}`,
          statusCode: response.status,
          source,
          url,
          details: errorText.slice(0, 500),
        });
      }

      const json = await response.json();

      if (schema) {
        const parsed = schema.safeParse(json);
        if (!parsed.success) {
          throw new ApiClientError({
            message: `Schema validation failed for response from ${source}`,
            source,
            url,
            details: parsed.error.issues,
          });
        }
        return parsed.data;
      }

      return json as T;
    } catch (err: any) {
      clearTimeout(timer);
      const isAbort = err.name === 'AbortError' || controller.signal.aborted;

      if (isAbort) {
        lastError = new ApiClientError({
          message: `API request to ${source} timed out after ${timeoutMs}ms`,
          source,
          isTimeout: true,
          url,
        });
      } else if (err instanceof ApiClientError) {
        lastError = err;
      } else {
        lastError = new ApiClientError({
          message: err.message || `Network error connecting to ${source}`,
          source,
          url,
          details: err,
        });
      }

      if (attempt < retries - 1) {
        const jitter = Math.floor(Math.random() * 200);
        const delay = backoffMs * Math.pow(2, attempt) + jitter;
        await sleep(delay);
      }
    }
  }

  throw lastError;
}

