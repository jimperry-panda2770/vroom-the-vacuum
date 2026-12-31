'use strict';
/* What is different about Vroom the vacuum, so the shared checks fit it. Each line is a decision, with its reason.
   Changing one changes what the checks allow, so say why in the pull request. */
module.exports = {
  // Every outside address the game may contact. It must match the policy in index.html exactly.
  // Feedback and voting both use Apps Script, which answers from a second address.
  hosts: ['https://script.google.com', 'https://script.googleusercontent.com'],
  // Where code may come from. Only the game itself.
  scripts: ["'self'"],
  // The shared voting screen and the game set a few styles in the page. Scripts are still never allowed inline.
  inlineStyles: true,
  // Most of the game's looks are written inside index.html. Moving them to a file would send everyone an update for nothing.
  pageStyles: true,
  // The recorded voices are kept offline in a place of their own, so an update doesn't download them again. tests/unit/voices.test.js checks them.
  notOffline: [],
  // Nobody else's code is in the game.
  others: [],
  // Notes this old were written before each version had a main line.
  noMainUpTo: '1.0.0',
  // kit.js and kit.css are the older kit, from before PWA-Template's. So they aren't compared with it.
  // Take this line out when the game moves to the shared kit. The check fails until then if kit.js is the new one.
  olderKit: true
};
