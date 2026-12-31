'use strict';
// Made-up progress for the tests. Never use a real child's. The day is Wednesday, January 6, 2027.
const NOON = '2027-01-06T08:00:00', { version } = require('../scripts/project.js').readApp(require('node:path').join(__dirname, '..'));
// Exactly what version 1.10.1 keeps, for a child who has cleaned two rooms. find: 'off' means no letters or numbers to look for.
const data = (more = {}) => ({ done: { 0: 1, 1: 1 }, stars: 7, skin: 1, mute: true, room: 0, tre: { 3: 1, 5: 2 }, v: 2, bat: 0.8, find: 'off', mix: 1, abc: 1, num: 0, word: 0, name: 0, count: 0, shape: 0, miss: 0, math: 0, own: { hats1: 1 }, hat: 1, walls: { 0: 2 }, rugs: {}, help: 0, ev: 0, pz: 4, pzd: { 0: 1 }, color: 0, sup: 0, lvl: 0, clock: 0, dark: 0, lanes: 0, best: { '0-0': 900 }, jobs: { mow: 1 }, far: 12, snow: 0, caps: 1, animal: 0, tune: 1, seen: 1, ...more });
// A real unfinished living room, 400 by 611: one toy is in the basket, two are still out, and the letters F to J are on the floor.
// c is the floor and d the dust on the furniture, a digit for each spot. 1 is dirty.
const ROOM = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, 'room.json'), 'utf8'));
const TIDY = { ...ROOM, y: ROOM.y.map(t => [...t.slice(0, 3), 1, t[4]]) };
// The same room when only a little is left: the last rows of the floor and a bit of dust.
const NEARLY = { ...TIDY, k: 'off', seq: [], t: [], e: 9, b: [], z: [ROOM.z[0], ROOM.z[1], 1], f: [0, 0, 1, 1, 0], c: '0'.repeat(ROOM.c.length - 40) + '1'.repeat(40), d: '0'.repeat(ROOM.d.length - 30) + '1'.repeat(30) };
const LOOK = { look: 'garden', text: 'normal', contrast: false };
const ideas = () => ({ ok: true, ideas: { limit: 2, week: '2027-01-03', now: [{ id: 'a', idea: 'A louder chime', group: 'Sounds' }, { id: 'b', idea: 'A bigger clock', more: 'For reading across the room.', group: 'Screens' }, { id: 'c', idea: 'More pictures', group: 'Screens' }], planned: [{ id: 'd', idea: 'A weekly look back', version: '9.0.0' }], live: [{ id: 'e', idea: 'A plain comment choice', version: '1.2.0' }] } });

module.exports = { NOON, version, data, ROOM, TIDY, NEARLY, LOOK, ideas };
