import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.PLAYGROUND_PREVIEW_URL || 'http://127.0.0.1:3000';
const output = process.env.PLAYGROUND_SCREENSHOT_DIR || 'artifacts/portal-play';
const browser = await chromium.launch({
  executablePath: process.env.PLAYGROUND_CHROMIUM || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  await mkdir(output, { recursive: true });
  for (const [name, viewport] of Object.entries({ desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } })) {
    const mobile = name === 'mobile';
    const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/world-portal');
    const portal = page.getByRole('button', { name: 'Play in Portal' });
    await portal.click();
    const game = page.getByRole('region', { name: 'Playable Sanctuary' });
    await game.getByRole('heading', { name: 'Central Lemurian Sanctuary' }).waitFor();
    await game.locator('canvas').waitFor();
    assert.equal(new URL(page.url()).pathname, '/world-portal');
    assert.equal(new URL(page.url()).searchParams.get('play'), 'sanctuary');
    assert.equal(await page.locator('canvas').count(), 1);
    assert.ok(await game.evaluate(e => e.scrollWidth <= e.clientWidth));

    assert.equal(await page.getByRole('navigation', { name: 'Playground', exact: true }).count(), 0);
    const help = game.getByRole('button', { name: 'How to play', exact: true });
    const dialog = page.getByRole('dialog', { name: 'How to play' });
    await help.click();
    await dialog.getByText(/Hold Shift to run/).waitFor();
    await page.keyboard.press('w');
    await page.getByText(/position 0, 0/).waitFor({ state: 'attached' });
    await page.screenshot({ path: output + '/portal-help-' + name + '.png' });
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.ok(await help.evaluate(element => document.activeElement === element));
    assert.equal(await game.getByRole('heading', { name: 'Sanctuary campaign', exact: true }).count(), 0);
    await game.getByText('Campaign, people & XR', { exact: true }).click();
    await game.getByRole('heading', { name: 'Sanctuary campaign', exact: true }).waitFor();
    await game.getByText('Campaign, people & XR', { exact: true }).click();
    await help.focus();

    if (mobile) {
      for (let i = 0; i < 5; i++) await game.getByRole('button', { name: 'Move west' }).tap();
      for (let i = 0; i < 3; i++) await game.getByRole('button', { name: 'Move north' }).tap();
      await game.getByRole('button', { name: 'Play Restore the living garden' }).tap();
    } else {
      for (let i = 0; i < 5; i++) await page.keyboard.press('a');
      for (let i = 0; i < 3; i++) await page.keyboard.press('w');
      await game.getByRole('button', { name: 'Play Restore the living garden' }).waitFor();
      await page.keyboard.press('e');
    }
    for (const action of [
      'Document the existing soil and conditions',
      'Plan diverse, site-appropriate planting and soil cover',
      'Compare repeat observations with the baseline',
    ]) {
      await game.getByRole('button', { name: action }).click();
    }
    await game.getByRole('heading', { name: 'Learning activity complete' }).waitFor();
    await game.getByRole('link', { name: 'Prepare real-world contribution' }).waitFor();
    await game.getByRole('button', { name: 'Close activity' }).click();
    await game.evaluate(element => element.scrollIntoView({ block: 'start' }));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.screenshot({ path: output + '/portal-playing-' + name + '.png' });
    await game.getByRole('button', { name: 'Exit world' }).click();
    await portal.waitFor();
    assert.equal(await portal.evaluate(element => document.activeElement === element), true);
    assert.equal(await page.locator('canvas').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS ' + name + ' Portal play, movement, garden activity, mission link, and exit');
    await page.close();
  }
} finally {
  await browser.close();
}
