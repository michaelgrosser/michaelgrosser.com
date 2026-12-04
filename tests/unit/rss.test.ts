import type { APIContext } from 'astro';
import { expect, it, vi } from 'vitest';
import { GET } from '../../src/pages/writing/rss.xml';

vi.mock('../../src/lib/writing', () => ({
  essayPath: () => '/writing/placeholder',
  getPublishedEssays: async () => [
    {
      data: {
        title: 'Lists: List<T> & arrays',
        description: 'Compare List<T> & Array<T>.',
        date: new Date('2026-09-14'),
      },
    },
  ],
}));

it('preserves angle brackets and ampersands when RSS item text is rendered as HTML', async () => {
  const response = await GET({} as APIContext);
  const xml = await response.text();

  expect(xml).toContain('<title>Lists: List&amp;lt;T&amp;gt; &amp;amp; arrays</title>');
  expect(xml).toContain(
    '<description>Compare List&amp;lt;T&amp;gt; &amp;amp; Array&amp;lt;T&amp;gt;.</description>',
  );
});
