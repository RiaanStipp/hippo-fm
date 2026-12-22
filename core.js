// Melody Challenge core: seeded melody generator, keys, scoring.
// Pure logic, no DOM, so the same rules can be ported to the Kotlin `core` module later.
(function (root) {
  'use strict';

  const GENERATOR_VERSION = 1;
  const KEY_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const SEMIS = [0, 2, 4, 5, 7, 9, 11, 12]; // major scale degrees 1..8
  const STABLE = [1, 3, 5, 8];

  // mulberry32: small, fast, deterministic PRNG.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(r, items) {
    const total = items.reduce((s, x) => s + x[1], 0);
    let x = r() * total;
    for (const [v, w] of items) { if ((x -= w) < 0) return v; }
    return items[items.length - 1][0];
  }

  // Weight by interval size in scale steps: steps are common, leaps rarer.
  const INTERVAL_WEIGHT = { 0: 0.35, 1: 5, 2: 3, 3: 1.6, 4: 1.2, 5: 0.5, 7: 0.5 };

  function nextWeights(prev, lastInt, isLast) {
    const out = [];
    for (let n = 1; n <= 8; n++) {
      const d = n - prev, a = Math.abs(d);
      let w = INTERVAL_WEIGHT[a] || 0;
      if ((prev === 4 && n === 7) || (prev === 7 && n === 4)) w = 0; // no tritone leaps
      if (d === 0 && lastInt === 0) w = 0;                           // never three in a row
      if (lastInt !== null && Math.abs(lastInt) >= 3 && d !== 0) {
        // after a leap, prefer stepping back the other way
        if (Math.sign(d) !== Math.sign(lastInt) && a <= 2) w *= 2.2;
        else if (Math.sign(d) === Math.sign(lastInt)) w *= 0.25;
      }
      if (isLast) {
        if (STABLE.includes(n)) w *= 1.8;
        if (n === 4 || n === 6) w *= 0.7;
      }
      if (w > 0) out.push([n, w]);
    }
    return out;
  }

  function isMonotonic(m) {
    const ints = m.slice(1).map((n, i) => n - m[i]);
    return ints.every((d) => d > 0) || ints.every((d) => d < 0);
  }

  function acceptable(m, r) {
    const counts = {};
    for (const n of m) counts[n] = (counts[n] || 0) + 1;
    if (Object.values(counts).some((c) => c > 2)) return false;
    if (new Set(m).size < Math.min(3, m.length)) return false;
    // Melodies of 4+ notes should go up AND down; allow an occasional straight run.
    if (m.length >= 4 && isMonotonic(m) && r() < 0.85) return false;
    return true;
  }

  function melody(r, len) {
    for (let tries = 0; tries < 500; tries++) {
      const m = [1];
      let lastInt = null;
      for (let i = 1; i < len; i++) {
        const n = pick(r, nextWeights(m[i - 1], lastInt, i === len - 1));
        lastInt = n - m[i - 1];
        m.push(n);
      }
      if (acceptable(m, r)) return m;
    }
    return [1, 3, 2, 1, 5, 4].slice(0, len);
  }

  // A session: `count` tunes. keyMode 'same' keeps one random major key for the whole session
  // (easy); 'change' gives every tune a new key (hard).
  function session(seed, count, len, keyMode) {
    const same = keyMode === 'same';
    const r = rng(seed * 7919 + len + (same ? 104729 : 0));
    const fixedRoot = same ? 55 + Math.floor(r() * 12) : 0;
    const tunes = [];
    const seen = new Set();
    let lastKey = -1;
    while (tunes.length < count) {
      let rootMidi;
      if (same) rootMidi = fixedRoot;
      else do { rootMidi = 55 + Math.floor(r() * 12); } while (rootMidi % 12 === lastKey); // G3..F#4
      lastKey = rootMidi % 12;
      let m, guard = 0;
      do { m = melody(r, len); } while (seen.has(m.join('')) && ++guard < 20);
      seen.add(m.join(''));
      tunes.push({ rootMidi, key: KEY_NAMES[rootMidi % 12], notes: m });
    }
    return tunes;
  }

  function freq(rootMidi, degree) {
    return 440 * Math.pow(2, (rootMidi + SEMIS[degree - 1] - 69) / 12);
  }

  // 1 pt per correct note; x3 if heard once, x2 twice, x1 three times.
  function multiplier(listens) { return Math.max(1, 4 - Math.max(1, listens)); }

  // `given` = how many leading notes are shown to the player (easy level: the opening 1) and not scored.
  function score(answer, notes, listens, given) {
    given = given || 0;
    const marks = notes.map((n, i) => i < given || answer[i] === n);
    const correct = marks.slice(given).filter(Boolean).length;
    const mult = multiplier(listens);
    return { marks, correct, scored: notes.length - given, mult, points: correct * mult, perfect: correct === notes.length - given };
  }

  const api = { GENERATOR_VERSION, KEY_NAMES, SEMIS, rng, melody, session, freq, multiplier, score, isMonotonic };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MC = api;
})(typeof self !== 'undefined' ? self : this);
