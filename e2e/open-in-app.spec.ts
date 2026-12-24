import { test, expect } from '@playwright/test';
import { createShareUrl, DEFAULT_LAYERS } from '../src/utils/viewState';

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

test('desktop visitors do not see the iOS app banner', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('open-in-app-banner')).toHaveCount(0);
});

test.describe('iPhone website', () => {
  test.use({ userAgent: iphone, viewport: { width: 390, height: 844 } });

  test('shared links offer the installed app and keep the website usable', async ({ page, baseURL }) => {
    const share = createShareUrl(baseURL!, {
      date: new Date('2026-06-21T04:00:00Z'),
      city: { id: 'shanghai', name: 'Shanghai', country: 'China', lat: 31.23, lng: 121.47, timezone: 'Asia/Shanghai' },
      view: '3d-globe', layers: { ...DEFAULT_LAYERS },
    });
    await page.goto(share, { waitUntil: 'domcontentloaded' });
    const banner = page.getByTestId('open-in-app-banner');
    await expect(banner).toBeVisible();
    await expect(banner.getByRole('link', { name: 'Open in Daylight Atlas' })).toHaveAttribute('href', /^daylightatlas:\/\/view#atlas=/);
    await expect(page.getByRole('button', { name: 'City details for Shanghai' })).toBeVisible();
    await banner.getByRole('button', { name: 'Dismiss app banner' }).click();
    await expect(banner).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId('open-in-app-banner')).toHaveCount(0);
  });
});
