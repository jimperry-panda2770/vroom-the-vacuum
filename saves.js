'use strict';
/* Saving on the phone, with a warning when it fails. The same file is in every app that uses it.
   Saves.write(key, text)       keeps the text. The first time it can't, it tells the person. Gives back true or false
   Saves.read(key, good, copy)  gives back what was kept, or null. If it's damaged, a copy is put aside and the person is told
     good: a check that says whether it looks right. copy: the name for the copy, if not the key with .damaged after it */
const Saves = (() => {
  let told = false;
  // Waits for the app to finish opening, and for any other message to be closed
  const tell = text => setTimeout(() => { if (document.querySelector('dialog.working[open]')) tell(text); else Working.fail(text); }, 600);
  return {
    write(key, text) {
      try { localStorage.setItem(key, text); return true; } catch { /* full, or saving is blocked */ }
      if (!told) { told = true; tell('This device isn’t saving. Anything new may be gone when you close this. Check that it has free space and that private browsing is off.'); }
      return false;
    },
    read(key, good = x => x && typeof x === 'object', copy = key + '.damaged') {
      let raw = null; try { raw = localStorage.getItem(key); } catch { /* saving is blocked */ }
      if (!raw) return null;
      try { const x = JSON.parse(raw); if (good(x)) return x; } catch { /* damaged */ }
      let kept = false; try { localStorage.setItem(copy, raw); kept = true; localStorage.removeItem(key); } catch { /* no room for a copy, so it stays where it is */ }
      tell(`What was saved here couldn’t be opened, so this is a fresh start.${kept ? ' A copy of it was put aside on this device.' : ''} If you have a backup file, you can bring it back.`);
      return null;
    }
  };
})();
