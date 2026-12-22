# Hippo FM: Melody Challenge (web prototype)

An ear-training game. Hippo plays a short tune; you type it back as scale-degree numbers (1–8, where 8 is the high home note). This is the Phase 0 web prototype for testing the core loop before the native Android app.

**Play:** open the GitHub Pages link for this repo on your phone and turn the sound up.

## How it plays
- 10 tunes per session, each in a random major key. Every tune starts on 1, which is filled in for you.
- Up to 3 listens per tune: right notes score x3 on the first listen, x2 on the second, x1 on the third.
- After checking, each note shows right or wrong; replay your answer and the real tune for free.
- Settings: 2 to 6 notes per tune; key mode (same key for the whole session = easy, a new key every tune = hard); instrument (piano, marimba, xylophone, music box, guitar, all synthesised in WebAudio); vinyl crackle on/off.

## Files
- `index.html`: UI, WebAudio piano synth, game flow.
- `core.js`: pure logic (seeded melody generator, scoring), to be ported to the Kotlin core.
- `test-core.js`: `node test-core.js` checks the generator and scoring.

No build step. Serve the folder with any static server, e.g. `npx http-server .`
