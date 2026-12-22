const MC = require('./core.js');
const assert = require('assert');

// Determinism
assert.deepStrictEqual(MC.session(123, 10, 4), MC.session(123, 10, 4));
assert.notDeepStrictEqual(MC.session(123, 10, 4), MC.session(124, 10, 4));

// Scoring
assert.deepStrictEqual(MC.score([1, 7, 6, 2], [1, 7, 6, 2], 1).points, 12);
assert.deepStrictEqual(MC.score([1, 7, 5, 2], [1, 7, 6, 2], 2).points, 6);
assert.deepStrictEqual(MC.score([1, 7, 5, 2], [1, 7, 6, 2], 3).points, 3);
assert.deepStrictEqual(MC.score([1, 7, 5, 2], [1, 7, 6, 2], 3).marks, [true, true, false, true]);
assert.strictEqual(Math.round(MC.freq(57, 1)), 220);
assert.strictEqual(Math.round(MC.freq(60, 8)), 523);

// Melody properties across many sessions
const stats = { mono: 0, total: 0, ends: {}, ints: {} };
for (const len of [2, 3, 4, 5, 6]) {
  for (let s = 0; s < 400; s++) {
    const tunes = MC.session(s, 10, len);
    assert.strictEqual(tunes.length, 10);
    for (let i = 0; i < tunes.length; i++) {
      const t = tunes[i], m = t.notes;
      assert.strictEqual(m.length, len);
      assert.strictEqual(m[0], 1, 'starts on tonic');
      assert.ok(m.every((n) => n >= 1 && n <= 8));
      if (i) assert.notStrictEqual(t.rootMidi % 12, tunes[i - 1].rootMidi % 12, 'key changes');
      for (let j = 1; j < m.length; j++) {
        const a = Math.abs(m[j] - m[j - 1]);
        stats.ints[a] = (stats.ints[a] || 0) + 1;
        assert.ok(!(m[j - 1] === 4 && m[j] === 7) && !(m[j - 1] === 7 && m[j] === 4), 'no tritone');
      }
      if (len === 4) { stats.total++; if (MC.isMonotonic(m)) stats.mono++; stats.ends[m[3]] = (stats.ends[m[3]] || 0) + 1; }
    }
  }
}
console.log('4-note monotonic share:', (stats.mono / stats.total * 100).toFixed(1) + '%');
console.log('last-note spread:', stats.ends);
console.log('interval sizes:', stats.ints);
console.log('sample session 4:', MC.session(2026, 10, 4).map((t) => t.key + ':' + t.notes.join('')).join('  '));
console.log('sample session 6:', MC.session(2026, 5, 6).map((t) => t.key + ':' + t.notes.join('')).join('  '));
assert.deepStrictEqual(MC.score([1, 7, 6, 2], [1, 7, 6, 2], 1, 1).points, 9);
assert.deepStrictEqual(MC.score([1, 7, 5, 2], [1, 7, 6, 2], 2, 1).points, 4);
assert.ok(MC.score([1, 7, 6, 2], [1, 7, 6, 2], 3, 1).perfect);
console.log('sample session 2:', MC.session(7, 10, 2).map((t) => t.notes.join('')).join(' '));
console.log('sample session 3:', MC.session(7, 10, 3).map((t) => t.notes.join('')).join(' '));
for (let s = 0; s < 200; s++) {
  const t = MC.session(s, 10, 4, 'same');
  assert.ok(t.every((x) => x.rootMidi === t[0].rootMidi), 'same key throughout');
  assert.deepStrictEqual(t, MC.session(s, 10, 4, 'same'));
}
console.log('same-key sample:', MC.session(5, 10, 4, 'same').map((t) => t.key + ':' + t.notes.join('')).join('  '));
console.log('all core tests passed');
