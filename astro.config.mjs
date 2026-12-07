// @ts-check
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { writingMarkdown } from './src/lib/markdown/writing.mjs';

// Static output only: the site is HTML at the edge, and the single dynamic route
// (POST /api/contact) is handled by the Worker in worker/ rather than by Astro.
export default defineConfig({
  site: 'https://www.michaelgrosser.com',
  output: 'static',
  trailingSlash: 'never',
  devToolbar: { enabled: false },
  /*
   * Keep every stylesheet and script in its own file. Inlined <style>/<script> would
   * force `unsafe-inline` into the Content-Security-Policy in public/_headers.
   */
  // With Cloudflare auto-trailing-slash, route.html is canonical at /route, not /route/.
  build: { inlineStylesheets: 'never', format: 'file' },
  markdown: {
    syntaxHighlight: 'prism',
    processor: satteri(writingMarkdown),
  },
  vite: { build: { assetsInlineLimit: 0 } },
});
