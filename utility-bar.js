(() => {
  "use strict";
  if (document.getElementById("da-utility-bar")) return;
  const params = new URLSearchParams(location.search);
  const requestedLang = params.get("lang");
  const isHome = location.pathname === "/" || location.pathname === "/index.html";
  if (isHome && ["hy", "ru", "en"].includes(requestedLang) && typeof window.setLanguage === "function") {
    window.setLanguage(requestedLang);
    params.delete("lang");
    const query = params.toString();
    history.replaceState({}, document.title, location.pathname + (query ? "?" + query : "") + location.hash);
  }
  const lang = isHome && ["hy", "ru", "en"].includes(requestedLang) ? requestedLang :
    ((document.documentElement.lang || "hy").toLowerCase().startsWith("ru") ? "ru" : (document.documentElement.lang || "").toLowerCase().startsWith("en") ? "en" : "hy");
  const labels = {
    hy: ["Ուղարկել հայտ","Մուտք","Գրանցվել","Հաշիվների համակարգը պատրաստվում է","Հայտ"],
    ru: ["Оставить заявку","Войти","Регистрация","Личный кабинет скоро появится","Заявка"],
    en: ["Send a request","Log in","Sign up","Member accounts are coming soon","Request"]
  }[lang];
  function languageUrl(target) {
    let path = location.pathname;
    if (path === "/" || path === "/index.html") return "/?lang=" + target;
    const blog = path.match(/^\/blog\/(ru\/|en\/)?(.*)$/);
    if (blog) return target === "hy" ? "/blog/" + blog[2] : "/blog/" + target + "/" + blog[2];
    path = path.replace(/-(ru|en)(\.html)?$/, "$2");
    return target === "hy" ? path : path.replace(/(\.html)?$/, "-" + target + "$1");
  }
  const bar = document.createElement("div");
  bar.id = "da-utility-bar";
  bar.setAttribute("role", "navigation");
  bar.setAttribute("aria-label", "Dental Armenia quick links");
  bar.innerHTML =
    '<div class="da-bar-inner">' +
      '<a class="da-request" href="/?openRequest=1&lang=' + lang + '"><span class="da-request-full">' + labels[0] + '</span><span class="da-request-short">' + labels[4] + '</span></a>' +
      '<div class="da-social" aria-label="Social media">' +
        '<a href="https://www.facebook.com/100625098190787/" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M13.5 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.3V13h2.8v8h3.4z"/></svg></a>' +
        '<a href="https://www.instagram.com/dentalarmenia/" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.7" r="1.2" fill="currentColor"/></svg></a>' +
        '<a href="https://t.me/dentalarmenia_am" target="_blank" rel="noopener noreferrer" aria-label="Telegram"><svg viewBox="0 0 24 24"><path fill="currentColor" d="m21.6 4.2-3.3 15.4c-.2 1.1-.9 1.3-1.8.8l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.7 13.1.8 11.6c-1.1-.3-1.1-1 .2-1.5L20.1 2.8c.9-.3 1.7.2 1.5 1.4z"/></svg></a>' +
      '</div>' +
      '<div class="da-languages" aria-label="Choose language">' +
        '<a href="' + languageUrl("hy") + '" title="Հայերեն" aria-label="Հայերեն"><img src="/armenia.webp" alt="Հայաստան"></a>' +
        '<a href="' + languageUrl("ru") + '" title="Русский" aria-label="Русский"><img src="/russia.jpg" alt="Россия"></a>' +
        '<a href="' + languageUrl("en") + '" title="English" aria-label="English"><img src="/usa.webp" alt="United States"></a>' +
      '</div>' +
      '<div class="da-account"><button type="button" disabled title="' + labels[3] + '"><span class="da-account-full">' + labels[1] + '</span><span class="da-account-short">' + (lang === "hy" ? "Մուտք" : lang === "ru" ? "Вход" : "Login") + '</span></button><button type="button" disabled title="' + labels[3] + '"><span class="da-account-full">' + labels[2] + '</span><span class="da-account-short">' + (lang === "hy" ? "Գրանցվել" : lang === "ru" ? "Регистрация" : "Sign up") + '</span></button></div>' +
    '</div>';
  // Fixed vertical social links for mobile screens.
  const socialRail = document.createElement("nav");
  socialRail.id = "da-mobile-social-rail";
  socialRail.setAttribute("aria-label", "Social media links");
  socialRail.appendChild(bar.querySelector(".da-social").cloneNode(true));
  document.body.appendChild(socialRail);
  const css = [
    '#da-utility-bar{position:fixed;inset:0 0 auto;z-index:10000;height:42px;background:#1b5c53;background-color:#1b5c53;color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.12);font:600 12px/1.2 Arial,"Noto Sans Armenian",sans-serif}',
    '#da-utility-bar *{box-sizing:border-box}',
    '#da-utility-bar .da-bar-inner{width:min(1160px,calc(100% - 28px));height:42px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:clamp(7px,1.3vw,18px);white-space:nowrap}',
    '#da-utility-bar a{color:inherit;text-decoration:none}',
    '.site-header{position:fixed!important;top:42px!important;left:0!important;right:0!important;width:100%!important;z-index:100!important;background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
    '#da-utility-bar .da-request{display:inline-flex;align-items:center;justify-content:center;min-height:28px;padding:0 11px;border-radius:6px;background:#ffffff;color:#173d2d;font-weight:800}',
    '#da-utility-bar .da-social,#da-utility-bar .da-languages,#da-utility-bar .da-account{display:flex;align-items:center;gap:8px}',
    '#da-utility-bar .da-social a{display:grid;place-items:center;width:28px;height:28px;color:#fff;touch-action:manipulation}',
    '#da-utility-bar .da-social svg{width:17px;height:17px;display:block}',
    '#da-utility-bar .da-languages a{display:grid;place-items:center;width:28px;height:28px;border:1px solid transparent;border-radius:4px;opacity:.95;touch-action:manipulation;flex:0 0 auto;position:relative;z-index:1}',
    '#da-utility-bar .da-languages img{display:block;width:20px;height:14px;object-fit:cover;border-radius:2px}',
    '#da-utility-bar .da-account{gap:7px}',
    '#da-utility-bar .da-languages{margin-left:auto;margin-right:calc(19px - clamp(7px,1.3vw,18px))}',
    '#da-utility-bar .da-account button{height:28px;padding:0 10px;border:1px solid rgba(255,255,255,.55);border-radius:6px;background:transparent;color:#fff;font:700 11px/1 Arial,"Noto Sans Armenian",sans-serif;white-space:nowrap}',
    '#da-utility-bar .da-account button:disabled{opacity:.8;cursor:not-allowed}',
    '#da-utility-bar .da-account-short{display:none}',
    '#da-utility-bar .da-request-short{display:none}',
    'body{padding-top:42px!important}.site-header{top:42px!important}body>header:not(#da-utility-bar){top:42px!important}',
    '.site-header{background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
    '.site-header .header-inner{background:#F5F0E6!important;border:1px solid rgba(23,61,45,.22)!important;border-radius:999px!important;box-shadow:0 3px 12px rgba(23,61,45,.08)!important}',
    '.site-header .header-inner{position:relative!important;isolation:isolate!important}',
    '.site-header .header-inner::before{content:"";position:absolute;inset:2px;border:1px solid rgba(183,139,62,.55);border-radius:999px;pointer-events:none;z-index:1;opacity:.95;background:radial-gradient(circle at 8% 7%,#fff2b0 0 2px,transparent 3.5px),radial-gradient(circle at 20% 2%,#ffe8a0 0 2px,transparent 3.5px),radial-gradient(circle at 34% 1%,#fff7d5 0 2px,transparent 3.5px),radial-gradient(circle at 50% 1%,#ffe8a0 0 2px,transparent 3.5px),radial-gradient(circle at 66% 1%,#fff7d5 0 2px,transparent 3.5px),radial-gradient(circle at 80% 2%,#ffe8a0 0 2px,transparent 3.5px),radial-gradient(circle at 92% 7%,#fff2b0 0 2px,transparent 3.5px),radial-gradient(circle at 8% 93%,#ffe8a0 0 2px,transparent 3.5px),radial-gradient(circle at 24% 99%,#fff7d5 0 2px,transparent 3.5px),radial-gradient(circle at 40% 99%,#ffe8a0 0 2px,transparent 3.5px),radial-gradient(circle at 60% 99%,#fff7d5 0 2px,transparent 3.5px),radial-gradient(circle at 76% 99%,#ffe8a0 0 2px,transparent 3.5px),radial-gradient(circle at 92% 93%,#fff2b0 0 2px,transparent 3.5px);filter:drop-shadow(0 0 2px rgba(255,220,120,.8));animation:daOvalLights 2.8s ease-in-out infinite alternate}',
    '.site-header .header-inner::after{content:"";position:absolute;inset:0;border-radius:999px;pointer-events:none;z-index:1;background:radial-gradient(circle at 15% 13%,#b72f32 0 4px,#f5d58b 4.5px 5.5px,transparent 6px),radial-gradient(circle at 38% 5%,#1b684b 0 4px,#f5d58b 4.5px 5.5px,transparent 6px),radial-gradient(circle at 63% 5%,#b72f32 0 4px,#f5d58b 4.5px 5.5px,transparent 6px),radial-gradient(circle at 85% 13%,#1b684b 0 4px,#f5d58b 4.5px 5.5px,transparent 6px),radial-gradient(circle at 12% 87%,#1b684b 0 4px,#f5d58b 4.5px 5.5px,transparent 6px),radial-gradient(circle at 88% 87%,#b72f32 0 4px,#f5d58b 4.5px 5.5px,transparent 6px)}',
    '.site-header .header-inner>*{position:relative;z-index:2}',
    '@keyframes daOvalLights{from{opacity:.65}to{opacity:1}}',
    '@media(max-width:760px){.site-header .header-inner{background:#F4EAD7!important;border:1px solid rgba(23,61,45,.22)!important;border-radius:999px!important;box-shadow:0 3px 12px rgba(23,61,45,.08)!important}}',
    '@media(max-width:760px){.site-header .header-inner::before{inset:2px;background:radial-gradient(circle at 8% 8%,#fff2b0 0 1.5px,transparent 3px),radial-gradient(circle at 25% 2%,#ffe8a0 0 1.5px,transparent 3px),radial-gradient(circle at 50% 1%,#fff7d5 0 1.5px,transparent 3px),radial-gradient(circle at 75% 2%,#ffe8a0 0 1.5px,transparent 3px),radial-gradient(circle at 92% 8%,#fff2b0 0 1.5px,transparent 3px),radial-gradient(circle at 8% 92%,#ffe8a0 0 1.5px,transparent 3px),radial-gradient(circle at 30% 99%,#fff7d5 0 1.5px,transparent 3px),radial-gradient(circle at 70% 99%,#ffe8a0 0 1.5px,transparent 3px),radial-gradient(circle at 92% 92%,#fff2b0 0 1.5px,transparent 3px)}}',
    '@media(max-width:760px){.site-header .header-inner::after{background:radial-gradient(circle at 14% 14%,#b72f32 0 3px,#f5d58b 3.5px 4px,transparent 4.5px),radial-gradient(circle at 42% 5%,#1b684b 0 3px,#f5d58b 3.5px 4px,transparent 4.5px),radial-gradient(circle at 70% 5%,#b72f32 0 3px,#f5d58b 3.5px 4px,transparent 4.5px),radial-gradient(circle at 86% 14%,#1b684b 0 3px,#f5d58b 3.5px 4px,transparent 4.5px),radial-gradient(circle at 12% 86%,#1b684b 0 3px,#f5d58b 3.5px 4px,transparent 4.5px),radial-gradient(circle at 88% 86%,#b72f32 0 3px,#f5d58b 3.5px 4px,transparent 4.5px)}}',
    '.site-header .brand-logo{width:72px!important;height:72px!important;flex:0 0 72px!important;object-fit:contain!important}',
    '.site-header .brand{position:relative!important}',
    '.site-header .brand-name,.site-header .main-nav a,.site-header .menu-toggle{color:#173d2d!important}',
    '.site-header .brand-subtitle{display:block!important;color:#526b5d!important;margin-top:2px!important;font-size:11px!important;font-weight:500!important;line-height:1.2!important;letter-spacing:0!important}',
    '.site-header .main-nav a:hover{color:#8a6b3f!important}',
    '.site-header .da-site-search{display:inline-flex;align-items:center;gap:5px;flex:0 0 auto;margin:0;padding:0}',
    '.site-header .da-search-toggle{display:grid;place-items:center;width:32px;height:32px;padding:5px;border:0;border-radius:50%;background:transparent;color:#173d2d;cursor:pointer;touch-action:manipulation}',
    '.site-header .da-search-toggle:hover{background:rgba(23,61,45,.08)}.site-header .da-search-toggle svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.site-header .da-search-input{display:none;width:0;min-width:0;height:32px;padding:0;border:0;border-bottom:1px solid rgba(23,61,45,.45);border-radius:0;background:transparent;color:#173d2d;font:500 12px Arial,sans-serif;outline:none}',
    '.site-header .da-site-search.is-open .da-search-input{display:block;width:clamp(115px,16vw,190px);padding:0 4px}',
    '.site-header .da-search-input::placeholder{color:#718276;opacity:1}',
    '.site-header .da-search-submit{height:28px;padding:0 8px;border:0;border-radius:6px;background:#173d2d;color:#fff;font:700 11px Arial,sans-serif;cursor:pointer}',
    '.site-header .da-search-submit[hidden]{display:none!important}',
    '@media(max-width:760px){.site-header .da-site-search{gap:2px}.site-header .da-search-toggle{width:34px;height:34px}.site-header .da-site-search.is-open .da-search-input{width:clamp(92px,28vw,145px);font-size:11px}.site-header .da-search-submit{padding:0 5px;font-size:10px;height:26px}}',
    '.site-header .menu-toggle{background:rgba(23,61,45,.06)!important;border-color:rgba(23,61,45,.22)!important}',
    '@media(max-width:760px){html body #da-utility-bar{background:#1b5c53!important;background-color:#1b5c53!important;color:#fff!important}html body header.site-header,html body .site-header{position:fixed!important;top:42px!important;left:0!important;right:0!important;width:100%!important;background:transparent!important;background-color:transparent!important;background-image:none!important;color:#173d2d!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border:0!important;border-bottom:0!important;box-shadow:none!important}html body header.site-header .brand-name,html body header.site-header .main-nav a,html body header.site-header .menu-toggle{color:#173d2d!important}html body header.site-header .brand-subtitle{color:#789184!important;font-size:9px!important}}',
    '@media(max-width:760px){.site-header .brand-logo{width:60px!important;height:60px!important;flex:0 0 60px!important}}',
    '.site-header .language-switcher,header .language-switcher{display:none!important}',
    '@media(max-width:760px){#da-utility-bar .da-languages img{width:13px;height:9px}#da-utility-bar{height:42px;overflow:hidden}#da-utility-bar .da-bar-inner{width:100%;min-width:0;padding:0 7px;justify-content:space-between;gap:4px}#da-utility-bar .da-languages{gap:2px;margin-right:15px}#da-utility-bar .da-languages a{width:22px;min-width:22px;flex:0 0 22px}#da-utility-bar .da-request{padding:0 6px;font-size:10px}#da-utility-bar .da-social,#da-utility-bar .da-account{gap:5px}#da-utility-bar .da-account button{padding:0 6px;font-size:9px}}',
    '@media(max-width:390px){#da-utility-bar .da-bar-inner{width:100%;padding:0 3px;gap:2px;justify-content:space-between}#da-utility-bar .da-languages{gap:0;margin-right:17px}#da-utility-bar .da-request{min-height:24px;padding:0 3px;font-size:8px;flex:0 0 auto}#da-utility-bar .da-request-full{display:none}#da-utility-bar .da-request-short{display:inline}#da-utility-bar .da-social,#da-utility-bar .da-account{gap:2px;flex:0 0 auto}#da-utility-bar .da-social a{width:20px;height:24px;flex:0 0 22px;min-width:22px}#da-utility-bar .da-social svg{width:14px;height:14px}#da-utility-bar .da-languages a{width:20px;min-width:20px;height:30px;flex:0 0 20px;z-index:5;pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent}#da-utility-bar .da-languages img{width:14px;height:10px;pointer-events:none}#da-utility-bar .da-account button{height:24px;min-width:0;flex:0 1 auto;padding:0 2px;font-size:7px}#da-utility-bar .da-account-full{display:none}#da-utility-bar .da-account-short{display:inline}}',
    '#da-mobile-social-rail{display:none}',
    '@media(max-width:760px){#da-utility-bar .da-social{display:none!important}#da-mobile-social-rail{display:flex!important;visibility:visible!important;opacity:1!important;position:fixed!important;right:max(8px,env(safe-area-inset-right))!important;top:50%!important;transform:translateY(-50%)!important;z-index:2147483000!important;padding:6px 5px;border-radius:24px;background:#173d2d;box-shadow:0 3px 14px rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.35);pointer-events:auto!important}#da-mobile-social-rail .da-social{display:flex!important;flex-direction:column;align-items:center;gap:8px}#da-mobile-social-rail .da-social a{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;color:#fff;background:rgba(255,255,255,.16);touch-action:manipulation;-webkit-tap-highlight-color:transparent}#da-mobile-social-rail .da-social a:active{background:rgba(255,255,255,.3)}#da-mobile-social-rail .da-social svg{width:20px;height:20px}}',
    '@media(max-width:360px){#da-utility-bar .da-bar-inner{padding:0 2px;gap:1px}#da-utility-bar .da-languages{margin-right:18px}#da-utility-bar .da-request{padding:0 3px;font-size:7px}#da-utility-bar .da-social,#da-utility-bar .da-languages,#da-utility-bar .da-account{gap:1px}#da-utility-bar .da-social a{width:18px;min-width:18px;flex-basis:18px;height:24px}#da-utility-bar .da-social svg{width:12px;height:12px}#da-utility-bar .da-languages a{width:20px;min-width:20px;flex-basis:20px;height:28px}#da-utility-bar .da-languages img{width:16px;height:11px}#da-utility-bar .da-account button{height:23px;padding:0 1px;font-size:6px;letter-spacing:-.2px}}'
  ].join("\n");
  const style = document.createElement("style");
  style.id = "da-utility-bar-style";
  style.textContent = css;
  document.head.appendChild(style);
  // On the homepage, open the patient form in place instead of reloading the page.
  const requestLink = bar.querySelector(".da-request");
  if (isHome && requestLink) {
    requestLink.addEventListener("click", function(event) {
      if (typeof window.openPatientRequest === "function") {
        event.preventDefault();
        window.openPatientRequest();
      }
    });
  }
  document.body.insertBefore(bar, document.body.firstChild);

  // Compact site search: desktop before the first navigation link,
  // mobile immediately before the hamburger menu button.
  const siteHeaderForSearch = document.querySelector(".site-header");
  const searchNav = siteHeaderForSearch && siteHeaderForSearch.querySelector(".main-nav");
  const searchMenuToggle = siteHeaderForSearch && siteHeaderForSearch.querySelector(".menu-toggle");
  const searchHeaderRight = siteHeaderForSearch && siteHeaderForSearch.querySelector(".header-right");
  if (siteHeaderForSearch && searchNav && searchMenuToggle && searchHeaderRight) {
    const searchText = {
      hy: { label: "Որոնում", placeholder: "Ի՞նչ եք փնտրում…", submit: "Որոնել" },
      ru: { label: "Поиск", placeholder: "Что вы ищете…", submit: "Найти" },
      en: { label: "Search", placeholder: "What are you looking for…", submit: "Search" }
    }[lang];
    const searchForm = document.createElement("form");
    searchForm.className = "da-site-search";
    searchForm.setAttribute("role", "search");
    searchForm.innerHTML =
      '<button class="da-search-toggle" type="button" aria-label="' + searchText.label + '" aria-expanded="false" title="' + searchText.label + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.6"></circle><path d="m16 16 5 5"></path></svg>' +
      '</button>' +
      '<input class="da-search-input" type="search" name="q" placeholder="' + searchText.placeholder + '" aria-label="' + searchText.placeholder + '" autocomplete="off">' +
      '<button class="da-search-submit" type="submit" hidden>' + searchText.submit + '</button>';
    const searchToggle = searchForm.querySelector(".da-search-toggle");
    const searchInput = searchForm.querySelector(".da-search-input");
    const searchSubmit = searchForm.querySelector(".da-search-submit");
    searchForm.addEventListener("submit", function(event) {
      event.preventDefault();
      const term = searchInput.value.trim();
      if (!term) { searchInput.focus(); return; }
      const url = "https://www.google.com/search?q=" + encodeURIComponent("site:dentalarmenia.com " + term);
      window.open(url, "_blank", "noopener,noreferrer");
    });
    searchToggle.addEventListener("click", function() {
      const isOpen = searchForm.classList.toggle("is-open");
      searchToggle.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) searchInput.focus();
      else { searchInput.value = ""; searchSubmit.hidden = true; }
    });
    searchInput.addEventListener("input", function() {
      searchSubmit.hidden = !searchInput.value.trim();
    });
    function closeSearch() {
      if (!searchForm.classList.contains("is-open")) return;
      searchForm.classList.remove("is-open");
      searchToggle.setAttribute("aria-expanded", "false");
      searchInput.value = "";
      searchSubmit.hidden = true;
    }
    document.addEventListener("click", function(event) {
      if (!searchForm.contains(event.target)) closeSearch();
    });
    document.addEventListener("keydown", function(event) {
      if (event.key === "Escape") closeSearch();
    });
    const mobileSearch = window.matchMedia("(max-width: 760px)");
    function placeSearchControl() {
      if (mobileSearch.matches) searchHeaderRight.insertBefore(searchForm, searchMenuToggle);
      else searchNav.insertBefore(searchForm, searchNav.firstChild);
    }
    placeSearchControl();
    if (mobileSearch.addEventListener) mobileSearch.addEventListener("change", placeSearchControl);
    else mobileSearch.addListener(placeSearchControl);
  }

  // Reuse the homepage hero photograph beneath the shared oval header on inner pages.
  // The homepage already has its full hero section, so do not add a duplicate there.
  const isHomepage = location.pathname === "/" || location.pathname === "/index.html";
  const siteHeader = document.querySelector(".site-header");
  if (!isHomepage && siteHeader && !document.getElementById("da-shared-hero-image")) {
    const heroImage = document.createElement("div");
    heroImage.id = "da-shared-hero-image";
    heroImage.setAttribute("role", "img");
    heroImage.setAttribute("aria-label", "Dental Armenia");
    siteHeader.insertAdjacentElement("afterend", heroImage);
    const heroStyle = document.createElement("style");
    heroStyle.id = "da-shared-hero-image-style";
    heroStyle.textContent =
      '#da-shared-hero-image{width:100%;height:270px;background-image:url("/hero.webp");background-position:center;background-size:cover;background-repeat:no-repeat;margin:0;}' +
      '@media(max-width:760px){#da-shared-hero-image{height:190px;background-image:url("/dental-armenia-hero-mobile.webp");background-position:center;background-size:cover;}}';
    document.head.appendChild(heroStyle);
  }
})();