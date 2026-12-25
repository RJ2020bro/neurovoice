// One-switch scanning benchmark: how many scan steps a perfect user needs per character,
// with the fixed board and with the predictive board the app uses in switch mode. Also keystroke savings for direct selection.
//   node bench/scan_bench.js heldout.txt
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const { NVLanguageModel } = require("../lm.js");
const B = require("../board.js");
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../vocab.js"), "utf8"), ctx);
const app = fs.readFileSync(path.join(__dirname, "../app.js"), "utf8");
const grab = (name) => vm.runInNewContext(app.match(new RegExp("const " + name + " = ([\\s\\S]*?);\\n"))[1]);
const CORPUS = grab("CORPUS"), COMMON = grab("COMMON"), PHRASES = grab("DEFAULT_PHRASES");
const lm = new NVLanguageModel({ corpus: CORPUS, common: COMMON, vocab: ctx.window.NV_VOCAB });
const sents = fs.readFileSync(process.argv[2], "utf8").split("\n").filter(Boolean);

function run(opts) {
  let steps = 0, sel = 0, chars = 0, ms = 0;
  for (const s of sents) {
    const target = s + " ";
    let text = "";
    let guard = 0;
    while (text.length < target.length && guard++ < 500) {
      const t0 = process.hrtime.bigint();
      const rows = B.buildRows(text, lm, PHRASES, opts);
      ms += Number(process.hrtime.bigint() - t0) / 1e6;
      const m = B.bestMove(rows, text, target);
      if (!m) throw new Error("no move for " + JSON.stringify([text, target]));
      steps += m.cost; sel++;
      text = B.applyMove(text, m.action);
    }
    chars += target.length;
  }
  return { steps_per_char: steps / chars, selections_per_char: sel / chars,
    keystroke_savings: 1 - sel / chars, layout_ms_per_selection: ms / sel };
}
const before = run({ predictLetters: false }), after = run({ dynamic: true, width: 4 });
const r = { sentences: sents.length, before, after,
  scan_time_saved: 1 - after.steps_per_char / before.steps_per_char };
console.log(JSON.stringify(r, null, 1));
