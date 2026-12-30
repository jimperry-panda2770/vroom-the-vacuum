# Vroom the vacuum

A cleaning game for young children. Drag a finger and a smiling vacuum follows, picking up dust, crumbs and cat fur. Along the way there are letters, numbers, shapes, words and sums to find, toys to put away, furniture to dust, and jigsaw puzzles of every clean room. Nobody can lose.

**Play:** https://jimperry-panda2770.github.io/vroom-the-vacuum/

It installs to the home screen and works offline. There are no accounts, no ads and no tracking. Progress is saved only in the browser on each device.

## Turning on the website (once)

1. In this repository, open **Settings > Pages**.
2. Under **Build and deployment**, set Source to **Deploy from a branch**.
3. Choose the **main** branch and the **/ (root)** folder, then **Save**. The address above usually works within a few minutes.

## Publishing an update

1. Open `version.js`. Raise the version number (for example `1.0.0` to `1.1.0`) and add a note at the top of the list saying what changed.
2. Upload every changed file **together with `version.js`** in one commit to **main**. Start the commit title with the version, such as `v1.1.0: Add a garage`, and summarize the changes in the description.
3. Players see which version is ready, with its one-line `main` note, on the start screen or the Rooms screen. It installs when they tap **Update now**.

If `version.js` is not changed, players keep the old copy and see no message.

The recorded voices are kept on the phone apart from the app, so an update doesn’t download them again. If a voice file changes, also raise `VOICE_NO` in `sw.js`.

## Feedback

Help, then Feedback, sends stars and comments to the private App Feedback script, whose address is in `version.js`. Vote for what’s next sends a ranked list the same way, as an Idea that starts with VOTE. The ideas are the `IDEAS` list in `game.js`.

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
| `chores.js` | The eight games under Chores: whole house, endless room, obstacle course, lawn, leaves, laundry, car and snow day |
| `voice2.mp3` | Spoken lines added since 1.2.0, listed in `VO2` |
| `kit.js`, `kit.css` | Parts shared with the other apps: help, feedback, updates, sharing, read aloud |
| `version.js` | Version number, what's-new notes and web addresses |
| `saves.js` | Warns when saving fails, and keeps a copy of a damaged save. The same in every app that has it |
| `vote.js`, `vote.css` | Vote on ideas. The list comes from the App Feedback script. The same in every app that has it |
| `snapshot.js` | Makes the picture for feedback. It can be used in any app |
| `sw.js` | Offline play and updates |
| `manifest.webmanifest`, `icon-*.png` | Home screen name and icon |
| `qr.svg` | The code people scan to open the game |
| `fredoka-*` | The Fredoka font and its license |

## Credits

Made by Jim Perry and Claude, an AI made by Anthropic. The voice was made with Kokoro, an open text-to-speech model. With thanks also to the makers of the Fredoka font (SIL Open Font License).
