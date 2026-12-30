// Settings start folded on phones so the board fills the screen.
if (window.matchMedia && matchMedia('(max-width: 700px)').matches) { const st = document.getElementById('settings'); if (st) st.open = false; }
// NeuroVoice app logic (loaded by index.html).
"use strict";
// ---------------------------------------------------------------- language model (offline)
const DEFAULT_PHRASES = ["Yes", "No", "I need water", "I'm in pain", "Please call the nurse", "Thank you", "I love you", "I'm tired", "Can you adjust my pillow?", "I need the bathroom", "Turn on the TV", "I'm cold"];
let PHRASES = JSON.parse(localStorage.getItem("nv_phrases") || "null") || DEFAULT_PHRASES.slice();
// Ready-made phrase sets beside the person's own saved ones. Short and first-person, so one selection says it.
const CATEGORIES = {
  Saved: null,
  Needs: ["I need water", "I'm hungry", "I need the bathroom", "I'm in pain", "Please call the nurse", "I need my medicine",
    "I'm cold", "I'm hot", "Please move my pillow", "Please turn me over", "Turn the light off", "I want to rest"],
  Feelings: ["I'm okay", "I'm happy", "I'm tired", "I'm scared", "I'm sad", "I'm frustrated",
    "I'm worried", "I'm bored", "I feel better", "I feel worse", "I'm comfortable", "I'm uncomfortable"],
  People: ["I love you", "Thank you", "Please stay", "Call my family", "How are you?", "Please talk to me",
    "Can you read to me?", "When will you be back?", "I want to be alone", "Goodbye", "See you soon", "I'm glad you're here"],
};
const CAT_NAMES = Object.keys(CATEGORIES);
let catIndex = Math.min(CAT_NAMES.length - 1, Math.max(0, +(localStorage.getItem("nv_cat") || 0) || 0));
const shownPhrases = () => CATEGORIES[CAT_NAMES[catIndex]] || PHRASES;
// Speech speed: slower helps listeners who are hard of hearing or unfamiliar with synthetic voices.
const rate = () => +($("rate")?.value || 1);
function savePhrase(t) {
  t = t.trim(); if (!t) return;
  PHRASES = [t, ...PHRASES.filter((p) => p.toLowerCase() !== t.toLowerCase())].slice(0, 12);
  localStorage.setItem("nv_phrases", JSON.stringify(PHRASES));
}
const CORPUS = `i need help please call the nurse i am in pain i need water thank you i love you i want to sleep i am tired
please turn on the tv please turn off the light can you adjust my pillow i need the bathroom i am cold i am hot
what time is it where is my phone i want to see my family please read to me i am hungry i am thirsty yes no maybe
how are you today i feel good i feel bad i want to go outside please open the window please close the door
can you help me move my legs hurt my head hurts my back hurts i can not breathe well i need my medicine
call my mom call my dad call my wife call my husband call my son call my daughter i want music please
the weather is nice today i want to watch a movie tell me the news i am happy i am sad i am scared i am okay
good morning good night see you later i miss you come here wait stop go again more less slower faster`;
const COMMON = "the be to of and a in that have i it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us".split(" ");
// 6,000-word English frequency list (wordfreq, CC BY-SA 4.0). Words the user typed before get a
// strong boost; they are stored on this device only.
const LM = new NVLanguageModel({ corpus: CORPUS, common: COMMON, vocab: window.NV_VOCAB || {},
  userWords: JSON.parse(localStorage.getItem("nv_words") || "{}") });
function learnWords(text) { localStorage.setItem("nv_words", JSON.stringify(LM.learn(text))); }
function predict(text, n = 5) { return LM.predict(text, n); }

// ---------------------------------------------------------------- state + logging
const S = { text: "", selections: 0, typedChars: 0, startedAt: null, log: [], test: null, undo: [] };
// Common abbreviations expand when you finish the word (space or a suggestion).
const ABBR = { pls: "please", plz: "please", thx: "thanks", ty: "thank you", tyvm: "thank you very much",
  ily: "I love you", idk: "I don't know", brb: "be right back", nvm: "never mind", asap: "as soon as possible",
  bc: "because", rn: "right now", omw: "on my way", np: "no problem", tmrw: "tomorrow" };
function expandLast(text) {
  return text.replace(/(^|\s)([a-z]+)(\s*)$/i, (m, pre, w, post) => {
    const e = ABBR[w.toLowerCase()];
    return e ? pre + e + post : m;
  });
}
const $ = (id) => document.getElementById(id);
function logEvent(kind, value) { S.log.push({ t: Date.now(), mode: $("mode").value, kind, value, text: S.text }); }
function updateStats() {
  $("text").textContent = S.text;
  const mins = S.startedAt ? (Date.now() - S.startedAt) / 60000 : 0;
  const nWords = S.text.trim() ? S.text.trim().split(/\s+/).length : 0;
  $("wpm").textContent = mins > 0.05 ? (nWords / mins).toFixed(1) : "0.0";
  $("sels").textContent = S.selections;
  $("ks").textContent = S.text.length ? Math.max(0, Math.round(100 * (1 - S.selections / S.text.length))) + "%" : "0%";
}
// In the iOS/Android app (Capacitor) speech goes through the system's native voices, which keep working offline
// and with the screen locked. In a browser it uses the Web Speech API.
const NativeTTS = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()
  ? (window.Capacitor.Plugins || {}).TextToSpeech : null;
let nativeVoices = [];
function speak(t) {
  if (!t.trim()) return;
  if (NativeTTS) {
    const i = nativeVoices.findIndex((v) => v.name === $("voice").value);
    NativeTTS.stop().catch(() => {});
    NativeTTS.speak({ text: t, lang: "en-US", rate: rate(), pitch: 1.0, volume: 1.0, category: "playback", ...(i >= 0 ? { voice: i } : {}) })
      .catch((e) => console.warn("speech failed", e));
    return;
  }
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  const v = speechSynthesis.getVoices().find((x) => x.name === $("voice").value);
  if (v) u.voice = v;
  u.rate = rate();
  speechSynthesis.speak(u);
}
function apply(action) {
  if (!S.startedAt) S.startedAt = Date.now();
  S.selections++;
  const [type, val] = action;
  if (type === "cat") {     // switching phrase sets changes nothing in the message, so it isn't undoable
    catIndex = val; localStorage.setItem("nv_cat", String(val)); logEvent(type, CAT_NAMES[val]); render(); return;
  }
  if (type === "undo") {
    if (S.undo.length) S.text = S.undo.pop();
    logEvent(type, ""); render(); return;
  }
  if (!["speak", "save"].includes(type)) { S.undo.push(S.text); if (S.undo.length > 50) S.undo.shift(); }
  if (type === "char") S.text += val;
  else if (type === "word") { S.text = S.text.replace(/\S*$/, "") + val + " "; }
  else if (type === "phrase") { S.text = val; speak(val); }
  else if (type === "space") S.text = expandLast(S.text) + " ";
  else if (type === "back") S.text = S.text.slice(0, -1);
  else if (type === "delword") S.text = S.text.replace(/\S*\s*$/, "");
  else if (type === "speak") { speak(S.text); learnWords(S.text); }
  else if (type === "save") { savePhrase(S.text); learnWords(S.text); catIndex = 0; localStorage.setItem("nv_cat", "0"); }
  else if (type === "clear") S.text = "";
  logEvent(type, val ?? "");
  if (S.test && S.text.trim().toLowerCase() === S.test.target.toLowerCase()) finishTest();
  render();
}

// ---------------------------------------------------------------- board
// The board itself lives in board.js. In one-switch mode the letters re-sort after every selection so
// the likeliest next letters are scanned first (bench/scan_bench.js: about 15% fewer scan steps per
// character on held-out chat text). Pointer and head modes keep the fixed layout, so keys stay put.
function layout() {
  const sw = $("mode").value === "switch" && $("predictive").checked;
  const cats = { categories: CAT_NAMES, category: catIndex };
  return NVBoard.buildRows(S.text, LM, shownPhrases(), sw ? { dynamic: true, width: 4, ...cats } : { predictLetters: false, ...cats });
}
let ROWS = [];
function render() {
  ROWS = layout();
  const board = $("board");
  board.innerHTML = "";
  ROWS.forEach((row, ri) => {
    const div = document.createElement("div");
    div.className = "row";
    div.setAttribute("role", "group");
    div.setAttribute("aria-label", { "": "Letters", suggest: "Word suggestions", action: "Actions", phrase: CAT_NAMES[catIndex] + " phrases", cat: "Phrase sets" }[row.cls] || "Keys");
    div.style.gridTemplateColumns = `repeat(${row.keys.length}, 1fr)`;
    div.style.marginBottom = "8px";
    row.keys.forEach((k, ki) => {
      // Real buttons: screen readers announce them, Tab/Enter work, and a caregiver can tap.
      const b = document.createElement("button");
      b.type = "button";
      b.className = "key " + row.cls;
      b.dataset.r = ri; b.dataset.k = ki;
      b.setAttribute("aria-label", k.aria || k.label);
      if (row.cls === "cat") b.setAttribute("aria-pressed", k.on ? "true" : "false");
      b.innerHTML = `<span aria-hidden="true">${k.label.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span><div class="dwell"></div>`;
      if (!k.action) { b.style.visibility = "hidden"; b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); }
      div.appendChild(b);
    });
    board.appendChild(div);
  });
  updateStats();
  if (scan.on) scan.paint();
}
function choose(el) {
  const k = ROWS[+el.dataset.r]?.keys[+el.dataset.k];
  if (!k || !k.action) return;
  el.classList.add("chosen");
  setTimeout(() => apply(k.action), 120);
}

// ---------------------------------------------------------------- dwell selection (pointer + head)
const dwell = { el: null, since: 0, cooldownUntil: 0 };
function dwellAt(x, y) {
  const el = document.elementFromPoint(x, y)?.closest(".key");
  const now = performance.now();
  if (el !== dwell.el) {
    if (dwell.el) { dwell.el.classList.remove("hot"); dwell.el.querySelector(".dwell").style.width = "0"; }
    dwell.el = el; dwell.since = now;
    if (el) el.classList.add("hot");
    return;
  }
  if (!el || now < dwell.cooldownUntil) return;
  const ms = +$("dwell").value;
  const f = Math.min(1, (now - dwell.since) / ms);
  el.querySelector(".dwell").style.width = (f * 100) + "%";
  if (f >= 1) { choose(el); dwell.since = now; dwell.cooldownUntil = now + 600; }
}
let lastPointer = null;
// Direct activation (tap, click, Enter/Space on a focused key) alongside dwell.
$("board").addEventListener("click", (e) => {
  const el = e.target.closest(".key");
  if (el && $("mode").value !== "switch") { e.preventDefault(); choose(el); dwell.cooldownUntil = performance.now() + 600; }
});
document.addEventListener("pointermove", (e) => { if ($("mode").value === "pointer") lastPointer = [e.clientX, e.clientY]; });
function tick() {
  const mode = $("mode").value;
  if (mode === "pointer" && lastPointer) dwellAt(...lastPointer);
  if (mode === "head" && head.pos) dwellAt(...head.pos);
  updateStats();
  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- one-switch row/column scanning
const scan = { on: false, level: "row", r: 0, k: 0, timer: null,
  start() { this.on = true; this.level = "row"; this.r = this.firstRow(); this.k = 0; this.loop(); },
  firstRow() { const i = ROWS.findIndex((row) => row.keys.some((k) => k.action)); return Math.max(0, i); },
  stop() { this.on = false; clearInterval(this.timer); document.querySelectorAll(".rowhot,.hot").forEach((e) => e.classList.remove("rowhot", "hot")); },
  loop() { clearInterval(this.timer); this.paint(); this.timer = setInterval(() => this.step(), +$("scan").value); },
  step() {
    if (this.level === "row") { do { this.r = (this.r + 1) % ROWS.length; } while (!ROWS[this.r].keys.some((k) => k.action)); }
    else { const n = ROWS[this.r].keys.length; do { this.k = (this.k + 1) % n; } while (!ROWS[this.r].keys[this.k].action && n > 1); }
    this.paint();
  },
  paint() {
    document.querySelectorAll(".rowhot,.hot").forEach((e) => e.classList.remove("rowhot", "hot"));
    if (this.level === "row") document.querySelectorAll(`.key[data-r="${this.r}"]`).forEach((e) => e.classList.add("rowhot"));
    else document.querySelector(`.key[data-r="${this.r}"][data-k="${this.k}"]`)?.classList.add("hot");
  },
  press() {
    if (!this.on) return;
    if (this.level === "row") {
      const k = ROWS[this.r].keys.findIndex((x) => x.action);
      if (k < 0) return;
      this.level = "key"; this.k = k; this.loop();
    } else {
      const el = document.querySelector(`.key[data-r="${this.r}"][data-k="${this.k}"]`);
      if (el) choose(el);
      this.level = "row";
      setTimeout(() => { this.r = this.firstRow(); this.loop(); }, 150);
    }
  },
};
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && $("mode").value === "switch") { e.preventDefault(); scan.press(); }
});

// ---------------------------------------------------------------- head pointer + blink (MediaPipe, loaded on demand)
const head = { pos: null, landmarker: null, running: false, neutral: null, blinkClosedAt: null };
async function startHead() {
  $("camStatus").textContent = "Loading face tracker…";
  try {
    const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
    const files = await vision.FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
    head.landmarker = await vision.FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task" },
      runningMode: "VIDEO", numFaces: 1,
    });
    const v = $("video");
    v.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
    await v.play();
    v.style.display = "block";
    $("cursor").style.display = "block";
    head.running = true; head.neutral = null;
    $("camStatus").textContent = "Head pointer on. Look at the centre and press C to recentre.";
    headLoop();
  } catch (err) {
    $("camStatus").textContent = "Camera tracking unavailable: " + err.message;
  }
}
function stopHead() {
  head.running = false; head.pos = null;
  const v = $("video"); v.srcObject?.getTracks().forEach((t) => t.stop()); v.style.display = "none";
  $("cursor").style.display = "none";
}
const ear = (p, a, b, c, d) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y) / Math.max(1e-6, Math.hypot(p[c].x - p[d].x, p[c].y - p[d].y));
function headLoop() {
  if (!head.running) return;
  const v = $("video");
  const res = head.landmarker.detectForVideo(v, performance.now());
  const p = res.faceLandmarks?.[0];
  if (p) {
    const nose = p[1];
    if (!head.neutral) head.neutral = { x: nose.x, y: nose.y };
    const gain = 5.5;
    const x = window.innerWidth * (0.5 - (nose.x - head.neutral.x) * gain);
    const y = window.innerHeight * (0.5 + (nose.y - head.neutral.y) * gain);
    const sm = head.pos || [x, y];
    head.pos = [sm[0] * 0.7 + Math.max(0, Math.min(innerWidth, x)) * 0.3, sm[1] * 0.7 + Math.max(0, Math.min(innerHeight, y)) * 0.3];
    const c = $("cursor"); c.style.left = head.pos[0] + "px"; c.style.top = head.pos[1] + "px";
    // Eye aspect ratio (both eyes). A deliberate blink (> 400 ms) selects; normal blinks are ignored.
    const openness = (ear(p, 159, 145, 33, 133) + ear(p, 386, 374, 362, 263)) / 2;
    const now = performance.now();
    if (openness < 0.18) { head.blinkClosedAt ??= now; }
    else if (head.blinkClosedAt) {
      const dur = now - head.blinkClosedAt; head.blinkClosedAt = null;
      if (dur > 400 && dur < 2000 && $("blinkSel").checked) {
        if (scan.on) scan.press(); else if (dwell.el) choose(dwell.el);
        logEvent("blink", Math.round(dur));
      }
    }
  }
  requestAnimationFrame(headLoop);
}
document.addEventListener("keydown", (e) => { if (e.key === "c" && head.running) head.neutral = null; });

// ---------------------------------------------------------------- modes, test, export
function setMode() {
  const m = $("mode").value;
  scan.stop(); stopHead();
  render();
  if (m === "switch") { scan.start(); if ($("blinkSel").checked) startHead(); }
  if (m === "head") startHead();
  logEvent("mode", m);
}
$("mode").addEventListener("change", setMode);
$("predictive").addEventListener("change", () => { render(); if (scan.on) scan.start(); });
$("blinkSel").addEventListener("change", () => { if ($("mode").value === "switch") { stopHead(); if ($("blinkSel").checked) startHead(); } });
$("dwell").addEventListener("input", () => $("dwellv").textContent = (+$("dwell").value / 1000).toFixed(1) + " s");
$("scan").addEventListener("input", () => { $("scanv").textContent = (+$("scan").value / 1000).toFixed(1) + " s"; if (scan.on) scan.loop(); });
const TEST_PHRASES = ["i need water", "please call the nurse", "i want to see my family", "turn on the tv", "my back hurts"];
$("testBtn").addEventListener("click", () => {
  $("target").textContent = TEST_PHRASES[Math.floor(Math.random() * TEST_PHRASES.length)];
  $("testDlg").showModal();
});
$("testDlg").addEventListener("close", () => {
  if ($("testDlg").returnValue !== "start") return;
  S.text = ""; S.selections = 0; S.startedAt = null;
  S.test = { target: $("target").textContent, started: Date.now() };
  $("testStatus").textContent = "Test: type \u201c" + S.test.target + "\u201d";
  logEvent("test_start", S.test.target); render();
});
function finishTest() {
  const secs = (Date.now() - S.test.started) / 1000;
  const wpm = (S.test.target.split(" ").length / (secs / 60)).toFixed(1);
  $("testStatus").textContent = `Test done: ${wpm} WPM, ${S.selections} selections in ${secs.toFixed(0)} s`;
  logEvent("test_done", JSON.stringify({ target: S.test.target, secs, wpm: +wpm, selections: S.selections, mode: $("mode").value }));
  S.test = null;
}
$("exportBtn").addEventListener("click", () => {
  const rows = [["time_iso", "mode", "kind", "value", "text"], ...S.log.map((r) => [new Date(r.t).toISOString(), r.mode, r.kind, r.value, r.text])];
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = `neurovoice-log-${new Date().toISOString().slice(0, 19)}.csv`;
  a.click();
});
// Phrase board backup: export to a file and load it on another device. Nothing is uploaded.
$("phrasesOut").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ app: "neurovoice", version: 1, phrases: PHRASES, words: JSON.parse(localStorage.getItem("nv_words") || "{}") }, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "neurovoice-phrases.json"; a.click();
});
$("phrasesIn").addEventListener("change", async (e) => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!Array.isArray(d.phrases) || !d.phrases.every((p) => typeof p === "string")) throw new Error("not a NeuroVoice phrase file");
    PHRASES = d.phrases.map((p) => p.slice(0, 200)).slice(0, 12); localStorage.setItem("nv_phrases", JSON.stringify(PHRASES));
    if (d.words && typeof d.words === "object") localStorage.setItem("nv_words", JSON.stringify(d.words));
    location.reload();
  } catch (err) { alert("That file could not be loaded: " + err.message); }
  e.target.value = "";
});
function fillVoices() {
  if (NativeTTS) {
    NativeTTS.getSupportedVoices().then(({ voices }) => {
      nativeVoices = voices || [];
      const sel = $("voice"), saved = localStorage.getItem("nv_voice");
      sel.innerHTML = nativeVoices.filter((v) => (v.lang || "").startsWith("en"))
        .map((v) => `<option${v.name === saved ? " selected" : ""}>${v.name}</option>`).join("");
      sel.insertAdjacentHTML("afterbegin", `<option value=""${saved ? "" : " selected"}>Device default</option>`);
    }).catch(() => {});
    return;
  }
  if (!("speechSynthesis" in window)) return;
  const sel = $("voice"), saved = localStorage.getItem("nv_voice");
  sel.innerHTML = `<option value=""${saved ? "" : " selected"}>Device default</option>` + speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en")).map((v) => `<option${v.name === saved ? " selected" : ""}>${v.name}</option>`).join("");
}
if (NativeTTS) fillVoices();
else if ("speechSynthesis" in window) { fillVoices(); speechSynthesis.onvoiceschanged = fillVoices; }
$("voice").addEventListener("change", () => localStorage.setItem("nv_voice", $("voice").value));
$("rate").value = localStorage.getItem("nv_rate") || "1";
$("rate").addEventListener("change", () => { localStorage.setItem("nv_rate", $("rate").value); speak("This is how fast I speak."); });
$("big").checked = localStorage.getItem("nv_big") === "1"; document.body.classList.toggle("big", $("big").checked);
$("big").addEventListener("change", () => { localStorage.setItem("nv_big", $("big").checked ? "1" : "0"); document.body.classList.toggle("big", $("big").checked); });
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js");
window.__nv = { S, predict, scan, apply, PHRASES: () => PHRASES };
render();
requestAnimationFrame(tick);

// First visit: show the short "what this is" card until dismissed.
(() => { const i = document.getElementById("intro"); if (localStorage.getItem("nv_intro_seen")) return; i.hidden = false; document.getElementById("introOk").onclick = () => { i.hidden = true; localStorage.setItem("nv_intro_seen", "1"); }; })();
