'use strict';
// How to play: read aloud, and the title on one line. And short messages that don't cover buttons.
const { test, expect, WIP, saved } = require('./site.js'), { data, TIDY, LOOK } = require('../samples.js');
const look = text => ({ [WIP]: JSON.stringify({ r0: TIDY }), 'vroom-the-vacuum.look': JSON.stringify({ ...LOOK, text }) });
const voice = page => page.addInitScript(() => { self.speechSynthesis.getVoices = () => [{ localService: true, lang: 'en-US', name: 'Made up' }]; }); // as on a phone with its own voice

test('read aloud goes through the steps with the sound off, only when asked', async ({ page, site }) => {
  await page.addInitScript(() => { self.played = 0; const start = self.AudioBufferSourceNode.prototype.start; self.AudioBufferSourceNode.prototype.start = function (...a) { if (a.length === 3) self.played++; return start.apply(this, a); }; }); // only recordings start with a place and a length
  await site.open(page, null); await page.locator('#p0').click(); await expect(page.locator('#how')).toBeVisible(); await page.waitForTimeout(800); expect(await page.evaluate(() => self.played), 'silent until asked').toBe(0);
  const hear = page.locator('#how').getByRole('button', { name: 'Read this aloud' }); await expect(hear.locator('path')).toHaveAttribute('fill', 'currentColor'); await hear.click(); await expect.poll(() => page.evaluate(() => self.played), { timeout: 15_000 }).toBeGreaterThan(1); await expect(page.locator('#how li.on')).toHaveCount(1);
  await page.locator('#hg').click(); const was = await page.evaluate(() => self.played); await page.waitForTimeout(3000); expect(await page.evaluate(() => self.played), 'it stops when the room opens').toBe(was); expect((await saved(page)).mute, 'the sound stays off').toBe(true);
});
for (const width of [320, 360, 390]) for (const text of ['normal', 'xxl']) test(`the title of How to play and its buttons are on one line, ${width} wide, ${text} words`, async ({ page, site }) => {
  await page.setViewportSize({ width, height: 640 }); await site.open(page, data(), { more: look(text) }); await page.locator('#ph').click();
  expect(await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('#how h2')); const t = r.getBoundingClientRect(), [a, b] = [...document.querySelectorAll('#how .fbk')].map(e => e.getBoundingClientRect()); return { lines: r.getClientRects().length, between: a.right <= t.left && t.right <= b.left, level: a.top === b.top && a.bottom > t.top && a.top < t.bottom, clear: b.bottom <= document.querySelector('#how li').getBoundingClientRect().top + 1 }; })).toEqual({ lines: 1, between: true, level: true, clear: true });
});
for (const [width, height] of [[320, 568], [360, 640], [390, 760], [740, 360], [844, 390], [820, 1180], [1440, 900]]) for (const text of ['normal', 'xxl']) test(`short messages don’t cover buttons, ${width} by ${height}, ${text} words`, async ({ page, site }) => {
  await voice(page); await page.setViewportSize({ width, height }); await site.open(page, data(), { more: look(text) });
  const under = (box, where) => page.evaluate(([b, w]) => { const m = document.querySelector(b).getBoundingClientRect(), out = [...document.querySelectorAll(w)].filter(e => e.getClientRects().length).filter(e => { const r = e.getBoundingClientRect(); return Math.min(r.right, m.right) - Math.max(r.left, m.left) > 2 && Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top) > 2; }).map(e => e.id || e.innerText); return m.left < 0 || m.right > innerWidth || m.top < 0 || m.bottom > innerHeight ? [...out, 'past the edge'] : out; }, [box, where]);
  const check = async (name, where, back) => {
    await page.evaluate(() => Kit.toast('Your stars and treasures are back.')); await expect(page.locator('#ktoast')).toHaveClass('on'); await page.waitForTimeout(80); expect(await under('#ktoast', where), name).toEqual([]); await page.evaluate(() => document.querySelector('#ktoast').click());
    if (back) { await page.evaluate(() => history.back()); await expect(page.locator('#backnote')).toHaveClass('on'); expect(await under('#backnote', where), `${name}: Press back again`).toEqual([]); }
  };
  await check('the start', '#hello button', true); await page.locator('#p0').click(); await check('Keep going?', '#hold button', true); await page.locator('#hb button').first().click(); await check('the room', 'header button, footer button', false); await page.locator('#pause').click(); await check('Pause', '#hold button', true);
});
