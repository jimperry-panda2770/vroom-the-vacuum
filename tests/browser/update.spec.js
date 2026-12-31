'use strict';
// A published update: it waits for a yes, keeps people's information, and a bad one does no harm.
const fs = require('node:fs'), path = require('node:path'), { test, expect, saved, everything, WIP, sheet, play, left } = require('./site.js'), { data, TIDY } = require('../samples.js');
const NEXT = '99.1.0', VOICES = 'vroom-the-vacuum-voice-1', look = page => page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()).catch(() => {})), version = page => page.evaluate(() => APP.version), HOME = data(), names = page => page.evaluate(() => caches.keys()), bar = page => page.locator('#update');

test('an update waits, says what it brings, and installs after a yes. Everything saved is still there', async ({ page, site }) => {
  await site.open(page, HOME); await site.ready(page); const before = await everything(page); site.publish(NEXT, 'A calmer Today.'); site.edit('game.js', 'Pick a room', 'Choose a room'); await look(page); await expect(bar(page)).toContainText(`Update ready: ${site.app.version} to ${NEXT}`); await expect(bar(page)).toContainText('A calmer Today.');
  await page.reload(); expect(await version(page), 'reloading does not install it').toBe(site.app.version); await bar(page).getByRole('button', { name: 'Update now' }).click(); await expect(bar(page)).toContainText(`Updated to version ${NEXT}`); expect(await version(page)).toBe(NEXT); expect(await everything(page)).toEqual({ ...before, 'vroom-the-vacuum.version': JSON.stringify(NEXT) }); expect((await names(page)).sort()).toEqual([VOICES, `vroom-the-vacuum-${NEXT}`].sort());
  await bar(page).getByRole('button', { name: 'OK' }).click(); await page.reload(); await page.locator('#p0').waitFor(); await expect(bar(page)).toBeEmpty();
});

test('Later leaves everything alone', async ({ page, site }) => { await site.open(page, HOME); await site.ready(page); site.publish(NEXT); await look(page); await bar(page).getByRole('button', { name: 'Later' }).click(); await expect(bar(page)).toBeEmpty(); expect(await version(page)).toBe(site.app.version); await page.evaluate(() => Kit.ACTIONS.news()); await expect(sheet(page)).toContainText('Ready to install'); });

test('after the app is fully closed the update may finish, and it says so', async ({ page, context, site }) => {
  await site.open(page, HOME); await site.ready(page); site.publish(NEXT); await look(page); await expect(bar(page)).toContainText('Update ready'); await page.close(); const again = await context.newPage(); await again.clock.install({ time: new Date('2027-01-06T08:00:00') });
  await expect(async () => { await again.goto('about:blank'); await again.goto(site.url); expect(await version(again)).toBe(NEXT); }).toPass(); expect(await saved(again)).toEqual(HOME); expect(await saved(again, 'vroom-the-vacuum.version')).toBe(NEXT);
});

test('an update that fails to download is dropped, the old version keeps working, and it tries again', async ({ page, context, site, errors }) => {
  await site.open(page, HOME); await site.ready(page); site.publish(NEXT); site.broken.add('game.js'); await look(page); await page.waitForTimeout(800); await expect(bar(page)).toBeEmpty(); await context.setOffline(true); await page.reload(); await expect(page.locator('#p0')).toBeVisible(); expect(await version(page)).toBe(site.app.version); await context.setOffline(false);
  site.broken.clear(); await look(page); await expect(bar(page)).toContainText('Update ready'); errors.length = 0; // the browser reports the failed download as an error
});

test('new files are never mixed with old ones, even when the browser has its own copies', async ({ browser, site }) => {
  // Blocking the internet turns off the browser's own file copies, so this test opens a separate window that keeps them.
  const context = await browser.newContext(), page = await context.newPage(); await site.open(page, HOME); await site.ready(page); site.publish(NEXT); fs.appendFileSync(path.join(site.root, 'kit.css'), '\n#p0 { letter-spacing: 7px !important; }\n'); expect(await page.evaluate(async () => (await (await fetch('kit.css?x', { cache: 'force-cache' })).text()).includes('7px !important')), 'this version still has the old file').toBe(false);
  await look(page); await bar(page).getByRole('button', { name: 'Update now' }).click(); await expect(bar(page)).toContainText('Updated to version'); await expect(page.locator('#p0')).toHaveCSS('letter-spacing', '7px'); await context.close();
});

test('our other apps’ offline copies are never removed', async ({ page, site }) => {
  const others = ['needs-list-1.3.0', 'food-roulette-2.9.1', 'stardust-2048-1.9.0', 'chore-pay-1.0.0', 'something-else']; await site.open(page, HOME); await site.ready(page); await page.evaluate(async list => { for (const n of [...list, 'vroom-the-vacuum-0.0.1']) await (await caches.open(n)).put('x', new Response('kept')); }, others); site.publish(NEXT); await look(page); await bar(page).getByRole('button', { name: 'Update now' }).click(); await expect(bar(page)).toContainText('Updated to version'); expect((await names(page)).sort()).toEqual([...others, VOICES, `vroom-the-vacuum-${NEXT}`].sort());
});

test('in the middle of a room, an update waits with a dot on Rooms, and the room is still there after it', async ({ page, site }) => {
  await site.open(page, data(), { more: { [WIP]: JSON.stringify({ r0: TIDY }) } }); await site.ready(page); await play(page); await page.locator('#hold').getByRole('button', { name: 'Keep going' }).click(); site.publish(NEXT, 'A garage.'); await look(page); await expect(page.locator('#rooms')).toHaveClass(/dot/); await expect(bar(page)).toBeEmpty(); await page.locator('#rooms').click(); await expect(bar(page)).toContainText('A garage.'); await bar(page).getByRole('button', { name: 'Update now' }).click(); await expect(bar(page)).toContainText(`Updated to version ${NEXT}`); expect((await left(page)).c).toBe(TIDY.c); expect((await saved(page)).stars).toBe(7);
});
test('an update doesn’t download the voices again', async ({ page, site }) => {
  await site.open(page, HOME); await site.ready(page); for (const f of ['voice.mp3', 'voice2.mp3']) site.broken.add(f); site.publish(NEXT); await look(page); await bar(page).getByRole('button', { name: 'Update now' }).click(); await expect(bar(page)).toContainText('Updated to version'); expect(await page.evaluate(async () => (await fetch('voice.mp3')).ok)).toBe(true);
});
