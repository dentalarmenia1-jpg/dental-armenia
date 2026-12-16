(function () {
  "use strict";

  var MEASUREMENT_ID = "G-RFY0J6SM9Q";
  var STORAGE_KEY = "da_analytics_consent_v1";
  var CONSENT_TTL = 180 * 24 * 60 * 60 * 1000;
  var analyticsStarted = false;
  var metaPixelRequested = false;
  // Set this only after the Pixel is created in Meta Events Manager.
  var META_PIXEL_ID = "";

  var copy = {
    hy: {
      message: "Մենք օգտագործում ենք Google Analytics-ը՝ կայքի այցելությունները չափելու համար։ Facebook/Instagram գովազդի արդյունավետությունը չափելու Meta Pixel-ը միանում է միայն «Թույլատրել վերլուծությունը և Meta Pixel-ը» ընտրելու դեպքում։ Կարող եք թույլատրել միայն վերլուծությունը կամ մերժել բոլոր հետևման գործիքները։ Հայտի ձևերն աշխատում են բոլոր դեպքերում։",
      accept: "Թույլատրել միայն վերլուծությունը",
      allowAll: "Թույլատրել վերլուծությունը և Meta Pixel-ը",
      reject: "Մերժել բոլորը",
      settings: "Cookie-ի կարգավորումներ",
      privacy: "Գաղտնիության քաղաքականություն",
      title: "Cookie-ի կարգավորումներ"
    },
    ru: {
      message: "Мы используем Google Analytics для измерения посещений сайта. Meta Pixel для оценки эффективности рекламы Facebook/Instagram включается только при выборе «Разрешить аналитику и Meta Pixel». Вы можете разрешить только аналитику или отклонить все инструменты отслеживания. Формы заявок работают в любом случае.",
      accept: "Разрешить только аналитику",
      allowAll: "Разрешить аналитику и Meta Pixel",
      reject: "Отклонить всё",
      settings: "Настройки cookies",
      privacy: "Политика конфиденциальности",
      title: "Настройки cookies"
    },
    en: {
      message: "We use Google Analytics to measure website visits. Meta Pixel, which measures Facebook/Instagram ad performance, is enabled only if you choose “Allow analytics and Meta Pixel”. You can allow analytics only or reject all tracking tools. Request forms work either way.",
      accept: "Allow analytics only",
      allowAll: "Allow analytics and Meta Pixel",
      reject: "Reject all",
      settings: "Cookie settings",
      privacy: "Privacy policy",
      title: "Cookie settings"
    }
  };

  function language() {
    var lang = (document.documentElement.lang || "hy").toLowerCase().slice(0, 2);
    return copy[lang] ? lang : "hy";
  }

  function privacyUrl(lang) {
    if (lang === "ru") return "/privacy-policy-ru.html";
    if (lang === "en") return "/privacy-policy-en.html";
    return "/privacy-policy.html";
  }

  function readChoice() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var value = JSON.parse(raw);
      if (
        !value ||
        (value.status !== "granted" && value.status !== "denied") ||
        !Number.isFinite(value.updatedAt)
      ) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      var age = Date.now() - value.updatedAt;
      if (age < 0 || age > CONSENT_TTL) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return value.status;
    } catch (error) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (storageError) {}
      return null;
    }
  }

  function saveChoice(status) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        status: status,
        updatedAt: Date.now()
      }));
    } catch (error) {
      // Consent remains valid for this page view if storage is unavailable.
    }
  }

  var MARKETING_STORAGE_KEY = "da_marketing_consent_v1";

  function readMarketingChoice() {
    try {
      var raw = localStorage.getItem(MARKETING_STORAGE_KEY);
      if (!raw) return null;
      var value = JSON.parse(raw);
      if (!value || (value.status !== "granted" && value.status !== "denied") ||
          !Number.isFinite(value.updatedAt)) {
        localStorage.removeItem(MARKETING_STORAGE_KEY);
        return null;
      }
      var age = Date.now() - value.updatedAt;
      if (age < 0 || age > CONSENT_TTL) {
        localStorage.removeItem(MARKETING_STORAGE_KEY);
        return null;
      }
      return value.status;
    } catch (error) {
      try { localStorage.removeItem(MARKETING_STORAGE_KEY); } catch (storageError) {}
      return null;
    }
  }

  function saveMarketingChoice(status) {
    try {
      localStorage.setItem(MARKETING_STORAGE_KEY, JSON.stringify({
        status: status,
        updatedAt: Date.now()
      }));
    } catch (error) {}
  }

  function clearMetaCookies() {
    ["_fbp", "_fbc"].forEach(function (name) {
      document.cookie = name + "=; Max-Age=0; path=/; SameSite=Lax";
      document.cookie = name + "=; Max-Age=0; path=/; domain=" + window.location.hostname + "; SameSite=Lax";
      document.cookie = name + "=; Max-Age=0; path=/; domain=.dentalarmenia.com; SameSite=Lax";
    });
  }

  function startMetaPixel() {
    if (metaPixelRequested || readMarketingChoice() !== "granted") return;
    if (!/^\d{5,20}$/.test(META_PIXEL_ID)) return;
    metaPixelRequested = true;
    window.__daMetaPixelId = META_PIXEL_ID;
    // Queue a Lead event if a form is submitted before the Pixel loader finishes.
    window.daMetaTrackLead = function () { window.__daMetaLeadPending = true; };
    var script = document.createElement("script");
    script.async = true;
    script.src = "/meta-pixel.js";
    document.head.appendChild(script);
  }

  function setGoogleConsent(status) {
    if (typeof window.gtag !== "function") return;
    window.gtag("consent", "update", {
      analytics_storage: status,
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      functionality_storage: "denied",
      personalization_storage: "denied",
      security_storage: "granted"
    });
  }

  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "fbclid", "gclid"];

  function captureUtm() {
    if (readChoice() !== "granted") return;
    try {
      var params = new URLSearchParams(window.location.search);
      var found = {};
      UTM_KEYS.forEach(function (key) {
        var value = params.get(key);
        if (value) found[key] = value.slice(0, 100);
      });
      if (Object.keys(found).length) {
        localStorage.setItem("da_utm", JSON.stringify(found));
      }
    } catch (error) {}
  }

  function startAnalytics() {
    if (analyticsStarted) return;
    analyticsStarted = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };

    window.gtag("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      functionality_storage: "denied",
      personalization_storage: "denied",
      security_storage: "granted"
    });
    window.gtag("consent", "update", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      functionality_storage: "denied",
      personalization_storage: "denied",
      security_storage: "granted"
    });
    window.gtag("js", new Date());
    window.gtag("config", MEASUREMENT_ID, {
      send_page_view: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });

    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
    script.onload = function () {
      window.__daAnalyticsReady = true;
    };
    document.head.appendChild(script);
    captureUtm();
  }

  function createElement(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (typeof text === "string") element.textContent = text;
    return element;
  }

  function init() {
    var lang = language();
    var words = copy[lang];
    var choice = readChoice();
    var marketingChoice = readMarketingChoice();

    if (choice !== "granted") {
      try { localStorage.removeItem("da_utm"); } catch (error) {}
    }

    if (choice === "granted") {
      startAnalytics();
    }
    if (marketingChoice === "granted") {
      startMetaPixel();
    }

    var style = createElement("style");
    style.textContent = [
      "#da-consent-panel{position:fixed;z-index:2147483000;left:16px;right:16px;bottom:16px;max-width:980px;margin:0 auto;padding:18px 20px;background:#fff;color:#203b37;border:1px solid #cddfd8;border-radius:16px;box-shadow:0 12px 40px rgba(20,50,44,.18);font:14px/1.55 Arial,sans-serif;}",
      "#da-consent-panel[hidden],#da-consent-settings[hidden]{display:none!important;}",
      "#da-consent-panel .da-consent-title{font-size:16px;font-weight:700;margin:0 0 6px;}",
      "#da-consent-panel .da-consent-message{margin:0 0 14px;}",
      "#da-consent-panel .da-consent-actions{display:flex;flex-wrap:wrap;align-items:center;gap:9px;}",
      "#da-consent-panel button,#da-consent-settings{border:1px solid #27796e;border-radius:9px;padding:9px 15px;font:600 14px Arial,sans-serif;cursor:pointer;}",
      "#da-consent-panel .da-consent-accept{background:#fff;color:#203b37;border-color:#9db9b0;}",
      "#da-consent-panel .da-consent-all{background:#27796e;color:#fff;}",
      "#da-consent-panel .da-consent-reject{background:#fff;color:#203b37;border-color:#9db9b0;}",
      "#da-consent-panel a{color:#1b5c53;text-decoration:underline;margin-left:auto;}",
      "#da-consent-settings{position:fixed;z-index:2147482999;left:12px;bottom:12px;background:#fff;color:#1b5c53;box-shadow:0 3px 14px rgba(20,50,44,.12);font-size:12px;padding:7px 10px;}",
      "@media(max-width:600px){#da-consent-panel{left:8px;right:8px;bottom:8px;padding:15px;border-radius:13px;}#da-consent-panel .da-consent-actions{display:grid;grid-template-columns:1fr 1fr;}#da-consent-panel .da-consent-all{grid-column:1/-1;grid-row:1;}#da-consent-panel a{grid-column:1/-1;margin:4px 0 0;}}"
    ].join("");
    document.head.appendChild(style);

    var panel = createElement("section");
    panel.id = "da-consent-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "false");
    panel.setAttribute("aria-labelledby", "da-consent-heading");
    panel.hidden = choice !== null && marketingChoice !== null;

    var heading = createElement("h2", "da-consent-title", words.title);
    heading.id = "da-consent-heading";
    var message = createElement("p", "da-consent-message", words.message);
    var actions = createElement("div", "da-consent-actions");
    var accept = createElement("button", "da-consent-accept", words.accept);
    accept.type = "button";
    var allowAll = createElement("button", "da-consent-all", words.allowAll);
    allowAll.type = "button";
    var reject = createElement("button", "da-consent-reject", words.reject);
    reject.type = "button";
    var privacy = createElement("a", "", words.privacy);
    privacy.href = privacyUrl(lang);
    actions.append(accept, allowAll, reject, privacy);
    panel.append(heading, message, actions);

    var settings = createElement("button", "");
    settings.id = "da-consent-settings";
    settings.type = "button";
    settings.textContent = words.settings;
    settings.hidden = !panel.hidden;
    document.body.append(panel, settings);

    function refreshLanguage() {
      var nextLang = language();
      if (nextLang === lang) return;
      lang = nextLang;
      words = copy[lang];
      heading.textContent = words.title;
      message.textContent = words.message;
      accept.textContent = words.accept;
      allowAll.textContent = words.allowAll;
      reject.textContent = words.reject;
      privacy.textContent = words.privacy;
      privacy.href = privacyUrl(lang);
      settings.textContent = words.settings;
    }

    // The homepage changes its language in place; keep the consent UI in sync.
    if (typeof MutationObserver === "function") {
      var languageObserver = new MutationObserver(refreshLanguage);
      languageObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["lang"]
      });
    }

    function choose(status, marketingStatus) {
      var previous = readChoice();
      var previousMarketing = readMarketingChoice();
      saveChoice(status);
      saveMarketingChoice(marketingStatus);

      if (status === "granted") {
        startAnalytics();
      } else {
        try { localStorage.removeItem("da_utm"); } catch (error) {}
        if (previous === "granted") setGoogleConsent("denied");
      }

      if (marketingStatus === "granted") {
        startMetaPixel();
      } else {
        clearMetaCookies();
      }

      panel.hidden = true;
      settings.hidden = false;

      if ((previous === "granted" && status === "denied") ||
          (previousMarketing === "granted" && marketingStatus === "denied")) {
        window.location.reload();
      }
    }

    accept.addEventListener("click", function () { choose("granted", "denied"); });
    allowAll.addEventListener("click", function () { choose("granted", "granted"); });
    reject.addEventListener("click", function () { choose("denied", "denied"); });
    settings.addEventListener("click", function () {
      panel.hidden = false;
      settings.hidden = true;
      accept.focus();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
