/* Dental Armenia — chat assistant (AI via Cloudflare Worker + local quick buttons)
   - Free-text questions are sent to the Cloudflare Worker AI:
     POST https://dental-armenia-ai.dentalarmenia1.workers.dev/chat
     JSON body: { "message": "..." }
   - Quick-question buttons, partner doctors, and two safety routes
     (dentist registration, privacy questions) are answered locally from chat-config.js.
   - Phone numbers and e-mail addresses are NEVER sent to the AI (blocked in the browser).
   - This script does not store chat messages (no localStorage / cookies / logging).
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
  var AI_URL = "https://dental-armenia-ai.dentalarmenia1.workers.dev/chat";
  var AI_TIMEOUT = 25000;      /* ms to wait for the AI before showing an error */
  var AI_MAX_REPLY = 1500;     /* max characters of an AI reply shown in the chat */

  /* Error texts used only for AI failures (kept here so chat-config.js needs no change) */
  var AI_TEXT = {
    hy: {
      error: "Ներողություն, այս պահին չհաջողվեց ստանալ պատասխան։ Խնդրում եմ փորձել կրկին քիչ անց կամ թողնել հայտ, և մենք կկապվենք Ձեզ հետ։",
      rate: "Հարցումները շատ են։ Խնդրում եմ մի փոքր սպասել և կրկին փորձել։"
    },
    ru: {
      error: "Извините, сейчас не удалось получить ответ. Попробуйте ещё раз чуть позже или оставьте заявку — мы свяжемся с вами.",
      rate: "Слишком много запросов. Пожалуйста, подождите немного и попробуйте снова."
    },
    en: {
      error: "Sorry, we couldn't get an answer right now. Please try again in a moment or leave a request and we will contact you.",
      rate: "Too many requests. Please wait a little and try again."
    }
  };

  /* Free text that is answered LOCALLY instead of by the AI (matched on normalised text, see norm()).
     1) dentist registration → local answer with the doctor button only (never the patient form);
     2) privacy / personal data → fixed, accurate answer (the AI does not know the data processing details).
     Set both to /(?!)/ to send everything to the AI. */
  var DOCTOR_RE = new RegExp([
    " ես (?:ատամնաբույժ|բժիշկ|ստոմատոլոգ) եմ(?! փնտր| գտն| պետք)",
    " (?:ատամնաբույժների|բժիշկների) համար ",
    " գրանցվել որպես (?:ատամնաբույժ|բժիշկ)",
    " բժշկի (?:գրանցում|հայտ)",
    " համագործակց",
    " i (?:am|m) an? (?:dentist|doctor|dental surgeon|orthodontist)",
    " for (?:dentists|doctors) ",
    " (?:register|sign up|join) as an? (?:dentist|doctor)",
    " (?:dentist|doctor) registration",
    " (?:cooperat|collaborat)",
    " я (?:врач|стоматолог|зубной врач|ортодонт)(?: |$)",
    " для (?:врачей|стоматологов) ",
    " (?:зарегистрироваться|зарегистрировать(?:ся)?) как (?:врач|стоматолог)",
    " регистрация (?:врача|стоматолога)",
    " сотрудничеств"
  ].join("|"), "u");
  var PARTNER_RE = new RegExp([
    "գործընկեր(?:ների)?\\s+(?:բժիշկ|ատամնաբույժ|մասնագետ)",
    "(?:ձեր|մեր)\\s+(?:գործընկեր\\s+)?(?:բժիշկ|ատամնաբույժ)(?:ներ)?",
    "(?:ինչ|որոնք)\\s+(?:բժիշկ|ատամնաբույժ|մասնագետ)",
    "ովքեր\\s+են\\s+(?:ձեր|մեր)\\s+գործընկեր",
    "լավագույն\\s+(?:ատամնաբույժ|բժիշկ|մասնագետ)",
    "մասնագիտացումներ",
    "partner\\s+(?:dentists?|doctors?|specialists?)",
    "(?:your|our)\\s+(?:partner\\s+)?(?:dentists?|doctors?|specialists?)",
    "(?:list|names)\\s+of\\s+(?:dentists?|doctors?|specialists?)",
    "who\\s+are\\s+(?:your|our)\\s+partners?",
    "which\\s+(?:dentists?|doctors?|specialists?)\\s+(?:are|do you have)",
    "best\\s+(?:dentist|doctor|specialist)",
    "список\\s+(?:врачей|стоматологов|специалистов)",
    "(?:ваши|наши|партнёрские|партнерские)\\s+(?:врачи|стоматологи|специалисты)",
    "кто\\s+(?:ваши|наши)\\s+партн[её]ры",
    "лучш(?:ий|ая|ие)\\s+(?:стоматолог|врач|специалист)",
    "специализац"
  ].join("|"), "u");

  var PRIVACY_RE = new RegExp([
    "գաղտնի", "անձնական տվյալ", "տվյալներս", "տվյալներիս", "իմ տվյալ", "տվյալների պաշտպան",
    "privacy", "personal data", "my data", "data protection",
    "конфиденц", "персональн", "мои данные", "моих данных"
  ].join("|"), "u");

  /* An AI reply that talks about dentist registration gets the doctor button, never the patient one */
  var DOCTOR_CTX = /բժշկի (?:հայտ|գրանցում)|գրանցվել որպես|ատամնաբույժների համար|բժիշկների համար|dentists? (?:request|registration|application)|doctors? (?:request|registration|application)|register as an? (?:dentist|doctor)|регистрац\S* (?:врача|стоматолога)|заявк\S* врача|для врачей|для стоматологов/i;

  /* Links the AI is allowed to turn into clickable links */
  var SAFE_LINKS = ["https://wa.me/37455466266", "https://t.me/dentalarmenia1", "https://m.me/dentalarmenia24", "https://dentalarmenia.com"];
  var URL_RE = /https?:\/\/[^\s)]+/g;

  var root, launcher, panel, log, chips, form, input, sendBtn, titleEl, badgeEl, noticeEl, closeBtn;
  var opened = false, started = false, busy = false, misses = 0, lastFocus = null, intake = null;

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
  /* language of the user's own message: Armenian / Cyrillic script, Latin → English, else site language */
  function msgLang(s) {
    var sc = scriptOf(s);
    if (sc) return sc;
    if (/[A-Za-z]{2,}/.test(s)) return "en";
    return siteLang();
  }
  function hasPII(s) {
    var digits = (s.match(/\d/g) || []).length;
    return digits >= 7 || /\S+@\S+\.\S+/.test(s) ||
      /(?:my name is|меня зовут|իմ անունն է|իմ անունը)/i.test(s) ||
      /(?:address|հասցե|адрес)\s*(?:is|է|:|՝)?\s*\d/i.test(s);
  }
  function hasPersonalHealth(s) {
    var personal = /(?:\bmy\b|\bi have\b|\bmy child\b|\bmy son\b|\bmy daughter\b|у меня|мой зуб|мои зубы|мой ребёнок|мой ребенок|моя дочь|мой сын|իմ\s|ինձ|ունեմ|ատամս|երեխաս|որդիս|դուստրս)/i.test(s);
    var health = /(?:ցավ|արյուն|այտուց|ուռել|զգայուն|թարախ|կարիես|բորբոքում|կոտրվել|ատամի բացակայ|pain|ache|hurt|sore|bleed|swelling|swollen|sensitive|pus|caries|cavit|infection|abscess|broken tooth|toothache|missing tooth|болит|боль|ноет|кров|отёк|отек|чувств|гной|кариес|воспал|инфекц|абсцесс|сломал|нет зуба)/i.test(s);
    return personal && health;
  }
  function mask(s) {
    return s.replace(/\S+@\S+\.\S+/g, "•••@•••").replace(/[+\d][\d\s().-]{5,}\d/g, "••••••");
  }
  function isSafeLink(u) {
    return SAFE_LINKS.some(function (p) {
      return u === p || u.indexOf(p + "/") === 0 || u.indexOf(p + "?") === 0 || u.indexOf(p + "#") === 0;
    });
  }

  /* ---------- intent matching (kept; no longer used for free text) ---------- */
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

  /* the only two free-text routes answered locally (see DOCTOR_RE / PRIVACY_RE) */
  function localRoute(text) {
    var p = norm(text), id = null;
    if (DOCTOR_RE.test(p)) id = "dentistjoin";
    else if (PARTNER_RE.test(p)) id = "partners";
    else if (PRIVACY_RE.test(p)) id = "privacy";
    if (!id) return null;
    var found = null;
    CFG.intents.forEach(function (i) { if (i.id === id) found = i; });
    return found;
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
      if (kind === "req") { label = ui.btn.req; fn = function () { startIntake(b[1]); }; wrap.appendChild(mk(label, "dac-btn dac-btn-main", fn)); return; }
      if (kind === "doctor") { label = ui.btn.doctor; fn = function () { openDoctor(); }; wrap.appendChild(mk(label, "dac-btn dac-btn-main", fn)); return; }
      if (kind === "intent") { label = ui.chip[b[1]] || b[1]; fn = function () { userAsk(label, b[1]); }; wrap.appendChild(mk(label, "dac-btn", fn)); return; }
      if (kind === "agree") { label = INTAKE_TEXT[lang].agree; fn = function () { intakeAgree(); }; wrap.appendChild(mk(label, "dac-btn dac-btn-main", fn)); return; }
      if (kind === "cancel") { label = INTAKE_TEXT[lang].cancel; fn = function () { cancelIntake(); }; wrap.appendChild(mk(label, "dac-btn", fn)); return; }
      if (kind === "service") { label = INTAKE_TEXT[lang].services[b[1]] || b[1]; fn = function () { selectIntakeService(b[1]); }; wrap.appendChild(mk(label, "dac-btn", fn)); return; }
      if (kind === "skip") { label = INTAKE_TEXT[lang].skip; fn = function () { finishIntakeComment(""); }; wrap.appendChild(mk(label, "dac-btn", fn)); return; }
      if (kind === "confirm") { label = INTAKE_TEXT[lang].confirm; fn = function () { submitChatLead(); }; wrap.appendChild(mk(label, "dac-btn dac-btn-main", fn)); return; }
    });
    box.appendChild(wrap);
  }
  function mk(label, cls, fn) {
    var b = el("button", cls, label); b.type = "button"; b.addEventListener("click", fn); return b;
  }

  /* text line → text nodes; for AI replies, allow-listed URLs become real links */
  function appendLine(box, line, linkify) {
    if (!linkify) { box.appendChild(document.createTextNode(line)); return; }
    var last = 0, m;
    URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(line))) {
      var url = m[0].replace(/[.,;:!?։]+$/, "");
      if (!isSafeLink(url)) continue;
      if (m.index > last) box.appendChild(document.createTextNode(line.slice(last, m.index)));
      var a = el("a", "dac-link-inline", url);
      a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
      box.appendChild(a);
      last = m.index + url.length;
    }
    if (last < line.length) box.appendChild(document.createTextNode(line.slice(last)));
  }

  function addBot(a, lang, intentId) {
    var row = el("div", "dac-row dac-bot");
    var bubble = el("div", "dac-bubble");
    var linkify = intentId === "ai";
    if (intentId) row.setAttribute("data-intent", intentId);
    String(a.t || "").split("\n").forEach(function (line, i) {
      if (i) bubble.appendChild(document.createElement("br"));
      appendLine(bubble, line, linkify);
    });
    addLinks(bubble, a.l);
    addButtons(bubble, a.b, lang);
    row.appendChild(bubble);
    log.appendChild(row); scrollDown();
  }

  /* builds and shows the "typing" bubble, returns its row so the caller can remove it */
  function typingRow() {
    var row = el("div", "dac-row dac-bot dac-typing");
    var b = el("div", "dac-bubble");
    b.setAttribute("aria-label", T().typing);
    b.appendChild(el("span", "dac-dot")); b.appendChild(el("span", "dac-dot")); b.appendChild(el("span", "dac-dot"));
    row.appendChild(b); log.appendChild(row); scrollDown();
    return row;
  }

  /* short fake delay used only for LOCAL answers (quick buttons, privacy notice) */
  function typing(done) {
    if (busy) return;
    busy = true;
    var row = typingRow();
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(function () { row.remove(); busy = false; done(); }, reduce ? 0 : 450);
  }

  function renderChips() {
    var t = T(); chips.textContent = "";
    t.quick.forEach(function (id) {
      chips.appendChild(mk(t.chip[id], "dac-chip", function () { userAsk(t.chip[id], id); }));
    });
    if (busy) setPending(true);
  }

  /* disable / enable the input controls while an AI request is running */
  function setPending(on) {
    input.disabled = on;
    sendBtn.disabled = on;
    panel.setAttribute("aria-busy", on ? "true" : "false");
    var btns = chips.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) btns[i].disabled = on;
  }

  /* ---------- answers ---------- */
  function partnersAnswer(lang) {
    var answers = {
      hy: "Dental Armenia-ն համագործակցում է Հայաստանում գործող գործընկեր ատամնաբույժների և կլինիկաների հետ։ Մենք կօգնենք Ձեզ ընտրել Ձեր կարիքներին համապատասխան մասնագետին։",
      ru: "Dental Armenia сотрудничает с партнёрскими стоматологами и клиниками в Армении. Мы поможем подобрать специалиста с учётом ваших потребностей.",
      en: "Dental Armenia works with partner dentists and clinics in Armenia. We will help you choose a specialist suited to your needs."
    };
    return { t: answers[lang] || answers.hy, b: [["req"]] };
  }

  function answer(intent, lang) {
    if (intent.id === "partners") return partnersAnswer(lang);
    return intent.a[lang] || intent.a.hy;
  }

  /* quick-question buttons: answered locally, never sent to the AI */
  function userAsk(label, intentId) {
    if (busy) return;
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

  /* ---------- Cloudflare Worker AI ---------- */
  function aiError(lang, kind) {
    var txt = (AI_TEXT[lang] || AI_TEXT.hy)[kind] || AI_TEXT.hy.error;
    return { t: txt, b: [["intent", "contact"], ["req"]] };
  }

  /* the Worker answers { "reply": "..." }; other common shapes are accepted too */
  function extractReply(payload) {
    if (payload == null) return "";
    if (typeof payload === "string") return payload;
    if (typeof payload !== "object") return "";
    var keys = ["reply", "response", "answer", "message", "text", "result", "output", "content"];
    for (var i = 0; i < keys.length; i++) {
      var v = payload[keys[i]];
      if (typeof v === "string" && v.trim()) return v;
      if (v && typeof v === "object") {
        var inner = extractReply(v);
        if (inner) return inner;
      }
    }
    if (payload.choices && payload.choices[0]) return extractReply(payload.choices[0]);
    return "";
  }

  /* plain-text only: chat bubbles are built with text nodes, so no HTML can run */
  function cleanReply(s) {
    s = String(s || "")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1: $2")
      .replace(/\*\*|__/g, "").replace(/^#{1,6}\s+/gm, "").replace(/`/g, "")
      .replace(/^\s*[-*]\s+/gm, "• ").trim();
    if (s.length > AI_MAX_REPLY) s = s.slice(0, AI_MAX_REPLY).replace(/\s+\S*$/, "") + "…";
    return s;
  }

  /* patient request button by default; doctor button when the reply is about dentist registration */
  function aiButtons(text) {
    return DOCTOR_CTX.test(text) ? [["doctor"]] : [["req"]];
  }

  function askAI(message, lang) {
    if (busy) return;
    busy = true;
    setPending(true);
    var row = typingRow();
    var ctrl = (typeof AbortController === "function") ? new AbortController() : null;
    var finished = false, timer = null;

    function finish(a, intentId) {
      if (finished) return;
      finished = true;
      if (timer) clearTimeout(timer);
      row.remove();
      busy = false;
      setPending(false);
      addBot(a, lang, intentId);
      if (opened) { try { input.focus({ preventScroll: true }); } catch (e) {} }
    }

    timer = setTimeout(function () {
      if (ctrl) { try { ctrl.abort(); } catch (e) {} }
      finish(aiError(lang, "error"), "ai-error");
    }, AI_TIMEOUT);

    try {
      fetch(AI_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: message }),
        credentials: "omit",
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        return res.text().then(function (txt) { return { ok: res.ok, status: res.status, text: txt }; });
      }).then(function (r) {
        if (r.status === 429) { finish(aiError(lang, "rate"), "ai-error"); return; }
        /* the Worker answers 400 when it detects a phone number / e-mail */
        if (r.status === 400) { finish({ t: CFG.ui[lang].pii, b: [["req"]] }, "pii"); return; }
        if (!r.ok) throw new Error("http " + r.status);
        var payload;
        try { payload = JSON.parse(r.text); } catch (e) { payload = r.text; }
        var out = cleanReply(extractReply(payload));
        if (!out) throw new Error("empty reply");
        finish({ t: out, b: aiButtons(out) }, "ai");
      }).catch(function () {
        finish(aiError(lang, "error"), "ai-error");
      });
    } catch (e) {
      finish(aiError(lang, "error"), "ai-error");
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    if (busy) return;
    var raw = input.value.replace(/\s+/g, " ").trim().slice(0, 300);
    if (!raw) return;
    input.value = "";
    if (intake) {
      addUser(raw);
      handleIntakeInput(raw);
      return;
    }
    var lang = msgLang(raw);
    /* phone numbers / e-mails never leave the browser */
    if (hasPII(raw) || hasPersonalHealth(raw)) {
      addUser(hasPII(raw) ? mask(raw) : raw);
      typing(function () { addBot({ t: CFG.ui[lang].pii, b: [["req"]] }, lang, "pii"); });
      return;
    }
    addUser(raw);
    /* dentist registration and privacy questions: fixed local answers */
    var local = localRoute(raw);
    if (local) { reply(local, lang); return; }
    askAI(raw, lang);
  }

  /* ---------- private, guided patient intake (never sent to AI) ---------- */
  var CHAT_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwwHm5P3LfpCXOvAPojY_ordSLhbT_qnwcou_O7jL77xXYer2vTvauzrlKAe_Jmr_XT/exec";
  var INTAKE_TEXT = {
    hy: {
      consent: "Հայտը լրացնելուց առաջ խնդրում ենք ծանոթանալ գաղտնիության քաղաքականությանը։ Ձեր նշած տվյալները կուղարկվեն Dental Armenia-ի հայտերի համակարգ և կարող են փոխանցվել համապատասխան ատամնաբույժին՝ Ձեզ հետ կապ հաստատելու և մասնագետ ընտրելու նպատակով։ Այս տվյալները չեն ուղարկվի AI-ին։ Համաձա՞յն եք։",
      agree: "Համաձայն եմ", cancel: "Չեղարկել", askName: "Գրեք Ձեր անունը։", askPhone: "Գրեք Ձեր հեռախոսահամարը։ Այն կօգտագործվի Ձեզ հետ կապ հաստատելու համար։",
      invalidPhone: "Հեռախոսահամարը ճիշտ ձևաչափով չէ։ Գրեք 8-ից 15 թվանշան պարունակող համար։",
      askCity: "Ո՞ր քաղաքում եք ցանկանում գտնել ատամնաբույժ։", askService: "Ընտրեք անհրաժեշտ ծառայությունը։", askOther: "Գրեք անհրաժեշտ ծառայության անվանումը։",
      askComment: "Կա՞ լրացուցիչ տեղեկություն։ Կարող եք գրել կարճ մեկնաբանություն կամ բաց թողնել։ Մեկնաբանությունը կուղարկվի անմիջապես հայտերի համակարգ, ոչ թե AI-ին։",
      skip: "Բաց թողնել",
      review: "Խնդրում եմ ստուգեք հայտը։\nԱնուն՝ {name}\nՀեռախոս՝ {phone}\nՔաղաք՝ {city}\nԾառայություն՝ {service}\nՄեկնաբանություն՝ {comment}\n\nՈւղարկե՞լ հայտը։",
      confirm: "Ուղարկել հայտը", sending: "Ուղարկում եմ հայտը…", success: "Շնորհակալություն։ Ձեր հայտը գրանցվել է։ Dental Armenia-ի թիմը կապ կհաստատի Ձեզ հետ։",
      error: "Չհաջողվեց հաստատել հայտի գրանցումը։ Կարող եք կրկին փորձել։", cancelled: "Հայտի լրացումը չեղարկվեց։ Անձնական տվյալները AI-ին չեն ուղարկվել։",
      services: { therapy:"Թերապիա", orthopedics:"Օրթոպեդիա", surgery:"Վիրաբուժություն", implant:"Իմպլանտացիա", pediatric:"Մանկական ստոմատոլոգիա", orthodontics:"Օրթոդոնտիա", cleaning:"Ատամների մաքրում", whitening:"Ատամների սպիտակեցում", other:"Այլ ծառայություն" }
    },
    ru: {
      consent: "Перед отправкой заявки ознакомьтесь с Политикой конфиденциальности. Указанные данные будут переданы в систему заявок Dental Armenia и могут быть переданы подходящему стоматологу, чтобы связаться с вами и помочь выбрать специалиста. Эти данные не отправляются AI. Вы согласны?",
      agree: "Согласен(на)", cancel: "Отмена", askName: "Напишите ваше имя.", askPhone: "Напишите ваш номер телефона. Он нужен, чтобы связаться с вами.",
      invalidPhone: "Неверный формат телефона. Укажите от 8 до 15 цифр.", askCity: "В каком городе вы хотите найти стоматолога?", askService: "Выберите нужную услугу.",
      askOther: "Напишите название нужной услуги.", askComment: "Есть ли дополнительная информация? Можно написать короткий комментарий или пропустить. Комментарий отправится напрямую в систему заявок, а не AI.",
      skip: "Пропустить",
      review: "Проверьте заявку.\nИмя: {name}\nТелефон: {phone}\nГород: {city}\nУслуга: {service}\nКомментарий: {comment}\n\nОтправить заявку?",
      confirm: "Отправить заявку", sending: "Отправляю заявку…", success: "Спасибо! Ваша заявка зарегистрирована. Команда Dental Armenia свяжется с вами.",
      error: "Не удалось подтвердить регистрацию заявки. Попробуйте ещё раз.", cancelled: "Заполнение заявки отменено. Личные данные не отправлялись AI.",
      services: { therapy:"Терапия", orthopedics:"Ортопедия", surgery:"Хирургия", implant:"Имплантация", pediatric:"Детская стоматология", orthodontics:"Ортодонтия", cleaning:"Чистка зубов", whitening:"Отбеливание зубов", other:"Другая услуга" }
    },
    en: {
      consent: "Before submitting, please read the Privacy Policy. The details you provide will be sent to Dental Armenia's request system and may be shared with a suitable dentist so our team can contact you and help choose a specialist. These details are not sent to AI. Do you agree?",
      agree: "I agree", cancel: "Cancel", askName: "Please enter your name.", askPhone: "Please enter your phone number so our team can contact you.",
      invalidPhone: "The phone number format is invalid. Enter 8 to 15 digits.", askCity: "In which city would you like to find a dentist?", askService: "Choose the service you need.",
      askOther: "Please enter the service you need.", askComment: "Any additional information? You can write a short comment or skip. Your comment goes directly to the request system, not to AI.",
      skip: "Skip",
      review: "Please review your request.\nName: {name}\nPhone: {phone}\nCity: {city}\nService: {service}\nComment: {comment}\n\nSubmit this request?",
      confirm: "Submit request", sending: "Submitting your request…", success: "Thank you. Your request has been registered. The Dental Armenia team will contact you.",
      error: "We could not confirm that the request was registered. Please try again.", cancelled: "Request entry cancelled. Your personal details were not sent to AI.",
      services: { therapy:"Therapy", orthopedics:"Prosthodontics", surgery:"Surgery", implant:"Dental implants", pediatric:"Pediatric dentistry", orthodontics:"Orthodontics", cleaning:"Teeth cleaning", whitening:"Teeth whitening", other:"Other service" }
    }
  };

  function intakePrompt(step) {
    if (!intake) return;
    var lang = intake.lang, t = INTAKE_TEXT[lang];
    var prompts = { name:t.askName, phone:t.askPhone, city:t.askCity, service:t.askService, serviceOther:t.askOther, comment:t.askComment };
    input.placeholder = prompts[step] || T().placeholder;
    var buttons = [];
    if (step === "service") {
      ["therapy","orthopedics","surgery","implant","pediatric","orthodontics","cleaning","whitening","other"].forEach(function (key) { buttons.push(["service", key]); });
    } else if (step === "comment") {
      buttons = [["skip"]];
    }
    addBot({ t: prompts[step], b: buttons }, lang, "intake-" + step);
  }

  function startIntake(serviceKey) {
    if (busy) return;
    var lang = siteLang();
    intake = { lang: lang, step: "consent", data: { formType: "patient" } };
    if (serviceKey && CFG.serviceValues[serviceKey]) intake.data.service = CFG.serviceValues[serviceKey];
    input.placeholder = INTAKE_TEXT[lang].agree;
    var privacyPath = lang === "ru" ? "/privacy-policy-ru.html" : lang === "en" ? "/privacy-policy-en.html" : "/privacy-policy.html";
    addBot({ t: INTAKE_TEXT[lang].consent, l: [[lang === "ru" ? "Политика конфиденциальности" : lang === "en" ? "Privacy Policy" : "Գաղտնիության քաղաքականություն", SITE + privacyPath]], b: [["agree"], ["cancel"]] }, lang, "intake-consent");
  }

  function intakeAgree() {
    if (!intake || intake.step !== "consent") return;
    intake.step = "name";
    intakePrompt("name");
  }

  function cancelIntake() {
    if (!intake) return;
    var lang = intake.lang;
    intake = null;
    input.placeholder = T().placeholder;
    addBot({ t: INTAKE_TEXT[lang].cancelled, b: [["req"]] }, lang, "intake-cancelled");
  }

  function selectIntakeService(key) {
    if (!intake || intake.step !== "service") return;
    if (key === "other") { intake.step = "serviceOther"; intakePrompt("serviceOther"); return; }
    intake.data.service = CFG.serviceValues[key] || INTAKE_TEXT[intake.lang].services[key];
    intake.step = "comment";
    intakePrompt("comment");
  }

  function finishIntakeComment(value) {
    if (!intake || intake.step !== "comment") return;
    intake.data.comment = String(value || "").trim().slice(0, 300);
    showIntakeReview();
  }

  function showIntakeReview() {
    if (!intake) return;
    var t = INTAKE_TEXT[intake.lang], d = intake.data;
    var msg = t.review.replace("{name}", d.name).replace("{phone}", d.phone).replace("{city}", d.city)
      .replace("{service}", d.service).replace("{comment}", d.comment || "—");
    intake.step = "confirm";
    input.placeholder = t.confirm;
    addBot({ t: msg, b: [["confirm"], ["cancel"]] }, intake.lang, "intake-review");
  }

  function handleIntakeInput(value) {
    if (!intake || busy) return;
    var v = String(value || "").trim();
    if (!v) return;
    var t = INTAKE_TEXT[intake.lang];
    if (intake.step === "name") {
      if (v.length < 2 || /^\d+$/.test(v)) { addBot({ t:t.askName }, intake.lang, "intake-invalid"); return; }
      intake.data.name = v.slice(0, 100);
      intake.step = "phone"; intakePrompt("phone"); return;
    }
    if (intake.step === "phone") {
      var digits = v.replace(/\D/g, "");
      if (digits.length < 8 || digits.length > 15 || !/^[+\d\s().-]+$/.test(v)) { addBot({ t:t.invalidPhone }, intake.lang, "intake-invalid"); return; }
      intake.data.phone = v.slice(0, 30);
      intake.step = "city"; intakePrompt("city"); return;
    }
    if (intake.step === "city") {
      intake.data.city = v.slice(0, 100);
      if (intake.data.service) { intake.step = "comment"; intakePrompt("comment"); }
      else { intake.step = "service"; intakePrompt("service"); }
      return;
    }
    if (intake.step === "serviceOther") {
      intake.data.service = v.slice(0, 100);
      intake.step = "comment"; intakePrompt("comment"); return;
    }
    if (intake.step === "comment") finishIntakeComment(v);
  }

  function submitChatLead() {
    if (!intake || intake.step !== "confirm" || busy) return;
    var lang = intake.lang, t = INTAKE_TEXT[lang], d = intake.data;
    var requestId = "chat-patient-" + Date.now() + "-" + Math.random().toString(36).slice(2);
    var iframeName = "da-chat-response-" + requestId;
    var iframe = document.createElement("iframe");
    iframe.name = iframeName; iframe.title = "Dental Armenia chat request response"; iframe.style.display = "none";
    var hiddenForm = document.createElement("form");
    hiddenForm.method = "POST"; hiddenForm.action = CHAT_SCRIPT_URL; hiddenForm.target = iframeName; hiddenForm.style.display = "none";
    var fields = { formType:"patient", name:d.name, phone:d.phone, city:d.city, service:d.service, comment:d.comment || "", consent:"yes", requestId:requestId, utm_source:"website-chat" };
    Object.keys(fields).forEach(function (key) {
      var field = document.createElement("input");
      field.type = "hidden"; field.name = key; field.value = String(fields[key] == null ? "" : fields[key]);
      hiddenForm.appendChild(field);
    });
    document.body.append(iframe, hiddenForm);
    busy = true; setPending(true);
    addBot({ t:t.sending }, lang, "intake-sending");
    var finished = false, timeoutId;
    function cleanup() {
      window.removeEventListener("message", onMessage); window.clearTimeout(timeoutId);
      hiddenForm.remove(); iframe.remove(); busy = false; setPending(false); input.placeholder = T().placeholder;
    }
    function finish(success, error) {
      if (finished) return;
      finished = true; cleanup();
      if (success) {
        intake = null;
        if (typeof gtag === "function") gtag("event", "generate_lead", { form_type:"patient", lead_source:"chat" });
        if (typeof window.trackDentalMetaLead === "function") window.trackDentalMetaLead();
        addBot({ t:t.success, b:[] }, lang, "intake-success");
      } else {
        addBot({ t:error || t.error, b:[["confirm"],["cancel"]] }, lang, "intake-error");
      }
    }
    function onMessage(event) {
      if (event.source !== iframe.contentWindow) return;
      var response = event.data;
      if (!response || response.type !== "dental-patient-response" || response.requestId !== requestId) return;
      finish(!!response.success, response.error || "");
    }
    window.addEventListener("message", onMessage);
    timeoutId = window.setTimeout(function () { finish(false, t.error); }, 25000);
    try { hiddenForm.submit(); } catch (error) { finish(false, t.error); }
  }

  /* ---------- opening the site's own forms ---------- */
  function closeForModal() { if (opened) toggle(false, true); }

  function openRequest(serviceKey) { startIntake(serviceKey); }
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
