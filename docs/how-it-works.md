# How Vroom the vacuum works

General guides, such as branches, versions, publishing and recovery, are in [PWA-Template](https://github.com/jimperry-panda2770/PWA-Template/tree/main/docs). This page covers only what is particular to this game.

## What is saved, and where

Everything is on this device. There are no accounts. **Only a backup file survives clearing the browser's data.**

| Name | Holds |
| --- | --- |
| `vroom1` | Stars, rooms done, treasures, puzzles, what was bought, best times and most settings |
| `vroom-wip` | Unfinished rooms and chores |
| `vroom1.damaged`, `vroom-wip.damaged` | Copies of a save that couldn't be read, so it isn't lost |
| `vroom-the-vacuum.look` | The theme, light or dark (`mode`: `auto`, `light` or `dark`), the text size and high contrast |
| `vroom-the-vacuum.last` | What was played last, in words, for feedback |
| `vroom-the-vacuum.version` | The version last opened, to say "Updated to version X" once |
| `vroom-the-vacuum.stars`, `.phone`, `.outbox` | The last rating, a random number for this device, and feedback waiting to be sent |
| `vroom-the-vacuum.voter`, `.votes`, `.votes.draft`, `.votes.wait`, `.ideas` | Voting |

**The first two don't begin like the rest.** Never "fix" this. A renamed place looks empty to the game. `vroom-ver` is from the first versions, and is taken away after it is read.

All our apps share one web address and one storage area, so the beginning of each name keeps them apart.

### The shape of `vroom1`

- `done`, `pzd` and `tre`: rooms, puzzles and treasures, each by number. `stars` can be spent, so it goes up and down.
- `own` is what was bought, such as `hats1`. `hat`, `walls` and `rugs` are what is in use. `skin` is the vacuum.
- `lvl` is 0, 1 or 2. `clock`, `dark` and `lanes` are the extra challenges.
- `best` holds times in tenths of a second, such as `0-3` for Easy, room 3. `tune` means they are from after the rooms grew in 1.6.0.
- `find` is the kind of blocks. `bag` and `lastk` keep Mix from repeating, and `abc`, `num` and so on count how far each has come.
- `far` is the best of Endless room, `snow` the part of Snow day, and `help` the real chores.
- `jobs` counts how often each chore was finished, by name, such as `mow`. `dishes` and `plants` are new in 1.12.0.

### The shape of `vroom-wip`

`r0` to `r6` are rooms, and the rest are chores by name. `l` is the level. In a room, `c` and `d` are the floor and the dust, a digit for each spot. **If the number of spots changes, the room is thrown away.** So moving furniture or changing sizes makes people start their room over. `tests/room.json` is a real one from version 1.10.1.

`dishes` has the part it is in (`ph`), plates scraped (`cp`), the food left on this plate (`m`), the order (`o`) and how many are in (`n`). `plants` has the kinds (`k`), the water each one had (`w`), puddles (`p`) and the water in the can (`v`). `revive()` in `chores.js` checks them, and starts the chore over if they make no sense.

### Changing it is high risk

What comes from a backup file or the old address's link goes through `take()`, which lets in only known parts and sensible numbers. `mend()` checks what is already on the device with the same rules each time the game opens. It repairs only the parts that make no sense, and never takes away something won. A backup has no unfinished rooms. Before any change:

1. Add a test that opens progress saved by the published version, and see it fail.
2. Teach the game the new part, beside `let save=` and in `take()` too. Keep reading the old one.
3. Compare the stars, rooms, treasures and times afterward.

## The voice

Every spoken line is in `voice.mp3`, `voice2.mp3` or `voice3.mp3`. `VO`, `VO2` and `VO3` in `game.js` say where each begins and how long it is. `tests/unit/voices.test.js` checks that they match `captions.js` and the chores. Read aloud, in the menus, uses the phone's own voice instead, and only one that is stored on the phone.

## What leaves the device

| To | When | What is sent |
| --- | --- | --- |
| The App Feedback script (Google) | When someone presses Send | Stars, kind, comment, the version and random numbers. With its box ticked, the screen, what was played last, the level and the settings. With the other box ticked, a picture of the screen |
| The App Feedback script (Google) | When someone opens or sends Vote on ideas | To open it, only the game's name. To vote, the thumbs and random numbers |

The box for what was played starts ticked, and shows its words. The box for the picture starts empty. The tests check each of these. A new address needs Jim's approval, and goes in both `hosts` in `scripts/app-facts.js` and the policy in `index.html`.

## Offline use and updates

`sw.js` keeps a copy of every file under the game's version. A new version downloads in the background and waits for **Update now**. In the middle of cleaning, a dot on Rooms waits instead. A download that fails is dropped, and the old version keeps working. The voices are kept apart from the rest, so an update doesn't download those 2.7 MB again. A new voice file can be added without raising `VOICE_NO`, and only that file is downloaded. Changing one needs a higher number, and downloads them all.

Any change to a file people download needs a higher version. Otherwise it never reaches their devices.

## The Back button

`depth()` and `goBack()` in `game.js` say where Back goes. The start screen, Pause and a finished room are the first screens, and leaving from them takes a second press. A room, a chore, a puzzle, a break and Rooms are one step deeper. A new screen has to be added to both, and to the list that `deeper` watches. Pop-ups from the kit close by themselves.

## The picture for feedback

The game never shows a name or anything people type, so `pictures: 'open'` in `version.js` shows everything. If that ever changes, take the setting out. `APP.picture` chooses the screen: from Pause it is the room or chore as it was, from Help and the Grown-ups tab the last game, and from anywhere else what is on the screen.

## How it differs from the template

- It uses the shared kit, without changes. `names.js` lists the names the game uses from it, and `menus.css` gives it the game's colors.
- Its own saving code, in `game.js`.
- Most looks are inside `index.html`, so the security policy allows inline styles. It never allows inline code.
- `qr.svg` has to be made again if the game's address ever changes.
