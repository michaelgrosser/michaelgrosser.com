import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const essayPath = '/writing/placeholder-essay';
const title = 'Placeholder essay title for testing the wrapping of long article headlines';
const canonical = `https://www.michaelgrosser.com${essayPath}`;

test('lists published essays and navigates through a writing row', async ({ page }) => {
  await page.goto('/writing');
  await expect(page.getByRole('heading', { name: 'Writing', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Writing', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://www.michaelgrosser.com/writing',
  );
  await expect(page.getByText('1 essay', { exact: true })).toBeVisible();
  await expect(page.getByText('2026', { exact: true })).toBeVisible();
  await expect(page.getByText('Sep 14, 2026 · 1 min read')).toBeVisible();
  await expect(page.getByText('Placeholder draft')).toHaveCount(0);

  const summary = await page.getByText(/^Placeholder standfirst/).boundingBox();
  expect(summary).not.toBeNull();
  await page.mouse.click(summary!.x + summary!.width / 2, summary!.y + summary!.height / 2);
  await expect(page).toHaveURL(essayPath);
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    `https://www.michaelgrosser.com${essayPath}`,
  );
  await expect(page.getByText(/Updated Sep 20, 2026/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Writing', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.getByRole('link', { name: 'Experience', exact: true }).click();
  await expect(page).toHaveURL('/#experience');
});

test('does not serve draft pages or list them in the sitemap', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(await sitemap.text()).toContain(`${essayPath}</loc><lastmod>2026-09-20</lastmod>`);
  expect(await sitemap.text()).not.toContain('placeholder-draft');
  expect(await sitemap.text()).not.toContain('/writing/index');
  const draft = await request.get('/writing/placeholder-draft');
  expect(draft.status()).toBe(404);
});

test('renders accessible prose with no inline styles or horizontal page overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  for (const path of ['/writing', essayPath]) {
    const response = await page.goto(path);
    expect(await response?.text()).not.toMatch(/<[^>]+\sstyle\s*=/i);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(violations).toEqual([]);
  }
  const code = page.getByLabel('Code example');
  await code.focus();
  await expect(code).toBeFocused();
  const image = page.getByRole('img', { name: 'Two oxide shapes on a pale background' });
  await image.scrollIntoViewIfNeeded();
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0);
  await expect(page.getByText('Placeholder caption for the test image.')).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Notes', level: 2 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to reference 1' })).toBeVisible();
});

test('renders reference-style pictures with mixed-case asset extensions', async ({ page }) => {
  await page.goto(essayPath);
  const image = page.getByRole('img', { name: 'Reference-style placeholder image' });
  const picture = page.locator('picture').filter({ has: image });
  await expect(picture.locator('source[type="image/avif"]')).toHaveAttribute('srcset', /\.avif/);
  await expect(picture.locator('source[type="image/webp"]')).toHaveAttribute('srcset', /\.webp/);
  await image.scrollIntoViewIfNeeded();
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0);
  await expect(page.getByText('Placeholder caption for the reference image.')).toBeVisible();
});

test('shares the canonical essay URL and restores focus on close', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(essayPath);
  const share = page.getByRole('button', { name: 'Share this essay' });
  await share.focus();
  await page.keyboard.press('Enter');
  await expect(share).toHaveAttribute('aria-expanded', 'true');
  const email = page.getByRole('link', { name: 'Share by email' });
  await page.keyboard.press('Tab');
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute(
    'href',
    `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(canonical)}`,
  );
  const x = page.getByRole('link', { name: 'Share on X (opens in a new tab)' });
  await expect(x).toHaveAttribute(
    'href',
    `https://x.com/intent/post?url=${encodeURIComponent(canonical)}&text=${encodeURIComponent(title)}`,
  );
  await expect(x).toHaveAttribute('target', '_blank');
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByRole('status')).toHaveText('Link copied');
  await expect(page.getByRole('status')).toHaveCSS('text-transform', 'uppercase');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(canonical);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.keyboard.press('Escape');
  await expect(share).toBeFocused();
  await expect(share).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('status')).toBeEmpty();
  await share.click();
  await page.getByRole('button', { name: 'Close share options' }).click();
  await expect(share).toBeFocused();
  await expect(email).toBeHidden();
});

test('Escape closes sharing when clicking the toggle leaves focus outside the tray', async ({
  page,
}) => {
  await page.goto(essayPath);
  const outside = page.getByRole('link', { name: 'Get in touch' });
  const share = page.getByRole('button', { name: 'Share this essay' });
  await outside.focus();
  await share.evaluate((button) => {
    button.addEventListener('mousedown', (event) => event.preventDefault(), { once: true });
  });
  await share.click();
  await expect(share).toHaveAttribute('aria-expanded', 'true');
  await expect(outside).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(share).toHaveAttribute('aria-expanded', 'false');
  await expect(outside).toBeFocused();
});

test('opens contact on demand, retains input and sends within the dialog', async ({ page }) => {
  let challenges = 0;
  await page.route('https://challenges.cloudflare.com/**', (route) => {
    challenges++;
    return route.abort();
  });
  let submissions = 0;
  await page.route('**/api/contact', (route) => {
    submissions++;
    return route.fulfill({
      status: submissions === 1 ? 500 : 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: submissions > 1 }),
    });
  });
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(request.url());
  });
  await page.goto(essayPath);
  const trigger = page.getByRole('link', { name: 'Get in touch' });
  await expect(trigger).toHaveAttribute('href', '/#contact');
  expect(challenges).toBe(0);
  const initialScriptCount = scripts.length;
  await trigger.click();
  const dialog = page.getByRole('dialog', {
    name: 'Happy to talk systems, teams, or AI-assisted delivery.',
  });
  const name = dialog.getByRole('textbox', { name: 'Name' });
  await expect(name).toBeFocused();
  await expect.poll(() => challenges).toBe(1);
  expect(scripts.length).toBeGreaterThan(initialScriptCount);
  await name.fill('Ada Lovelace');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(name).toHaveValue('Ada Lovelace');
  await dialog.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');
  await dialog.getByRole('textbox', { name: 'Message' }).fill('Hello.');
  await dialog.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Message' })).toHaveValue('Hello.');
  await dialog.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(dialog.getByText('Message sent.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close contact form' }).click();
  await expect(trigger).toBeFocused();
});

test.describe('essay without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('keeps contact and plain social share links usable', async ({ page }) => {
    await page.goto(essayPath);
    await expect(page.getByRole('button', { name: 'Share this essay' })).toBeHidden();
    await expect(page.getByRole('link', { name: 'Share by email' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Share on X (opens in a new tab)' })).toBeVisible();
    await page.getByRole('link', { name: 'Get in touch' }).click();
    await expect(page).toHaveURL('/#contact');
  });
});

test('publishes article metadata and a full-size share image', async ({ page, request }) => {
  await page.goto(essayPath);
  const imageUrl = `${canonical}/og.png`;
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', imageUrl);
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    'content',
    'summary_large_image',
  );
  await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute(
    'content',
    '2026-09-14T00:00:00.000Z',
  );
  await expect(page.locator('meta[property="article:modified_time"]')).toHaveAttribute(
    'content',
    '2026-09-20T00:00:00.000Z',
  );
  const schema = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(schema!)).toMatchObject({
    '@type': 'BlogPosting',
    headline: title,
    url: canonical,
    image: imageUrl,
    author: { '@type': 'Person', name: 'Michael Grosser' },
  });
  const image = await request.get(`${essayPath}/og.png`);
  expect(image.ok()).toBeTruthy();
  const png = await image.body();
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  expect((await request.get('/writing/placeholder-draft/og.png')).status()).toBe(404);
});

test('advertises a valid RSS feed containing only published essays', async ({ page, request }) => {
  for (const path of ['/writing', essayPath]) {
    await page.goto(path);
    await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
      'href',
      '/writing/rss.xml',
    );
  }
  const response = await request.get('/writing/rss.xml');
  expect(response.ok()).toBeTruthy();
  const feed = await page.evaluate(
    (xml) => {
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      return {
        version: doc.documentElement.getAttribute('version'),
        error: doc.querySelector('parsererror')?.textContent,
        items: [...doc.querySelectorAll('channel > item')].map((item) =>
          Object.fromEntries([...item.children].map((child) => [child.tagName, child.textContent])),
        ),
      };
    },
    await response.text(),
  );
  expect(feed.error).toBeUndefined();
  expect(feed.version).toBe('2.0');
  expect(feed.items).toEqual([
    {
      title,
      link: canonical,
      guid: canonical,
      pubDate: 'Mon, 14 Sep 2026 00:00:00 GMT',
      description: expect.stringContaining('Placeholder standfirst'),
    },
  ]);
});
