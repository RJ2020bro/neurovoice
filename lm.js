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
      return [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([w]) => w);
    }
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { NVLanguageModel };
  else root.NVLanguageModel = NVLanguageModel;
})(typeof window !== "undefined" ? window : globalThis);
