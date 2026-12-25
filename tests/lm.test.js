const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { NVLanguageModel } = require("../lm.js");

const vocabSrc = fs.readFileSync(path.join(__dirname, "..", "vocab.js"), "utf8");
const VOCAB = new Function("window", vocabSrc + "; return window.NV_VOCAB;")({});
const CORPUS = "i need water i need help please call the nurse thank you i love you";

test("completes a prefix with corpus words first", () => {
  const lm = new NVLanguageModel({ corpus: CORPUS, vocab: VOCAB });
  assert.ok(lm.predict("wat").includes("water"));
  assert.strictEqual(lm.predict("i ne")[0], "need");
});

test("bigram context ranks the likely next word first", () => {
  const lm = new NVLanguageModel({ corpus: CORPUS, vocab: VOCAB });
  assert.strictEqual(lm.predict("call the ")[0], "nurse");
});

test("never suggests the exact word already typed", () => {
  const lm = new NVLanguageModel({ corpus: CORPUS });
  assert.ok(!lm.predict("water").includes("water"));
});

test("learns the user's own words and their order", () => {
  const lm = new NVLanguageModel({ corpus: CORPUS, vocab: VOCAB });
  assert.ok(!lm.predict("zy").includes("zyrtec"));
  lm.learn("give me zyrtec");
  assert.ok(lm.predict("zy").includes("zyrtec"));
  assert.strictEqual(lm.predict("me zy")[0], "zyrtec");
});

test("user words persist through the constructor", () => {
  const lm = new NVLanguageModel({ corpus: CORPUS, userWords: { baclofen: 3 } });
  assert.ok(lm.predict("bac").includes("baclofen"));
});

test("predicting is fast enough for every keystroke", () => {
  const lm = new NVLanguageModel({ corpus: CORPUS, vocab: VOCAB });
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 1000; i++) lm.predict(i % 2 ? "i need wa" : "the ");
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 1000;
  assert.ok(ms < 2, `predict took ${ms.toFixed(3)} ms`);
  console.log(`predict: ${ms.toFixed(3)} ms per call over ${lm.uni.size} words`);
});

test("next-letter prediction follows real word frequencies", () => {
  const lm = new NVLanguageModel({ corpus: CORPUS, vocab: VOCAB });
  assert.strictEqual(lm.nextLetters("q")[0], "u");
  assert.strictEqual(lm.nextLetters("th")[0], "e");
  assert.ok(lm.nextLetters("the").includes(" "), "a finished word offers Space");
  assert.ok(!lm.nextLetters("").includes(" "), "no Space before anything is typed");
});

test("predictive board keeps every letter reachable and puts the likeliest first", () => {
  const B = require("../board.js");
  const lm = new NVLanguageModel({ corpus: CORPUS, vocab: VOCAB });
  const rows = B.buildRows("q", lm, ["Yes"], { dynamic: true, width: 4 });
  const chars = rows.flatMap((r) => r.keys).filter((k) => k.action && k.action[0] === "char").map((k) => k.action[1]);
  for (const c of "abcdefghijklmnopqrstuvwxyz") assert.ok(chars.includes(c), c);
  assert.strictEqual(rows[1].keys[0].action[1], "u");
  const fixed = B.buildRows("", lm, ["Yes"], { predictLetters: false });
  assert.deepStrictEqual(fixed[1].keys.map((k) => k.label).join(""), "ETAOIN");
});

test("a perfect switch user needs fewer scan steps with the predictive board", () => {
  const B = require("../board.js");
  const lm = new NVLanguageModel({ corpus: CORPUS, vocab: VOCAB });
  const cost = (opts) => {
    let steps = 0;
    for (const target of ["please call my mother ", "the weather is cold today "]) {
      let text = "";
      while (text.length < target.length) {
        const m = B.bestMove(B.buildRows(text, lm, [], opts), text, target);
        steps += m.cost; text = B.applyMove(text, m.action);
      }
    }
    return steps;
  };
  assert.ok(cost({ dynamic: true, width: 4 }) < cost({ predictLetters: false }));
});

test("a typo offers the word that was meant", () => {
  const lm = new NVLanguageModel({ corpus: CORPUS, vocab: VOCAB });
  assert.ok(lm.predict("watr").includes("water"), lm.predict("watr").join(","));
  assert.ok(lm.predict("plese").includes("please"), lm.predict("plese").join(","));
  assert.ok(lm.predict("nuse").includes("nurse"), lm.predict("nuse").join(","));
  assert.ok(lm.predict("hlep").includes("help"), "two swapped letters");
  assert.ok(lm.predict("i need hlep").includes("help"), "works mid-sentence");
});

test("corrections only fill free slots and never repeat a word", () => {
  const lm = new NVLanguageModel({ corpus: CORPUS, vocab: VOCAB });
  const plain = lm.predict("wat");
  assert.ok(plain.includes("water") && plain.length === 5, "a good prefix keeps its normal completions");
  const p = lm.predict("thnk");
  assert.strictEqual(new Set(p).size, p.length);
  assert.ok(p.includes("think") || p.includes("thank"), p.join(","));
});

test("short or exact words are not 'corrected'", () => {
  const lm = new NVLanguageModel({ corpus: CORPUS, vocab: VOCAB });
  assert.deepStrictEqual(lm.predict("zq"), [], "two letters are too few to guess a typo");
  assert.ok(!lm.predict("water").includes("water"));
  assert.ok(lm.corrections("zzzzzzzz").length === 0, "nonsense gets no guesses");
});

test("predicting a typo is still fast enough for every keystroke", () => {
  const lm = new NVLanguageModel({ corpus: CORPUS, vocab: VOCAB });
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 1000; i++) lm.predict(i % 2 ? "i need hlep" : "the wether");
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 1000;
  assert.ok(ms < 2, `typo predict took ${ms.toFixed(3)} ms`);
});
