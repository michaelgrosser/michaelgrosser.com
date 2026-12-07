/**
 * Sitemap, generated from the pages that actually exist so it cannot drift when a
 * route is added. A build-time endpoint rather than an integration: one dependency
 * fewer, and it emits /sitemap.xml instead of a sitemap index.
 */
import type { APIRoute } from 'astro';
import { site } from '../data/site';
import { essayPath, getPublishedEssays } from '../lib/writing';

const routes = Object.keys(import.meta.glob('./**/*.astro'))
  .map((file) => file.replace(/^\.\//, '').replace(/\.astro$/, ''))
  .filter((route) => !route.startsWith('_') && !route.includes('[') && route !== '404')
  .map((route) => route.replace(/(?:^|\/)index$/, ''))
  .filter((route) => route !== 'writing')
  .sort();

export const GET: APIRoute = async () => {
  const essays = await getPublishedEssays();
  const urls = [...routes, ...(essays.length ? ['/writing'] : [])].map(
    (route) => `  <url><loc>${new URL(route, site.url).href}</loc></url>`,
  );
  for (const essay of essays) {
    const date = (essay.data.updated ?? essay.data.date).toISOString().slice(0, 10);
    urls.push(
      `  <url><loc>${new URL(essayPath(essay), site.url).href}</loc><lastmod>${date}</lastmod></url>`,
    );
  }

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;

  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
