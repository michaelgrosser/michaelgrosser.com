import { expect, it } from 'vitest';
import { countWords } from '../../src/lib/markdown/writing.mjs';

it('counts words in prose and link labels but not code blocks, destinations, or notes', () => {
  const link = {
    type: 'link',
    url: 'https://example.test/long-link-target',
    children: [{ type: 'text', value: 'two words' }],
  };
  const image = { type: 'image', url: './long-image-target.png' };
  expect(
    countWords({
      type: 'root',
      children: [
        { type: 'paragraph', children: [{ type: 'text', value: 'First' }, link, image] },
        { type: 'code', value: 'This is a fenced code block' },
        { type: 'footnoteDefinition', children: [{ type: 'text', value: 'An ignored note' }] },
      ],
    }),
  ).toBe(3);
});
