// Keeps the game working without a signal, and holds an update back until the player says yes.
importScripts('version.js');
const PREFIX = APP.id + '-', CACHE = PREFIX + APP.version;
const FILES = ['./', 'index.html', 'kit.css', 'version.js', 'working.js', 'saves.js', 'back.js', 'back.css', 'snapshot.js', 'names.js', 'menus.css', 'working.css', 'vote.js', 'vote.css', 'kit.js', 'captions.js', 'chores.js', 'game.js', 'qr.svg', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'icon-maskable-512.png', 'fredoka-500.woff2', 'fredoka-600.woff2', 'fredoka-700.woff2'];

// The recorded voices are large and rarely change, so they're kept apart and stay through updates.
// If a voice file ever changes, raise the number in VOICE_NO, or people will keep the old one.
// A new file needs no new number: only that one is downloaded.
const VOICE_NO = 1, VOICE = PREFIX + 'voice-' + VOICE_NO, VOICES = ['voice.mp3', 'voice2.mp3', 'voice3.mp3', 'voice4.mp3', 'voice5.mp3', 'voice6.mp3', 'voice7.mp3', 'voice8.mp3'];
async function keepVoices() {
  const box = await caches.open(VOICE), old = VOICE_NO === 1 ? (await caches.keys()).filter(k => k === PREFIX + '1.6.0') : []; // 1.6.0 kept these same voices with the app. Older versions had different ones
  for (const f of VOICES) {
    if (await box.match(f)) continue;
    let hit = null; for (const k of old) hit ||= await (await caches.open(k)).match(f);
    if (hit) await box.put(f, hit); else await box.add(new Request(f, { cache: 'reload' }));
  }
}

self.addEventListener('install', e => e.waitUntil(
  keepVoices().then(() => caches.open(CACHE)).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));

// clears this game's old copies only: other apps at the same address keep theirs
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE && k !== VOICE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', e => {
  if (e.data === 'about') e.ports[0].postMessage(APP);
  if (e.data === 'update') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), key = r.mode === 'navigate' ? 'index.html' : r.url;
    return await cache.match(key, { ignoreSearch: true }) || await (await caches.open(VOICE)).match(key, { ignoreSearch: true }) || fetch(r);
  })());
});
