import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 5195 } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
  for (const [width, height] of [[1440, 900], [390, 844], [844, 390], [320, 640]]) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: width === 1440 ? 'no-preference' : 'reduce',
      hasTouch: width === 390 || width === 844,
    });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', res => { if (res.status() >= 400) errors.push(res.url()); });
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector('.next svg');
    await page.evaluate(() => document.fonts.ready);
    if (width === 320) assert.notEqual(await page.locator('body').evaluate(e => getComputedStyle(e).cursor), 'none');
    await page.click('.menu-btn');
    await page.waitForSelector('.menu.open');
    assert(await page.locator('.menu a').evaluateAll(links => links.every(link => {
      const rect = link.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= innerHeight;
    })));
    await page.keyboard.press('Escape');
    await page.click('.previous');
    assert.equal(await page.innerText('.featured'), 'SYNTHETIC DAWN');
    await page.click('.next');
    await page.click('.featured');
    for (const title of ['NEON PULSE', 'AFTERIMAGE', 'LIMINAL', 'SYNTHETIC DAWN']) {
      assert.equal(await page.innerText('#dialog-title'), title);
      await page.locator('dialog img').evaluate(img => img.decode());
      assert(await page.locator('dialog').evaluate(d => d.scrollWidth === d.clientWidth));
      assert(await page.locator('video').isHidden());
      await page.click('.dialog-next');
    }
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog', { state: 'hidden' });
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined });
      document.execCommand = () => false;
    });
    await page.click('.copy-email');
    assert.match(await page.innerText('.copy-email'), /复制失败/);
    assert.deepEqual(errors, []);
    console.log('PASS', width, height);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
