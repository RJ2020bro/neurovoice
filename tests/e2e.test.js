// End-to-end smoke test in Chromium: page loads clean, keys are accessible buttons,
// tapping types, predictions update, a suggestion completes a word, phrases can be saved.
const test = require("node:test");
const assert = require("node:assert");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml" };

test("NeuroVoice works end to end", async () => {
  const server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]) === "/" ? "index.html" : req.url.split("?")[0]);
    if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" });
    fs.createReadStream(p).pipe(res);
  }).listen(0);
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(url);
    await page.waitForSelector("#board button.key");

    // Accessible names on keys and groups.
    assert.ok(await page.getByRole("button", { name: "Delete letter" }).count());
    assert.ok(await page.getByRole("group", { name: "Letters" }).count());

    for (const ch of ["W", "A", "T"]) await page.getByRole("button", { name: ch, exact: true }).click();
    await page.waitForFunction(() => document.getElementById("text").textContent.toLowerCase() === "wat");
    const sugg = page.getByRole("group", { name: "Word suggestions" }).getByRole("button", { name: "water", exact: true });
    await sugg.click();
    await page.waitForFunction(() => /water\s?$/i.test(document.getElementById("text").textContent));

    await page.getByRole("button", { name: "Save phrase" }).click();
    await page.waitForFunction(() => (JSON.parse(localStorage.getItem("nv_phrases") || "[]")[0] || "").toLowerCase().startsWith("water"));

    // Keyboard: Tab to a key and press Enter.
    await page.getByRole("button", { name: "Clear message" }).focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.getElementById("text").textContent === "");

    assert.deepStrictEqual(errors.filter((e) => !/favicon|speechSynthesis/i.test(e)), []);
  } finally {
    await browser.close();
    server.close();
  }
});
