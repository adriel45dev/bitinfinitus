// Troca {{SITE_URL}} pelo endereço público do site em todos os HTML de site/.
// Roda no build da Vercel (buildCommand no vercel.json), porque as redes sociais
// exigem endereços absolutos em og:image / og:url.
//
// Ordem de prioridade do endereço:
//   SITE_URL (variável que você define)  >  domínio de produção da Vercel
//   (VERCEL_PROJECT_PRODUCTION_URL)  >  endereço do deploy (VERCEL_URL)
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../site");
const env = process.env;
const host = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL || "";
const base = (env.SITE_URL || (host ? `https://${host}` : "")).replace(/\/+$/, "");

if (!base) console.warn("Aviso: SITE_URL/VERCEL_* ausentes; usando caminhos relativos à raiz.");

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") ? [p] : [];
});

let count = 0;
for (const file of walk(ROOT)) {
  const html = readFileSync(file, "utf8");
  if (!html.includes("{{SITE_URL}}")) continue;
  writeFileSync(file, html.replaceAll("{{SITE_URL}}", base));
  count++;
}
console.log(`SITE_URL = ${base || "(vazio)"} · ${count} página(s) atualizada(s)`);
