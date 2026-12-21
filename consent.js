(function () {
  "use strict";

  var MEASUREMENT_ID = "G-RFY0J6SM9Q";
  var META_PIXEL_ID = "1533943865249580";
  var META_KEY = "da_meta_marketing_consent_v1";
  var metaStarted = false;
  var STORAGE_KEY = "da_analytics_consent_v1";
  var CONSENT_TTL = 180 * 24 * 60 * 60 * 1000;
  var analyticsStarted = false;

  var copy = {
    hy: {
      message: "Ընտրեք առանձին՝ թույլատրո՞ւմ եք Google Analytics-ի վիճակագրությունը և Meta-ի մարքեթինգային չափումները։ Դրանք միանում են միայն առանձին թույլտվությունից հետո։ Meta Pixel-ը կարող է աշխատել միայն գլխավոր էջում՝ ուղիղ կամ Facebook/Instagram-ից կատարված այցի ժամանակ։ Հայտի ձևերն ու կապի հնարավորությունները գործում են նաև մերժելու դեպքում։",
      accept: "Թույլատրել Analytics-ը",
      reject: "Մերժել Analytics-ը",
      metaAccept: "Թույլատրել Meta-ն",
      metaReject: "Մերժել Meta-ն",
      settings: "Cookie-ի կարգավորումներ",
      privacy: "Գաղտնիության քաղաքականություն",
      title: "Գաղտնիության և cookie-ի ընտրություն"
    },
    ru: {
      message: "Выберите отдельно, разрешаете ли вы статистику Google Analytics и маркетинговые измерения Meta. Они включаются только после отдельных разрешений. Meta Pixel может работать только на главной странице при прямом переходе или переходе из Facebook/Instagram. Формы заявок и способы связи работают и без согласия.",
      accept: "Разрешить Analytics",
      reject: "Отклонить Analytics",
      metaAccept: "Разрешить Meta",
      metaReject: "Отклонить Meta",
      settings: "Настройки cookies",
      privacy: "Политика конфиденциальности",
      title: "Настройки конфиденциальности и cookies"
    },
    en: {
      message: "Choose separately whether to allow Google Analytics statistics and Meta marketing measurement. They are activated only after separate consent. Meta Pixel may run only on the homepage after a direct visit or a visit from Facebook/Instagram. Request forms and contact options work even if you reject either option.",
      accept: "Allow Analytics",
      reject: "Reject Analytics",
      metaAccept: "Allow Meta",
      metaReject: "Reject Meta",
      settings: "Cookie settings",
      privacy: "Privacy policy",
      title: "Privacy and cookie choices"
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

  function readMetaChoice() {
    try {
      var raw = localStorage.getItem(META_KEY);
      if (!raw) return null;
      var value = JSON.parse(raw);
      if (!value || (value.status !== "granted" && value.status !== "denied") || !Number.isFinite(value.updatedAt)) {
        localStorage.removeItem(META_KEY);
        return null;
      }
      var age = Date.now() - value.updatedAt;
      if (age < 0 || age > CONSENT_TTL) {
        localStorage.removeItem(META_KEY);
        return null;
      }
      return value.status;
    } catch (error) {
      try { localStorage.removeItem(META_KEY); } catch (storageError) {}
      return null;
    }
  }

  function saveMetaChoice(status) {
    try {
      localStorage.setItem(META_KEY, JSON.stringify({status: status, updatedAt: Date.now()}));
    } catch (error) {}
  }

  // Only the generic homepage may be measured. Allow campaign tags and
  // Facebook/Instagram referrers, but never internal health-page referrers.
  function isEligibleMetaPage() {
    var path = window.location.pathname;
    if ((path !== "/" && path !== "/index.html") || window.location.hash !== "") return false;
    var allowedParams = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "fbclid"];
    var params = new URLSearchParams(window.location.search);
    var hasUnexpectedParam = false;
    params.forEach(function (value, key) {
      if (allowedParams.indexOf(key) === -1) hasUnexpectedParam = true;
    });
    if (hasUnexpectedParam) return false;
    if (document.referrer) {
      try {
        var referrer = new URL(document.referrer);
        if (referrer.origin === window.location.origin) return false;
        if (!/(^|\.)facebook\.com$|(^|\.)instagram\.com$/i.test(referrer.hostname)) return false;
      } catch (error) {
        return false;
      }
    }
    return true;
  }

  function startMetaPixel() {
    if (metaStarted || !isEligibleMetaPage()) return;
    metaStarted = true;
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      t.referrerPolicy = "no-referrer";
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("set", "autoConfig", false, META_PIXEL_ID);
    window.fbq("init", META_PIXEL_ID);
    window.fbq("track", "PageView");
  }

  // Expose a consent-gated helper for successful patient form submissions.
  // The Pixel is initialized only after the user's separate Meta marketing consent.
  window.trackDentalMetaLead = function () {
    if (metaStarted && readMetaChoice() === "granted" && typeof window.fbq === "function") {
      window.fbq("track", "Lead");
    }
  };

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
    var metaChoice = readMetaChoice();

    if (choice !== "granted") {
      try { localStorage.removeItem("da_utm"); } catch (error) {}
    }

    if (choice === "granted") startAnalytics();
    if (metaChoice === "granted") startMetaPixel();

    var style = createElement("style");
    style.textContent = [
      "#da-consent-panel{position:fixed;z-index:2147483000;left:16px;right:16px;bottom:16px;max-width:980px;margin:0 auto;padding:18px 20px;background:#fff;color:#203b37;border:1px solid #cddfd8;border-radius:16px;box-shadow:0 12px 40px rgba(20,50,44,.18);font:14px/1.55 Arial,sans-serif;}",
      "#da-consent-panel[hidden],#da-consent-settings[hidden]{display:none!important;}",
      "#da-consent-panel .da-consent-title{font-size:16px;font-weight:700;margin:0 0 6px;}",
      "#da-consent-panel .da-consent-message{margin:0 0 14px;}",
      "#da-consent-panel .da-consent-actions{display:flex;flex-wrap:wrap;align-items:center;gap:9px;}",
      "#da-consent-panel .da-consent-meta-accept{background:#27796e;color:#fff;}",
      "#da-consent-panel .da-consent-meta-reject{background:#fff;color:#203b37;border-color:#9db9b0;}",
      "#da-consent-panel button,#da-consent-settings{border:1px solid #27796e;border-radius:9px;padding:9px 15px;font:600 14px Arial,sans-serif;cursor:pointer;}",
      "#da-consent-panel .da-consent-accept{background:#27796e;color:#fff;}",
      "#da-consent-panel .da-consent-reject{background:#fff;color:#203b37;border-color:#9db9b0;}",
      "#da-consent-panel a{color:#1b5c53;text-decoration:underline;margin-left:auto;}",
      "#da-consent-settings{position:fixed;z-index:2147482999;left:12px;bottom:12px;background:#fff;color:#1b5c53;box-shadow:0 3px 14px rgba(20,50,44,.12);font-size:12px;padding:7px 10px;}",
      "@media(max-width:600px){#da-consent-panel{left:8px;right:8px;bottom:8px;padding:15px;border-radius:13px;}#da-consent-panel .da-consent-actions{display:grid;grid-template-columns:1fr 1fr;}#da-consent-panel a{grid-column:1/-1;margin:4px 0 0;}}"
    ].join("");
    document.head.appendChild(style);

    var panel = createElement("section");
    panel.id = "da-consent-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "false");
    panel.setAttribute("aria-labelledby", "da-consent-heading");
    panel.hidden = choice !== null && metaChoice !== null;

    var heading = createElement("h2", "da-consent-title", words.title);
    heading.id = "da-consent-heading";
    var message = createElement("p", "da-consent-message", words.message);
    var actions = createElement("div", "da-consent-actions");
    var accept = createElement("button", "da-consent-accept", words.accept);
    accept.type = "button";
    var reject = createElement("button", "da-consent-reject", words.reject);
    reject.type = "button";
    var metaAccept = createElement("button", "da-consent-accept", words.metaAccept);
    metaAccept.type = "button";
    var metaReject = createElement("button", "da-consent-reject", words.metaReject);
    metaReject.type = "button";
    var privacy = createElement("a", "", words.privacy);
    privacy.href = privacyUrl(lang);
    actions.append(accept, reject, metaAccept, metaReject, privacy);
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
      reject.textContent = words.reject;
      metaAccept.textContent = words.metaAccept;
      metaReject.textContent = words.metaReject;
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

    function refreshVisibility() {
      var complete = choice !== null && metaChoice !== null;
      panel.hidden = complete && !panel.dataset.open;
      settings.hidden = !panel.hidden;
    }

    function chooseAnalytics(status) {
      var previous = choice;
      choice = status;
      saveChoice(status);
      if (status === "granted") startAnalytics();
      else {
        try { localStorage.removeItem("da_utm"); } catch (error) {}
        if (previous === "granted") setGoogleConsent("denied");
      }
      refreshVisibility();
      if (previous === "granted" && status === "denied") window.location.reload();
    }

    function chooseMeta(status) {
      var previous = metaChoice;
      metaChoice = status;
      saveMetaChoice(status);
      if (status === "granted") startMetaPixel();
      refreshVisibility();
      if (previous === "granted" && status === "denied") window.location.reload();
    }

    accept.addEventListener("click", function () { chooseAnalytics("granted"); });
    reject.addEventListener("click", function () { chooseAnalytics("denied"); });
    metaAccept.addEventListener("click", function () { chooseMeta("granted"); });
    metaReject.addEventListener("click", function () { chooseMeta("denied"); });
    settings.addEventListener("click", function () {
      panel.dataset.open = "true";
      panel.hidden = false;
      settings.hidden = true;
      accept.focus();
    });

    [accept, reject, metaAccept, metaReject].forEach(function (button) {
      button.addEventListener("click", function () {
        if (choice !== null && metaChoice !== null) {
          delete panel.dataset.open;
          refreshVisibility();
        }
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
