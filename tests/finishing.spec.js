import { test, expect } from '@playwright/test';

test('example opens two real clues and the reveal follows the receiver preference', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.getByRole('button',{name:'Open an example gift'}).click();
  const preference=page.getByLabel('Animate the reveal');
  await expect(preference).not.toBeChecked();
  await preference.check();
  await page.getByRole('button',{name:'Open the first clue'}).click();
  for (const [index,answer] of ['piano','smile'].entries()) {
    await expect(page.locator('.clue-count')).toHaveText(`CLUE ${index+1} OF 2`);
    await page.locator('#answer').fill(answer);
    await page.locator('#answer').press('Enter');
  }
  await expect(page.locator('.celebrate h1')).toHaveText('Coffee is on me.');
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await page.locator('.opened .flap').evaluate(e=>getComputedStyle(e).animationName)).toBe('none');
  await page.getByRole('button',{name:'Play again'}).click();
  await expect(preference).toBeHidden();
});

test('scheduled gift offers a local printable QR and opens on time in another time zone',async ({page,browser})=>{
  await page.clock.install({time:new Date('2030-03-01T12:00:00Z')});
  await page.goto('/');
  await page.getByRole('button',{name:'Make someone smile'}).click();
  await page.getByLabel('Your message').fill('Meet me for lunch.');
  const next=page.getByRole('button',{name:'Continue →'});
  await next.click();
  await next.click();
  const localDate=page.getByLabel('Scheduled opening');
  await localDate.fill('2029-03-01T12:01');
  await page.getByRole('button',{name:'Create surprise link'}).click();
  await expect(page.locator('.toast')).toContainText('future opening time');
  const instant=Date.parse('2030-03-02T10:00:00Z');
  const localTime=await page.evaluate(ms=>{
    const date=new Date(ms);
    return new Date(ms-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  },instant);
  await localDate.fill(localTime);
  await page.getByRole('button',{name:'Create surprise link'}).click();
  await page.getByText('QR code for printing').click();
  await expect(page.getByAltText('QR code for this gift link')).toBeVisible();
  const download=page.waitForEvent('download');
  await page.getByRole('link',{name:'Download QR image'}).click();
  expect((await download).suggestedFilename()).toBe('cluehug-gift-qr.png');
  const context=await browser.newContext({timezoneId:'America/New_York'});
  try {
    const receiver=await context.newPage();
    await receiver.clock.install({time:new Date(instant-60000)});
    await receiver.goto(await page.locator('#share-link').inputValue());
    await expect(receiver.locator('#opening-status')).toContainText('5:00');
    const open=receiver.getByRole('button',{name:'Open the first clue'});
    await expect(open).toBeDisabled();
    await expect(receiver.locator('#answer')).toHaveCount(0);
    await receiver.clock.fastForward(61000);
    await expect(open).toBeEnabled();
    await open.click();
    await expect(receiver.locator('#answer')).toBeVisible();
  } finally {
    await context.close();
  }
});
