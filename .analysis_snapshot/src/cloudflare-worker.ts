/**
 * Cloudflare Worker for Weblens
 * Provides edge caching for published pages and scraped content
 */

/// <reference types="@cloudflare/workers-types" />

export interface Env {
  CACHE: KVNamespace;
  CONVEX_URL: string;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Cache published pages at the edge
    if (url.pathname.startsWith('/publish/')) {
      return handlePublishedPage(request, env, ctx);
    }

    // Cache scraped content
    if (url.pathname.startsWith('/api/cache/')) {
      return handleCacheAPI(request, env, ctx);
    }

    // Pass through all other requests
    return fetch(request);
  },
};

/**
 * Handle published pages with edge caching
 * Cache for 1 hour, stale-while-revalidate for 24 hours
 */
async function handlePublishedPage(
  request: Request,
  env: Env,
  ctx: ExecutionContext
): Promise<Response> {
  const url = new URL(request.url);
  const slug = url.pathname.split('/publish/')[1];
  const cacheKey = `published:${slug}`;

  // Check KV cache first
  const cached = await env.CACHE.get(cacheKey, { type: 'text' });
  if (cached) {
    return new Response(cached, {
      headers: {
        'Content-Type': 'text/html',
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
        'X-Cache': 'HIT',
        'X-Cache-Source': 'Cloudflare KV',
      },
    });
  }

  // Fetch from origin
  const response = await fetch(request);
  const html = await response.text();

  // Cache in KV for 1 hour
  ctx.waitUntil(
    env.CACHE.put(cacheKey, html, {
      expirationTtl: 3600,
    })
  );

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'X-Cache': 'MISS',
      'X-Cache-Source': 'Origin',
    },
  });
}

/**
 * Handle cache API for scraped content
 * Stores scraped pages in KV for faster retrieval
 */
async function handleCacheAPI(
  request: Request,
  env: Env,
  _ctx: ExecutionContext
): Promise<Response> {
  const url = new URL(request.url);

  // GET /api/cache/:key - Retrieve cached content
  if (request.method === 'GET') {
    const key = url.pathname.split('/api/cache/')[1];
    const cached = await env.CACHE.get(`scrape:${key}`);

    if (cached) {
      return new Response(cached, {
        headers: {
          'Content-Type': 'application/json',
          'X-Cache': 'HIT',
        },
      });
    }

    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // POST /api/cache - Store scraped content
  if (request.method === 'POST') {
    const { key, content, ttl = 86400 } = await request.json<{
      key: string;
      content: string;
      ttl?: number;
    }>();

    await env.CACHE.put(`scrape:${key}`, content, {
      expirationTtl: ttl,
    });

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // DELETE /api/cache/:key - Purge cached content
  if (request.method === 'DELETE') {
    const key = url.pathname.split('/api/cache/')[1];
    await env.CACHE.delete(`scrape:${key}`);

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response('Method not allowed', { status: 405 });
}
