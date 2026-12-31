'use strict';
// Offline use, the service worker and installing.
const fs = require('node:fs'), { test, expect, FOLDER, WIP, saved, sheet, play, grown } = require('./site.js'), { data, TIDY } = require('../samples.js'), { offlineFiles } = require('../../scripts/project.js');

test('every file is kept on the device, in this app’s own folder, and the voices apart from the rest', async ({ page, site }) => {
  await site.open(page); await site.ready(page); const state = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready, kept = {}; for (const n of await caches.keys()) kept[n] = (await (await caches.open(n)).keys()).map(q => new URL(q.url).pathname).sort(); return { scope: new URL(r.scope).pathname, kept }; });
  const sw = fs.readFileSync(`${site.root}/sw.js`, 'utf8'), at = f => `/${FOLDER}/${f === './' ? '' : f}`; expect(state.scope).toBe(at('./')); expect(state.kept).toEqual({ [`vroom-the-vacuum-${site.app.version}`]: offlineFiles(sw).map(at).sort(), 'vroom-the-vacuum-voice-1': [...sw.matchAll(/'(voice\d?\.mp3)'/g)].map(m => at(m[1])).sort() });
});

test('without a signal it opens, saves, and shows every screen', async ({ page, context, site }) => {
  await site.open(page, data(), { more: { [WIP]: JSON.stringify({ r0: TIDY }) } }); await site.ready(page); await context.setOffline(true); await page.reload(); await play(page); await expect(page.locator('#hold')).toContainText('Keep going?'); await page.locator('#hold').getByRole('button', { name: 'Keep going' }).click(); await page.locator('#rooms').click(); for (const t of ['rooms', 'jobs', 'puzz', 'deco', 'vacs', 'tres', 'grown']) { await page.locator(`#tabs [data-t=${t}]`).click(); await expect(page.locator(`#t-${t}`)).toBeVisible(); }
  for (const name of ['Text size and backup', 'Share this app', 'Put it on your phone', /^What’s new/, 'About this app']) { await grown(page, name); await expect(sheet(page).locator('h2')).toBeVisible(); await page.keyboard.press('Escape'); }
  const second = await context.newPage(); await second.goto(`${site.url}?from=home`); await expect(second.locator('#hello')).toBeVisible(); expect(await page.evaluate(async () => (await Promise.all(['qr.svg', 'icon-512.png', 'voice.mp3', 'voice2.mp3', 'voice3.mp3', 'fredoka-700.woff2'].map(f => fetch(f)))).every(r => r.ok))).toBe(true);
});

test('a backup can be saved and brought back without a signal', async ({ page, context, site }) => {
  await site.open(page); await site.ready(page); await context.setOffline(true); await page.reload(); await grown(page, 'Text size and backup'); const [file] = await Promise.all([page.waitForEvent('download'), sheet(page).getByRole('button', { name: 'Save a backup' }).click()]), text = fs.readFileSync(await file.path());
  await page.evaluate(k => { const s = JSON.parse(localStorage[k]); s.stars = 0; localStorage[k] = JSON.stringify(s); }, site.key); await page.reload(); await expect(page.locator('#stars')).toHaveText('0'); await grown(page, 'Text size and backup'); await sheet(page).locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: text }); await expect(page.locator('#ktoast')).toHaveText('Your stars and treasures are back.'); expect((await saved(page)).stars).toBe(7);
});

test('Chromium says the app can be installed', async ({ page, context, site }) => {
  await site.open(page); await site.ready(page); const tools = await context.newCDPSession(page), { errors, data: text } = await tools.send('Page.getAppManifest'); expect(errors).toEqual([]); expect(JSON.parse(text).name).toBe('Vroom the vacuum');
  const { installabilityErrors } = await tools.send('Page.getInstallabilityErrors'); expect(installabilityErrors.map(e => e.errorId).filter(id => id !== 'in-incognito')).toEqual([]); // tests always run in a private window
});

test('nothing is loaded from outside the app’s folder', async ({ page, site }) => { const asked = []; page.on('request', r => { if (r.url().startsWith('http')) asked.push(new URL(r.url()).pathname); }); await site.open(page); await site.ready(page); expect(asked.length).toBeGreaterThan(5); expect(asked.filter(p => !p.startsWith(`/${FOLDER}/`))).toEqual([]); });
