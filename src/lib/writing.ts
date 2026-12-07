import { getCollection, type CollectionEntry } from 'astro:content';

export type Essay = CollectionEntry<'writing'>;

const byNewest = (a: Essay, b: Essay) =>
  b.data.date.getTime() - a.data.date.getTime() || a.data.title.localeCompare(b.data.title, 'en');

export async function getPublishedEssays() {
  return (await getCollection('writing', ({ data }) => !data.draft)).sort(byNewest);
}

export async function getEssayPages() {
  return import.meta.env.DEV
    ? (await getCollection('writing')).sort(byNewest)
    : await getPublishedEssays();
}

export const essayPath = (essay: Essay) => `/writing/${encodeURIComponent(essay.id)}`;

export function readingTime(essay: Essay) {
  const frontmatter = essay.rendered?.metadata?.frontmatter;
  if (!frontmatter || typeof frontmatter !== 'object' || !('writingWordCount' in frontmatter))
    return 0;
  const words = frontmatter.writingWordCount;
  return typeof words === 'number' ? Math.ceil(words / 230) : 0;
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export const formatEssayDate = (date: Date) => dateFormat.format(date);
export const essayYear = (essay: Essay) => essay.data.date.getUTCFullYear();
