// Gera as imagens Open Graph (1200x630) a partir dos modelos HTML desta pasta.
// Uso:  node tools/og/render.mjs
// Precisa de Chrome ou Edge instalado (ou defina BROWSER=caminho/do/navegador) e Node 22+.
import { spawn } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, "../../site/assets/og");
const JOBS = [["home.html", "bitinfinitus.png"], ["ascii-live.html", "ascii-live.png"]];

const BROWSERS = [process.env.BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium"].filter(Boolean);
const browser = BROWSERS.find((p) => existsSync(p));
if (!browser) { console.error("Chrome/Edge não encontrado. Defina BROWSER=caminho."); process.exit(1); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9400 + Math.floor(Math.random() * 400);
const proc = spawn(browser, ["--headless=new", "--hide-scrollbars", `--remote-debugging-port=${port}`,
  `--user-data-dir=${join(process.env.TEMP || "/tmp", "og-render")}`, "about:blank"], { stdio: "ignore" });

let targets;
for (let i = 0; i < 60 && !targets; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); }
}
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
for (const [tpl, out] of JOBS) {
  await send("Page.navigate", { url: pathToFileURL(join(HERE, tpl)).href });
  await sleep(1500);
  await send("Runtime.evaluate", { expression: "document.fonts.ready.then(() => true)", awaitPromise: true });
  const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
  writeFileSync(join(OUT, out), Buffer.from(shot.result.data, "base64"));
  console.log("ok", join(OUT, out));
}
ws.close();
proc.kill();
process.exit(0);
