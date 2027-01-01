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

    // First visit: the intro card shows once and stays dismissed after a reload.
    assert.ok(await page.locator("#intro").isVisible());
    await page.getByRole("button", { name: "Got it" }).click();
    assert.ok(await page.locator("#intro").isHidden());
    await page.reload(); await page.waitForSelector("#board button.key");
    assert.ok(await page.locator("#intro").isHidden());

    // Accessible names on keys and groups.
    assert.ok(await page.getByRole("button", { name: "Delete letter" }).count());
    assert.ok(await page.getByRole("group", { name: "Letters" }).count());

    for (const ch of ["W", "A", "T"]) await page.getByRole("button", { name: ch, exact: true }).click();
    await page.waitForFunction(() => document.getElementById("text").textContent.toLowerCase() === "wat");
    const sugg = page.getByRole("group", { name: "Word suggestions" }).getByRole("button", { name: "water", exact: true });
    await sugg.click();
    await page.waitForFunction(() => /water\s?$/i.test(document.getElementById("text").textContent));

    await page.getByRole("button", { name: "Save phrase", exact: true }).click();
    await page.waitForFunction(() => (JSON.parse(localStorage.getItem("nv_phrases") || "[]")[0] || "").toLowerCase().startsWith("water"));

    // Phrase sets: Needs shows its ready-made phrases; Saved shows the one just saved.
    await page.getByRole("button", { name: "Show Needs phrases" }).click();
    await page.getByRole("group", { name: "Needs phrases" }).getByRole("button", { name: "I'm hungry" }).waitFor();
    await page.getByRole("button", { name: "Show Saved phrases" }).click();
    await page.getByRole("group", { name: "Saved phrases" }).getByRole("button", { name: /^water/i }).first().waitFor();
    assert.strictEqual(await page.locator("#rate").inputValue(), "1");

    // Keyboard: Tab to a key and press Enter.
    await page.getByRole("button", { name: "Clear message" }).focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.getElementById("text").textContent === "");

    // Undo brings back the cleared text.
    for (const ch of ["P", "L", "S"]) await page.getByRole("button", { name: ch, exact: true }).click();
    await page.getByRole("button", { name: "Space", exact: true }).click();
    await page.waitForFunction(() => document.getElementById("text").textContent.toLowerCase() === "please ");
    await page.getByRole("button", { name: "Clear message" }).click();
    await page.getByRole("button", { name: "Undo" }).click();
    await page.waitForFunction(() => document.getElementById("text").textContent.toLowerCase() === "please ");

    // Automated accessibility audit (axe-core, WCAG 2.x A/AA rules).
    // Separate page that bypasses our CSP so the axe script can be injected.
    const ctx = await browser.newContext({ bypassCSP: true });
    const ap = await ctx.newPage();
    await ap.goto(url);
    await ap.waitForSelector("#board button.key");
    await ap.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const axe = await ap.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] });
      return r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nodes`);
    });
    assert.deepStrictEqual(axe, [], "axe violations:\n" + axe.join("\n"));

    assert.deepStrictEqual(errors.filter((e) => !/favicon|speechSynthesis/i.test(e)), []);
  } finally {
    await browser.close();
    server.close();
  }
});
