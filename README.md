# michaelgrosser.com

The personal CV, contact and Writing site for Michael Grosser: static pages, one Worker route.

- **Framework:** [Astro](https://astro.build) in static mode, vanilla CSS, no UI framework.
- **Hosting:** Cloudflare Workers Static Assets.
- **Server code:** a single Worker handling `POST /api/contact`.

The design contract lives in [`docs/ui/README.md`](docs/ui/README.md); the engineering
contract lives in [`docs/technical/TECHNICAL_SPEC.md`](docs/technical/TECHNICAL_SPEC.md).
Both are authoritative — read them before changing anything visual or structural.

## Commands

| Command                 | What it does                                             |
| ----------------------- | -------------------------------------------------------- |
| `npm run dev`           | Astro dev server                                         |
| `npm run cms`           | Local-only Writing editor (see Authoring an essay)       |
| `npm run build`         | Static build into `dist/`                                |
| `npm run preview`       | Serve the built site                                     |
| `npm run format:check`  | Prettier                                                 |
| `npm run lint`          | ESLint                                                   |
| `npm run typecheck`     | `astro check` plus a TypeScript pass over `worker/`      |
| `npm run test`          | Vitest unit tests (validation, message building, Worker) |
| `npm run test:e2e`      | Playwright browser tests (builds first)                  |
| `npm run review`        | Screenshot/axe sweep into `.review/` (see below)         |
| `npm run check:release` | Refuses a build that cannot work in production           |
| `npm run deploy`        | Build, release check, `wrangler deploy`                  |

Run the first five before calling any change done.

## Layout

```text
public/            static assets served as-is: fonts, favicons, robots.txt, _headers
src/
  assets/          images processed at build time
  components/      one component per section, plus Icon/Button/IconButton primitives
  data/            content and the contact contract shared with the Worker
  icons/           vendored SVGs, inlined at build time
  layouts/         document shell: metadata, fonts, global styles
  pages/           index.astro and the generated sitemap
  scripts/         the two pieces of client-side JavaScript
  styles/          tokens.css, typography.css, global.css, utilities.css
worker/            the Cloudflare Worker and its pure helpers
scripts/review/    self-review capture harness
tests/             unit (Vitest) and e2e (Playwright)
```

Every reusable visual value is a semantic custom property in `src/styles/tokens.css`.
Components must not hard-code colours, spacing, radii or durations.

## Contact form

The browser posts JSON to `POST /api/contact`. The Worker:

1. accepts only `POST` with `application/json`, from its own origin;
2. re-validates and normalizes every field, enforcing the limits in `src/data/contact.ts`;
3. rejects a filled honeypot (answering as if it succeeded);
4. verifies the Turnstile token server-side;
5. hands the message to Resend with the visitor's address as `Reply-To`;
6. returns `{ "ok": true }` or `{ "ok": false, "error": "...", "fields": { ... } }`.

Submissions are never persisted or logged.

### Before the first deploy

1. **Turnstile.** The widget already exists, and its **site key is committed** in
   `src/data/contact.ts`. It is public by design — it ships in the page's HTML — and
   keeping it in the repo means every build produces a working form with nothing to
   configure. The widget must list both `www.michaelgrosser.com` and `michaelgrosser.com`
   as hostnames.

   Only the **secret key** needs installing, and it never enters this repo:
   `npx wrangler secret put TURNSTILE_SECRET_KEY`. The Worker refuses every submission
   while it is unset.

   `npm run check:release` still refuses to ship a build carrying one of Cloudflare's test
   site keys, so **deploy with `npm run deploy`, not `wrangler deploy` directly** if you
   ever deploy by hand.

2. **Email.** Verify `michaelgrosser.com` in Resend and add the DNS records it generates:
   an `MX` and an SPF `TXT` on `send.michaelgrosser.com`, and a DKIM `TXT` at
   `resend._domainkey`. None of them touch the apex `MX`, so existing mail on this domain
   is unaffected — which is why delivery does not use Cloudflare Email Routing, whose
   `send_email` binding would require the apex `MX` to point at Cloudflare.

   Then create a sending-scoped API key and store it:
   `npx wrangler secret put RESEND_API_KEY`.

   `CONTACT_FROM` and `CONTACT_TO` are both `michael@michaelgrosser.com` — the only
   address the site publishes, and `From` has to stay on a domain under site control. The
   visitor's address is used as `Reply-To`, never forged as `From`. The Worker refuses
   every submission while either secret is missing.

3. **DNS.** `www.michaelgrosser.com` is the canonical host — every canonical URL, `og:url`
   and the sitemap point at it. `wrangler.jsonc` declares it as a custom domain, so
   `wrangler deploy` creates the record itself; if a `www` record already exists in
   Cloudflare DNS, delete it first or the deploy will refuse to overwrite it.

   The apex does not serve the site. Point it at www with a Cloudflare **Redirect Rule**:
   match hostname `michaelgrosser.com`, redirect to
   `concat("https://www.michaelgrosser.com", http.request.uri.path)`, status 301, with
   _preserve query string_ on. A redirect rule needs something proxied on the apex to fire
   against, so add a proxied `AAAA` record for `@` pointing at `100::` if there isn't one.
   Neither touches the apex `MX`, so mail is unaffected.

4. **Deploy.** Push to `main`. See _Deployment_ below.

Security headers, including the Content-Security-Policy, are in `public/_headers`. The CSP
allows only `self` plus `challenges.cloudflare.com`, which is why the build emits no inline
`<style>` or `<script>`. The one concession is `'unsafe-inline'` in `style-src`: Turnstile
styles its own widget container in this document and Cloudflare documents that as a
requirement. Nothing else on the page relies on it.

## Deployment

`main` deploys itself. `.github/workflows/ci.yml` runs the five gates plus the browser
suite on every pull request, and on a push to `main` it builds with the production
Turnstile key, runs the release check, and calls `wrangler deploy`. Nothing deploys that
has not passed the gates first.

Configure it once, in **Settings → Secrets and variables → Actions**:

| Scope                               | Name                    | Value                                                          |
| ----------------------------------- | ----------------------- | -------------------------------------------------------------- |
| `production` environment **secret** | `CLOUDFLARE_API_TOKEN`  | An _Edit Cloudflare Workers_ token.                            |
| `production` environment **secret** | `CLOUDFLARE_ACCOUNT_ID` | Kept beside the token so deploy credentials live in one place. |

Nothing else — the build itself needs no configuration.

Create the environment under **Settings → Environments**, and restrict its deployment
branches to `main`. That is what stops a workflow on any other branch from reading the
deploy token.

The Worker's own secrets — `TURNSTILE_SECRET_KEY` and `RESEND_API_KEY` — are **not** in
GitHub. They live in Cloudflare, survive every deploy, and are set once: either with
`wrangler secret put`, or in the dashboard under the Worker's Settings → Variables and
Secrets. Until both exist the form fails closed with a 500.

**Do not connect Cloudflare's Workers Builds Git integration.** It was connected once, and
because it built outside this workflow it had no site key — so it shipped builds carrying
the Turnstile _test_ key, and the contact form rejected every visitor for a day. It also raced the deploy here and won, overwriting a correct deploy 94
seconds later. Two pipelines watching `main` means the wrong one can win silently.

The site key is now committed rather than injected at build time, so a builder nobody
configured can no longer produce a broken site — it would build the same working output as
everything else.

### Routing

Cloudflare's asset layer answers first and the Worker is the exception, not the default:

- Anything matching a built file is served from assets — free, and never a Worker call.
- Anything matching nothing gets `dist/404.html` (`not_found_handling: "404-page"`), so bot
  traffic hunting `/wp-admin` or `/.env` costs nothing.
- `run_worker_first: ["/api/contact"]` carves out the single path that must reach the
  Worker, because it matches no asset and would otherwise be answered with the 404 page.

Adding a server route means adding it to `run_worker_first`, or it will never be reached.
`scripts/static-server.mjs` mirrors the 404 behaviour so local runs match production.

Preview deployments for pull requests are not set up. `wrangler versions upload` needs the
Worker to already exist, so it is a follow-up to the first deploy rather than part of it —
and a preview shares the live Worker's secrets, so a form submission from one sends real
mail.

## Authoring an essay

1. Create a branch and write `src/content/writing/<slug>.md` with `draft: true`. GitHub's web editor works. For an essay with images, use `src/content/writing/<slug>/index.md` and keep images alongside it. Link to them relatively, with alt text and an optional Markdown image title for the caption.
2. Preview with `npm run dev` at `http://localhost:4321/writing/<slug>`.
3. Set `draft: false`, open a pull request and merge it. CI deploys on push to `main`.
4. To edit a published essay, change its Markdown and optionally set `updated` before merging.

Frontmatter requires `title`, `description` (at most 160 characters), and `date` (YYYY-MM-DD). The optional `updated` uses the same date format. Publish dates determine the order; drafts do not appear in the public index.

### Writing in the local editor

`npm run cms` serves a rich-text editor ([Sveltia CMS](https://sveltiacms.app)) at
`http://127.0.0.1:4322`. Open it in Chrome or Edge, choose **Work with Local Repository**, and
pick this repository's folder. It reads and writes `src/content/writing/<slug>/index.md`
directly; nothing is deployed, signed in to or committed. Run `npm run dev` alongside it to see
the essay on the real layout. The editor lives in `cms/`, outside `src/` and `public/`, so it is
never part of the build.

- Run `npm run format` before committing. The editor writes valid Markdown in its own style
  (`***` rules, unpadded tables, double-quoted titles); Prettier puts it back, and CI checks it.
- Type footnotes in **Edit in Markdown** mode. In rich-text mode `[^note]` is escaped and
  renders as literal text. Existing footnotes and reference-style images are kept as written.
- For an image caption, fill in **Title**, not **Caption**. Caption writes a raw HTML
  `<figure>`, which skips the responsive image pipeline.
- Leave **Settings > Developer > Git Commits** off.

To build the test essays for review, set `WRITING_FIXTURES=1` when running `npm run build`. Never use this setting for a release.

## Self-review

`npm run review` builds nothing itself — run `npm run build` first — then renders the site
and the approved design prototype at seven widths, captures hover, focus and open-menu
states, measures horizontal overflow, and runs axe. Output lands in `.review/` (gitignored).

Reading the CSS is not the same as looking at the page: read the PNGs.

## Third-party assets

| Asset                                 | Source                   | Licence                                              |
| ------------------------------------- | ------------------------ | ---------------------------------------------------- |
| Encode Sans Semi Expanded 400/500/600 | Google Fonts             | SIL Open Font License 1.1                            |
| Fira Mono 400                         | Google Fonts             | SIL Open Font License 1.1                            |
| UI icons                              | Phosphor Icons (Regular) | MIT                                                  |
| GitHub mark, technology marks         | Simple Icons             | CC0 artwork; each mark remains its owner's trademark |

Font licences are committed alongside the files in `public/fonts/`. The technology marks
identify the technologies they represent and are not used as endorsements.
