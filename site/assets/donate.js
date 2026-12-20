/* ==========================================================================
   donate.js — card "Um café para o programador"

   Qualquer elemento com o atributo data-donate vira um card de doação
   (data-donate="compact" para a versão menor). O pagamento é criado pela
   função /api/donate (servidor), que guarda as credenciais da LivePix;
   este arquivo só envia o valor e redireciona para o checkout Pix.
   ========================================================================== */
(function () {
  "use strict";

  const PRESETS = [2, 5, 10];        // reais
  const MIN = 1, MAX = 1000;
  const t = window.t || ((s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? v[k] : m)));
  const lang = (window.I18N && window.I18N.lang) || "pt";
  const locale = { pt: "pt-BR", en: "en-US", es: "es-ES" }[lang] || "pt-BR";
  const brl = (v) => v.toLocaleString(locale, { style: "currency", currency: "BRL" });

  function mount(el) {
    const compact = el.dataset.donate === "compact";
    el.classList.add("donate");
    if (compact) el.classList.add("compact");
    el.innerHTML = `
      <div class="donate-head">
        <span class="donate-cup" aria-hidden="true">☕</span>
        <div>
          <h3>${t("Um café para o programador")}</h3>
          <p>${compact ? t("Gostou? Ajude a manter as ferramentas no ar.") : t("As ferramentas são gratuitas e de código aberto. Se alguma te ajudou, um café mantém o projeto vivo.")}</p>
        </div>
      </div>
      <div class="donate-amounts" role="radiogroup" aria-label="${t("Valor da doação")}">
        ${PRESETS.map((v) => `<button type="button" role="radio" data-v="${v}">R$ ${v}</button>`).join("")}
        <button type="button" role="radio" data-v="other">${t("Outro")}</button>
      </div>
      <label class="donate-other" hidden>R$
        <input type="text" inputmode="decimal" placeholder="${t("Outro valor")}" aria-label="${t("Outro valor em reais")}">
      </label>
      <button type="button" class="donate-go"></button>
      <p class="donate-msg" role="status" hidden></p>
      ${compact ? "" : `<p class="donate-note">${t("Pagamento via Pix, processado pela LivePix.")}</p>`}`;

    const opts = [...el.querySelectorAll("[data-v]")];
    const otherBox = el.querySelector(".donate-other");
    const input = otherBox.querySelector("input");
    const go = el.querySelector(".donate-go");
    const msg = el.querySelector(".donate-msg");
    let choice = PRESETS[0];

    const amount = () => {
      if (choice !== "other") return choice;
      // aceita "2,50", "2.50" e "1.000,00" (com vírgula, o ponto é separador de milhar)
      const raw = input.value.trim();
      const v = parseFloat(raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw);
      return Number.isFinite(v) ? Math.round(v * 100) / 100 : NaN;
    };
    const say = (text, error) => {
      msg.hidden = !text;
      msg.textContent = text || "";
      msg.classList.toggle("error", !!error);
    };
    const refresh = () => {
      opts.forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === String(choice))));
      otherBox.hidden = choice !== "other";
      const v = amount();
      go.textContent = Number.isFinite(v) && v >= MIN ? t("Doar {v} com Pix", { v: brl(v) }) : t("Doar com Pix");
    };

    opts.forEach((b) => (b.onclick = () => {
      choice = b.dataset.v === "other" ? "other" : Number(b.dataset.v);
      say("");
      refresh();
      if (choice === "other") input.focus();
    }));
    input.addEventListener("input", () => { say(""); refresh(); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") go.click(); });

    go.onclick = async () => {
      const v = amount();
      if (!Number.isFinite(v) || v < MIN || v > MAX) {
        say(t("Escolha um valor entre {min} e {max}.", { min: brl(MIN), max: brl(MAX) }), true);
        return;
      }
      go.disabled = true;
      say(t("Gerando o Pix…"));
      try {
        const res = await fetch("/api/donate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: v, lang }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.url) throw new Error(data.error || "erro");
        say(t("Abrindo o checkout…"));
        window.location.href = data.url;          // checkout Pix da LivePix
      } catch (err) {
        say(err.message && err.message !== "erro" && err.message !== "Failed to fetch"
          ? err.message
          : t("Não foi possível iniciar a doação agora. Tente de novo em instantes."), true);
        go.disabled = false;
      }
    };
    refresh();
  }

  document.querySelectorAll("[data-donate]").forEach(mount);
})();
