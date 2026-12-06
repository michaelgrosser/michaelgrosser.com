import { Resvg } from '@resvg/resvg-js';
import type { APIRoute, GetStaticPaths } from 'astro';
import satori from 'satori';
import encode from '../../../assets/og/EncodeSansSemiExpanded-SemiBold.ttf?inline';
import fira from '../../../assets/og/FiraMono-Regular.ttf?inline';
import { site } from '../../../data/site';
import { formatEssayDate, getEssayPages, type Essay } from '../../../lib/writing';
import { writingOgPalette, writingOgSize } from '../../../lib/writing-og';

const decode = (font: string) => Buffer.from(font.split(',')[1], 'base64');
const sans = 'Encode Sans Semi Expanded';
const mono = 'Fira Mono';
const fonts = [
  { name: sans, data: decode(encode), weight: 600 as const },
  { name: mono, data: decode(fira), weight: 400 as const },
];

export const getStaticPaths: GetStaticPaths = async () =>
  (await getEssayPages()).map((essay) => ({ params: { slug: essay.id }, props: { essay } }));

export const GET: APIRoute<{ essay: Essay }> = async ({ props: { essay } }) => {
  const svg = await satori(
    {
      type: 'div',
      props: {
        style: {
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          padding: '72px 78px 66px',
          borderLeft: `20px solid ${writingOgPalette.accent}`,
          backgroundColor: writingOgPalette.canvas,
          color: writingOgPalette.ink,
          fontFamily: sans,
          fontWeight: 600,
        },
        children: [
          {
            type: 'div',
            props: {
              style: { display: 'flex', flexDirection: 'column' },
              children: [
                {
                  type: 'div',
                  props: {
                    style: {
                      fontFamily: mono,
                      fontWeight: 400,
                      fontSize: 20,
                      letterSpacing: '0.1em',
                      color: writingOgPalette.oxide,
                    },
                    children: `WRITING · ${formatEssayDate(essay.data.date).toUpperCase()}`,
                  },
                },
                {
                  type: 'div',
                  props: {
                    style: {
                      marginTop: 28,
                      maxWidth: 960,
                      fontSize: 64,
                      lineHeight: 1.08,
                      letterSpacing: '-0.025em',
                      lineClamp: 3,
                      overflow: 'hidden',
                      overflowWrap: 'break-word',
                    },
                    children: essay.data.title,
                  },
                },
              ],
            },
          },
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                position: 'absolute',
                bottom: 66,
                left: 78,
                right: 78,
                alignItems: 'baseline',
                justifyContent: 'space-between',
                borderTop: `1px solid ${writingOgPalette.border}`,
                paddingTop: 28,
              },
              children: [
                { type: 'div', props: { style: { fontSize: 26 }, children: site.name } },
                {
                  type: 'div',
                  props: {
                    style: {
                      fontFamily: mono,
                      fontWeight: 400,
                      fontSize: 18,
                      letterSpacing: '0.06em',
                      color: writingOgPalette.muted,
                    },
                    children: 'MICHAELGROSSER.COM/WRITING',
                  },
                },
              ],
            },
          },
        ],
      },
    },
    { ...writingOgSize, fonts },
  );
  const png = new Resvg(svg).render().asPng();
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } });
};
