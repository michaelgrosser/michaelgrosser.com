import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const paths = ['src/content/writing/*.md', 'src/content/writing/*/index.md'];
if (import.meta.env.WRITING_FIXTURES === '1') {
  paths.push('tests/fixtures/writing/*.md', 'tests/fixtures/writing/*/index.md');
}

const writingLoader = glob({
  base: '.',
  pattern: paths,
  generateId: ({ entry }) => entry.split('/writing/')[1].replace(/(?:\/index)?\.md$/, ''),
});

export const collections = {
  writing: defineCollection({
    loader: {
      ...writingLoader,
      async load(context) {
        // Astro's glob loader leaves cached entries intact when there are no matches.
        context.store.clear();
        await writingLoader.load(context);
      },
    },
    schema: z.object({
      title: z.string().min(1),
      description: z.string().min(1).max(160),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      draft: z.boolean().default(false),
    }),
  }),
};
