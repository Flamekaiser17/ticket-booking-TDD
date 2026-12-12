import type { CorsOptions } from 'cors';

const DEFAULT_FRONTEND_ORIGINS = ['http://localhost:5173'];

/**
 * Parses comma-separated FRONTEND_URL origins, normalizing trailing slashes.
 */
export function parseAllowedOrigins(rawOrigins?: string): string[] {
  if (!rawOrigins || rawOrigins.trim() === '') {
    return DEFAULT_FRONTEND_ORIGINS;
  }

  const origins = rawOrigins
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);

  return origins.length > 0 ? origins : DEFAULT_FRONTEND_ORIGINS;
}

/**
 * Builds CORS middleware options supporting single or comma-separated FRONTEND_URL origins.
 */
export function buildCorsOptions(rawOrigins = process.env.FRONTEND_URL): CorsOptions {
  const allowedOrigins = new Set(parseAllowedOrigins(rawOrigins));

  return {
    origin(requestOrigin, callback) {
      // Allow same-origin/non-browser tools (curl, health probes, Supertest) with no Origin header
      if (!requestOrigin) {
        callback(null, true);
        return;
      }

      const normalized = requestOrigin.replace(/\/+$/, '');
      if (allowedOrigins.has('*') || allowedOrigins.has(normalized)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${requestOrigin} is not allowed by CORS`));
    },
    credentials: true,
  };
}
