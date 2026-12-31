'use strict';
// Runs the app's plain files without a browser.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.join(__dirname, '..', '..');

function load(...files) {
  const box = {}; box.self = box; vm.createContext(box);
  for (const name of files) vm.runInContext(fs.readFileSync(path.join(ROOT, name), 'utf8'), box, { filename: name });
  return box;
}
module.exports = { ROOT, load };
