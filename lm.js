// NeuroVoice offline word predictor. Works as a browser script (window.NVLanguageModel)
// and as a CommonJS module for tests (require("./lm.js")).
(function (root) {
  "use strict";

  class NVLanguageModel {
    constructor({ corpus = "", common = [], vocab = {}, userWords = {} } = {}) {
      this.uni = new Map();
      this.bi = new Map();
      this.userWords = { ...userWords };
      // True word frequencies (per billion words) for letter prediction; the ranking scores above are
      // deliberately flattened for word suggestions, which would make every first letter look equally likely.
      this.freq = new Map();
      for (const [w, z] of Object.entries(vocab)) this.freq.set(w, Math.pow(10, z));
      const words = corpus.toLowerCase().split(/\s+/).filter(Boolean);
      words.forEach((w, i) => {
        this._add(w, 1);
        this._fadd(w, 2e5);
        if (i) this._addBigram(words[i - 1], w);
      });
      common.forEach((w, i) => this._add(w, (common.length - i) / common.length));
      // Zipf 3..7 frequency prior, small so care words from the corpus still win.
      for (const [w, z] of Object.entries(vocab)) this._add(w, Math.max(0, z - 3) * 0.6);
      for (const [w, c] of Object.entries(this.userWords)) { this._add(w, 4 * Math.log(1 + c)); this._fadd(w, 1e6 * c); }
      this._index();
    }

    _add(w, c) { this.uni.set(w, (this.uni.get(w) || 0) + c); this._sorted = null; }
    _fadd(w, f) { this.freq.set(w, (this.freq.get(w) || 0) + f); }
    _addBigram(a, b) {
      if (!this.bi.has(a)) this.bi.set(a, new Map());
      const m = this.bi.get(a);
      m.set(b, (m.get(b) || 0) + 1);
    }

    // Words grouped by first letter, sorted by score once, so each keystroke scans one bucket.
    _index() {
      this._sorted = new Map();
      for (const [w, c] of this.uni) {
        const k = w[0] || "";
        if (!this._sorted.has(k)) this._sorted.set(k, []);
        this._sorted.get(k).push([w, Math.log(1 + c)]);
      }
      for (const arr of this._sorted.values()) arr.sort((a, b) => b[1] - a[1]);
    }

    learn(text) {
      let prev = null;
      for (const w of (text.toLowerCase().match(/[a-z']+/g) || [])) {
        this.userWords[w] = (this.userWords[w] || 0) + 1;
        this._add(w, 1);
        this._fadd(w, 1e6);
        if (prev) this._addBigram(prev, w);
        prev = w;
      }
      this._index();
      return this.userWords;
    }

    // Probability of each next symbol (a letter, or " " to end the word) given what has been typed.
    // Sums the scores of every known word that continues the current prefix, with the previous
    // word's bigrams weighted in, so the scanner can offer the likely letters first.
    nextLetters(text, n = 6) {
      if (!this._sorted) this._index();
      const toks = text.toLowerCase().split(/\s+/);
      const prefix = toks[toks.length - 1] || "";
      const prev = toks.length > 1 ? toks[toks.length - 2] : null;
      const mass = new Map();
      const add = (w, m) => {
        if (!w.startsWith(prefix)) return;
        const c = w.length > prefix.length ? w[prefix.length] : " ";
        if (!/[a-z' ]/.test(c)) return;
        mass.set(c, (mass.get(c) || 0) + m);
      };
      for (const [w, f] of this.freq) add(w, f);
      const bi = prev && this.bi.get(prev);
      if (bi) {
        let tot = 0; for (const c of bi.values()) tot += c;
        let all = 0; for (const v of mass.values()) all += v;
        for (const [w, c] of bi) add(w, 3 * all * c / tot);
      }
      if (!prefix) mass.delete(" ");
      return [...mass.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([c]) => c);
    }

    predict(text, n = 5) {
      if (!this._sorted) this._index();
      const toks = text.toLowerCase().split(/\s+/);
      const prefix = toks[toks.length - 1] || "";
      const prev = toks.length > 1 ? toks[toks.length - 2] : null;
      const score = new Map();
      const pool = prefix ? (this._sorted.get(prefix[0]) || []) : [].concat(...this._sorted.values());
      let taken = 0;
      for (const [w, s] of pool) {
        if (w.startsWith(prefix) && w !== prefix) { score.set(w, s); if (++taken >= 200) break; }
      }
      if (prev && this.bi.has(prev)) {
        for (const [w, c] of this.bi.get(prev)) {
          if (w.startsWith(prefix) && w !== prefix) {
            const base = score.has(w) ? score.get(w) : Math.log(1 + (this.uni.get(w) || 0));
            score.set(w, base + 3 * Math.log(1 + c) + 2);
          }
        }
      }
      const out = [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([w]) => w);
      // A slip on the keys ("watr", "plese", "nuse") leaves few or no completions: fill the free slots with
      // the closest known words, so one selection fixes the word instead of several deletes and retypes.
      if (out.length < n && prefix.length >= 3) {
        for (const w of this.corrections(prefix, n - out.length, out)) out.push(w);
      }
      return out;
    }

    // Known words within a small edit distance (insert, delete, substitute, swap two neighbours) of what was
    // typed, either as a whole word or as the start of a longer one. One edit for short words, two from six
    // letters. Looks in the buckets of the first two typed letters, so a wrong or swapped first letter is caught.
    corrections(typed, n = 3, exclude = []) {
      if (!this._sorted) this._index();
      typed = typed.toLowerCase();
      const maxD = typed.length >= 6 ? 2 : 1;
      const skip = new Set(exclude);
      const best = new Map();
      for (const k of new Set([typed[0], typed[1]])) {
        for (const [w, s] of this._sorted.get(k) || []) {
          if (w === typed || skip.has(w) || Math.abs(w.length - typed.length) > maxD + 6) continue;
          const d = Math.min(osa(typed, w, maxD), w.length > typed.length ? osa(typed, w.slice(0, typed.length), maxD) + 0.5 : Infinity);
          if (d > maxD) continue;
          const sc = s - 2.5 * d;
          if (!best.has(w) || best.get(w) < sc) best.set(w, sc);
        }
      }
      return [...best.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([w]) => w);
    }
  }

  // Optimal string alignment distance with an early exit once every cell in a row passes `max`.
  function osa(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let p2 = null, p1 = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let rowMin = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        cur.push(v);
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      p2 = p1; p1 = cur;
    }
    return p1[b.length];
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { NVLanguageModel };
  else root.NVLanguageModel = NVLanguageModel;
})(typeof window !== "undefined" ? window : globalThis);
