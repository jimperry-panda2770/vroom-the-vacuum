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

## Feedback

The grown-ups part (Help, then For grown-ups) sends stars and comments to the private App Feedback script, whose address is in `version.js`.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The screens and their looks |
| `game.js` | The game, puzzles, saving, themes and backups |
| `voice.mp3` | Every spoken line, in one recording. `VO` in `game.js` lists where each line starts and how long it is, so replace the two together |
| `kit.js`, `kit.css` | Parts shared with the other apps: help, feedback, updates, sharing, read aloud |
| `version.js` | Version number, what's-new notes and web addresses |
| `sw.js` | Offline play and updates |
| `manifest.webmanifest`, `icon-*.png` | Home screen name and icon |
| `qr.svg` | The code people scan to open the game |
| `fredoka-*` | The Fredoka font and its license |

## Credits

Made by Jim Perry and Claude, an AI made by Anthropic. The voice was made with Kokoro, an open text-to-speech model. With thanks also to the makers of the Fredoka font (SIL Open Font License).
