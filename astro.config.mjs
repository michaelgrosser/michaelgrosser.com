// @ts-check
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';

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
  build: { inlineStylesheets: 'never', format: 'file' },
  markdown: {
    syntaxHighlight: 'prism',
    processor: satteri({
      features: { gfm: { footnotes: { label: 'Notes' } } },
      mdastPlugins: [
        () => {
          /** @type {Map<string, { url: string, title?: string | null }>} */
          const definitions = new Map();
          return [
            {
              name: 'collect-image-definitions',
              definition({ identifier, url, title }) {
                if (!definitions.has(identifier)) definitions.set(identifier, { url, title });
              },
            },
            {
              name: 'inline-image-references',
              imageReference({ identifier, alt }) {
                const definition = definitions.get(identifier);
                if (definition) return { type: 'image', alt, ...definition };
              },
            },
          ];
        },
      ],
      hastPlugins: [
        {
          name: 'writing-prose',
          element: [
            {
              filter: ['pre', 'table'],
              visit(node, ctx) {
                if (node.tagName === 'pre') {
                  ctx.setProperty(node, 'tabIndex', 0);
                  ctx.setProperty(node, 'ariaLabel', 'Code example');
                } else {
                  ctx.wrapNode(node, {
                    type: 'element',
                    tagName: 'div',
                    properties: {
                      className: ['prose-table'],
                      tabIndex: 0,
                      role: 'region',
                      ariaLabel: 'Table',
                    },
                    children: [],
                  });
                }
              },
            },
            {
              filter: ['th', 'td'],
              visit(node, ctx) {
                const alignment = /^text-align:\s*(left|center|right)\b/.exec(
                  String(node.properties.style),
                )?.[1];
                ctx.setProperty(node, 'style', null);
                if (alignment) ctx.setProperty(node, 'className', [`prose-align-${alignment}`]);
              },
            },
            {
              filter: ['h2', 'a'],
              visit(node, ctx) {
                if (
                  node.tagName === 'h2' &&
                  node.properties.className?.toString().split(/[, ]/).includes('sr-only')
                ) {
                  ctx.setProperty(node, 'className', ['visually-hidden']);
                }
                if (node.tagName === 'a' && 'dataFootnoteRef' in node.properties) {
                  ctx.prependChild(node, { type: 'text', value: '[' });
                  ctx.appendChild(node, { type: 'text', value: ']' });
                }
              },
            },
            {
              filter: ['p'],
              visit(node) {
                const [image] = node.children;
                if (
                  node.children.length !== 1 ||
                  image.type !== 'element' ||
                  image.tagName !== 'img'
                )
                  return;
                const { title, src, ...props } = image.properties;
                if (typeof src !== 'string' || URL.canParse(src) || src.startsWith('/')) return;
                return {
                  type: 'element',
                  tagName: 'figure',
                  properties: {},
                  children: [
                    {
                      ...image,
                      properties: { ...props, src, format: 'webp', width: 1240, loading: 'lazy' },
                    },
                    ...(typeof title === 'string'
                      ? [
                          {
                            type: 'element',
                            tagName: 'figcaption',
                            properties: {},
                            children: [{ type: 'text', value: title }],
                          },
                        ]
                      : []),
                  ],
                };
              },
            },
          ],
        },
      ],
    }),
  },
  vite: { build: { assetsInlineLimit: 0 } },
});
