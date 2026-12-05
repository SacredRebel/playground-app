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
    await hub.getByRole('searchbox', { name: 'Search missions or places' }).fill(title);
    await hub.getByRole('button', { name: 'Submit portal search' }).click();
    await page.getByRole('heading', { name: title, exact: true }).waitFor();

    await page.goBack();
    const search = hub.getByRole('searchbox', { name: 'Search missions or places' });
    await search.fill('orchard');
    await hub.getByRole('link', { name: 'Community Orchard', exact: true }).waitFor();
    await search.press('Escape');
    assert.equal(await hub.getByRole('link', { name: 'Community Orchard', exact: true }).count(), 0);
    if (mobile) {
      await search.fill('orch');
      await hub.getByRole('link', { name: 'Community Orchard', exact: true }).tap();
    } else {
      await search.fill('Community Orchard');
      await search.press('Enter');
    }
    await page.getByRole('button', { name: 'Community Orchard', exact: true, pressed: true }).waitFor();
    await page.getByText(/m to Community Orchard/).waitFor();
    await page.getByRole('region', { name: 'Village guide' }).screenshot({ path: output + '/lemuria-orchard-guide-' + name + '.png' });
    assert.match(page.url(), /district=orchard#village-guide$/);
    await page.reload();
    await page.getByRole('button', { name: 'Community Orchard', exact: true, pressed: true }).waitFor();
    const guide = page.getByRole('region', { name: 'Village guide' });
    await guide.getByRole('button', { name: 'Market Square' }).click();
    assert.match(page.url(), /district=market#village-guide$/);
    await page.reload();
    await guide.getByRole('button', { name: 'Market Square', pressed: true }).waitFor();

    await page.goBack();
    await map.locator('.hub-map-point').nth(3).waitFor();
    await page.route('**/worlds/lemurian-sanctuary/manifest.json', route => route.fulfill({ status: 503 }), { times: 1 });
    await map.click();
    await page.getByRole('alert').filter({ hasText: 'Sanctuary unavailable' }).waitFor();
    const modelPath = '/worlds/lemurian-sanctuary/sanctuary.glb';
    await page.route('**' + modelPath, route => route.fulfill({ status: 503 }), { times: 1 });
    await page.getByRole('button', { name: 'Retry loading Sanctuary' }).click();
    const retryModel = page.getByRole('button', { name: 'Retry 3D Sanctuary' });
    await retryModel.waitFor();
    const modelResponse = page.waitForResponse(response => response.url().endsWith(modelPath) && response.ok());
    await retryModel.click();
    await modelResponse;
    await retryModel.waitFor({ state: 'hidden' });

    const north = page.getByRole('button', { name: 'Move north', exact: true });
    await north.scrollIntoViewIfNeeded();
    const box = await north.boundingBox();
    assert.ok(box);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const marker = page.getByTitle('Your location', { exact: true });
    const start = await marker.evaluate(element => parseFloat(element.style.top));
    const cdp = mobile ? await page.context().newCDPSession(page) : null;
    try {
      if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      else { await page.mouse.move(x, y); await page.mouse.down(); }
      await page.waitForFunction(initial => {
        const marker = document.querySelector('[title="Your location"]');
        return marker && initial - parseFloat(marker.style.top) > 3;
      }, start);
    } finally {
      if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      else await page.mouse.up();
    }
    const stopped = await marker.getAttribute('style');
    await page.waitForTimeout(350);
    assert.equal(await marker.getAttribute('style'), stopped);

    await page.getByRole('heading', { name: 'Village guide' }).waitFor();
    assert.ok(page.url().endsWith('#village-guide'));
    await page.getByRole('button', { name: 'Return to playable Sanctuary' }).click();
    await page.getByRole('heading', { name: 'Central Lemurian Sanctuary', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Move north' }).click();
    await page.getByText(/position 0, -1/).waitFor();
    assert.deepEqual(errors.filter(error => !error.startsWith("Could not load /worlds/lemurian-sanctuary/sanctuary.glb:")), []);
    console.log('PASS ' + name + ' navigation, district and mission search, waypoints, manifest and model recovery, held movement, and Sanctuary movement');
    await page.close();
  }
} finally {
  await browser.close();
}
