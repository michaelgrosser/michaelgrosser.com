import type { APIRoute } from 'astro';
import { site } from '../../data/site';
import { essayPath, getPublishedEssays } from '../../lib/writing';

const escapeXml = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const encodeHtmlTextForXml = (value: string) => escapeXml(escapeXml(value));

export const GET: APIRoute = async () => {
  const items = (await getPublishedEssays()).map((essay) => {
    const { data } = essay;
    const url = escapeXml(new URL(essayPath(essay), site.url).href);
    return `    <item>
      <title>${encodeHtmlTextForXml(data.title)}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${data.date.toUTCString()}</pubDate>
      <description>${encodeHtmlTextForXml(data.description)}</description>
    </item>`;
  });

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Writing — ${site.name}</title>
    <link>${site.url}/writing</link>
    <description>Essays by ${site.name}.</description>
    <atom:link href="${site.url}/writing/rss.xml" rel="self" type="application/rss+xml" />
${items.join('\n')}
  </channel>
</rss>
`,
    { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } },
  );
};
