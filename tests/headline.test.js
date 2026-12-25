// The README's scanning numbers, checked against bench/results.json (written by bench/scan_bench.js).
// The held-out NPS Chat text is not stored here, so this checks the committed result, not a rerun.
const test = require('node:test');
const assert = require('node:assert');
const r = require('../bench/results.json');

test('steps per character: 3.69 fixed, 3.15 predictive, 14.7% fewer', () => {
  assert.strictEqual(r.before.steps_per_char.toFixed(2), '3.69');
  assert.strictEqual(r.after.steps_per_char.toFixed(2), '3.15');
  const saved = 1 - r.after.steps_per_char / r.before.steps_per_char;
  assert.ok(Math.abs(saved - r.scan_time_saved) < 1e-12);
  assert.strictEqual((100 * saved).toFixed(1), '14.7');
});

test('characters per minute at a 1 s scan: 16.3 and 19.1', () => {
  assert.strictEqual((60 / r.before.steps_per_char).toFixed(1), '16.3');
  assert.strictEqual((60 / r.after.steps_per_char).toFixed(1), '19.1');
});

test('word suggestions save 32% of selections; layout under 1 ms', () => {
  assert.strictEqual(Math.round(100 * r.before.keystroke_savings), 32);
  assert.ok(r.after.layout_ms_per_selection < 1);
  assert.strictEqual(r.sentences, 500);
});
