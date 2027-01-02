// The ONE file to change for every update: raise "version" and add a note at the TOP of the list. "main" is the one line people see first.
// People see the newest note when an update is ready, and the whole list under Help > What's new.
self.APP = {
  id: 'vroom-the-vacuum',
  name: 'Vroom the vacuum',
  version: '1.18.0',
  url: 'https://jimperry-panda2770.github.io/vroom-the-vacuum/',
  // The address of the App Feedback script. It adds feedback and votes, and gives back only the ideas chosen for the voting list.
  inbox: 'https://script.google.com/macros/s/AKfycbxWFeZYZ_jLXmRfDBljal0DpfrA0Yle0DkfC4VlBH9cVe7kCep90bylw1IdiAhgvQhCvg/exec',
  // The page that lists all the apps. The menu and About this app link to it.
  more: 'https://jimperry-panda2770.github.io/app-list/',
  // Nothing in the game shows a name or anything people type, so the picture for feedback shows everything.
  pictures: 'open',
  // The words beside the box for app details in Feedback.
  contextLabel: 'Include what I was playing',
  qr: 'qr.svg',
  // In a room, short messages stay above these buttons. menus.css places them on the other screens.
  above: 'footer',
  // These need the grown-ups question. Feedback doesn't, so children can use it too.
  grownUps: { actions: ['vote', 'share', 'sharelink', 'apps', 'install', 'grownset', 'bksave'], text: 'This part has voting, backups, sharing and links to our other apps.' },
  notes: [
    { version: '1.18.0', date: 'January 1, 2027', main: 'Short messages no longer cover buttons, and How to play has a read aloud button.', items: [
      'Messages such as Press back again to leave now stay clear of the buttons on the start screen, on Pause and in a room. Tap one to close it, or have it read aloud.',
      'How to play has the letter A with sound waves. Tap it to hear the steps again, also with the sound off.'] },
    { version: '1.17.0', date: 'December 31, 2026', main: 'Company is coming! Six quick jobs on one checklist.', items: [
      'Chores, Adventures, Company!: toys, floor, bed, laundry, dishes and washing hands, then a party.',
      'On Medium and Hard, beat the doorbell for a bonus star. Nobody loses if it rings first.'] },
    { version: '1.16.0', date: 'December 31, 2026', main: 'Tap a block to drive to it on Easy, and dust plants to charge up.', items: [
      'On Easy, tap a letter, number, color or shape and the vacuum drives to it. Sliding your finger still works.',
      'Endless room: rub a plant with your finger to dust it. That charges the battery. Batteries still work too.'] },
    { version: '1.15.0', date: 'December 31, 2026', main: 'A new chore: make a pizza, with kitchen safety words.', items: [
      'Make a pizza: stretch the dough, add any toppings you like, and a grown-up bakes and cuts it.',
      'Kitchen safety words: Hot! Stand back! Behind you! Sharp! A grown-up does this part.',
      'Captions for the newest chores now stay up as long as the words take to say.'] },
    { version: '1.14.0', date: 'December 31, 2026', main: 'Two new chores: make the bed, and fold the laundry.', items: [
      'Make the bed: pull up the sheet and blanket, then add a pillow and a stuffed friend.',
      'Fold the laundry: match the socks, fold the clothes and put each one in its drawer. You can start it right after sorting.'] },
    { version: '1.13.0', date: 'December 31, 2026', main: 'Two new chores: wash your hands, and feed the cat.', items: [
      'Wash your hands: water, soap, scrub, rinse and dry. You can also wash up right after a messy chore.',
      'Feed the cat: scoop the food, fill the water bowl, and wait while the cat eats.',
      'Chores are now in four groups, so they’re quicker to find.'] },
    { version: '1.12.0', date: 'December 31, 2026', main: 'Two new chores: load the dishwasher, and water the plants.', items: [
      'Load the dishwasher: scrape the plates, put each dish where it fits, add the soap, then press the green button.',
      'Water the plants: fill the can and water each plant until it perks up. Too much makes a puddle to wipe up.',
      'Each one wins a star, has three levels, and keeps its place if you stop partway.'
    ] },
    { version: '1.11.1', date: 'December 31, 2026', main: 'Red buttons are easier to read, and damaged progress is repaired.', items: [
      'Red buttons, such as Keep going, are a deeper red, so their words are easier to read.',
      'On the smallest phones, headings no longer touch the buttons beside them.',
      'If part of what’s saved is ever damaged, the game repairs that part and keeps the rest. Before, it could get stuck.'
    ] },
    { version: '1.11.0', date: 'December 30, 2026', main: 'Your phone’s Back button works, and menus can be dark.', items: [
      'Your phone’s Back button pauses the game, or closes what’s open. From Pause, press it twice to leave.',
      'Menus can be System, Light or Dark, under Themes. System matches your phone, so menus may look darker than before. The house keeps its colors.',
      'Back in a puzzle asks first, so no pieces are lost by accident.',
      'Feedback from a menu, such as Level, can include a picture of that menu.',
      'Large words fit better in Help and on the theme tiles.',
      'Reading aloud uses only voices stored on your phone. If it has none, the button is hidden. The recorded voice still works.'
    ] },
    { version: '1.10.1', date: 'December 30, 2026', main: 'Voting is now in the grown-ups part.', items: [
      'Tap Help, then For grown-ups, then Vote on ideas. Votes already sent are kept.',
      'Feedback is still open to everyone, on every screen.'
    ] },
    { version: '1.10.0', date: 'December 30, 2026', main: 'Vote on what comes next.', items: [
      'The vote has changed. Instead of putting ideas in order, give each one a thumbs up or a thumbs down. You have only a few thumbs up, so pick the ones you want most.',
      'The same screen shows what’s planned and what’s already here. The list can change every Sunday.',
      'Votes send your thumbs and a random number for your phone, so each phone counts once. No name or email.'
    ] },
    { version: '1.9.0', date: 'December 30, 2026', main: 'Send feedback from every screen.', items: [
      'Look for Feedback or the speech bubble on every screen: the start, Rooms, puzzles, break time and finished screens. While you’re playing, tap Pause, then Feedback.',
      'The picture you can add now shows the screen you’re on, not just the last game.',
      'When you’re done, you’re back where you were. Tap Send another if you have more to say.',
      'With the phone sideways, the Sparkling clean screen fits again.'
    ] },
    { version: '1.8.0', date: 'December 29, 2026', main: 'Add a picture of the game to your feedback.', items: [
      'Pause or leave a game, then open Feedback. Tick Add this picture of the game to send the last game screen.',
      'The picture shows only this game. Tap it to see all of it before you send. It’s never sent unless you tick the box.',
      'Stars sent without a comment can now include what you were playing too.'
    ] },
    { version: '1.7.0', date: 'December 29, 2026', main: 'Feedback has a plain Comment choice.', items: [
      'Under Feedback, choose Comment when it isn’t an idea, a problem or a question.'
    ] },
    { version: '1.6.1', date: 'December 29, 2026', main: 'Smaller updates, and a warning if your phone can’t save.', items: [
      'Updates no longer download all the voices again.',
      'The game rests on menus and while it’s paused, so it uses less battery.',
      'A warning shows if your phone can’t save. Before, you weren’t told.',
      'If a save is ever damaged, a copy is put aside and a message tells you.',
      'The feedback screen and Help now say that feedback and votes include a random number for your phone. It always did, and it isn’t your name or email.'
    ] },
    { version: '1.6.0', date: 'December 29, 2026', main: 'Animals to find, races in the whole house, and tougher levels.', items: [
      'Animals: find the brown dog, the green frog and more. The color matters.',
      'Whole house: just clean, race the clock, or race the robot. Win for a bonus star.',
      'Medium and Hard are tougher, with bigger and messier rooms, a narrower path and two cat messes. Best times on those levels start fresh.',
      'On Medium and Hard, you can tap a toy and then the basket. Dragging still works.',
      'Feedback can include what you were playing and your settings. The form shows them first, and you can untick it.'
    ] },
    { version: '1.5.0', date: 'December 27, 2026', main: 'Your place is saved, plus a pause button and captions.', items: [
      'Half-cleaned rooms, the whole house and the lawn keep your place, even if you leave by accident. Come back and choose Keep going or Start over.',
      'A pause button on every room and chore. The game also pauses by itself if you leave it.',
      'Captions show every spoken line in words, with the sound on or off. Turn them off from the pause screen if you like.',
      'In chores, Leave is now on the pause screen, so it’s harder to leave by accident.',
      'Starting over asks first.'
    ] },
    { version: '1.4.0', date: 'December 26, 2026', main: 'A snow day: shovel the stairs, sidewalk and driveway, then clear the car.', items: [
      'Snow day is a new chore with four parts. Finished parts stay done if you leave.',
      'Clear the stairs from the top down, then the sidewalk and the driveway.',
      'Brush the car, roof first, then scrape the ice off the windows.',
      'On Medium and Hard, a full shovel has to be emptied. On Hard, the snow is deep and icy spots need salt.',
      'Finish it all for a snowman and hot cocoa.'
    ] },
    { version: '1.3.0', date: 'December 26, 2026', main: 'Seven new chores, with an obstacle course and a whole house to vacuum.', items: [
      'You voted! The obstacle course, sorting laundry and washing the car are here.',
      'Find them all under Rooms, then Chores. Each one wins a star, and your level changes how tricky it is.',
      'Whole house: vacuum six rooms, going through the doors, with a little map.',
      'Endless room: see how far you get before the battery runs out.',
      'Obstacle course: the cat rides the vacuum. Steer, jump off ramps and collect coins.',
      'Mow the lawn, and rake the leaves into a pile to jump in.',
      'Sort the laundry into baskets, then watch it wash. Scrub the car, then rinse it.',
      'The vote has a fresh list, so you can vote again.'
    ] },
    { version: '1.2.0', date: 'December 26, 2026', main: 'Three levels, new challenges and a vote for what’s next.', items: [
      'Pick a level by age: Easy, Medium or Hard. Harder levels have bigger rooms, more dirt, narrower cleaning and fewer hints.',
      'Beat the clock: race your own best time in each room. If time runs out, you can still finish.',
      'Vacuum in the dark: only the headlight shows the dirt.',
      'Pro rows: lines and arrows show how to vacuum neatly, row by row.',
      'Neat vacuuming saves battery: clean up to 4 rooms on one charge and win a bonus star.',
      'On Easy, tap a toy and it hops into the basket. On Medium and Hard, drag it.',
      'Find the colors, plus a surprise mix of letters, numbers, shapes and colors in one room. Mix now shuffles all the games.',
      'Vote for what comes next by ranking the ideas.',
      'Anyone can send feedback, with no math question.',
      'Fixed: the update message was hidden behind the start screen.'
    ] },
    { version: '1.1.3', date: 'December 26, 2026', main: 'A clear message shows while the app is working.', items: [
      'Sending feedback and checking for updates show a message until they’re finished.',
      'A message covers the screen until it’s finished, so an extra tap can’t do anything by mistake. Then it tells you what happened.'
    ] },
    { version: '1.1.2', date: 'December 26, 2026', main: 'Our other apps are easier to find.', items: [
      'More of our apps is now its own choice under For grown-ups. It opens the list of all our apps.',
      'Credits is now called About this app. It still shows who made it.'
    ] },
    { version: '1.1.1', date: 'December 26, 2026', main: 'A clearer read aloud button.', items: [
      'The read aloud button is now a letter A with sound waves, so it doesn\u2019t look like a volume switch.'
    ] },
    { version: '1.1.0', date: 'December 26, 2026', main: 'Six house themes, a shorter Help menu and star ratings.', items: [
      'Six house themes: Teal, Garden, Beach, Night, Snow and Fantastic. Pick one on the start screen, or under Rooms, then Decorate.',
      'Help fits on one screen, has a search box and can read itself aloud.',
      'Grown-ups can send feedback with a star rating, right from the game. No account, name or email needed.',
      'Grown-ups can save a backup of stars, vacuums, treasures and puzzles, and bring it back on any phone.',
      'Share the game with a link or a code to scan. This is in the grown-ups part.',
      'Four text sizes and high contrast for the menus. You can also zoom in on menus and Help with two fingers.',
      'Credits, with a link to all of our apps.',
      'The update message is shorter, shows which version you have, and never interrupts cleaning.'
    ] },
    { version: '1.0.0', date: 'December 25, 2026', items: [
      'Vroom the vacuum has its own home on the web.',
      'You can put it on your phone like any other app, and it works without the internet.',
      'Played the old Claude version? Use the button on its “We’ve moved” page and your stars, vacuums and treasures come with you.',
      'A new Help menu covers cleaning, learning games, puzzles, decorating and sound.',
      'Grown-ups can send ideas and problems from Help.',
      'From now on, a message tells you when there is an update and what is in it.'
    ] }
  ]
};
