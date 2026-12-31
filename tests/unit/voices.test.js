'use strict';
// The recorded voices: every line has a place in a recording and words for its caption, and a changed file gets a new number.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), vm = require('node:vm');
const { ROOT } = require('./helpers.js'), read = name => fs.readFileSync(path.join(ROOT, name), 'utf8'), sw = read('sw.js'), game = read('game.js'), chores = read('chores.js');
const FILES = [...sw.matchAll(/'(voice2?\.mp3)'/g)].map(m => m[1]), clips = name => JSON.parse(new RegExp(`const ${name}=(\\{[^}]+\\})`).exec(game)[1]), VO = clips('VO'), VO2 = clips('VO2');
const box = {}; box.self = box; vm.createContext(box); vm.runInContext(read('captions.js'), box); const CAPTIONS = { ...box.CAPTIONS };

test('sw.js keeps every voice file', () => { assert.deepEqual([...FILES].sort(), fs.readdirSync(ROOT).filter(f => /^voice.*\.mp3$/.test(f)).sort()); });
test('every line has a place, one after the other, and none is in both recordings', () => { for (const [name, list] of [['VO', VO], ['VO2', VO2]]) { let end = -1; for (const [k, [at, long]] of Object.entries(list).sort((a, b) => a[1][0] - b[1][0])) { assert.ok(at >= end, `${name}: ${k} begins before the last one ends`); assert.ok(long > 0.2 && long < 15, `${name}: ${k}`); end = at + long; } } assert.deepEqual(Object.keys(VO).filter(k => k in VO2), []); });
test('every caption has a recording', () => { assert.deepEqual(Object.keys(CAPTIONS).filter(k => !(k in VO) && !(k in VO2)), []); });
test('every line without a caption is a letter, a number, a word, a shape, or part of the walkthrough, which shows its own words', () => { const odd = Object.keys({ ...VO, ...VO2 }).filter(k => !(k in CAPTIONS) && !/^([A-Z]|\d+|w-[A-Z]+|hi|h[1-5])$/.test(k)); assert.deepEqual(odd.sort(), SHAPES()); });
function SHAPES() { return [...new Set([.../const SHAPES=\[(.+)\];?$/m.exec(game)[1].matchAll(/\['([a-z]+)','#/g)].map(m => m[1]))].sort(); }
test('every chore’s lines are recorded', () => { const used = [...chores.matchAll(/\b(?:voice|dv): '([a-z]+)'/g), ...chores.matchAll(/voice\(\['([a-z]+)'\]/g)].map(m => m[1]); assert.ok(used.length > 10); assert.deepEqual(used.filter(k => !(k in VO) && !(k in VO2)), []); });
// People keep the voices through updates. So a changed file reaches them only when VOICE_NO in sw.js goes up. Then put the new number and fingerprint here.
test('the voice files haven’t changed without a new number', () => { const print = crypto.createHash('sha256'); for (const f of FILES) print.update(fs.readFileSync(path.join(ROOT, f))); assert.deepEqual([/VOICE_NO = (\d+)/.exec(sw)[1], print.digest('hex').slice(0, 16)], ['1', '4a76b417748ce985']); });
