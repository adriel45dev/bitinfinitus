/* ==========================================================================
   /api/donate — cria uma cobrança Pix na LivePix (Vercel Serverless Function)

   As credenciais NUNCA ficam no código: configure na Vercel
   (Project → Settings → Environment Variables):
     LIVEPIX_CLIENT_ID      ID do cliente do app LivePix
     LIVEPIX_CLIENT_SECRET  segredo do cliente
     SITE_URL (opcional)    ex.: https://bitinfinitus.vercel.app — para onde
                            a LivePix devolve o visitante depois do pagamento

   Fluxo: navegador -> POST /api/donate {amount: 2, lang: "pt"} -> token OAuth2
   (client_credentials, escopo payments:write) -> POST /v2/payments
   -> devolve {url} do checkout -> navegador redireciona.
   Documentação: https://docs.livepix.gg/api
   ========================================================================== */

const TOKEN_URL = "https://oauth.livepix.gg/oauth2/token";
const PAYMENTS_URL = "https://api.livepix.gg/v2/payments";
const MIN_CENTS = 100;        // mínimo da LivePix: R$ 1,00
const MAX_CENTS = 100000;     // limite nosso: R$ 1.000,00

// Token reaproveitado enquanto a função estiver "quente": a LivePix pede para não
// emitir um token por requisição (emissão excessiva pode suspender a conta).
let cached = { token: null, expiresAt: 0 };

async function getToken(forceNew) {
  if (!forceNew && cached.token && Date.now() < cached.expiresAt) return cached.token;
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.LIVEPIX_CLIENT_ID,
      client_secret: process.env.LIVEPIX_CLIENT_SECRET,
      scope: "payments:write",
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(`token ${res.status}: ${data.error_description || data.error || data.message || "sem token"}`);
  }
  const ttl = Number(data.expires_in) || 3600;
  cached = { token: data.access_token, expiresAt: Date.now() + (ttl - 60) * 1000 };
  return cached.token;
}

async function createPayment(cents, redirectUrl, retry = true) {
  const token = await getToken(!retry);
  const res = await fetch(PAYMENTS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: cents, currency: "BRL", redirectUrl }),
  });
  if (res.status === 401 && retry) return createPayment(cents, redirectUrl, false); // token revogado/expirado
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.data || !data.data.redirectUrl) {
    throw new Error(`payments ${res.status}: ${data.message || "sem redirectUrl"}`);
  }
  return data.data.redirectUrl;
}

// mensagens para o visitante, no idioma da página que pediu a doação
const MESSAGES = {
  pt: { method: "Use POST.", off: "As doações ainda não estão configuradas.",
        amount: "Escolha um valor entre R$ 1,00 e R$ 1.000,00.", fail: "Não foi possível gerar o Pix agora. Tente de novo em instantes." },
  en: { method: "Use POST.", off: "Donations are not set up yet.",
        amount: "Choose an amount between R$1.00 and R$1,000.00.", fail: "Couldn't create the Pix payment right now. Please try again in a moment." },
  es: { method: "Usa POST.", off: "Las donaciones todavía no están configuradas.",
        amount: "Elige un valor entre R$ 1,00 y R$ 1.000,00.", fail: "No se pudo generar el Pix ahora. Inténtalo de nuevo en unos instantes." },
};
// página de agradecimento de cada idioma (o português fica na raiz)
const THANKS = { pt: "/obrigado.html", en: "/en/obrigado.html", es: "/es/obrigado.html" };

function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = req.headers["x-forwarded-proto"] || "https";
  return `${proto}://${host}`;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const lang = body && Object.prototype.hasOwnProperty.call(MESSAGES, body.lang) ? body.lang : "pt";
  const msg = MESSAGES[lang];
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: msg.method });
  }
  if (!process.env.LIVEPIX_CLIENT_ID || !process.env.LIVEPIX_CLIENT_SECRET) {
    console.error("LIVEPIX_CLIENT_ID / LIVEPIX_CLIENT_SECRET não configurados");
    return res.status(503).json({ error: msg.off });
  }

  const reais = Number(body && body.amount);
  const cents = Math.round(reais * 100);
  if (!Number.isFinite(reais) || cents < MIN_CENTS || cents > MAX_CENTS) {
    return res.status(400).json({ error: msg.amount });
  }

  try {
    const url = await createPayment(cents, siteUrl(req) + THANKS[lang]);
    return res.status(200).json({ url });
  } catch (err) {
    console.error("LivePix:", err.message);   // detalhes só no log da Vercel, nunca para o visitante
    return res.status(502).json({ error: msg.fail });
  }
};

// exposto para testes locais
module.exports._internal = { getToken, createPayment };
