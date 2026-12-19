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
