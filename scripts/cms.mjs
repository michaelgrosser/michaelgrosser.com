/**
 * Serves cms/ on 127.0.0.1 for the local Writing editor. Deliberately not the Astro dev
 * server: Sveltia warns that a live-reloading server can interrupt a save mid-write.
 * Run `npm run dev` alongside it to preview an essay on the real layout.
 */
import { fileURLToPath } from 'node:url';
import { serveDir, urlFor } from './static-server.mjs';

const port = Number(process.env.CMS_PORT) || 4322;
const server = await serveDir(fileURLToPath(new URL('../cms', import.meta.url)), port);
console.log(`Writing editor: ${urlFor(server)}`);
console.log('Open it in Chrome or Edge and choose "Work with Local Repository".');
