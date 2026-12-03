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

  function render() {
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
        img.width = 320;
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
  }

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

  render();
  /* setLanguage() changes <html lang>; re-render the cards in the new language. */
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
