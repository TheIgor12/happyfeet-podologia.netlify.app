document.documentElement.classList.add("js");

(function () {
  var WA = "https://wa.me/5547988604551";
  var DEFAULT_MSG = "Olá! Gostaria de agendar uma avaliação gratuita na HappyFEET.";

  // Links do WhatsApp com mensagem pronta (específica por serviço quando houver)
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = WA + "?text=" + encodeURIComponent(a.getAttribute("data-wa") || DEFAULT_MSG);
  });

  // Menu móvel
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("menu");
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open);
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    };
    toggle.addEventListener("click", function () { setOpen(!nav.classList.contains("open")); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  }

  // Copiar endereço com confirmação
  var status = document.querySelector(".copy-status");
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      var done = function (ok) {
        if (!status) return;
        status.textContent = ok ? "Endereço copiado." : "Não foi possível copiar. Endereço: " + text;
        clearTimeout(btn._t);
        btn._t = setTimeout(function () { status.textContent = ""; }, 4000);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  });

  // Destaca o dia de hoje na tabela de horários (fuso de Jaraguá do Sul)
  var day;
  try {
    var wd = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "America/Sao_Paulo" }).format(new Date());
    day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd);
  } catch (e) { day = new Date().getDay(); }
  document.querySelectorAll(".hours tr[data-days]").forEach(function (tr) {
    if (tr.getAttribute("data-days").split(",").indexOf(String(day)) > -1) tr.classList.add("today");
  });

  // Carrosséis (avaliações e destaques)
  document.querySelectorAll(".carousel, .feature-carousel").forEach(function (box) {
    var track = box.querySelector(".reviews, .feature-track");
    var prev = box.querySelector(".carousel-btn.prev");
    var next = box.querySelector(".carousel-btn.next");
    if (!track || !prev || !next) return;
    var dots = box.querySelectorAll(".feature-dots span");
    var stepSize = function () {
      var item = track.firstElementChild;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return item ? item.getBoundingClientRect().width + gap : track.clientWidth;
    };
    var update = function () {
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      if (dots.length) {
        var i = Math.round(track.scrollLeft / stepSize());
        dots.forEach(function (d, k) { d.classList.toggle("on", k === i); });
      }
    };
    prev.addEventListener("click", function () { track.scrollBy({ left: -stepSize() }); });
    next.addEventListener("click", function () { track.scrollBy({ left: stepSize() }); });
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });

  // Animação de entrada das seções
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("visible"); });
  }

  // Ano do rodapé
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Só guardar a origem de publicidade, sem identificadores de clique ou dados de saúde.
  function paidOrigin() {
    if (!window.HF || window.HF.consent() !== "granted") return false;
    try {
      var p = new URLSearchParams(location.search);
      if (p.get("utm_source") === "google" && p.get("utm_medium") === "cpc") {
        sessionStorage.setItem("hf-paid-origin", "1");
      }
      return sessionStorage.getItem("hf-paid-origin") === "1";
    } catch (e) { return false; }
  }
  function updateConnectLinks() {
    var paid = paidOrigin();
    document.querySelectorAll('a[data-track="agenda_online"], a[data-track="perfil_connect"]').forEach(function(a) {
      var u = new URL(a.href);
      if (u.origin !== "https://connectblackflow.app.br") return;
      u.searchParams.set("utm_source", "site_happyfeet");
      u.searchParams.set("utm_medium", paid ? "paid_referral" : "referral");
      a.href = u.href;
    });
  }
  updateConnectLinks();

  // Medição de cliques com consentimento e eventos distintos

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-track]");
    if (!el || !window.HF) return;
    // Os novos cliques externos só são contabilizados com consentimento analítico.
    if (el.hasAttribute("data-analytics-consent") && window.HF.consent() !== "granted") return;
    var name = el.getAttribute("data-track");
    if (name === "agenda_online" || name === "perfil_connect") updateConnectLinks();
    window.HF.track(name);
  });

  // Aviso de cookies (só aparece se houver medição configurada)
  var banner = document.querySelector(".consent");
  var prefs = document.querySelector("[data-open-consent]");
  if (banner && window.HF && window.HF.enabled) {
    var show = function (v) {
      banner.hidden = !v;
      document.body.classList.toggle("consent-open", v);
    };
    if (!window.HF.consent()) show(true);
    banner.addEventListener("click", function (e) {
      var b = e.target.closest("[data-consent]");
      if (!b) return;
      window.HF.setConsent(b.getAttribute("data-consent"));
      if (window.HF.consent() !== "granted") { try { sessionStorage.removeItem("hf-paid-origin"); } catch (e) {} }
      updateConnectLinks();
      show(false);
    });
    if (prefs) {
      prefs.hidden = false;
      prefs.addEventListener("click", function () { show(true); });
    }
  }
})();
