import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.PLAYGROUND_PREVIEW_URL || 'http://127.0.0.1:3000';
const output = process.env.PLAYGROUND_SCREENSHOT_DIR || 'artifacts/portal-handoff';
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
    const hub = page.locator('.portal-hub');
    await hub.getByRole('heading', { name: 'The World Portal' }).waitFor();
    const map = hub.getByRole('link', { name: 'Open village map' });
    await map.locator('.hub-map-point').nth(3).waitFor();
    assert.equal(await map.locator('.hub-map-point').count(), 4);
    assert.ok(await hub.evaluate(element => element.scrollWidth <= document.documentElement.clientWidth));

    const menu = hub.getByRole('button', { name: 'Playground menu' });
    const nav = hub.getByRole('navigation', { name: 'Playground', exact: true });
    if (mobile) {
      assert.equal(await nav.isVisible(), false);
      await menu.click();
      assert.equal(await menu.getAttribute('aria-expanded'), 'true');
      await nav.getByRole('link', { name: 'Settings' }).waitFor();
      await menu.click();
      assert.equal(await nav.isVisible(), false);
    } else {
      assert.ok(await nav.isVisible());
    }

    const title = await hub.locator('.hub-mission strong').first().innerText();
    await hub.screenshot({ path: output + '/lemuria-portal-' + name + '.png' });
    await hub.getByRole('searchbox', { name: 'Search missions' }).fill(title);
    await hub.getByRole('button', { name: 'Submit mission search' }).click();
    await page.getByRole('heading', { name: title, exact: true }).waitFor();

    await page.goBack();
    await map.click();
    await page.getByRole('heading', { name: 'Village guide' }).waitFor();
    assert.ok(page.url().endsWith('#village-guide'));
    await page.getByRole('button', { name: 'Return to playable Sanctuary' }).click();
    await page.getByRole('heading', { name: 'Central Lemurian Sanctuary', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Move north' }).click();
    await page.getByText(/position 0, -1/).waitFor();
    assert.deepEqual(errors, []);
    console.log('PASS ' + name + ' navigation, 4 district markers, mission search, and Sanctuary movement');
    await page.close();
  }
} finally {
  await browser.close();
}
