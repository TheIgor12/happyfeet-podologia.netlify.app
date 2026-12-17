/*
 * Medição com Modo de Consentimento do Google (LGPD).
 * A tag do Google é carregada em todas as páginas, mas começa com tudo "negado":
 * sem cookies de anúncios ou de análise até o visitante clicar em "Aceitar".
 * Isso permite que o Google Ads detecte a tag e meça os cliques no WhatsApp
 * de forma anônima, respeitando a escolha do visitante.
 */
(function () {
  var cfg = window.HF_CONFIG || {};
  var gtagIds = [cfg.ga4Id, cfg.adsId].filter(Boolean);
  var KEY = "hf-consent";

  window.dataLayer = window.dataLayer || [];
  var gtag = window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function consentState(v) {
    var s = v === "granted" ? "granted" : "denied";
    return {
      ad_storage: s,
      ad_user_data: s,
      ad_personalization: s,
      analytics_storage: s
    };
  }

  // 1. Consentimento padrão: negado até o visitante aceitar
  var d = consentState("denied");
  d.wait_for_update = 500;
  gtag("consent", "default", d);
  gtag("set", "ads_data_redaction", true);
  if (read() === "granted") gtag("consent", "update", consentState("granted"));

  // 2. Tag do Google (contêiner GTM-...), indicada pelo próprio Google Ads
  if (cfg.gtmId) {
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    var g = document.createElement("script");
    g.async = true;
    g.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(cfg.gtmId);
    document.head.appendChild(g);
    gtag("js", new Date());
  }

  // 3. IDs avulsos (GA4 "G-..." e Google Ads "AW-..."), só quando não houver a tag GTM-...
  //    (o Google pede uma única tag por página; com gtmId, o contêiner já cuida disso)
  if (!cfg.gtmId && gtagIds.length) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(gtagIds[0]);
    document.head.appendChild(s);
    gtag("js", new Date());
    gtagIds.forEach(function (id) { gtag("config", id); });
  }

  // O contêiner existente carrega a tag do Google. O GA4 usa o mesmo dataLayer.
  var ga4Started = false;
  function updateAnalyticsConsent(value) {
    if (!cfg.gtmId || !cfg.ga4Id) return;
    window["ga-disable-" + cfg.ga4Id] = value !== "granted";
    if (value !== "granted" || ga4Started) return;
    ga4Started = true;
    gtag("config", cfg.ga4Id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      allow_user_provided_data: false
    });
  }
  updateAnalyticsConsent(read());

  window.HF = {
    enabled: Boolean(cfg.gtmId || gtagIds.length),
    consent: read,
    setConsent: function (v) {
      save(v);
      gtag("consent", "update", consentState(v));
      updateAnalyticsConsent(v);
    },
    track: function (name) {
      if (!window.HF.enabled || read() !== "granted") return;
      // Eventos genéricos: não enviar serviço, diagnóstico ou informação do paciente.
      var whatsapp = /^whatsapp/.test(name);
      var phone = /^telefone/.test(name) || name === "hero_ligar";
      var connect = name === "agenda_online" || name === "perfil_connect";
      var direction = name === "como_chegar";
      var eventName = whatsapp ? "whatsapp_click" : phone ? "phone_click" : connect ? "connect_click" : direction ? "direction_click" : "site_click";
      window.dataLayer.push({ event: eventName });
      gtag("event", eventName, { send_to: cfg.ga4Id, page_location: "https://clinicahappyfeet.com.br/", page_referrer: "", page_title: "HappyFEET" });
      // Preserva o rótulo existente para WhatsApp, sem contar telefone ou saída para agenda.
      if (whatsapp && cfg.adsId && cfg.adsConversionLabel) {
        gtag("event", "conversion", {
          send_to: cfg.adsId + "/" + cfg.adsConversionLabel,
          page_location: "https://clinicahappyfeet.com.br/",
          page_referrer: "",
          page_title: "HappyFEET",
          value: 1.0,
          currency: "BRL"
        });
      }
    }
  };
})();
