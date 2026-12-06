import { test, expect } from '@playwright/test';

test('the teaser is public in preview and shared gifts; legacy gifts start at clue one', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Make someone smile' }).click();
  await page.getByLabel('From (optional)').fill('Mira');
  const teaser = 'Remember the <blue> door?';
  await page.getByLabel('Envelope teaser').fill(teaser);
  await page.getByLabel('Your message').fill('Meet me there at noon.');
  const next = page.getByRole('button', { name: 'Continue →' });
  await next.click();
  await next.click();
  await page.getByRole('button', { name: 'Play recipient preview' }).click();
  await expect(page.getByRole('heading', { name: 'A gift from Mira' })).toBeVisible();
  await expect(page.locator('.teaser')).toHaveText(teaser);
  await expect(page.locator('#answer, .reveal-message')).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to editor' }).click();
  await page.getByRole('button', { name: 'Create surprise link' }).click();
  await page.goto(await page.locator('#share-link').inputValue());
  await expect(page.locator('.teaser')).toHaveText(teaser);
  await expect(page.getByText('Meet me there at noon.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Open the first clue' }).click();
  await expect(page.getByRole('heading', { name: 'What has keys but cannot open a door?' })).toBeFocused();

  const legacyLink = await page.evaluate(async () => {
    const { decodeGift, encodeGift } = await import('/src/crypto.js');
    const gift = decodeGift(location.hash.slice(3));
    delete gift.teaser;
    return location.pathname + '#g=' + encodeGift(gift);
  });
  await page.goto(legacyLink);
  await expect(page.locator('#answer')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open the first clue' })).toHaveCount(0);
});
