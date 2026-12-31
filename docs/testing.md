# Testing

## The commands

| Command | What it checks | Time |
| --- | --- | --- |
| `npm run check:syntax` | Every JavaScript and JSON file can be read | Seconds |
| `npm run lint` | Common code mistakes and unsafe habits (ESLint) | Seconds |
| `npm run check:pwa` | Manifest, icons, offline list, links, version, security policy | Seconds |
| `npm run check:kit` | The shared kit wasn't changed inside this game | Seconds |
| `npm run check:production` | Secrets, leftovers and size | Seconds |
| `npm run test:unit` | That the checks themselves work | Seconds |
| `npm run checks` | All of the above | About ten seconds |
| `npm run test:browser` | Browser tests in Chromium, at computer and phone sizes | About 20 minutes |
| `npm test` | Everything | About 20 minutes |

Run one file with `npx playwright test data`. Watch it happen with `npx playwright test data --headed --project=chromium`. After a failure, `npx playwright show-report` shows pictures and steps if you ran it with `--reporter=html`.

There is no build, so "production build" means: serve the real files in a folder the way GitHub Pages does, open the app, then open it again without a signal. Every browser test runs that way, at an address like `/vroom-the-vacuum/`. Nothing is served at the top address, so an app that only works there fails.

## What the browser tests cover

| File | Covers |
| --- | --- |
| `game.spec.js` | Cleaning a room from the toys to the trash can, every kind of block, every room and level, puzzles, all eight chores on Easy and Hard, the shop, breaks, the walkthrough, settings, the grown-ups question, Help and sharing |
| `data.spec.js` | Saved progress and unfinished rooms, damage, backups, progress brought over by the old link, full storage |
| `feedback.spec.js` | Feedback, with a pretend answer, and exactly what is sent |
| `vote.spec.js` | Voting on ideas, with a pretend list |
| `injection.spec.js` | Harmful code in backups, links, saved words and messages. Also that the security policy blocks code that gets through |
| `offline.spec.js` | Offline files, playing without a signal, the voices, whether it can be installed |
| `update.spec.js` | Updates that wait, fail, or meet other apps' files |
| `layout.spec.js` | Five screen sizes, the largest words, accessibility in each theme, button size |

`tests/unit/voices.test.js` checks the recorded voices.

The tests never reach the real feedback or voting script. The progress is made up. The clock is set to Wednesday, January 6, 2027, and games start from `tests/samples.js`. Toys and dirt land by chance, so the tests begin with a real unfinished room, `tests/room.json`, where everything has its place.

`tests/browser/site.js` helps: `site.open()` starts the game with something saved, `site.publish('99.1.0')` releases a pretend update, and `site.broken.add('game.js')` makes a download fail. Open the game only once in each test: after that, its offline copy answers for every address.

A new screen that shows words from people, files or a service belongs in `injection.spec.js`. Nothing adds it by itself.

## Known and not fixed yet

The tests name each of these.

- **A damaged save can leave the game stuck.** If the save on the device can still be read, but a vacuum, hat, wall, rug or level is one the game doesn't know, a list is missing, or a count is a word or below zero, it stops, even after a reload. With a battery that is a word, or an unfinished room whose numbers are words, things are drawn wrong. The game never saves one like that by itself. A save that can't be read at all is handled: it is put aside, and the person is told. The device's own save needs to go through `take()` too, and `data.spec.js` has the examples.
- **The words about what was played last aren't protected on the feedback screen.** `kit.js` needs `esc()` around them. Only something already on the device could change them, no file or link can, and code in them is blocked.
- **The red buttons, such as Keep going, have too little contrast:** 3.77, and the rule is 4.5. High contrast doesn't change them.
- **With large words,** Walkthrough and Feedback run past their buttons in Help, by up to 45 pixels on the smallest phone. Some theme names run past their tiles.
- **On the smallest phones,** 320 by 568, Feedback touches the heading of How to play, and long headings such as "Treasures from the dust" touch the buttons beside them.
- **Some things to tap are a little small.** Headings that open are 37 pixels tall in Help and 43 elsewhere, and the little picture in Feedback is 31 wide. Our rule is 44.

## Which browser

The tests run in **Chromium**, the engine inside Chrome and Edge. It is the only engine our apps support. Each test runs twice: at a computer's size (`chromium`) and at a phone's size with touch (`phone`).

Firefox and Safari aren't tested, so they may break without anyone noticing. That includes every iPhone and iPad. If someone in the family uses an app there, try it by hand before a release.

## What automatic tests can't show

Try these on a real phone after changing `sw.js`, the manifest or icons:

- [ ] Android, Chrome: install it, and open it from its icon in airplane mode
- [ ] Computer, Chrome or Edge: install it, and open it from its icon
- [ ] Optional, if anyone uses an iPhone (not supported): Safari, **Add to Home Screen**, and open it from its icon in airplane mode
- [ ] The icon isn't cut off, and the name fits under it
- [ ] Publish a small update: the message shows, **Later** and **Update now** both work, and saved information is still there
- [ ] Save a backup file, and bring it back on another phone
- [ ] The recorded voice and the vacuum's hum, also without a signal
- [ ] Vacuuming, dusting and puzzle pieces with a child's finger. The vacuum should show above it
- [ ] Vacuum in the dark, and Pro rows: only a person can tell whether they are fun
- [ ] Read aloud, with TalkBack turned on as well
- [ ] The phone's own largest text size

A phone-sized window on a computer isn't a phone. Never write that installing was tested on Android or iPhone unless someone did it.

## Good habits

- Fixing a bug? First write a test that fails because of it.
- After writing a test, break the app on purpose and see it fail.
- Never loosen a test just to make it pass. If it is wrong, say why in the pull request.
- Write down what wasn't tested.
