# Audio Player & Footer Radio Mutual-Pause Verification

**Repository:** `Kindomekklesias2052/kek-ministry`  
**Verified against commit:** `bef8319279013bdeb47958479503e17aa61c9e99` (`main`)  
**Files inspected:** `kek-nav.js`, `watch-hub.html`

## Summary

**Verified: Yes — the page-level player (`watch-hub.html`) and the persistent footer radio bar (`kek-nav.js`) pause each other automatically during normal playback**, preventing audio overlap without creating an infinite pause loop. A few minor edge cases are noted below for future hardening.

---

## Verified Mutual-Pause Flows

### 1. Page Player (`watch-hub.html`) → Footer Radio Bar (`kek-nav.js`)

* **Trigger:** When a listener tunes into the page player via `#listener-toggle-btn`, `#hero-listen-btn`, `#next-track-btn`, or a `.playlist-row` in `#playlist-drawer`, `listenerTunedIn` is set to `true` and `syncAudioPlaybackState()` runs.
* **Action (`watch-hub.html`, lines 2659–2662):**
  ```js
  if (window.KEKRadio && typeof window.KEKRadio.pause === "function") {
      window.KEKRadio.pause();
  }
  ```
* **Result (`kek-nav.js`, lines 881–886 & 920–931):** `window.KEKRadio.pause` calls `pauseRadio()`, which calls `audio.pause()`, resets `#kek-radio-play-btn` to `"▶ Listen 24/7"`, updates `#kek-radio-status-pill` to `"● PAUSED"`, and calls `updateClockAndWatchDisplay()` (emitting `kek:watch-tick` with `isPlaying: false`).

### 2. Footer Radio Bar (`kek-nav.js`) → Page Player (`watch-hub.html`)

* **Trigger (`kek-nav.js`, lines 861–879 & 840–859):** Calling `loadAndPlay()` (via `#kek-radio-play-btn`, `#kek-radio-reconnect-btn`, `#kek-radio-watch-select` change while playing, or `window.KEKRadio.play()`) starts `audio.play()`. On resolution, `.then(...)` calls `updateClockAndWatchDisplay()`, which dispatches `CustomEvent("kek:watch-tick", { detail: { ..., isPlaying: !audio.paused } })` with `isPlaying: true`. The 1-second `setInterval(updateClockAndWatchDisplay, 1000)` (line 934) also broadcasts `isPlaying: !audio.paused`.
* **Action (`watch-hub.html`, lines 2701–2707):**
  ```js
  window.addEventListener("kek:watch-tick", (e) => {
      if (e.detail && e.detail.isPlaying && listenerTunedIn) {
          listenerTunedIn = false;
          syncAudioPlaybackState();
      }
  });
  ```
* **Result (`watch-hub.html`, lines 2646–2657):** `syncAudioPlaybackState()` pauses `#altar-playlist-audio` (`playlistAudio.pause()`), stops the Web Audio API fallback (`stopAmbientSoakingPad()`), hides `#listener-live-frame-box`, clears `#listener-live-iframe.src`, resets the page listen button labels, and returns early before reaching `window.KEKRadio.pause()` — avoiding any mutual-pause feedback loop.

---

## Minor Edge Cases Observed

1. **Brief overlap / delay before `audio.play()` settles (`kek-nav.js` `loadAndPlay()`):** `kek:watch-tick` is dispatched inside `audio.play().then(...)` and every 1000 ms via `setInterval`, rather than synchronously when `loadAndPlay()` invokes `audio.play()`. While buffering or awaiting the next 1 s tick, the page player continues until `.then(...)` resolves or the tick fires.
2. **Status pill overwrite if paused mid-connect (`kek-nav.js` `loadAndPlay()` vs `pauseRadio()`):** If `window.KEKRadio.pause()` calls `audio.pause()` while an earlier `audio.play()` promise is still pending, the promise rejects and the `.catch()` handler runs after `pauseRadio()`, updating `#kek-radio-status-pill` from `"● PAUSED"` to `"● STREAM STANDBY — UPLOAD MP3"` (audio remains paused).
3. **Broadcaster Go-Live when `listenerTunedIn === false` (`watch-hub.html` `startWatchBroadcast()`, line 2714):** `startWatchBroadcast()` calls `syncAudioPlaybackState()`, which returns at `if (!listenerTunedIn) { ... return; }` (line 2646) before calling `window.KEKRadio.pause()`. If a watchman clicks `#go-live-btn` without first tuning into the page listener, the footer radio bar is not automatically paused.
4. **Unused legacy script in root:** `kek-radio.js` still exists in the repository root, though `watch-hub.html` loads `kek-nav.js` (`<script src="kek-nav.js" defer></script>`, line 2944), which sets `window.__KEK_RADIO_INITIALIZED__ = true` and hosts the active footer radio engine.
