import { expect, test } from '@playwright/test';

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('opens and closes the mobile menu', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    const about = nav.getByRole('link', { name: 'About' });
    // The label changes ("Open menu" / "Close menu"), the aria-controls doesn't.
    const toggle = page.locator('button[aria-controls="primary-nav"]');

    await expect(about).toBeHidden();

    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(about).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('Escape');
    await expect(about).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();

    await toggle.click();
    await nav.getByRole('link', { name: 'Services' }).click();
    await expect(about).toBeHidden();
    await expect(page).toHaveURL(/#services$/);
  });

  test('loads every image, with the mobile crops', async ({ page }) => {
    await page.goto('/');
    // Scroll down step by step so every lazy image starts loading.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 300) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    });
    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();

    await expect
      .poll(() => page.locator('img').evaluateAll((imgs) => imgs.every((img) => (img as HTMLImageElement).complete)))
      .toBe(true);

    const images = await page
      .locator('img')
      .evaluateAll((imgs) => imgs.map((img) => ({ src: (img as HTMLImageElement).currentSrc, width: (img as HTMLImageElement).naturalWidth })));

    expect(images.length).toBeGreaterThan(10);
    for (const { src, width } of images) {
      expect(width, src).toBeGreaterThan(0);
      expect(src).toMatch(/\/images\/(mobile\/|image-|icon-)/);
    }
  });
});

test('shows the desktop layout at 1440px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await expect(page.locator('button[aria-controls="primary-nav"]')).toBeHidden();
  const nav = page.getByRole('navigation', { name: 'Primary' });
  for (const name of ['About', 'Services', 'Projects', 'Contact']) {
    await expect(nav.getByRole('link', { name })).toBeVisible();
  }

  const hero = page.locator('.hero picture img');
  await expect.poll(() => hero.evaluate((img) => (img as HTMLImageElement).currentSrc)).toContain('/desktop/image-header.jpg');

  // Two columns: the photo is to the right of the heading, on the same band of the page.
  // (The text is vertically centered, so their tops differ on purpose.)
  const heading = await page.getByRole('heading', { name: 'Transform your brand' }).boundingBox();
  const photo = await page.getByRole('img', { name: 'A white egg on a yellow background' }).boundingBox();
  expect(heading && photo).toBeTruthy();
  expect(photo!.x).toBeGreaterThanOrEqual(heading!.x + heading!.width);
  expect(heading!.y).toBeGreaterThan(photo!.y);
  expect(heading!.y + heading!.height).toBeLessThan(photo!.y + photo!.height);
});
