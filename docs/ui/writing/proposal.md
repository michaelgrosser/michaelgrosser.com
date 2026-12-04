# Writing section: design proposal

Status: proposal only. Nothing in the repo has changed. Companion mock: `mock.html` in this
folder. Open it directly; it loads fonts from Google Fonts, which is fine for a mock only.

## 0. Spec conflict to resolve first

The docs currently forbid this. `CLAUDE.md` § Scope says "One page, one route… No blog", and
`docs/ui/README.md` § Overview says "no blog… no additional routes". The design system says the
site is "not intended to function as a blog". `TECHNICAL_SPEC.md` only asks that the
architecture keep writing pages *possible*. Before any build work, Michael should approve a
revision to those three passages. Suggested wording: "Long-form essays at `/writing` and
`/writing/<slug>`. Static, no comments or reactions." It would sit alongside the existing
`sitemap.xml` / `404` exceptions.

Two more items need sign-off at the same time:
- **New icons.** The `CLAUDE.md` icon list would grow by two Phosphor Regular glyphs,
  `export` and `link-simple`. The share tray reuses `envelope-simple`, `x-logo` and `x`,
  which are already vendored.
- **Client-JS budget.** `CLAUDE.md` caps client JS at "a mobile-menu toggle and a small
  form-submit handler". This proposal adds three things to that: the share tray, the
  contact popover, and loading the existing form script on article pages. §3.2 sets out
  the justification.

## 1. Nav

- **Order:** Experience · Expertise · Education · **Writing** · Contact. Contact stays last and
  keeps the oxide accent. Writing sits between the CV sections and the call to action. At
  761px, all five links plus the brand fit at the existing 32px gap, with about 180px to spare.
- **Data:** add `{ href: '/writing', label: 'Writing' }` to `navLinks` in `src/data/site.ts`.
  The existing links are already root-relative (`/#experience`, `/#technical`, `/#education`,
  `/#contact`), and the brand links to `/#top`. From `/writing/*` they navigate home and land on
  the section, and `section[id] { scroll-margin-top }` still clears the sticky nav. Nothing else
  about the anchors needs to change.
- **Current page (desktop):** on `/writing` and `/writing/*`, set `aria-current="page"` on the
  Writing link. Style it `color: var(--color-text)` with a 2px `--color-accent` rule under the
  link that sits on the nav's bottom hairline. The rule is an `::after` at
  `bottom: calc(-1 * (var(--space-5) - var(--nav-link-padding-block)) - 1px)`. The rule is the
  non-colour cue.
- **Current page (mobile menu, ≤760):** the same `aria-current`, shown as a 7×7
  `--color-accent` square after the label. It reuses the active-timeline-dot vocabulary.
  Rows, dividers and the toggle are unchanged.
- **Nav component:** `Nav.astro` gets a `current?: string` prop (or reads `Astro.url.pathname`)
  and matches it against `href`. No new JS.
- **Home page:** no Writing section on `/` (see open questions).

## 2. `/writing` index

- **Header:** no oxide hero band. The tint stays a home-page signature, and the index is a
  quieter document. Top padding is `--section-padding-block` (96).
  1. `.section-rule`: mono `Writing` (tracked) · hairline · mono count `4 essays`.
  2. `h1` "Writing" in `.type-heading` (38px/1.08/600). It is not display size, because the
     name owns display.
  3. Optional one-line intro in `.type-lede`, `max-width: --measure-lede`. The copy must come
     from Michael.
- **No section number.** "01–04" enumerate the sections of the one CV page. `/writing` is a
  separate document, not section 05 of that page. Numbering it would imply it belongs in that
  sequence. If a home-page teaser is ever added, that teaser would be `05 / Writing`.
- **List:** an `<ol reversed>` in the Experience grid. Rows are `grid-template-columns:
  var(--timeline-column) 1fr`, with the same −20px bleed, padding and radius as `.role`.
  - Left column: **year numeral** (`.type-numeral`, 46px) on the first essay of each year
    only, which groups entries by year in a way that echoes the timeline.
  - Right column (`padding-left: --space-10`, gap `--space-3`): title `h2.type-title`
    (24px/600, ink) as the link; mono meta `SEP 14, 2026 · 9 MIN READ`
    (`.type-mono-meta`); description `.type-body`, `max-width: --measure-body`.
  - Entries are separated by a 1px `--color-border` hairline inside the text column. There
    is no vertical timeline rule and no dots, because essays are not roles.
  - **Hover / focus-within:** the existing signature, `--color-surface-accent` tint plus
    `translateX(4px)`, 220ms. The hairlines next to the hovered row hide so the tint reads
    cleanly. The whole row is clickable through a stretched `::after` on the title link, and
    the accessible name stays the title. Add `data-review="writing-row"` for
    `capture.mjs`.
- **Order:** newest first by `date`, with ties broken by title. Drafts are excluded from
  production builds, the sitemap and the feed. In `astro dev` they show with a mono `DRAFT`
  label in the meta line.
- **Reading time:** shown, computed at build as `ceil(words / 230)` min. It is factual and
  useful for long-form.
- **Empty state:** `h1` plus `Nothing published yet.` (`.type-body`) plus a mono
  `← Back to the homepage` link. It is a safety net only: the nav link and the sitemap entry
  are emitted only when ≥1 published essay exists.
- **Responsive:** ≤1000 uses the `120px 1fr` grid and 32px numerals, matching Experience.
  ≤700 is a single column, and the year numeral becomes a group header above its first entry
  (16px extra top margin). Container padding drops to `--container-padding-compact` (24px),
  and the h1 to 32px.

## 3. Article `/writing/<slug>`

### Layout
- Desktop grid: `grid-template-columns: var(--article-rail) minmax(0, var(--measure-prose))`
  = **220px + 620px**, left-aligned in the 1100 container. The prose column starts at the
  same x as the index titles and the Experience copy on the home page, giving one alignment
  anchor across the site. The right side stays empty, which is deliberate asymmetry.
- **Rail** (mono meta, `--space-2` gap): `← All writing` (≥44px tap height), date, and
  reading time. It is not sticky.
- ≤1000: the rail collapses. `← All writing` moves above the title, and date · reading time
  sits under the standfirst as one mono line.

### Header
- Title `h1`: `--text-article-title` 48px / `--leading-heading` 1.08 / 600 /
  `--tracking-display`, `text-wrap: balance`. ≤700: `--text-article-title-compact` 32px.
- Standfirst is the frontmatter `description` in `.type-lede` (20/1.6, secondary). ≤700:
  17/1.62.
- `padding-bottom: --space-10`, a 1px `--color-border` hairline, then `--space-10` to the
  body.

### Prose (`.prose`, one stylesheet, element selectors scoped to it)
| Element | Spec |
|---|---|
| Measure | 620px (`--measure-prose` → `--measure-lede`). Measured at 68–73 characters per line at 18px. 680px measured ~76, which is too long for this wide face. |
| Body | `--text-prose` 18px / `--leading-body` 1.62 / 400, **`--color-text` (ink)**, not secondary. Long reading needs the contrast. `text-wrap: pretty`. ≤700: 17px (~38–42 cpl at 390). |
| Flow | `.prose > * + * { margin-top: --space-6 }` (24) |
| h2 | `--text-title` 24 / 1.2 / 600 / `--tracking-title`; margin-top `--space-14` (56). ≤700: 20 and 48. |
| h3 | `--text-subtitle` 20 / 1.2 / 600; margin-top `--space-10`. ≤700: 18. |
| h4 | 18 / 600, ink; margin-top `--space-8`. ≤700: 17. |
| After heading | `--space-3` (12) to the next element |
| Links | `--color-accent`, **always underlined** (1px, offset 0.2em). This satisfies WCAG 1.4.1. Hover: `--color-accent-strong`, 2px underline. 4.98:1 on canvas. |
| strong / em | 600 / synthesised oblique. The face ships no italic; see open questions. |
| ul | `list-style: none`; a 12×1px `--color-text-muted` hairline dash as the marker; 24px indent; 8px between items |
| ol | Native numbers, `::marker` in Fira Mono 0.8em, `--color-text-muted` |
| Blockquote | 2px **ink** left rule (it echoes the Education top rule and keeps oxide scarce), 24px padding; text `--text-lede` 20/1.6 `--color-text-secondary`; not italic. ≤700: 18, 16px padding. |
| Inline code | Fira Mono 0.875em, `--color-surface-subtle` background, `--radius-sm`, padding `.12em .36em`; ink 15.7:1 |
| Code block | `--color-surface` background, 1px `--color-border`, `--radius-md`, padding 20/24, Fira Mono `--text-code` 15 / 1.6; `overflow-x: auto` inside the block, so the page never scrolls; `tabindex="0"` + `aria-label` so keyboard users can scroll it (axe `scrollable-region-focusable`). ≤700: 14px, 16 padding. No language badge, no copy button. |
| Highlighting | **Classes only, no new hues:** keyword/number/boolean → `--color-accent-strong` (8.8:1 on white); comment → `--color-text-muted` (5.15:1); string/function → ink; punctuation/operator → `--color-text-secondary`. It deliberately avoids an IDE theme. |
| Images | `<figure>`, full measure, `--radius-xl` (16, the image radius); margin `--space-10`; Astro `<Image>`/`<Picture>` → AVIF/WebP, `loading="lazy"`, intrinsic size set. ≤700: `--radius-md`. |
| Caption | `--text-small` 14 / 1.6, `--color-text-muted`, sentence case, 12px below |
| Footnotes | Refs: superscript Fira Mono 0.7em `[1]` in accent. Section: 64px top margin, 1px hairline, mono label `NOTES`, items `--text-small` secondary, mono markers, `↩` back-links with `aria-label`. |
| hr | A **short oxide mark**: 32×2px `--color-accent`, left-aligned, 56px above and below. It is one of the few oxide touches. |
| Tables (GFM) | Hairline rows, mono 11px header labels, wrapped in an `overflow-x: auto` region. Not in the mock. |

### Syntax highlighting under the CSP
Astro's default Shiki output writes `style="color:…"` on every token. `style-src` still allows
`'unsafe-inline'`, but only for Turnstile, and `_headers` says to drop it when possible. The
site's rule is no inline styles (`inlineStylesheets: 'never'`). Recommend:
1. `markdown.syntaxHighlight: 'prism'` if Astro 7 still ships it. It emits `class="token
   keyword"` and nothing inline, and the token CSS above goes in a `prose.css`.
2. Otherwise, use Shiki with `transformerStyleToClass` (`@shikijs/transformers`) and a
   minimal custom theme mapped to the palette, with the generated CSS written to a static
   stylesheet.

The build should fail if the essay HTML contains a `style=` attribute (a one-line Vitest
check over `dist/writing/**`).

Also set the GFM footnote label class to `visually-hidden` or a site class through
`remark-rehype` `footnoteLabelProperties`. The default output uses `sr-only`, which this
site does not define.

### Article footer
- 64px top margin, 1px hairline, 40px top padding, then:
  1. Mono byline `MICHAEL GROSSER · SEP 14, 2026`.
  2. Actions row (`gap: 12px 16px`, wraps): **Get in touch** (primary button) followed by
     **one share icon button**. Get in touch is the page's only solid oxide element. ≤700 it
     goes full width, and the share group takes the next line, which leaves room for the
     tray at 390px.
  3. Mono `← All writing`.
- No social-share widgets, comments, reactions, view counts or "related posts".

### 3.1 Share tray
- **Trigger:** a 46×46 icon button in the existing IconButton plain style (white, 1px
  `--color-border`, `--radius-md`, ink glyph; hover border `--color-accent` +
  `translateY(-2px)`). The glyph is Phosphor `export` at 22px, the iOS-style box with an up
  arrow. Attributes: `aria-label="Share this essay"`, `aria-expanded`,
  `aria-controls="share-tray"`.
- **Open state:** the trigger keeps a pressed look: border `--color-accent`, fill
  `--color-surface-accent`, glyph `--color-accent-strong`. The tray then appears **to the right**
  of the trigger, in the same row with an 8px gap:
  `[email] [copy link] [X] | [close]`
  - **Email:** `envelope-simple`, `<a href="mailto:?subject=<title>&body=<canonical>">`.
  - **Copy link:** `link-simple`, a `<button>` that writes the canonical URL with
    `navigator.clipboard.writeText`. A `role="status"` mono span after the tray reads
    `LINK COPIED` in `--color-accent-strong`, or `COPY FAILED`. The span is empty, and so
    takes no space, until something is copied, and it clears when the tray closes. It wraps
    below the icons at 390px.
  - **X:** `x-logo` (20px, matching its optical size in the hero),
    `https://x.com/intent/post?url=<canonical>&text=<title>`, `target="_blank"`, with an
    accessible name of "Share on X (opens in a new tab)". It is a plain link; no X script
    loads.
  - A **1×24px `--color-border` vertical hairline**, then **close** (Phosphor `x`, 20px),
    which collapses the tray and returns focus to the trigger.
  - Every icon is 46×46 with an `aria-label` and a `title` tooltip, like the existing
    social buttons, and carries `data-review="icon-button"`. There is no Facebook, Threads or
    LinkedIn.
- **Behaviour:** a disclosure (`aria-expanded` plus the `hidden` attribute on a
  `role="group"`). The trigger toggles it, and Escape anywhere in the group closes it and
  focuses the trigger. Focus stays on the trigger when the tray opens, so the next Tab moves
  into it. It is about 15 lines of TS.
- **Motion:** the tray enters with `opacity 0 → 1` and `translateX(-8px) → 0` over
  `--duration-standard` (220ms). The global reduced-motion rule removes the animation.
  Closing is instant.
- **Fit:** the trigger plus the tray is 46×5 + 8×4 + a 9px divider ≈ 275px. On desktop it sits
  beside Get in touch, and at ≤700 it has its own line. It was verified with no horizontal
  overflow at 1440, 900, 740 and 390px.
- **No-JS:** the trigger renders `hidden` and JS reveals it. Inside `<noscript>`, the email
  and X links render as plain icon buttons, so sharing still works without the tray.

### 3.2 "Get in touch" opens the contact form in place
**Behaviour.** The button stays an `<a href="/#contact">`, so without JS, or with a middle-click
or open-in-new-tab, it still goes to the home-page form. With JS, a click calls
`showModal()` on a native `<dialog>` that holds the same contact form. The `<dialog>`
provides the focus trap, the inert background, Escape-to-close and the top layer for free.
`closedby="any"` adds backdrop-click dismissal. Closing a dialog keeps its DOM, so a
half-typed message survives a dismissal. On `close`, focus returns to the trigger
(explicitly, in case the browser does not restore it).

**Desktop (>760): an anchored panel.**
- Anchoring uses CSS anchor positioning (`anchor-name: --contact-trigger` on the button;
  `position-area: block-start span-inline-end`; `position-try-fallbacks: flip-block`). The
  panel grows up from the button's top-left corner, 12px above it, left edges aligned.
- Panel: `--panel-width` 480px; `--color-surface`; 1px `--color-border`; `--radius-lg`
  14px; 32px padding; no shadow.
- `max-height: calc(100% - 24px)` of the position-area cell, which is the space above the
  button, with `overflow: auto`. Before opening, JS scrolls the button to the bottom edge of
  the viewport (`scrollIntoView({ block: 'end' })`), so there is room to grow upward. This
  was checked at 1440×900 and 1440×600 (panel top 249px and 12px).
- Backdrop: `--color-scrim`, canvas at 78%. It lightens the page rather than darkening it:
  no blur and no shadow, so the panel is set apart by its hairline and the contrast with
  white.
- Motion: `@starting-style` fade plus `translateY(8px) scale(.98) → none`, 220ms, with a
  bottom-left transform origin, so it reads as coming out of the button. Reduced motion
  removes it.
- If a browser does not support anchor positioning (`@supports not (position-area: …)`),
  the dialog falls back to the browser's centred modal.

**Narrow (≤760): a bottom sheet.** The sheet is full width, pinned to the bottom of the
viewport, with `max-height: 92dvh` and internal scrolling. It has a top hairline only,
14px top corners, 24px side padding, and the same scrim. It slides up 24px and fades in
over 220ms. Name and Email stack below 700px, as they do on the home page.

**Contents.** Mono `CONTACT` label plus a 46×46 close icon button (`x`) on one row. Then
the approved heading "Happy to talk systems, teams, or AI-assisted delivery." at
`.type-title` (24px), not the home page's 38px. Then the unchanged form: Name, Email,
Message (5 rows), the honeypot, the Turnstile slot and **Send** with `paper-plane-tilt`. The
dialog has `aria-labelledby` pointing at the heading. Initial focus goes to Name
(`autofocus`). The fold/fly send animation and the "Message sent." card work unchanged
inside the dialog, because the flight distance is measured at run time.

**Component extraction.** `ContactForm.astro` is already a component, but two things stop it
rendering anywhere except once on the home page:
1. **Fixed ids.** `contact-name`, `contact-email`, `contact-message`, `contact-subject` and
   the `-error` ids are hard-coded. Add an `idPrefix` prop (default `contact`, so the home
   page markup is unchanged). The dialog instance uses `popover-contact`.
2. **Singleton script.** It runs `document.querySelector('[data-contact-form]')` once.
   Change it to an `initContactForm(root)` that `src/scripts/contact-form.ts` exports and
   that runs for every `[data-contact-form]` on the page. Error lookups become
   `root.querySelector` instead of `document.getElementById`.

Then add `ContactDialog.astro`, which wraps `<dialog>` with the head row, the heading and
`<ContactForm idPrefix="popover-contact" />`. `ArticleLayout` renders it once, and the Get in
touch button gets `data-contact-open`. `Contact.astro` on the home page does not change.

**Turnstile, lazy.** The form script already loads `challenges.cloudflare.com` on the
form's first `focusin`, `input` or `submit`, never on page load. Inside the dialog, the
autofocus on Name triggers `focusin` when the dialog first opens, so Turnstile loads on
first open and never on an article that nobody contacts from. One change is needed: the
widget must render explicitly. Call `turnstile.render(el, …)` from the script's `onload`
for each `.cf-turnstile` that has not been rendered yet. Without that, implicit rendering
only scans the DOM at script load, and that breaks if the element is not yet connected. A
`<dialog>` is connected while closed, so implicit rendering would probably work, but
explicit rendering removes the doubt.

**CSP: no change.** `public/_headers` applies one policy to `/*`, so article pages already
allow `script-src`/`frame-src`/`connect-src https://challenges.cloudflare.com` and
`style-src 'unsafe-inline'`, which is the Turnstile carve-out. `form-action 'self'` and
`connect-src 'self'` already cover `POST /api/contact`. The dialog and the share tray add no
inline script or style. The X intent is a normal navigation and the clipboard needs no CSP.

**Client-JS budget, stated plainly.** `CLAUDE.md` allows "a mobile-menu toggle and a small
form-submit handler". This change ships that same form handler (already written and
tested) on every article page, about 10 lines to open the dialog, and
about 15 for the share tray. It stretches the budget's *scope*, since the form handler now
runs on more pages, and adds two small UI handlers. The justification is that each one
replaces a heavier or worse alternative:
- The dialog keeps a reader on the essay instead of sending them to the home page, where
  they lose their place. The native `<dialog>` means no focus-trap library.
- The share tray stands in for third-party share widgets, which would add far more script
  and tracking.

Mitigations:
- Load the form script on articles only after the first click on Get in touch, through
  `import()`. Readers who never click then download no form code.
- Turnstile is already deferred until the form is first used, so it loads only when the
  dialog opens.
- Update the `CLAUDE.md` budget line explicitly rather than drifting past it.

### Responsive summary
| Width | Changes |
|---|---|
| >1000 | Rail plus 620 column; 48px title; 18px prose |
| ≤1000 | Rail removed, meta inline; index grid 120px/32px numerals |
| ≤760 | Hamburger nav; Writing row with current-page square; contact form becomes a bottom sheet |
| ≤700 | Gutters 24; title 32; standfirst 17; prose 17; h2 20 / h3 18; code 14; index single column; Get in touch full width, share group on its own line; Name/Email stacked in the sheet |

## 4. Share metadata

- `BaseLayout` gains `type?: 'profile' | 'article'`, `publishedTime?`, `modifiedTime?`.
  Article pages set `og:type=article`, `article:published_time`, `article:author`,
  `twitter:card=summary_large_image`.
- `<title>`: `<Essay title> — Michael Grosser`. Description is the frontmatter
  `description`. Canonical is `https://www.michaelgrosser.com/writing/<slug>` with no
  trailing slash, matching `trailingSlash: 'never'`.
- JSON-LD `BlogPosting` (headline, datePublished, dateModified, author → the existing Person)
  replaces the Person block on article pages. It is `application/ld+json`, so the
  `script-src` CSP does not apply.
- **OG image: recommend a per-post image generated at build**, 1200×630 PNG at
  `/writing/<slug>/og.png`. Layout (shown in the mock): canvas background, a 20px oxide
  band on the left edge, mono eyebrow `WRITING · <DATE>` in oxide-700, the title at about
  64px/600 ink (max 3 lines), and a hairline above `Michael Grosser` · mono
  `MICHAELGROSSER.COM/WRITING`. It is built with `satori` + `@resvg/resvg-js` in a static
  endpoint, so there is no runtime and no Worker cost. Two caveats: satori does not read
  woff2, so it needs TTF/WOFF copies of the two OFL faces in a build-only folder; and it adds
  two dev dependencies. Why per-post: these pages exist to be shared, and a link card that
  shows the essay's own title gets clicked more than the portrait repeated for every essay.
  Fallback if Michael wants zero new dependencies: one static
  `/og-writing.jpg` in the same layout with just "Writing".
- Also emit `/writing/rss.xml`, hand-written like `sitemap.xml.ts` with no dependency, and
  a `<link rel="alternate" type="application/rss+xml">` on writing pages. Add `/writing` and
  each essay, with `lastmod`, to the sitemap.

## 5. Content model

`src/content/writing/<slug>.md`, Astro content collection, zod schema:
`title: string`, `date: date`, `description: string (≤ 160 chars, lint-enforced)`,
`draft: boolean = false`, optional `updated: date`. The slug comes from the filename.
Pages: `src/pages/writing/index.astro`, `src/pages/writing/[slug].astro`, and a new
`src/layouts/ArticleLayout.astro` wrapping `BaseLayout`.

## New tokens

| Token | Value | Why |
|---|---|---|
| `--text-prose` | 18px | Long-form body. The DS allows 17–18, and 17 at 620px reads small in this face. |
| `--text-article-title` | 48px | Essay h1. It sits between heading (38) and display (60, reserved for the name), within DS H1 44–56. |
| `--text-article-title-compact` | 32px | Essay h1 ≤700. The same value as `--text-numeral-compact`, but a different role. |
| `--text-small` | 14px | Captions and footnotes. The DS "Small 13–14px" exists but has no token yet. |
| `--text-code` | 15px | Code blocks; inline code stays relative at 0.875em |
| `--measure-prose` | `var(--measure-lede)` = 620px | Semantic alias for the reading column, about 70 cpl |
| `--article-rail` | `calc(var(--timeline-column) + var(--space-5))` = 220px | Aligns the essay column with the index titles and Experience copy |
| `--color-scrim` | `rgb(247 248 250 / 0.78)` (canvas at 78%) | Modal backdrop for the contact dialog. It lightens rather than darkens, so the panel is set apart by its hairline without a shadow. |
| `--panel-width` | 480px | Desktop width of the contact panel: wide enough for Name and Email side by side, with 24px heading lines |

Everything else reuses existing tokens. `--color-scrim` is the only new colour value, and it is the canvas colour with alpha, not a new hue.

## New icons

Two Phosphor Regular glyphs, inlined with `currentColor` and vendored in `src/icons/` like
the rest: **`export`** (share trigger) and **`link-simple`** (copy link). `envelope-simple`,
`x-logo`, `x` and `paper-plane-tilt` are already in the repo.

## Open questions (with recommended defaults)

1. **Approve the scope change** to `CLAUDE.md`, the README and the design system (§0)?
   *Default: yes, worded as "essays, no comments/reactions".*
2. **Home-page teaser:** add `05 / Writing` with the latest 2–3 essays before Contact?
   *Default: no for now. The nav link only, so the approved CV page stays as is. Revisit
   at about 3 essays.*
3. **Index intro sentence:** supply one, or omit? *Default: omit until Michael writes one.
   The header still works with the rule and h1 alone.*
4. **Italics:** Encode Sans Semi Expanded has no italic, so `em` would render as a browser-
   synthesised oblique. Accept that, or map `em` to weight 500 upright? *Default: accept the
   synthesised oblique. It is legible and keeps the meaning clear.*
5. **Per-post OG images** (two dev deps plus TTF copies of the fonts) vs one static
   writing card? *Default: per-post.*
6. **RSS feed** at `/writing/rss.xml`? *Default: yes, dependency-free.*
7. **Show "Updated <date>"** when `updated` is set? *Default: yes, in the rail and meta line
   only, never in the index ordering.*
8. **Reading time** shown? *Default: yes.*
9. **Revise the JS budget line** in `CLAUDE.md` to allow "the contact-form handler on any
   page that offers the form, plus small disclosure handlers (menu, share)"? *Default: yes,
   with the form script loaded through `import()` on the first Get in touch click on
   articles.*
10. **Backdrop-click dismissal** for the contact dialog (`closedby="any"`)? A stray click
    closes the form, but the typed text survives because the dialog DOM persists. *Default:
    yes.*
11. **Native share sheet:** on phones, should the share button call `navigator.share()`
    (the OS sheet with every app) instead of opening the tray, falling back to the tray
    where it is unsupported? The OS sheet would show apps Michael excluded, such as
    Facebook. *Default: no. Always show the tray, so every platform gets the same
    choices.*
12. **Other pages:** should `/writing` (the index) also get the Get in touch popover? *Default:
    no. Only article pages have a footer CTA.*
13. **Mobile gutter:** the rest of the site keeps 32px gutters below 700px, apart from the
    hero's 24px. *Default: 24px (`--container-padding-compact`) on writing pages, for
    reading width.*
