'use strict';
/* Gives every test its own copy of the app, on its own address, in a folder like GitHub Pages uses.
   The copy can be changed while the app is open, which is how a published update looks to a phone. */
const base = require('@playwright/test'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { serve } = require('../../scripts/serve.js'), { readApp } = require('../../scripts/project.js');
const ROOT = path.join(__dirname, '..', '..'), APP = readApp(ROOT), FOLDER = 'vroom-the-vacuum', KEY = 'vroom1';
const { NOON, ROOM, data } = require('../samples.js');
const { expect } = base;
const SKIP = /^(node_modules|\.git|test-results|playwright-report|docs)([\\/]|$)/;

const test = base.test.extend({
  // Every page is watched for errors and blocked content. A test that expects some can empty the list.
  errors: [async ({ context }, use) => {
    const errors = [];
    const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
    context.on('page', watch);
    await use(errors);
    base.expect(errors, 'errors in the page').toEqual([]);
  }, { auto: true }],

  site: async ({ context, errors }, use) => {
    void errors;
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pwa-site-')), broken = new Set(), outside = [];
    fs.cpSync(ROOT, root, { recursive: true, filter: from => !SKIP.test(path.relative(ROOT, from)) });
    const server = await serve({ getRoot: () => root, folder: FOLDER, answer: name => (broken.has(name) ? 500 : 0) });
    // Nothing in a test may reach the internet. Any attempt is written down.
    // The app's own security policy stops outside requests too, and a blocked one shows up as an error.
    await context.route(url => url.origin !== new URL(server.url).origin && /^https?:/.test(url.href), route => { outside.push({ url: route.request().url(), body: route.request().postData() }); return route.abort(); });

    const site = {
      url: server.url, root, broken, outside, app: APP,
      edit(name, from, to) { const file = path.join(root, name), text = fs.readFileSync(file, 'utf8'), next = text.replace(from, to); if (next === text) throw new Error(`Nothing changed in ${name}`); fs.writeFileSync(file, next); },
      // Publishes a new version, the way a release would.
      publish(version, main = 'Something new.') {
        site.edit('version.js', /\n {2}version: '[^']+'/, `\n  version: '${version}'`);
        site.edit('version.js', 'notes: [', `notes: [\n    { version: '${version}', date: 'January 1, 2027', main: '${main}', items: ['${main}'] },`);
      },
      // Opens the game at a fixed day and time, with what was already saved. Use null for a brand new device.
      // more: other things already on the device.
      async open(page, start = data(), { more = {} } = {}) {
        await page.clock.install({ time: new Date(NOON) }); await page.goto(`${server.url}icon-192.png`);
        await page.evaluate(([k, d, m]) => { if (d) localStorage.setItem(k, typeof d === 'string' ? d : JSON.stringify(d)); for (const [n, v] of Object.entries(m)) localStorage.setItem(n, v); }, [KEY, start, more]);
        await page.goto(server.url); await page.locator('#list, #hello').first().waitFor({ state: 'attached' }); await page.waitForTimeout(80);
      },
      // Waits until the app is saved on the device and in charge of its own page.
      ready: page => page.evaluate(async () => { await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(done => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true })); }),
      key: KEY
    };
    await use(site);
    base.expect(outside, 'requests to other websites').toEqual([]);
    await server.close(); fs.rmSync(root, { recursive: true, force: true });
  }
});

const raw = (page, key) => page.evaluate(k => localStorage.getItem(k), key), saved = async (page, key = KEY) => JSON.parse(await raw(page, key));
const everything = page => page.evaluate(() => ({ ...localStorage }));
const sheet = page => page.locator('dialog#ksheet'), feed = page => page.locator('dialog#kfeed'), toast = page => page.locator('#ktoast'), hint = page => page.locator('#hint'), wait = (page, ms) => page.clock.runFor(ms);
// Starts cleaning from the start screen, without sound.
const play = async page => { await page.locator('#p0').click(); if (await page.locator('#how').isVisible()) await page.locator('#hg').click(); await expect(page.locator('#intro')).toBeHidden(); };
// What the game keeps about an unfinished room. It is written when someone pauses.
const WIP = 'vroom-wip', left = async (page, key = 'r0') => (await saved(page, WIP))?.[key];
// Where a spot in the room is on the screen. W and H are the size of the room, which an unfinished one keeps.
const spot = async (page, { W, H } = ROOM) => { const r = await page.locator('#game').boundingBox(), s = Math.min(r.width / W, r.height / H), ox = (r.width - W * s) / 2, oy = (r.height - H * s) / 2; return (x, y) => [r.x + ox + x * s, r.y + oy + y * s]; };
// Drags through a list of spots, letting the vacuum keep up.
const drag = async (page, at, spots, ms = 40) => { await page.mouse.move(...at(...spots[0])); await page.mouse.down(); await wait(page, ms); for (const p of spots.slice(1)) { await page.mouse.move(...at(...p)); await wait(page, ms); } await page.mouse.up(); };
const percent = async page => parseInt(await page.locator('#pct').innerText(), 10);
// Finishes a chore the way a child would, but much faster. chores.js tells where the next thing to do is, for tests like this. Call watch() before opening the game.
const watchChores = page => page.addInitScript(() => { let make; Object.defineProperty(self, 'Chores', { configurable: true, set(f) { make = f; }, get() { return api => (self.chores = make(api)); } }); });
const chore = (page, most = 12_000) => page.evaluate(limit => {
  const { test: t, frame } = self.chores, { ptr } = t, { draw, over } = t.job, job = t.job; ptr.touch = false; job.draw = job.over = () => {}; let i = 0, still = 0, was = -1, stray = 0, to = [0, 0];
  const go = (x, y) => { ptr.x = x; ptr.y = y; if (!ptr.on) { ptr.on = true; job.down?.(); } }, stop = () => { if (ptr.on) { ptr.on = false; job.up?.(); } }, step = (n = 1) => { for (let k = 0; k < n && !t.v.ended; k++) { frame(.033); i++; } };
  while (i < limit && !t.v.ended) {
    const b = job.bot() || {}, { cam, W, H } = t.v, p = job.progress(); still = p === was ? still + 1 : 0; was = p; if (still > 45 && !stray) { stray = 30; to = [Math.random() * W, Math.random() * H]; still = 0; }
    if (b.tap) { stop(); document.querySelector(b.tap)?.click(); } else if (b.tapAt) { stop(); go(...b.tapAt); stop(); } else if (b.drag) { stop(); go(...b.drag[0]); step(2); go(...b.drag[1]); step(14); stop(); }
    else if (b.push) { const [l, q] = b.push, d = Math.hypot(q.x - l.x, q.y - l.y) || 1, u = [(q.x - l.x) / d, (q.y - l.y) / d]; stop(); go(l.x - u[0] * 26, l.y - u[1] * 26); step(2); for (let k = 0; k < 24 && ptr.on; k++) { go(l.x + u[0] * 30, l.y + u[1] * 30); step(); if (l.in) break; } stop(); }
    else if (stray) { stray--; go(...to); } else if (b.near) go(b.near.x - cam.x, b.near.y - cam.y); else if ('sx' in b) go(b.sx, b.sy); else stop();
    step();
  }
  stop(); job.draw = draw; job.over = over; return { finished: t.v.ended, frames: i, progress: Math.round(job.progress() * 100) };
}, most);
// Chores are in groups. From Rooms, Chores, this opens a chore’s group if needed, then the chore.
const GROUP = { house: 'fun', endless: 'fun', ride: 'fun', company: 'fun', mow: 'out', rake: 'out', car: 'out', snow: 'out', laundry: 'home', plants: 'home', dishes: 'care', hands: 'care', pet: 'care', pizza: 'care', bed: 'home', fold: 'home' };
const openChore = async (page, k) => { const tile = page.locator(`#jl [data-j=${k}]`); if (!await tile.isVisible()) { if (await page.locator('#jup').isVisible()) await page.locator('#jup').click(); await page.locator(`#jl [data-g=${GROUP[k]}]`).click(); } await tile.click(); };
// Goes from Help to the grown-ups part, and answers its question.
const grown = async (page, name) => {
  if (!await sheet(page).isVisible()) await page.locator(await page.locator('#hello').isVisible() ? '#hello [data-do=help]' : '#house [data-do=help]').click();
  await sheet(page).getByRole('button', { name: 'For grown-ups' }).click(); const ask = sheet(page).getByLabel(/What is/);
  if (await ask.count()) { const [a, b] = (await sheet(page).locator('.field').innerText()).match(/\d+/g); await ask.fill(String(a * b)); await ask.press('Enter'); }
  await expect(sheet(page).locator('h2')).toHaveText('For grown-ups'); if (name) await sheet(page).locator('.menu').getByRole('button', { name }).click();
};
// Answers from outside services, made up here. Nothing in a test reaches the real ones.
const answer = async (page, address, reply) => { const got = []; await page.context().route(`${address}**`, route => { got.push({ url: route.request().url(), body: route.request().postData() }); const r = reply(got.length); return r === 'offline' ? route.abort() : route.fulfill({ json: r, headers: { 'Access-Control-Allow-Origin': '*' } }); }); return got; };

module.exports = { test, expect, APP, ROOT, FOLDER, KEY, WIP, raw, saved, everything, left, sheet, feed, toast, hint, wait, play, spot, drag, percent, watchChores, chore, grown, answer, openChore };
