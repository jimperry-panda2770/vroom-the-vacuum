# Vroom the vacuum

A cleaning game for young children. Drag a finger and a smiling vacuum follows, picking up dust, crumbs and cat fur. Along the way there are letters, numbers, shapes, words and sums to find, toys to put away, furniture to dust, and jigsaw puzzles of every clean room. Nobody can lose.

**Play:** https://jimperry-panda2770.github.io/vroom-the-vacuum/

It installs to the home screen and works offline. There are no accounts, no ads and no tracking. Progress is saved only in the browser on each device.

## Changing the game

`main` is what people play, so nothing goes there directly. Each change gets its own branch and pull request, and merging publishes it. When a file people download changes, raise the version in `version.js` and `CHANGELOG.md`, or players won't get it. Players see what's new and install it when they tap **Update now**.

`npm ci`, then `npm run checks` for the quick checks, or `npm test` for everything. [docs/testing.md](docs/testing.md) explains them, and [docs/how-it-works.md](docs/how-it-works.md) says what is saved and what is sent.

The recorded voices are kept on the phone apart from the app, so an update doesn’t download them again. If a voice file changes, also raise `VOICE_NO` in `sw.js`.

## Feedback

Help, then Feedback, sends stars and comments to the private App Feedback script, whose address is in `version.js`. It is open to everyone. Vote on ideas is behind the grown-ups question, and its list comes from the same script.

`APP.context()` in `game.js` describes the last thing played, the level and the settings. `kit.js` sends it apart from the comment, as Details, when the box on the form is ticked.

Every screen has a Feedback button, or a speech bubble where there's less room. During play it's on the pause screen. `snapshot.js` paints a small picture of the screen it was tapped on. It stays in memory, and is sent only when the picture box on the form is ticked. The App Feedback script puts it in the Snapshots tab.

## Levels

`LEVELS` in `game.js` sets each level's room size, cleaning width, dirt and hints. Beat the clock, Vacuum in the dark and Pro rows are separate switches.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The screens and their looks |
| `game.js` | The game, puzzles, saving, themes and backups |
| `voice.mp3` | Every spoken line, in one recording. `VO` in `game.js` lists where each line starts and how long it is, so replace the two together |
| `captions.js` | The words of every recorded line, for captions. A new recorded line needs its words here |
| `chores.js` | The ten games under Chores: whole house, endless room, obstacle course, lawn, leaves, laundry, car, snow day, dishwasher and plants |
| `voice2.mp3` | Spoken lines added from 1.2.0 to 1.11.1, listed in `VO2` |
| `voice3.mp3` | Spoken lines added in 1.12.0, listed in `VO3` |
| `menus.css`, `names.js` | The colors of the menus, and the names from the kit that the game uses |
| `kit.js`, `kit.css`, `back.js`, `back.css` | The shared kit: help, feedback, updates, sharing, read aloud and the Back button. The same in every app that has it |
| `version.js` | Version number, what's-new notes and web addresses |
| `saves.js` | Warns when saving fails, and keeps a copy of a damaged save. The same in every app that has it |
| `vote.js`, `vote.css` | Vote on ideas. The list comes from the App Feedback script. The same in every app that has it |
| `snapshot.js` | Makes the picture for feedback. It can be used in any app |
| `sw.js` | Offline play and updates |
| `working.js`, `working.css` | Covers the screen while something is saved or sent, then says how it ended. The same in every app that has it |
| `CLAUDE.md`, `.claude/`, `.github/`, `docs/`, `scripts/`, `tests/` | Rules, checks, tests and guides. Never downloaded by players |
| `manifest.webmanifest`, `icon-*.png` | Home screen name and icon |
| `qr.svg` | The code people scan to open the game |
| `fredoka-*` | The Fredoka font and its license |

## Credits

Made by Jim Perry and Claude, an AI made by Anthropic. The voice was made with Kokoro, an open text-to-speech model. With thanks also to the makers of the Fredoka font (SIL Open Font License).
