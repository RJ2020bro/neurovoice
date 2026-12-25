// Copy the web app into www/ for Capacitor (the app itself needs no build step).
import { cpSync, mkdirSync, rmSync } from "node:fs";
const files = ["index.html", "app.js", "board.js", "lm.js", "vocab.js", "manifest.json", "icon.svg", "privacy.html", "atkinson-400.woff2", "atkinson-700.woff2"];
rmSync("www", { recursive: true, force: true });
mkdirSync("www");
for (const f of files) cpSync(f, `www/${f}`);
console.log(`www/: ${files.length} files`);
