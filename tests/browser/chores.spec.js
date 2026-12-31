'use strict';
// The chores in groups, washing hands, feeding the cat, and washing up after a messy chore.
const { test, expect, WIP, saved, left, wait, play, watchChores, chore, openChore } = require('./site.js'), { data } = require('../samples.js');
const hold = page => page.locator('#hold'), GROUPS = { fun: 3, out: 4, home: 4, care: 3 };
const chores = async (page, site, more = {}, extra) => { await watchChores(page); await site.open(page, data(more), extra); await play(page); await page.locator('#rooms').click(); await page.locator('#tabs [data-t=jobs]').click(); };
// Where a place in a chore's drawing is on the screen.
const at = async (page, [x, y]) => { const v = await page.evaluate(() => { const { W, H } = self.chores.test.v; return { W, H }; }), b = await page.locator('#jc').boundingBox(); return [b.x + x / v.W * b.width, b.y + y / v.H * b.height]; };
const tap = async (page, p) => { await page.mouse.click(...await at(page, p)); await wait(page, 200); };
const spots = page => page.evaluate(() => self.chores.test.job.spots());

for (const [width, height] of [[320, 568], [360, 640], [390, 844], [844, 390]]) test(`every group of chores fits without scrolling at ${width} by ${height}`, async ({ page, site }) => {
  await page.setViewportSize({ width, height }); await chores(page, site);
  const over = () => page.locator('#house').evaluate(e => e.scrollHeight - e.clientHeight), found = { top: await over() };
  await expect(page.locator('#jl button')).toHaveCount(4);
  for (const [g, n] of Object.entries(GROUPS)) { await page.locator(`#jl [data-g=${g}]`).click(); await expect(page.locator('#jl button')).toHaveCount(n); found[g] = await over(); await page.locator('#jup').click(); }
  expect(found).toEqual({ top: 0, fun: 0, out: 0, home: 0, care: 0 });
});
test('the phone’s Back button goes from a group to the four groups, and the Chores tab does too', async ({ page, site }) => {
  await chores(page, site); await page.locator('#jl [data-g=care]').click(); await page.goBack(); await expect(page.locator('#jl button')).toHaveCount(4); await expect(page.locator('#t-jobs')).toBeVisible();
  await page.locator('#jl [data-g=out]').click(); await page.locator('#tabs [data-t=jobs]').click(); await expect(page.locator('#jl button')).toHaveCount(4);
});
test('on Easy, hands are washed with taps alone, one step after another', async ({ page, site }) => {
  await chores(page, site, { lvl: 0, jobs: {} }); await openChore(page, 'hands'); const s = await spots(page);
  await tap(page, s.tap); await expect(page.locator('#jp')).toHaveText('Step 2 of 5'); await tap(page, s.pump); await expect(page.locator('#jp')).toHaveText('Step 3 of 5');
  for (let i = 0; i < 6; i++) await tap(page, s.at); await expect(page.locator('#jp')).toHaveText('Step 4 of 5'); await tap(page, s.tap); await wait(page, 2500); await expect(page.locator('#jp')).toHaveText('Step 5 of 5');
  for (let i = 0; i < 3; i++) await tap(page, s.towel); await wait(page, 2500); await expect(page.locator('#jend')).toContainText('You won a star!'); await expect(page.locator('#jh')).toBeHidden(); expect((await saved(page)).jobs).toEqual({ hands: 1 });
});
test('on Hard, the cat is fed with cat food, and people food never goes in the bowl', async ({ page, site }) => {
  await chores(page, site, { lvl: 2, jobs: {} }); await openChore(page, 'pet'); await wait(page, 300); const s = await spots(page);
  for (const [i, f] of s.order.entries()) if (f !== 'cat') await tap(page, s.shelf[i]); expect((await spots(page)).ph).toBe('pick'); expect((await spots(page)).sc).toBe(0);
  await tap(page, s.shelf[s.order.indexOf('cat')]); expect((await spots(page)).ph).toBe('food'); expect((await chore(page)).finished).toBe(true); await wait(page, 2500); expect((await saved(page)).jobs).toEqual({ pet: 1 });
});
for (const [k, o, words] of [['hands', { ph: 'rinse', side: 0, v: [], t: 0 }, 'Time to rinse.'], ['pet', { ph: 'water', sc: 1, wt: 0 }, 'The food is in. Now the water.']]) test(`${k}: an unfinished one keeps its place`, async ({ page, site }) => {
  await chores(page, site, { lvl: 0 }, { more: { [WIP]: JSON.stringify({ [k]: { ...o, l: 0 } }) } }); await openChore(page, k); await expect(hold(page)).toContainText(words); await hold(page).getByRole('button', { name: 'Keep going' }).click();
  await page.locator('#jx').click(); await hold(page).getByRole('button', { name: 'Leave' }).click(); expect(await left(page, k)).toEqual({ ...o, l: 0 });
});
for (const [k, o] of [['hands', { ph: 'dance', side: 0, v: [], t: 0 }], ['hands', { ph: 'scrub', side: 1, v: [9], t: 0 }], ['pet', { ph: 'water', sc: 0, wt: 0 }], ['pet', { ph: 'food', sc: 99, wt: 0 }]]) test(`${k}: a damaged unfinished one (${JSON.stringify(o)}) is started over`, async ({ page, site }) => {
  await chores(page, site, { lvl: 0 }, { more: { [WIP]: JSON.stringify({ [k]: { ...o, l: 0 } }) } }); await openChore(page, k); await wait(page, 200); await expect(hold(page)).toBeHidden(); await expect(page.locator('#jt')).toBeVisible();
});
test('after a messy chore, washing up is offered, and can be taken or left', async ({ page, site }) => {
  await chores(page, site, { lvl: 0, jobs: {} }); await openChore(page, 'pet'); await chore(page); await wait(page, 2500); await expect(page.locator('#jh')).toBeVisible(); await page.locator('#jd').click(); await expect(page.locator('#jl [data-j=pet]')).toBeVisible();
  await openChore(page, 'pet'); await chore(page); await wait(page, 2500); await page.locator('#jh').click(); await expect(page.locator('#jt')).toHaveText('Wash your hands'); await expect(page.locator('#jend')).toBeHidden();
});
test('progress from 1.12.0 opens just as it was, with room for the two new chores', async ({ page, site }) => {
  const was = data({ jobs: { dishes: 2, plants: 1, laundry: 3 } }); await chores(page, site, { jobs: was.jobs }, { more: { [WIP]: JSON.stringify({ dishes: { ph: 'soap', cp: 2, n: 6, o: [['plate', 0], ['plate', 1], ['cup', 2], ['cup', 3], ['fork', 0], ['fork', 1]], m: [], l: 0 } }) } });
  expect((await saved(page)).jobs).toEqual(was.jobs); await openChore(page, 'dishes'); await expect(hold(page)).toContainText('Keep going?'); expect((await saved(page)).stars).toBe(was.stars);
});
test('on Easy, the bed is made with taps alone', async ({ page, site }) => {
  await chores(page, site, { lvl: 0, jobs: {} }); await openChore(page, 'bed'); await wait(page, 300); const s = await spots(page);
  for (let i = 0; i < 4; i++) await tap(page, s.wait); await wait(page, 2500); await expect(page.locator('#jend')).toContainText('You won a star!'); expect((await saved(page)).jobs).toEqual({ bed: 1 });
});
test('on Hard, a sock that doesn’t match only wiggles, and the right one makes a pair', async ({ page, site }) => {
  await chores(page, site, { lvl: 2, jobs: {} }); await openChore(page, 'fold'); await wait(page, 300); const s = await spots(page), other = s.socks.findIndex(c => c !== s.socks[0]), same = s.socks.findIndex((c, i) => i && c === s.socks[0]);
  const drag = async (a, b) => { await page.mouse.move(...await at(page, a)); await page.mouse.down(); await wait(page, 100); await page.mouse.move(...await at(page, b), { steps: 4 }); await wait(page, 400); await page.mouse.up(); await wait(page, 200); };
  await drag(s.at[0], s.at[other]); expect((await spots(page)).got.filter(Boolean)).toHaveLength(0); await expect(page.locator('#jp')).toHaveText('6 pairs to go');
  await drag(s.at[0], s.at[same]); await expect(page.locator('#jp')).toHaveText('5 pairs to go');
});
test('folding is offered after sorting the laundry, and can be taken or left', async ({ page, site }) => {
  await chores(page, site, { lvl: 0, jobs: {} }); await openChore(page, 'laundry'); await chore(page); await wait(page, 2500); await expect(page.locator('#jh')).toHaveText('Fold the laundry'); await page.locator('#jh').click(); await expect(page.locator('#jt')).toHaveText('Fold the laundry'); await expect(page.locator('#jend')).toBeHidden();
});
for (const [k, o, words] of [['bed', { ph: 2, w: [0, 0, 0, 0] }, '2 of 4 steps are done.'], ['fold', { ph: 'fold', s: [0, 0, 1, 1, 2, 2], g: [1, 1, 1, 1, 1, 1], f: 1, st: 0, a: 0 }, 'The socks are matched.']]) test(`${k}: an unfinished one keeps its place`, async ({ page, site }) => {
  await chores(page, site, { lvl: 0 }, { more: { [WIP]: JSON.stringify({ [k]: { ...o, l: 0 } }) } }); await openChore(page, k); await expect(hold(page)).toContainText(words); await hold(page).getByRole('button', { name: 'Keep going' }).click();
  await page.locator('#jx').click(); await hold(page).getByRole('button', { name: 'Leave' }).click(); expect(await left(page, k)).toEqual({ ...o, l: 0 });
});
for (const [k, o] of [['bed', { ph: 9, w: [0, 0, 0, 0] }], ['bed', { ph: 1, w: [0] }], ['fold', { ph: 'away', s: [0, 0, 1, 1, 2, 2], g: [1, 1, 1, 1, 1, 1], f: 0, st: 0, a: 0 }], ['fold', { ph: 'socks', s: [0, 0, 0, 1, 2, 2], g: [0, 0, 0, 0, 0, 0], f: 0, st: 0, a: 0 }]]) test(`${k}: a damaged unfinished one (${JSON.stringify(o)}) is started over`, async ({ page, site }) => {
  await chores(page, site, { lvl: 0 }, { more: { [WIP]: JSON.stringify({ [k]: { ...o, l: 0 } }) } }); await openChore(page, k); await wait(page, 200); await expect(hold(page)).toBeHidden(); await expect(page.locator('#jt')).toBeVisible();
});
test('progress from 1.13.0 opens just as it was, with room for the two new chores', async ({ page, site }) => {
  const was = data({ jobs: { hands: 2, pet: 1, laundry: 3 } }); await chores(page, site, { jobs: was.jobs }, { more: { [WIP]: JSON.stringify({ pet: { ph: 'water', sc: 1, wt: 0, l: 0 } }) } });
  expect((await saved(page)).jobs).toEqual(was.jobs); await openChore(page, 'pet'); await expect(hold(page)).toContainText('The food is in.'); expect((await saved(page)).stars).toBe(was.stars);
});
