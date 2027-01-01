// NeuroVoice board layout and one-switch scanning cost. Pure functions, shared by the app
// (window.NVBoard) and by the offline scanning benchmark (require("./board.js")).
(function (root) {
  "use strict";
  const LETTERS = ["etaoin", "srhldc", "umfpgw", "ybvkxj", "qz.?,!"];
  const ACTIONS = [["Space", ["space"]], ["Delete letter", ["back"]], ["Delete word", ["delword"]],
    ["Speak", ["speak"]], ["Save phrase", ["save"]], ["Clear", ["clear"]], ["Undo", ["undo"]]];

  // rows: [{cls, keys:[{label, aria?, action}]}]. With predictLetters, a row of the most likely
  // next letters (and Space, once a word could end) comes right after the word suggestions.
  function buildRows(text, lm, phrases, { predictLetters = true, nLetters = 6, nextFirst = false, dynamic = false, width = 6, categories = null, category = 0 } = {}) {
    if (dynamic) return dynamicRows(text, lm, phrases, width, categories, category);
    const sugg = lm.predict(text, 5);
    while (sugg.length < 5) sugg.push("");
    const rows = [{ cls: "suggest", keys: sugg.map((w) => (w ? { label: w, action: ["word", w] } : { label: "", action: null })) }];
    if (predictLetters && lm.nextLetters) {
      const next = lm.nextLetters(text, nLetters);
      const row = { cls: "next", keys: next.map((c) => (c === " "
        ? { label: "Space", aria: "Space", action: ["space"] }
        : { label: c.toUpperCase(), aria: "Next letter " + c.toUpperCase(), action: ["char", c] })) };
      if (nextFirst) rows.unshift(row); else rows.push(row);
    }
    for (const r of LETTERS) rows.push({ cls: "", keys: [...r].map((c) => ({ label: c.toUpperCase(), action: ["char", c] })) });
    rows.push({ cls: "action", keys: ACTIONS.map(([l, a]) => ({ label: l, aria: l === "Clear" ? "Clear message" : l, action: a })) });
    phraseRows(rows, phrases, categories, category);
    return rows.filter((r) => r.keys.length);
  }

  // Every letter (and Space) re-sorted by how likely it is next, in rows of `width`: the likeliest
  // symbols are always on the first letter row and at its start. Punctuation and actions follow.
  function dynamicRows(text, lm, phrases, width, categories, category) {
    const sugg = lm.predict(text, 5);
    while (sugg.length < 5) sugg.push("");
    const ranked = lm.nextLetters(text, 40).filter((c) => /[a-z ]/.test(c));
    const base = "etaoinsrhldcumfpgwybvkxjqz".split("");
    if (/\S$/.test(text) && !ranked.includes(" ")) ranked.push(" ");
    for (const c of base) if (!ranked.includes(c)) ranked.push(c);
    const key = (c) => (c === " " ? { label: "Space", aria: "Space", action: ["space"] } : { label: c.toUpperCase(), action: ["char", c] });
    const rows = [{ cls: "suggest", keys: sugg.map((w) => (w ? { label: w, action: ["word", w] } : { label: "", action: null })) }];
    for (let i = 0; i < ranked.length; i += width) rows.push({ cls: i ? "" : "next", keys: ranked.slice(i, i + width).map(key) });
    rows.push({ cls: "", keys: [...".?,!"].map((c) => ({ label: c, action: ["char", c] })).concat(text.trim() ? [] : [key(" ")]) });
    rows.push({ cls: "action", keys: ACTIONS.filter(([l]) => l !== "Space").map(([l, a]) => ({ label: l, aria: l === "Clear" ? "Clear message" : l, action: a })) });
    phraseRows(rows, phrases, categories, category);
    return rows.filter((r) => r.keys.length);
  }

  // Phrase categories (Saved, Needs, Feelings, People): one row of tabs, then the chosen set in two rows of six.
  function phraseRows(rows, phrases, categories, category) {
    if (categories && categories.length > 1)
      rows.push({ cls: "cat", keys: categories.map((c, i) => ({ label: c, on: i === category,
        aria: (i === category ? "Showing " : "Show ") + c + " phrases", action: ["cat", i] })) });
    rows.push({ cls: "phrase", keys: phrases.slice(0, 6).map((p) => ({ label: p, action: ["phrase", p] })) });
    rows.push({ cls: "phrase", keys: phrases.slice(6, 12).map((p) => ({ label: p, action: ["phrase", p] })) });
  }

  // Row/column scanning: steps to reach a key from the first usable row, plus two presses.
  function scanCost(rows, r, k) {
    const usable = rows.map((row) => row.keys.some((x) => x.action));
    const first = usable.indexOf(true);
    let steps = 0;
    for (let i = first; i < r; i++) if (usable[i]) steps++;
    let ks = 0;
    for (let j = 0; j < k; j++) if (rows[r].keys[j].action) ks++;
    return steps + ks + 2;
  }

  // Cheapest key that makes progress toward `target` from `text` (a perfect, fast user).
  function bestMove(rows, text, target) {
    const rest = target.slice(text.length);
    const curWord = (text.match(/\S*$/) || [""])[0];
    const want = (target.slice(text.length - curWord.length).match(/^\S*/) || [""])[0];
    let best = null;
    rows.forEach((row, r) => row.keys.forEach((key, k) => {
      if (!key.action) return;
      const [t, v] = key.action;
      let ok = false;
      if (t === "char") ok = rest[0] === v;
      else if (t === "space") ok = rest[0] === " " || rest === "";
      else if (t === "word") ok = v === want && want.length > curWord.length;
      if (!ok) return;
      const c = scanCost(rows, r, k);
      if (!best || c < best.cost) best = { r, k, cost: c, action: key.action };
    }));
    return best;
  }

  function applyMove(text, [t, v]) {
    if (t === "char") return text + v;
    if (t === "space") return text + " ";
    if (t === "word") return text.replace(/\S*$/, "") + v + " ";
    return text;
  }

  const api = { LETTERS, buildRows, scanCost, bestMove, applyMove };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NVBoard = api;
})(typeof window !== "undefined" ? window : globalThis);
