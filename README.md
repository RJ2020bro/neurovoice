# NeuroVoice (web prototype)

Free communication board for people who can't speak (ALS, stroke, locked-in): pick letters,
predicted words or whole phrases with a **mouse/touch dwell**, a **webcam head pointer**, or
**one switch** (Space key, or a deliberate long blink) with row/column scanning. Speaks aloud,
logs every selection, and has a built-in typing test (words per minute) for user studies.

Open `index.html` in Chrome. Nothing leaves the device; the head pointer runs MediaPipe locally.

## What this version is for

Pitch and demo use: Blue Ocean (Feb 21), Paradigm (May 1), Breakthrough, clinic conversations.

## What it is NOT for

- **Swift Student Challenge:** the app must be built entirely by you in Swift; AI help must be
  disclosed and you must show significant individual contribution. Write the Swift version
  yourself; use this only as a design reference.
- **Congressional App Challenge / Hack Club:** check each program's AI and authorship rules first.

## Next steps you own

- [ ] Test with 3+ people: dwell vs head vs switch, 5 phrases each, export the CSV logs.
- [ ] Contact one ALS clinic or ALS Association chapter for feedback.
- [ ] Replace the tiny offline word model with a better on-device model; keep it private.

## v2 (Dec 19)

- 6,000-word English vocabulary for predictions, plus words you have typed before (stored only on this device).
- **★ Save phrase**: your own quick phrases replace the defaults (kept on this device).
- Voice picker and a **Large keys** mode.
- Works offline as an installable app (PWA) when served over https, e.g. GitHub Pages.

Word list: [wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer, data licensed CC BY-SA 4.0 (`vocab.js`).
