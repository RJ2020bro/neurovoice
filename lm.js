// NeuroVoice offline word predictor. Works as a browser script (window.NVLanguageModel)
// and as a CommonJS module for tests (require("./lm.js")).
(function (root) {
  "use strict";

  class NVLanguageModel {
    constructor({ corpus = "", common = [], vocab = {}, userWords = {} } = {}) {
      this.uni = new Map();
      this.bi = new Map();
      this.userWords = { ...userWords };
      const words = corpus.toLowerCase().split(/\s+/).filter(Boolean);
      words.forEach((w, i) => {
        this._add(w, 1);
        if (i) this._addBigram(words[i - 1], w);
      });
      common.forEach((w, i) => this._add(w, (common.length - i) / common.length));
      // Zipf 3..7 frequency prior, small so care words from the corpus still win.
      for (const [w, z] of Object.entries(vocab)) this._add(w, Math.max(0, z - 3) * 0.6);
      for (const [w, c] of Object.entries(this.userWords)) this._add(w, 4 * Math.log(1 + c));
      this._index();
    }

    _add(w, c) { this.uni.set(w, (this.uni.get(w) || 0) + c); this._sorted = null; }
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
        if (prev) this._addBigram(prev, w);
        prev = w;
      }
      this._index();
      return this.userWords;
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
