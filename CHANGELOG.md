# Changelog

What changed in each version, for developers. People playing the game see the notes in `version.js` instead.
The newest version is first, and must match `version` in `version.js`. The checks fail if it doesn't.

Use these headings when they apply: Added, Changed, Fixed, Removed, Security, **Saved data** (any change to what is stored, and how it is upgraded).

Versions up to 1.10.1 were copied from `version.js` when this file was started.

## [1.18.0] - 2027-01-01

### Added
- A read aloud button on How to play. It plays the recorded voice, also with the sound off, because someone asked for it.
- `npm run check:standards`, with this game's answers in `scripts/standards-here.json`. It only warns. The workflow and skills use it.

### Changed
- Shared kit **2.3.1**, from 2.2.1. How to play stays the game's own: one screen of pictures that the recorded voice goes through.

### Fixed
- Short messages and "Press back again to leave" covered buttons on the start screen, on Pause and in a room.
- The title of How to play stays on one line on the smallest phones.
- Two buttons for grown-ups touched each other.

### Saved data
- No change.

## [1.17.0] - 2026-12-31

### Added
- `company` in `chores.js` (Company is coming), in Adventures: a checklist of six short jobs, then a party scene. It uses the bed, folding, dishwasher and hand washing chores, with shorter laundry and dishes.
- A doorbell clock on Medium and Hard. Finishing first wins a bonus star.
- `voice8.mp3`, with six lines in `VO8`. `VOICE_NO` stays 1.

### Saved data
- `jobs` in `vroom1` can hold `company`, and `take()` lets it in. `vroom-wip` can hold an unfinished `company`, kept apart from the unfinished chores of the same names. Nothing else changed.
- Older versions leave out the new count. The stars won stay.

## [1.16.0] - 2026-12-31

### Added
- On Easy, tapping a learning block drives the vacuum to it. Sliding the finger takes over.
- Plants in the Endless room can be dusted for battery power. The battery doesn't run down while dusting.
- `voice7.mp3`, with one line in `VO7`. `VOICE_NO` stays 1.

### Saved data
- No change.

## [1.15.0] - 2026-12-31

### Added
- `pizza` in `chores.js` (Make a pizza), in Kitchen and care. It wins a star, follows the three levels and keeps its place.
- Kitchen safety words in speech bubbles, said by a grown-up and then the cat. The bubbles show with captions off.
- A wash-your-hands offer at the start of the pizza, which leads back to it.
- `voice6.mp3`, with twelve spoken clips in `VO6`, in three voices. `VOICE_NO` stays 1.

### Fixed
- How long a caption stays up now counts the lines in `VO5`, added in 1.14.0.

### Saved data
- `jobs` in `vroom1` can hold `pizza`, and `take()` lets it in. `vroom-wip` can hold an unfinished one. Nothing else changed.
- Older versions leave out the new count. The stars won stay.

## [1.14.0] - 2026-12-31

### Added
- Two chores in `chores.js`: `bed` (Make the bed) and `fold` (Fold the laundry). Each wins a star, follows the three levels, and keeps its place.
- A Fold the laundry button after Sort the laundry.
- `voice5.mp3`, with twelve spoken lines, listed in `VO5`. `VOICE_NO` stays 1.

### Saved data
- `jobs` in `vroom1` can hold `bed` and `fold`, and `take()` lets them in. `vroom-wip` can hold an unfinished one of each. Nothing else changed.
- Older versions leave out the two new counts. The stars won stay.

## [1.13.0] - 2026-12-31

### Added
- Two chores in `chores.js`: `hands` (Wash your hands) and `pet` (Feed the cat). Each wins a star, follows the three levels, and keeps its place.
- A Wash your hands button after the lawn, leaves, car, plants, dishes and feeding the cat.
- `voice4.mp3`, with thirteen spoken lines, listed in `VO4`. `VOICE_NO` stays 1.

### Changed
- Chores are in four groups. The phone’s Back button goes from a group to the four groups.

### Saved data
- `jobs` in `vroom1` can hold `hands` and `pet`, and `take()` lets them in. `vroom-wip` can hold an unfinished one of each. Nothing else changed.
- Older versions leave out the two new counts. The stars won stay.

## [1.12.0] - 2026-12-31

### Added
- Two chores in `chores.js`: `dishes` (Load the dishwasher) and `plants` (Water the plants). Each wins a star, follows the three levels, and keeps its place.
- `voice3.mp3`, with ten spoken lines, listed in `VO3`. It is a file of its own, so nobody downloads the other two again. `VOICE_NO` stays 1.
- Tests for both chores, and a fingerprint for the new voice file. The fingerprint of the first two is the same as before.

### Changed
- The pictures under Chores are a little less tall, so ten fit on a phone.

### Saved data
- `jobs` in `vroom1` can hold `dishes` and `plants`, and `take()` lets them in. `vroom-wip` can hold an unfinished one of each. Nothing else changed.
- Older versions leave out the two new counts. The stars won stay.

## [1.11.1] - 2026-12-31

### Fixed
- Red buttons went from `#f0433a` to `#d42f26`. White words on them now have a contrast of 4.96. It was 3.77.
- At 320 pixels wide, headings no longer touch the buttons beside them.

### Security
- The row of letters to find goes through `esc()`. Only something already on the device could change it, and code in it was already blocked.

### Saved data
- No change to what is stored. When the game opens, `mend()` checks the progress on the device with the same rules as a backup. A part that makes no sense gets its starting value. Everything else stays as it was, also parts this version doesn't know. An unfinished room whose numbers or letters make no sense is started again.

## [1.11.0] - 2026-12-30

### Added
- The phone's Back button, with `back.js`. It pauses a room or chore, closes what is open, and goes back a tab in Rooms. Leaving takes a second press. In a puzzle with pieces in place, it asks first.
- System, Light and Dark for the menus, the start screen, Rooms and the cards. The house keeps its theme.
- Feedback from a menu such as Level can include a picture of that menu, and says which one it was.

### Changed
- The game uses the shared kit 2.2.1, without changes. `names.js` lists what it uses, and `menus.css` holds the colors of the menus. `olderKit` is gone. `snapshot.js` is the kit's newer one.
- Read aloud uses only voices stored on the phone, and hides when there are none. The recorded voice is the same.

### Fixed
- Walkthrough and Feedback in Help, and the names of some themes, ran past their buttons with the largest words.

### Security
- The words about what was played last are protected on the feedback screen.
- Treasure counts and the choice of extra furniture are checked once more where they are used. GitHub's scan asked for it. Links and backups were already checked.

### Saved data
- `vroom-the-vacuum.look` has one more part, `mode`: `auto`, `light` or `dark`. Without it, the game uses System. Nothing else changed, and the older version can still read it.

## [1.10.1] - 2026-12-30

### Changed
- Tap Help, then For grown-ups, then Vote on ideas. Votes already sent are kept.
- Feedback is still open to everyone, on every screen.
- For developers: rules, automatic checks and tests. No file that people download changed for this.

## [1.10.0] - 2026-12-30

### Changed
- The vote has changed. Instead of putting ideas in order, give each one a thumbs up or a thumbs down. You have only a few thumbs up, so pick the ones you want most.
- The same screen shows what’s planned and what’s already here. The list can change every Sunday.
- Votes send your thumbs and a random number for your phone, so each phone counts once. No name or email.

## [1.9.0] - 2026-12-30

### Changed
- Look for Feedback or the speech bubble on every screen: the start, Rooms, puzzles, break time and finished screens. While you’re playing, tap Pause, then Feedback.
- The picture you can add now shows the screen you’re on, not just the last game.
- When you’re done, you’re back where you were. Tap Send another if you have more to say.
- With the phone sideways, the Sparkling clean screen fits again.

## [1.8.0] - 2026-12-29

### Changed
- Pause or leave a game, then open Feedback. Tick Add this picture of the game to send the last game screen.
- The picture shows only this game. Tap it to see all of it before you send. It’s never sent unless you tick the box.
- Stars sent without a comment can now include what you were playing too.

## [1.7.0] - 2026-12-29

### Changed
- Under Feedback, choose Comment when it isn’t an idea, a problem or a question.

## [1.6.1] - 2026-12-29

### Changed
- Updates no longer download all the voices again.
- The game rests on menus and while it’s paused, so it uses less battery.
- A warning shows if your phone can’t save. Before, you weren’t told.
- If a save is ever damaged, a copy is put aside and a message tells you.
- The feedback screen and Help now say that feedback and votes include a random number for your phone. It always did, and it isn’t your name or email.

## [1.6.0] - 2026-12-29

### Changed
- Animals: find the brown dog, the green frog and more. The color matters.
- Whole house: just clean, race the clock, or race the robot. Win for a bonus star.
- Medium and Hard are tougher, with bigger and messier rooms, a narrower path and two cat messes. Best times on those levels start fresh.
- On Medium and Hard, you can tap a toy and then the basket. Dragging still works.
- Feedback can include what you were playing and your settings. The form shows them first, and you can untick it.

## [1.5.0] - 2026-12-27

### Changed
- Half-cleaned rooms, the whole house and the lawn keep your place, even if you leave by accident. Come back and choose Keep going or Start over.
- A pause button on every room and chore. The game also pauses by itself if you leave it.
- Captions show every spoken line in words, with the sound on or off. Turn them off from the pause screen if you like.
- In chores, Leave is now on the pause screen, so it’s harder to leave by accident.
- Starting over asks first.

## [1.4.0] - 2026-12-26

### Changed
- Snow day is a new chore with four parts. Finished parts stay done if you leave.
- Clear the stairs from the top down, then the sidewalk and the driveway.
- Brush the car, roof first, then scrape the ice off the windows.
- On Medium and Hard, a full shovel has to be emptied. On Hard, the snow is deep and icy spots need salt.
- Finish it all for a snowman and hot cocoa.

## [1.3.0] - 2026-12-26

### Changed
- You voted! The obstacle course, sorting laundry and washing the car are here.
- Find them all under Rooms, then Chores. Each one wins a star, and your level changes how tricky it is.
- Whole house: vacuum six rooms, going through the doors, with a little map.
- Endless room: see how far you get before the battery runs out.
- Obstacle course: the cat rides the vacuum. Steer, jump off ramps and collect coins.
- Mow the lawn, and rake the leaves into a pile to jump in.
- Sort the laundry into baskets, then watch it wash. Scrub the car, then rinse it.
- The vote has a fresh list, so you can vote again.

## [1.2.0] - 2026-12-26

### Changed
- Pick a level by age: Easy, Medium or Hard. Harder levels have bigger rooms, more dirt, narrower cleaning and fewer hints.
- Beat the clock: race your own best time in each room. If time runs out, you can still finish.
- Vacuum in the dark: only the headlight shows the dirt.
- Pro rows: lines and arrows show how to vacuum neatly, row by row.
- Neat vacuuming saves battery: clean up to 4 rooms on one charge and win a bonus star.
- On Easy, tap a toy and it hops into the basket. On Medium and Hard, drag it.
- Find the colors, plus a surprise mix of letters, numbers, shapes and colors in one room. Mix now shuffles all the games.
- Vote for what comes next by ranking the ideas.
- Anyone can send feedback, with no math question.
- Fixed: the update message was hidden behind the start screen.

## [1.1.3] - 2026-12-26

### Changed
- Sending feedback and checking for updates show a message until they’re finished.
- A message covers the screen until it’s finished, so an extra tap can’t do anything by mistake. Then it tells you what happened.

## [1.1.2] - 2026-12-26

### Changed
- More of our apps is now its own choice under For grown-ups. It opens the list of all our apps.
- Credits is now called About this app. It still shows who made it.

## [1.1.1] - 2026-12-26

### Changed
- The read aloud button is now a letter A with sound waves, so it doesn’t look like a volume switch.

## [1.1.0] - 2026-12-26

### Changed
- Six house themes: Teal, Garden, Beach, Night, Snow and Fantastic. Pick one on the start screen, or under Rooms, then Decorate.
- Help fits on one screen, has a search box and can read itself aloud.
- Grown-ups can send feedback with a star rating, right from the game. No account, name or email needed.
- Grown-ups can save a backup of stars, vacuums, treasures and puzzles, and bring it back on any phone.
- Share the game with a link or a code to scan. This is in the grown-ups part.
- Four text sizes and high contrast for the menus. You can also zoom in on menus and Help with two fingers.
- Credits, with a link to all of our apps.
- The update message is shorter, shows which version you have, and never interrupts cleaning.

## [1.0.0] - 2026-12-25

### Changed
- Vroom the vacuum has its own home on the web.
- You can put it on your phone like any other app, and it works without the internet.
- Played the old Claude version? Use the button on its “We’ve moved” page and your stars, vacuums and treasures come with you.
- A new Help menu covers cleaning, learning games, puzzles, decorating and sound.
- Grown-ups can send ideas and problems from Help.
- From now on, a message tells you when there is an update and what is in it.
