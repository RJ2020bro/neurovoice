# NeuroVoice (web prototype)

[![CI](https://github.com/RJ2020bro/neurovoice/actions/workflows/ci.yml/badge.svg)](https://github.com/RJ2020bro/neurovoice/actions/workflows/ci.yml) ![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

Free communication board for people who can't speak (ALS, stroke, locked-in): pick letters,
predicted words or whole phrases with a **mouse/touch dwell**, a **webcam head pointer**, or
**one switch** (Space key, or a deliberate long blink) with row/column scanning. Speaks aloud,
logs every selection, and has a built-in typing test (words per minute) for user studies.

Open `index.html` in Chrome. Nothing leaves the device; the head pointer runs MediaPipe locally.

## Next steps

- [ ] Test with 3+ people: dwell vs head vs switch, 5 phrases each, export the CSV logs.
- [ ] Contact one ALS clinic or ALS Association chapter for feedback.
- [ ] Replace the tiny offline word model with a better on-device model; keep it private.

## v2 (Dec 19)

- 6,000-word English vocabulary for predictions, plus previously typed words (stored only on this device).
- **★ Save phrase**: custom quick phrases replace the defaults (kept on this device).
- Voice picker and a **Large keys** mode.
- Works offline as an installable app (PWA) when served over https, e.g. GitHub Pages.

Word list: [wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer, data licensed CC BY-SA 4.0 (`vocab.js`).

## v0.4: predictive scanning (Dec 23)

One-switch scanning is the slowest way to type and the one people with late ALS end up using, so
that is where speed matters most. In switch mode the letters now re-sort after every selection:
the likeliest next letters (and Space, once a word could end) sit on the first letter row, four to
a row, so the scan reaches them in fewer steps. Pointer and head modes keep the fixed board, because
there a moving key costs more than it saves. The setting is "Likely letters first (switch)".

Measured with `bench/scan_bench.js` on 500 held-out sentences from the NPS Chat Corpus (fetched by
`bench/get_heldout.py`, not stored here), with a simulated user who never misses a scan:

| Board | Scan steps per character | At a 1 s scan rate |
|---|---|---|
| Fixed (v0.3) | 3.69 | 16.3 characters per minute |
| Predictive (v0.4) | 3.15 | 19.1 characters per minute |

That is 14.7% fewer scan steps. Word suggestions save 32% of selections on the same text. Building
the board takes 0.13 ms per selection, so the re-sort adds no visible lag. Limits: a real user also
has to find their letter on a board that changes, which this simulation does not charge for; the
next step is timing real people on both boards with the built-in typing test.

Letter prediction also fixed a bug: it now uses real word frequencies. The old ranking scores were
flattened for word suggestions, which made every first letter look about equally likely.

## iOS app

`docs/IOS.md` builds the iOS app: the same board in a Capacitor shell, speaking with the system's native voices.
`npm run ios:sync` then `npm run ios:open` on a Mac with Xcode.

## Data and code availability
All code is in this repository under the MIT licence. Nothing typed leaves the device. The scanning benchmark uses
held-out sentences from the NPS Chat Corpus (NLTK), fetched by `bench/get_heldout.py` and not stored here; its result is
`bench/results.json`, checked by `tests/headline.test.js`. No user data has been collected.

## Limitations

- Not yet tested with a person who relies on AAC. Benchmarks use a simulated perfect user, so real speeds will be lower.
- Not a medical device. It should not replace a speech-generating device chosen with a speech-language pathologist.
- Head-pointer tracking depends on lighting and the webcam; it has not been validated across users.
- Predictions are English only.
