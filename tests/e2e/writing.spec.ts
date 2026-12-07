import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const essayPath = '/writing/placeholder-essay';
const title = 'Placeholder essay title for testing the wrapping of long article headlines';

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
