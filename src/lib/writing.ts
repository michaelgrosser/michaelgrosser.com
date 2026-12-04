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
  return Math.ceil(
    (essay.body?.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0) / 230,
  );
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export const formatEssayDate = (date: Date) => dateFormat.format(date);
export const essayYear = (essay: Essay) => essay.data.date.getUTCFullYear();
