// @ts-check
/** @typedef {{ type: string, value?: string, children?: readonly MarkdownNode[] }} MarkdownNode */

/**
 * @param {MarkdownNode} node
 * @returns {number}
 */
export function countWords(node) {
  if (node.type === 'text' || node.type === 'inlineCode') {
    return node.value?.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
  }
  if (node.type === 'footnoteDefinition') return 0;
  return node.children?.reduce((count, child) => count + countWords(child), 0) ?? 0;
}

/** @type {NonNullable<Parameters<typeof import('@astrojs/markdown-satteri').satteri>[0]>} */
export const writingMarkdown = {
  features: { gfm: { footnotes: { label: 'Notes' } } },
  mdastPlugins: [
    {
      name: 'reading-time',
      before(root, ctx) {
        if (ctx.data.astro) ctx.data.astro.frontmatter.writingWordCount = countWords(root);
      },
    },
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
            if (node.tagName === 'h2' && node.properties.id === 'footnote-label') {
              ctx.setProperty(node, 'className', null);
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
            if (node.children.length !== 1 || image.type !== 'element' || image.tagName !== 'img')
              return;
            const { title, src, alt } = image.properties;
            if (typeof src !== 'string' || URL.canParse(src) || src.startsWith('/')) return;
            const path = new URL(src, 'file:///').pathname;
            const picture = /\.(?:avif|jpe?g|png|tiff|webp)$/i.test(path);
            return {
              type: 'element',
              tagName: 'figure',
              properties: {},
              children: [
                picture
                  ? {
                      type: 'element',
                      tagName: 'span',
                      properties: {
                        dataWritingPicture: encodeURIComponent(JSON.stringify({ src, alt })),
                      },
                      children: [],
                    }
                  : { ...image, properties: { src, alt, loading: 'lazy' } },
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
};
