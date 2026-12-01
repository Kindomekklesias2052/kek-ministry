# Standardized 8 Biblical Watches (Jerusalem Time — Asia/Jerusalem)

All watch numbering, active-watch calculation, and Google Cloud Storage audio stream slots across `watch-hub.html`, `kek-nav.js`, `index.html`, and `portal.html` are standardized on **Jerusalem Time (`Asia/Jerusalem`)**, starting at sunset (`18:00` Jerusalem) per Genesis 1:5.

| Watch | Name & Mandate | Jerusalem Time (`Asia/Jerusalem`) | Corporate Gate | GCS Audio Stream (`kek-ministry-altar-audio`) |
| :--- | :--- | :--- | :--- | :--- |
| **1st Watch** | Evening Gate (New Biblical Day) | `18:00 – 21:00` (6:00 PM – 9:00 PM) | No | `watch-07-evening-sacrifice.mp3` |
| **2nd Watch** | Night Shield & Perimeter | `21:00 – 00:00` (9:00 PM – 12:00 AM) | No | `watch-08-night-threshold.mp3` |
| **3rd Watch** | Midnight Courtroom | `00:00 – 03:00` (12:00 AM – 3:00 AM) | **Yes** | `watch-01-midnight-courts.mp3` |
| **4th Watch** | Breaking of Day | `03:00 – 06:00` (3:00 AM – 6:00 AM) | No | `watch-02-dawn-legislation.mp3` |
| **5th Watch** | Dawn Commissioning (1st–3rd Hour) | `06:00 – 09:00` (6:00 AM – 9:00 AM) | No | `watch-03-morning-scroll.mp3` |
| **6th Watch** | Melchizedek Council (3rd–6th Hour) | `09:00 – 12:00` (9:00 AM – 12:00 PM) | No | `watch-04-goshen-mandate.mp3` |
| **7th Watch** | Noonday Gate (6th–9th Hour) | `12:00 – 15:00` (12:00 PM – 3:00 PM) | No | `watch-05-melchizedek-order.mp3` |
| **8th Watch** | 9th Hour Gate (9th–12th Hour) | `15:00 – 18:00` (3:00 PM – 6:00 PM) | **Yes** | `watch-06-hour-of-prayer.mp3` |

## Reusable 3-Timezone Session Readout

Exposed on `window.KEKTimezones` in `kek-nav.js` and rendered on login in `portal.html` (`#session-tz-panel`) as well as `watch-hub.html` and `index.html`:

1. **Jerusalem (`Asia/Jerusalem`)** — Zion Standard clock (`IST`/`IDT`) and active Jerusalem Watch
2. **Nairobi (`Africa/Nairobi`)** — Apostolic Hub clock (`EAT`, `UTC+03`)
3. **User's Login / Local Timezone** — Detected via `Intl.DateTimeFormat().resolvedOptions().timeZone` with UTC offset (e.g., `UTC+03`), falling back cleanly to `"Local Device Time"` if unavailable
