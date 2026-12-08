import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { writingOgPalette } from '../../src/lib/writing-og';

it('keeps the generated card palette in sync with the site tokens', () => {
  const css = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf-8');
  const tokens = new Map(
    [...css.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map(([, k, v]) => [k, v]),
  );
  const resolve = (name: string): string | undefined => {
    const value = tokens.get(name);
    const alias = value?.match(/^var\((--[\w-]+)\)$/)?.[1];
    return alias ? resolve(alias) : value;
  };

  expect(writingOgPalette).toEqual({
    accent: resolve('--color-accent'),
    canvas: resolve('--color-background'),
    ink: resolve('--color-text'),
    oxide: resolve('--color-accent-strong'),
    border: resolve('--color-border'),
    muted: resolve('--color-text-muted'),
  });
});
