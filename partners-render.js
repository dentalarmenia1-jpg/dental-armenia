/* Renders the partner cards from window.PARTNERS (partners.js). No data is invented here. */
(function () {
  var section = document.getElementById("partners");
  var list = document.getElementById("partnersList");
  var navLink = document.getElementById("navPartners");
  if (!section || !list) return;

  var LANGS = ["hy", "ru", "en"];
  function pick(field, lang) {
    if (!field) return "";
    if (typeof field === "string") return field.trim();
    return String(field[lang] || field.hy || "").trim();
  }
  function ui(key, lang) {
    try { return translations[lang][key] || translations.hy[key] || ""; } catch (e) { return ""; }
  }
  function initials(name) {
    var parts = name.split(/\s+/).filter(Boolean);
    return (parts[0] ? parts[0][0] : "") + (parts[1] ? parts[1][0] : "");
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var render = function () {
    var lang = document.documentElement.lang;
    if (LANGS.indexOf(lang) < 0) lang = "hy";

    var items = (window.PARTNERS || []).filter(function (p) {
      return pick(p.name, "hy") || pick(p.name, lang);
    }).slice(0, 7);

    section.hidden = items.length === 0;
    if (navLink) navLink.hidden = items.length === 0;
    list.textContent = "";

    items.forEach(function (p) {
      var name = pick(p.name, lang);
      var li = el("li", "partner-card");

      var photoWrap = el("div", "partner-photo");
      if (p.photo) {
        var img = document.createElement("img");
        img.src = p.photo;
        img.alt = name;
        img.width = 400;
        img.height = 400;
        img.loading = "lazy";
        img.decoding = "async";
        photoWrap.appendChild(img);
      } else {
        photoWrap.appendChild(el("span", "partner-initials", initials(name)));
      }
      li.appendChild(photoWrap);

      var body = el("div", "partner-body");
      body.appendChild(el("h3", "partner-name", name));
      var spec = pick(p.specialty, lang);
      if (spec) body.appendChild(el("p", "partner-specialty", spec));
      var city = pick(p.city, lang);
      if (city) body.appendChild(el("p", "partner-city", "📍 " + city));
      var bio = pick(p.bio, lang);
      if (bio) body.appendChild(el("p", "partner-bio", bio));

      var btn = el("button", "btn btn-primary partner-btn", ui("partnersCta", lang));
      btn.type = "button";
      btn.setAttribute("data-i18n", "partnersCta");
      btn.addEventListener("click", function () { requestPartner(pick(p.name, "hy") || name); });
      body.appendChild(btn);

      li.appendChild(body);
      list.appendChild(li);
    });
  };

  /* Opens the normal patient request form (Dental Armenia contacts the visitor).
     The chosen specialist is written into the comment field as a preference only. */
  function requestPartner(name) {
    if (typeof openPatientRequest === "function") openPatientRequest();
    var c = document.getElementById("patientComment");
    if (c) {
      var rest = c.value.replace(/^Ցանկալի մասնագետ՝.*\n?/, "");
      c.value = "Ցանկալի մասնագետ՝ " + name + (rest ? "\n" + rest : "");
    }
    try { if (typeof gtag === "function") gtag("event", "partner_cta_click", { partner: name }); } catch (e) {}
  }

  /* ---- slider: swipe/scroll-snap + arrows + dots ---- */
  var slider = document.getElementById("partnersSlider");
  var prev = document.getElementById("partnersPrev");
  var next = document.getElementById("partnersNext");
  var dotsBox = document.getElementById("partnersDots");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function metrics() {
    var card = list.querySelector(".partner-card");
    if (!card) return { step: 0, view: 1, pages: 1 };
    var gap = parseFloat(getComputedStyle(list).columnGap) || 20;
    var step = card.offsetWidth + gap;
    var view = Math.max(1, Math.round((list.clientWidth + gap) / step));
    var count = list.querySelectorAll(".partner-card").length;
    return { step: step, view: view, pages: Math.max(1, Math.ceil(count / view)) };
  }
  function updateSlider() {
    var m = metrics();
    var overflow = list.scrollWidth - list.clientWidth > 4;
    list.classList.toggle("is-static", !overflow);
    slider.classList.toggle("is-static", !overflow);
    prev.disabled = list.scrollLeft <= 4;
    next.disabled = list.scrollLeft >= list.scrollWidth - list.clientWidth - 4;
    var atEnd = next.disabled;
    var page = atEnd ? m.pages - 1 : Math.min(m.pages - 1, Math.round(list.scrollLeft / (m.step * m.view)));
    if (dotsBox.childNodes.length !== m.pages) {
      dotsBox.textContent = "";
      for (var i = 0; i < m.pages; i++) {
        (function (idx) {
          var d = el("button", "partners-dot");
          d.type = "button";
          d.tabIndex = -1;
          d.addEventListener("click", function () {
            list.scrollTo({ left: idx * metrics().step * metrics().view, behavior: reduce ? "auto" : "smooth" });
          });
          dotsBox.appendChild(d);
        })(i);
      }
    }
    for (var j = 0; j < dotsBox.childNodes.length; j++) {
      dotsBox.childNodes[j].setAttribute("aria-current", String(j === page));
    }
  }
  function go(dir) {
    var m = metrics();
    list.scrollBy({ left: dir * m.step * m.view, behavior: reduce ? "auto" : "smooth" });
  }
  prev.addEventListener("click", function () { go(-1); });
  next.addEventListener("click", function () { go(1); });
  list.addEventListener("scroll", function () { window.requestAnimationFrame(updateSlider); }, { passive: true });
  window.addEventListener("resize", updateSlider);

  var baseRender = render;
  render = function () {
    baseRender();
    var lang = document.documentElement.lang;
    if (LANGS.indexOf(lang) < 0) lang = "hy";
    var lp = ui("partnersPrev", lang), ln = ui("partnersNext", lang), lt = ui("partnersTitle", lang);
    if (lp) prev.setAttribute("aria-label", lp);
    if (ln) next.setAttribute("aria-label", ln);
    if (lt) list.setAttribute("aria-label", lt);
    dotsBox.textContent = "";
    list.scrollLeft = 0;
    updateSlider();
  };

  render();
  /* setLanguage() changes <html lang>; re-render the cards in the new language. */
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
