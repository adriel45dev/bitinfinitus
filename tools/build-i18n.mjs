// Gera as versões traduzidas do site (/en/, /es/) a partir das páginas em português.
//
// As páginas em português (site/*.html) são a fonte. Cada texto delas (conteúdo entre
// tags e os atributos alt, aria-label, title, placeholder e as metas de descrição) é
// procurado no dicionário de site/assets/i18n.js, que é indexado pelo próprio texto em
// português. O mesmo dicionário traduz, no navegador, os textos criados pelo JavaScript.
//
// Uso:
//   node tools/build-i18n.mjs           gera site/en/ e site/es/ (roda no build da Vercel)
//   node tools/build-i18n.mjs --check   só lista os textos que estão sem tradução
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../site");
const PAGES = ["index.html", "ascii-live/index.html", "obrigado.html"];
const LANGS = { en: { html: "en", og: "en_US" }, es: { html: "es", og: "es_ES" } };
// endereços de página (o resto é arquivo: imagem, script, CSS…)
const PAGE_PATHS = new Set(["/", "/index.html", "/ascii-live/", "/ascii-live/index.html", "/obrigado.html"]);
const CHECK = process.argv.includes("--check");

// ---- dicionário: avalia site/assets/i18n.js com um "navegador" mínimo
const sandbox = { window: {}, document: { documentElement: { lang: "pt-BR" }, addEventListener() {} },
  localStorage: { getItem: () => null, setItem() {} }, navigator: { languages: [] } };
vm.runInNewContext(readFileSync(join(ROOT, "assets/i18n.js"), "utf8"), sandbox);
const STRINGS = sandbox.window.I18N_STRINGS;

const norm = (s) => s.replace(/\s+/g, " ").trim();
const hasWords = (s) => /\p{L}{2,}/u.test(s);
// textos que ficam iguais em todos os idiomas (marcas, siglas, nomes)
const SAME = new Set(["bitinfinitus", "infinitus", "bit", "ASCII Live", "GitHub", "MP4", "WebGL", "9:16", "PNG",
  "Presets", "Loop", "loop", "Convergence", "github.com/adriel45dev/bitinfinitus", "PT", "EN", "ES", "Pix",
  "← bit", "&gt;_"]);

const missing = new Map();   // texto -> páginas
function tr(text, lang, page) {
  const key = norm(text);
  if (!hasWords(key) || SAME.has(key)) return text;
  const hit = STRINGS[lang] && STRINGS[lang][key];
  if (hit === undefined) {
    if (!missing.has(key)) missing.set(key, new Set());
    missing.get(key).add(`${page} [${lang}]`);
    return text;
  }
  const lead = text.match(/^\s*/)[0], trail = text.match(/\s*$/)[0];
  return lead + hit + trail;
}

// ---- links: arquivos viram caminhos absolutos; páginas apontam para a versão do idioma
function mapUrl(url, pageDir, lang) {
  if (!url || /^(#|[a-z]+:|\/\/|\{\{)/i.test(url)) return url;      // âncora, externo, data:, {{SITE_URL}}
  const abs = new URL(url, "http://x" + pageDir).pathname;
  const path = abs.replace(/index\.html$/, "");
  return PAGE_PATHS.has(abs) || PAGE_PATHS.has(path) ? `/${lang}${path}` : abs;
}

function translatePage(src, page, lang) {
  const pageDir = "/" + page.replace(/[^/]*$/, "");
  let html = src;

  // lang do documento e locale do Open Graph
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${LANGS[lang].html}"`);
  html = html.replace(/(<meta property="og:locale" content=")[^"]*"/, `$1${LANGS[lang].og}"`);
  // canônica e og:url apontam para a versão traduzida
  html = html.replace(/(<link rel="canonical" href="\{\{SITE_URL\}\})([^"]*)"/, (m, a, p) => `${a}/${lang}${p}"`);
  html = html.replace(/(<meta property="og:url" content="\{\{SITE_URL\}\})([^"]*)"/, (m, a, p) => `${a}/${lang}${p}"`);

  // tags: atributos traduzíveis e links
  html = html.replace(/<([a-zA-Z][\w-]*)(\s[^>]*?)?(\/?)>/g, (tag, name, attrs = "", selfClose) => {
    if (!attrs) return tag;
    const isMeta = name.toLowerCase() === "meta";
    const metaKey = isMeta && (attrs.match(/\b(?:name|property)="([^"]+)"/) || [])[1];
    const keepLinks = /\shreflang="/.test(attrs);           // seletor de idioma e alternates: não mexe
    attrs = attrs.replace(/\s([\w:-]+)="([^"]*)"/g, (m, attr, val) => {
      const a = attr.toLowerCase();
      if (["alt", "aria-label", "title", "placeholder"].includes(a)) return ` ${attr}="${tr(val, lang, page)}"`;
      if (a === "content" && ["description", "og:title", "og:description", "og:image:alt"].includes(metaKey))
        return ` ${attr}="${tr(val, lang, page)}"`;
      if (!keepLinks && ["href", "src", "poster"].includes(a)) return ` ${attr}="${mapUrl(val, pageDir, lang)}"`;
      return m;
    });
    return `<${name}${attrs}${selfClose}>`;
  });

  // seletor de idioma: marca o idioma atual
  html = html.replace(/(<nav class="lang-switch"[\s\S]*?<\/nav>)/, (nav) =>
    nav.replace(/\saria-current="true"/g, "").replace(new RegExp(`(<a [^>]*hreflang="${lang}"[^>]*?)>`), '$1 aria-current="true">'));

  // textos entre tags (menos script, style, pre e textarea)
  const parts = html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<pre[\s\S]*?<\/pre>|<textarea[\s\S]*?<\/textarea>|<!--[\s\S]*?-->|<[^>]+>)/);
  for (let i = 0; i < parts.length; i += 2) parts[i] = tr(parts[i], lang, page);
  return parts.join("");
}

for (const lang of Object.keys(LANGS)) {
  if (!CHECK) rmSync(join(ROOT, lang), { recursive: true, force: true });
  for (const page of PAGES) {
    const out = translatePage(readFileSync(join(ROOT, page), "utf8"), page, lang);
    if (CHECK) continue;
    const dest = join(ROOT, lang, page);
    if (!existsSync(dirname(dest))) mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, out);
  }
}

if (missing.size) {
  console.log(`${missing.size} texto(s) sem tradução:`);
  for (const [k, where] of missing) console.log(`  ${JSON.stringify(k)}  <- ${[...where].join(", ")}`);
  if (CHECK) process.exit(1);
} else {
  console.log(CHECK ? "todas as traduções presentes" : `ok: ${Object.keys(LANGS).map((l) => "/" + l + "/").join(", ")}`);
}
