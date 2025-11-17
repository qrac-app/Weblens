/**
 * Cloudflare integration utilities
 * Provides caching and edge optimization for Weblens
 */

const CLOUDFLARE_CACHE_API = '/api/cache';

/**
 * Cache scraped content in Cloudflare KV
 */
export async function cacheScrapedContent(
  url: string,
  content: string,
  ttl: number = 86400 // 24 hours default
): Promise<void> {
  try {
    const key = btoa(url).replace(/[^a-zA-Z0-9]/g, '');
    await fetch(CLOUDFLARE_CACHE_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, content, ttl }),
    });
  } catch (error) {
    console.error('Failed to cache content:', error);
  }
}

/**
 * Retrieve cached content from Cloudflare KV
 */
export async function getCachedContent(url: string): Promise<string | null> {
  try {
    const key = btoa(url).replace(/[^a-zA-Z0-9]/g, '');
    const response = await fetch(`${CLOUDFLARE_CACHE_API}/${key}`);
    
    if (!response.ok) return null;
    
    const data = await response.json() as { content?: string };
    return data.content || null;
  } catch (error) {
    console.error('Failed to get cached content:', error);
    return null;
  }
}

/**
 * Purge cached content from Cloudflare KV
 */
export async function purgeCachedContent(url: string): Promise<void> {
  try {
    const key = btoa(url).replace(/[^a-zA-Z0-9]/g, '');
    await fetch(`${CLOUDFLARE_CACHE_API}/${key}`, {
      method: 'DELETE',
    });
  } catch (error) {
    console.error('Failed to purge cache:', error);
  }
}

/**
 * Add Cloudflare cache headers to response
 */
export function addCacheHeaders(headers: Headers, maxAge: number = 3600): Headers {
  headers.set('Cache-Control', `public, max-age=${maxAge}, stale-while-revalidate=86400`);
  headers.set('CDN-Cache-Control', `public, max-age=${maxAge}`);
  headers.set('Cloudflare-CDN-Cache-Control', `public, max-age=${maxAge}`);
  return headers;
}

/**
 * Purge Cloudflare cache for a published page
 */
export async function purgePublishedPageCache(slug: string): Promise<void> {
  try {
    // This would use Cloudflare API to purge cache
    // For now, we'll use a simple cache bust
    const url = `/publish/${slug}?bust=${Date.now()}`;
    await fetch(url, { method: 'HEAD' });
  } catch (error) {
    console.error('Failed to purge published page cache:', error);
  }
}
