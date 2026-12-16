(function () {
  "use strict";

  // This file is requested only after explicit marketing consent.
  // consent.js supplies the Pixel ID after it has been created in Meta Events Manager.
  var pixelId = window.__daMetaPixelId;
  if (!/^\d{5,20}$/.test(String(pixelId || ""))) return;

  try {
    var stored = JSON.parse(localStorage.getItem("da_marketing_consent_v1") || "null");
    if (
      !stored ||
      stored.status !== "granted" ||
      !Number.isFinite(stored.updatedAt) ||
      Date.now() - stored.updatedAt < 0 ||
      Date.now() - stored.updatedAt > 180 * 24 * 60 * 60 * 1000
    ) return;
  } catch (error) {
    return;
  }

  if (window.fbq) return;

  !function (f, b, e, v, n, t, s) {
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
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

  // No advanced matching, form fields, or patient details are sent.
  window.fbq("set", "autoConfig", false, pixelId);
  window.fbq("init", pixelId);
  window.fbq("track", "PageView");

  window.daMetaTrackLead = function () {
    try {
      var current = JSON.parse(localStorage.getItem("da_marketing_consent_v1") || "null");
      if (
        current &&
        current.status === "granted" &&
        Number.isFinite(current.updatedAt) &&
        Date.now() - current.updatedAt >= 0 &&
        Date.now() - current.updatedAt <= 180 * 24 * 60 * 60 * 1000 &&
        typeof window.fbq === "function"
      ) {
        // Send only the standard Lead event; never include name, phone, service, comment, or health data.
        window.fbq("track", "Lead");
      }
    } catch (error) {}
  };

  if (window.__daMetaLeadPending) {
    window.__daMetaLeadPending = false;
    window.daMetaTrackLead();
  }
})();