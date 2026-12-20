/* ==========================================================================
   /sitemap.xml e /robots.txt (via rewrites no vercel.json)

   Gerados com o domínio da própria requisição, então continuam certos se o
   site trocar de endereço (ex.: de *.vercel.app para um domínio próprio).
   Para fixar o domínio canônico, defina SITE_URL nas variáveis da Vercel.

   Ao criar uma nova ferramenta, acrescente a página em PAGES.
   ========================================================================== */

const PAGES = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/ascii-live/", changefreq: "monthly", priority: "0.9" },
];

function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0].trim();
  return `${proto}://${host}`;
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function sitemap(base) {
  const urls = PAGES.map((p) => [
    "  <url>",
    `    <loc>${esc(base + p.path)}</loc>`,
    `    <changefreq>${p.changefreq}</changefreq>`,
    `    <priority>${p.priority}</priority>`,
    "  </url>",
  ].join("\n")).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function robots(base) {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "",
    `Sitemap: ${base}/sitemap.xml`,
    "",
  ].join("\n");
}

module.exports = (req, res) => {
  const base = siteUrl(req);
  const kind = (req.query && req.query.file) || new URL(req.url, "http://x").searchParams.get("file");
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
  if (kind === "robots") {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(200).send(robots(base));
  }
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  return res.status(200).send(sitemap(base));
};
