/* Dental Armenia — chat assistant (rule-based, runs fully in the browser)
   - No server, no external API, no cost. Works on GitHub Pages.
   - Nothing typed in the chat is stored or sent anywhere.
   - Do not enter personal or medical information in the chat.
   - Does not touch the site's language system: it only READS <html lang>.
   - Opens the existing patient / doctor modals through the site's own
     openPatientRequest() / openDoctorRegistration() functions.
   Content: chat-config.js · Design: chat-widget.css */
(function () {
  "use strict";
  var CFG = window.DA_CHAT_CONFIG;
  if (!CFG || window.__daChatLoaded) return;
  window.__daChatLoaded = true;

  var LANGS = ["hy", "ru", "en"];
  var SITE = "https://dentalarmenia.com";
  var root, launcher, panel, log, chips, form, input, sendBtn, titleEl, badgeEl, noticeEl, closeBtn;
  var opened = false, started = false, busy = false, misses = 0, lastFocus = null;

  /* ---------- helpers ---------- */
  function siteLang() {
    var l = (document.documentElement.getAttribute("lang") || "hy").slice(0, 2).toLowerCase();
    return LANGS.indexOf(l) > -1 ? l : "hy";
  }
  function T() { return CFG.ui[siteLang()]; }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function norm(s) {
    return " " + String(s || "").toLowerCase().replace(/ё/g, "е")
      .replace(/[՛-՟]/g, "")          /* Armenian ՛ ՜ ՝ ՞ ՟ — joined to letters */
      .replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim() + " ";
  }
  function scriptOf(s) {
    var a = (s.match(/[Ա-֏]/g) || []).length;
    var c = (s.match(/[Ѐ-ӿ]/g) || []).length;
    var l = (s.match(/[A-Za-z]/g) || []).length;
    if (a > c && a > l) return "hy";
    if (c > a && c > l) return "ru";
    return null;
  }
  function hasPII(s) {
    var digits = (s.match(/\d/g) || []).length;
    return digits >= 7 || /\S+@\S+\.\S+/.test(s);
  }
  function mask(s) {
    return s.replace(/\S+@\S+\.\S+/g, "•••@•••").replace(/[+\d][\d\s().-]{5,}\d/g, "••••••");
  }

  /* ---------- intent matching ---------- */
  function match(text) {
    var p = norm(text), best = null, bestScore = 0;
    CFG.intents.forEach(function (it) {
      var score = 0;
      it.kw.forEach(function (k) {
        var hit = k.charAt(0) === "^" ? p.indexOf(" " + k.slice(1)) > -1 : p.indexOf(k) > -1;
        if (hit) score += k.replace("^", "").length;
      });
      if (score > 0) {
        score += it.pri * 2;
        if (score > bestScore) { bestScore = score; best = it; }
      }
    });
    return best;
  }

  /* ---------- DOM building ---------- */
  function scrollDown() { log.scrollTop = log.scrollHeight; }

  function addUser(text) {
    var row = el("div", "dac-row dac-user");
    row.appendChild(el("div", "dac-bubble", text));
    log.appendChild(row); scrollDown();
  }

  function addLinks(box, links) {
    if (!links || !links.length) return;
    var wrap = el("div", "dac-links");
    links.forEach(function (lk) {
      var a = el("a", "dac-link", lk[0]);
      a.href = lk[1];
      if (/^https?:/.test(lk[1])) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      else if (lk[1].charAt(0) === "#") { a.addEventListener("click", function () { toggle(false, true); }); }
      wrap.appendChild(a);
    });
    box.appendChild(wrap);
  }

  function addButtons(box, buttons, lang) {
    if (!buttons || !buttons.length) return;
    var ui = CFG.ui[lang], wrap = el("div", "dac-actions");
    buttons.forEach(function (b) {
      var kind = b[0], label, fn;
      if (kind === "req") { label = ui.btn.req; fn = function () { openRequest(b[1]); }; wrap.appendChild(mk(label, "dac-btn dac-btn-main", fn)); return; }
      if (kind === "doctor") { label = ui.btn.doctor; fn = function () { openDoctor(); }; wrap.appendChild(mk(label, "dac-btn dac-btn-main", fn)); return; }
      if (kind === "intent") { label = ui.chip[b[1]] || b[1]; fn = function () { userAsk(label, b[1]); }; wrap.appendChild(mk(label, "dac-btn", fn)); return; }
    });
    box.appendChild(wrap);
  }
  function mk(label, cls, fn) {
    var b = el("button", cls, label); b.type = "button"; b.addEventListener("click", fn); return b;
  }

  function addBot(a, lang, intentId) {
    var row = el("div", "dac-row dac-bot");
    var bubble = el("div", "dac-bubble");
    if (intentId) row.setAttribute("data-intent", intentId);
    String(a.t || "").split("\n").forEach(function (line, i) {
      if (i) bubble.appendChild(document.createElement("br"));
      bubble.appendChild(document.createTextNode(line));
    });
    addLinks(bubble, a.l);
    addButtons(bubble, a.b, lang);
    row.appendChild(bubble);
    log.appendChild(row); scrollDown();
  }

  function typing(done) {
    if (busy) return;
    busy = true;
    var row = el("div", "dac-row dac-bot dac-typing");
    var b = el("div", "dac-bubble");
    b.setAttribute("aria-label", T().typing);
    b.appendChild(el("span", "dac-dot")); b.appendChild(el("span", "dac-dot")); b.appendChild(el("span", "dac-dot"));
    row.appendChild(b); log.appendChild(row); scrollDown();
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(function () { row.remove(); busy = false; done(); }, reduce ? 0 : 450);
  }

  function renderChips() {
    var t = T(); chips.textContent = "";
    t.quick.forEach(function (id) {
      chips.appendChild(mk(t.chip[id], "dac-chip", function () { userAsk(t.chip[id], id); }));
    });
  }

  /* ---------- answers ---------- */
  function partnersAnswer(lang) {
    var ui = CFG.ui[lang], list = [];
    try {
      (window.PARTNERS || []).forEach(function (p) {
        var name = p && p.name && (p.name[lang] || p.name.hy);
        if (!name) return;
        var spec = p.specialty && (p.specialty[lang] || p.specialty.hy);
        var city = p.city && (p.city[lang] || p.city.hy);
        list.push("• " + name + (spec || city ? " — " + [spec, city].filter(Boolean).join(", ") : ""));
      });
    } catch (e) { list = []; }
    var sec = document.getElementById("partners");
    var canLink = sec && !sec.hidden;
    if (!list.length) return { t: ui.partnersNone, b: [["req"]] };
    var a = { t: ui.partnersTitle + "\n" + list.join("\n"), b: [["req"]] };
    if (canLink) a.l = [[ui.partnersLink, "#partners"]];
    return a;
  }

  function answer(intent, lang) {
    if (intent.id === "partners") return partnersAnswer(lang);
    return intent.a[lang] || intent.a.hy;
  }

  function userAsk(label, intentId) {
    addUser(label);
    var it = null;
    CFG.intents.forEach(function (i) { if (i.id === intentId) it = i; });
    reply(it, siteLang());
  }

  function reply(it, lang) {
    typing(function () {
      if (it) { misses = 0; addBot(answer(it, lang), lang, it.id); }
      else {
        misses++;
        var ui = CFG.ui[lang];
        var a = { t: ui.fallback, b: [["intent", "how"], ["intent", "services"], ["intent", "which"], ["req"]] };
        if (misses >= 2) { a.l = null; a.b = [["intent", "contact"], ["req"]]; }
        addBot(a, lang, "fallback");
      }
    });
  }

  function onSubmit(e) {
    e.preventDefault();
    if (busy) return;
    var raw = input.value.replace(/\s+/g, " ").trim().slice(0, 300);
    if (!raw) return;
    input.value = "";
    var lang = scriptOf(raw) || siteLang();
    if (hasPII(raw)) {
      addUser(mask(raw));
      typing(function () { addBot({ t: CFG.ui[lang].pii, b: [["req"]] }, lang, "pii"); });
      return;
    }
    addUser(raw);
    reply(match(raw), lang);
  }

  /* ---------- opening the site's own forms ---------- */
  function closeForModal() { if (opened) toggle(false, true); }

  function openRequest(serviceKey) {
    var lang = siteLang();
    closeForModal();
    if (typeof window.openPatientRequest !== "function") {
      var c = document.getElementById("contact"); if (c) c.scrollIntoView({ behavior: "smooth" });
      return;
    }
    try { window.openPatientRequest(); } catch (e) { return; }
    var value = serviceKey && CFG.serviceValues[serviceKey];
    if (value) {
      var sel = document.getElementById("patientService");
      if (sel) {
        for (var i = 0; i < sel.options.length; i++) {
          if (sel.options[i].value === value) { sel.value = value; sel.dispatchEvent(new Event("change", { bubbles: true })); break; }
        }
      }
    }
  }
  function openDoctor() {
    closeForModal();
    if (typeof window.openDoctorRegistration === "function") { try { window.openDoctorRegistration(); } catch (e) {} }
  }

  /* ---------- open / close ---------- */
  function positionLauncher() {
    var bottom = 16, s = document.querySelector(".sticky-contact");
    if (s && window.getComputedStyle(s).display !== "none") {
      var r = s.getBoundingClientRect();
      if (r.height > 0) bottom = Math.round(window.innerHeight - r.top + 12);
    }
    root.style.setProperty("--dac-bottom", bottom + "px");
  }

  function applyLang() {
    var t = T();
    titleEl.textContent = t.title;
badgeEl.textContent = t.badge;
noticeEl.replaceChildren(document.createTextNode(t.notice + " "));

var privacyLink = document.createElement("a");
privacyLink.href = siteLang() === "ru"
  ? "https://dentalarmenia.com/privacy-policy-ru.html"
  : siteLang() === "en"
    ? "https://dentalarmenia.com/privacy-policy-en.html"
    : "https://dentalarmenia.com/privacy-policy.html";
privacyLink.textContent = t.chip.privacy;
privacyLink.target = "_blank";
privacyLink.rel = "noopener noreferrer";
noticeEl.appendChild(privacyLink);
    input.placeholder = t.placeholder; input.setAttribute("aria-label", t.input);
    sendBtn.textContent = t.send; sendBtn.setAttribute("aria-label", t.send);
    closeBtn.setAttribute("aria-label", t.close); closeBtn.title = t.close;
    launcher.setAttribute("aria-label", t.open); launcher.title = t.title;
    panel.setAttribute("aria-label", t.title);
    renderChips();
  }

  function toggle(open, silent) {
    opened = open;
    root.classList.toggle("dac-open", open);
    document.body.classList.toggle("chat-open", open);
    launcher.setAttribute("aria-expanded", String(open));
    panel.hidden = !open;
    if (open) {
      lastFocus = document.activeElement;
      if (!started) {
        started = true;
        addBot({ t: T().welcome, b: [] }, siteLang(), "welcome");
      }
      positionLauncher();
      setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) {} }, 50);
    } else if (!silent) {
      positionLauncher();
      try { launcher.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  /* ---------- build ---------- */
  function build() {
    root = el("div", "dac-root");
    launcher = el("button", "dac-launcher");
    launcher.type = "button";
    launcher.setAttribute("aria-haspopup", "dialog");
    launcher.setAttribute("aria-controls", "dacPanel");
    launcher.setAttribute("aria-expanded", "false");
    launcher.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2C6.5 2 2 5.9 2 10.7c0 2.5 1.2 4.7 3.2 6.3-.1 1.5-.7 2.9-1.7 4a.6.6 0 0 0 .6 1c2.2-.3 4-1.1 5.2-2 .9.2 1.8.3 2.7.3 5.5 0 10-3.9 10-8.6S17.500 2 12 2Zm-4 9.700a1.300 1.300 0 1 1 0-2.600 1.300 1.300 0 0 1 0 2.600Zm4 0a1.300 1.300 0 1 1 0-2.600 1.300 1.300 0 0 1 0 2.600Zm4 0a1.300 1.300 0 1 1 0-2.600 1.300 1.300 0 0 1 0 2.600Z"/></svg>';
    launcher.addEventListener("click", function () { toggle(!opened); });

    panel = el("section", "dac-panel");
    panel.id = "dacPanel"; panel.setAttribute("role", "dialog"); panel.hidden = true;

    var head = el("header", "dac-head");
    var ht = el("div", "dac-head-text");
    titleEl = el("strong", "dac-title"); badgeEl = el("span", "dac-badge");
    ht.appendChild(titleEl); ht.appendChild(badgeEl);
    closeBtn = el("button", "dac-close", "×"); closeBtn.type = "button";
    closeBtn.addEventListener("click", function () { toggle(false); });
    head.appendChild(ht); head.appendChild(closeBtn);

    noticeEl = el("p", "dac-notice");
    log = el("div", "dac-log"); log.setAttribute("role", "log"); log.setAttribute("aria-live", "polite");
    chips = el("div", "dac-chips");

    form = el("form", "dac-form"); form.noValidate = true; form.autocomplete = "off";
    input = el("input", "dac-input"); input.type = "text"; input.maxLength = 300;
    input.setAttribute("autocomplete", "off"); input.setAttribute("enterkeyhint", "send");
    sendBtn = el("button", "dac-send"); sendBtn.type = "submit";
    form.appendChild(input); form.appendChild(sendBtn);
    form.addEventListener("submit", onSubmit);

    panel.appendChild(head); panel.appendChild(noticeEl); panel.appendChild(log); panel.appendChild(chips); panel.appendChild(form);
    root.appendChild(panel); root.appendChild(launcher);
    document.body.appendChild(root);

    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && opened) toggle(false); });
    window.addEventListener("resize", positionLauncher);
    window.addEventListener("orientationchange", positionLauncher);
    window.addEventListener("load", positionLauncher);

    /* follow the site's language switch without touching it */
    if (window.MutationObserver) {
      new MutationObserver(applyLang).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    }
    applyLang(); positionLauncher();
  }

  function init() { if (document.body) build(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
