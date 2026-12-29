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
  function openRequestInPlace(targetUrl) {
    let requestUrl;
    try { requestUrl = new URL(targetUrl, window.location.href); } catch (error) { return false; }
    if (requestUrl.origin !== window.location.origin) return false;

    const isDoctor = requestUrl.searchParams.get("openDoctor") === "1";
    const modalId = isDoctor ? "doctorModal" : "patientModal";
    requestUrl.searchParams.delete("return");

    const overlay = document.createElement("div");
    overlay.id = "da-request-overlay";
    overlay.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:rgba(15,35,30,.72);";
    const frame = document.createElement("iframe");
    frame.src = requestUrl.href;
    frame.title = isDoctor ? "Dentist registration form" : "Patient request form";
    frame.setAttribute("aria-label", frame.title);
    frame.style.cssText = "display:block;width:100%;height:100%;border:0;background:transparent;";
    overlay.appendChild(frame);
    document.body.appendChild(overlay);

    let observer = null;
    frame.addEventListener("load", function() {
      try {
        const doc = frame.contentDocument;
        const modal = doc && doc.getElementById(modalId);
        if (!modal) { overlay.remove(); return; }

        const style = doc.createElement("style");
        style.textContent = "html,body{margin:0!important;padding:0!important;background:transparent!important;overflow:hidden!important}body>*:not(.modal){display:none!important}.modal:not(.open){display:none!important}.modal.open{position:fixed!important;inset:0!important;z-index:2147483601!important;display:flex!important;align-items:center!important;justify-content:center!important;background:rgba(15,35,30,.72)!important;padding:16px!important;overflow:auto!important}.modal.open>.modal-content{width:min(560px,100%)!important;max-height:calc(100dvh - 32px)!important;overflow:auto!important;margin:auto!important}";
        doc.head.appendChild(style);

        const closeOverlay = function() {
          if (!modal.classList.contains("open") || modal.getAttribute("aria-hidden") === "true") {
            if (observer) observer.disconnect();
            overlay.remove();
          }
        };
        observer = new MutationObserver(closeOverlay);
        observer.observe(modal, { attributes:true, attributeFilter:["class","aria-hidden"] });
        closeOverlay();
      } catch (error) {
        if (observer) observer.disconnect();
        overlay.remove();
        console.error("Could not display the request form.", error);
      }
    }, { once:true });
    return true;
  }

  if (!isHome) {
    document.addEventListener("click", function(event) {
      const link = event.target.closest('a[href*="openRequest=1"],a[href*="openDoctor=1"]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (openRequestInPlace(link.href)) event.preventDefault();
    });
  }

  function languageUrl(target) {
    let path = location.pathname;
    if (path === "/" || path === "/index.html") return "/?lang=" + target;
    if (path === "/registration-details.html") {
      const type = params.get("type") === "doctor" ? "doctor" : "patient";
      return "/registration-details.html?type=" + type + "&lang=" + target;
    }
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
    '</div>';
  const css = [
    '#da-utility-bar{position:fixed;inset:0 0 auto;z-index:10000;height:50px;background:#1b5c53;color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.12);font:600 13px/1.2 Arial,"Noto Sans Armenian",sans-serif}',
    '#da-utility-bar *{box-sizing:border-box}',
    '#da-utility-bar .da-bar-inner{width:min(1160px,calc(100% - 40px));height:50px;margin:0 auto;display:flex;align-items:center;justify-content:flex-start}',
    '#da-utility-bar a{color:inherit;text-decoration:none}',
    '#da-utility-bar .da-request{display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:0 14px;border-radius:8px;background:#fff;color:#1b5c53;font-weight:800}',
    '#da-utility-bar .da-request-short{display:none}',
    'body{padding-top:50px!important}',
    '.site-header,body>header:not(#da-utility-bar){position:sticky!important;top:50px!important;left:auto!important;right:auto!important;width:100%!important;z-index:100!important;padding:8px 0 38px!important;background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
    '.site-header .header-inner,body>header:not(#da-utility-bar) .header-inner,body>header:not(#da-utility-bar) .bar{width:min(1160px,calc(100% - 40px));min-height:102px;margin:0 auto;padding:8px 24px;display:flex;align-items:center;justify-content:space-between;gap:20px;border:1px solid rgba(23,61,45,.22);border-radius:999px;background:#fff!important;box-shadow:0 3px 12px rgba(23,61,45,.08)!important}',
    '.site-header .brand-name,.site-header .main-nav a,.site-header .menu-toggle,body>header:not(#da-utility-bar) .brand,body>header:not(#da-utility-bar) nav a{color:#173d2d!important}',
    '.site-header .brand-subtitle{color:#526b5d!important}',
    '.site-header .language-switcher,header .language-switcher,.site-header .lang,body>header .lang{display:none!important}',
    '.site-header .main-nav a:hover,body>header:not(#da-utility-bar) nav a:hover{color:#8a6b3f!important}',\n    'body>header:not(#da-utility-bar) .menu{display:flex;align-items:center;justify-content:flex-end;gap:clamp(8px,1.2vw,18px);flex-wrap:wrap}',\n    'body>header:not(#da-utility-bar) .menu a,body>header:not(#da-utility-bar) .main-nav a{font-size:13px;font-weight:700;white-space:nowrap}',
    '.site-header .brand-logo{width:72px!important;height:72px!important;flex:0 0 72px!important;object-fit:contain!important}',
    '.site-header .menu-toggle{background:rgba(23,61,45,.06)!important;border-color:rgba(23,61,45,.22)!important}',
    '#da-mobile-social-rail{display:none!important}',
    '@media(max-width:760px){#da-utility-bar{height:48px}#da-utility-bar .da-bar-inner{width:calc(100% - 28px);height:48px}.site-header,body>header:not(#da-utility-bar){top:48px!important;padding:7px 0 26px!important}.site-header .header-inner,body>header:not(#da-utility-bar) .header-inner,body>header:not(#da-utility-bar) .bar{width:calc(100% - 28px);min-height:76px;padding:8px 12px;border-radius:24px}.site-header .brand-logo{width:60px!important;height:60px!important;flex-basis:60px!important}}',
    '@media(max-width:390px){#da-utility-bar .da-request{min-height:30px;padding:0 10px;font-size:12px}}'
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

  // Shared homepage footer section, contact actions and online assistant on every inner page.
  if (!isHome) {
    const footerCopy = {
      hy: {
        greeting:"Հարգելի այցելու,", notice:"Կայքում ցանկացած խնդիր հայտնաբերելիս խնդրում ենք տեղեկացնել․ մեր մասնագետները կգտնեն պատճառը և կվերացնեն խնդիրը։",
        main:"Հիմնական բաժիններ", about:"Մեր մասին", doctors:"Մեր բժիշկները", register:"Ինչպես գրանցվել", achievements:"Մեր ձեռքբերումները", facts:"Էական փաստեր", hygiene:"Հիգիենա", ethics:"Էթիկայի կանոններ", team:"Մեր աշխատակազմը", assistant:"Օգնական", top:"Հատուկ առաջարկներ",
        other:"Այլ տեղեկատվություն", tourism:"Ատամնաբուժական տուրիզմ", news:"Նորություններ", cooperation:"Համագործակցության առաջարկ", legal:"Իրավական տեղեկատվություն", rights:"Պացիենտների իրավունքները", claim:"Կարծիքի/բողոքի օնլայն հայտ", useful:"Օգտակար հղումներ", finance:"Ֆինանսական անվտանգության խորհուրդներ",
        work:"Աշխատանք", why:"Ինչու մեզ հետ", vacancies:"Աշխատատեղեր", mothers:"Մայրերի համար", education:"Կրթություն", data:"Տվյալներ", call:"📞 Զանգել", whatsapp:"💬 WhatsApp", telegram:"✈️ Telegram"
      },
      ru: {
        greeting:"Уважаемый пользователь,", notice:"Если вы обнаружите какие-либо проблемы на сайте, пожалуйста, сообщите нам. Наши специалисты выяснят причину и устранят проблему.",
        main:"Основные разделы", about:"О нас", doctors:"Наши врачи", register:"Как зарегистрироваться", achievements:"Наши достижения", facts:"Важные факты", hygiene:"Гигиена", ethics:"Правила этики", team:"Наша команда", assistant:"Помощник", top:"Специальные предложения",
        other:"Другая информация", tourism:"Стоматологический туризм", news:"Новости", cooperation:"Предложение о сотрудничестве", legal:"Правовая информация", rights:"Права пациентов", claim:"Онлайн-заявка для отзыва/жалобы", useful:"Полезные ссылки", finance:"Советы по финансовой безопасности",
        work:"Работа", why:"Почему с нами", vacancies:"Вакансии", mothers:"Для матерей", education:"Образование", data:"Данные", call:"📞 Позвонить", whatsapp:"💬 WhatsApp", telegram:"✈️ Telegram"
      },
      en: {
        greeting:"Dear user,", notice:"If you notice any issues on the website, please let us know. Our specialists will identify the cause and resolve the problem.",
        main:"Main sections", about:"About us", doctors:"Our doctors", register:"How to register", achievements:"Our achievements", facts:"Key facts", hygiene:"Hygiene", ethics:"Code of ethics", team:"Our team", assistant:"Assistant", top:"Special offers",
        other:"Other information", tourism:"Dental tourism", news:"News", cooperation:"Cooperation proposal", legal:"Legal information", rights:"Patient rights", claim:"Online feedback/complaint form", useful:"Useful links", finance:"Financial security tips",
        work:"Work", why:"Why work with us", vacancies:"Job vacancies", mothers:"For mothers", education:"Education", data:"Data", call:"📞 Call us", whatsapp:"💬 WhatsApp", telegram:"✈️ Telegram"
      }
    }[lang];
    if (!document.getElementById("da-shared-language-notice") && !document.querySelector(".language-notice")) {
      const notice = document.createElement("section");
      notice.id = "da-shared-language-notice";
      notice.className = "language-notice";
      const list = (items) => items.map(x => "<li>" + x + "</li>").join("");
      notice.innerHTML =
        '<span class="da-notice-greeting">' + footerCopy.greeting + '</span>' +
        '<span class="da-notice-intro">' + footerCopy.notice + '</span>' +
        '<div class="notice-sections">' +
          '<div class="notice-main-column"><div>' + footerCopy.main + '</div><ul class="notice-main-links">' + list([footerCopy.about,footerCopy.doctors,footerCopy.register,footerCopy.achievements,footerCopy.facts,footerCopy.hygiene,footerCopy.ethics,footerCopy.team,footerCopy.assistant,footerCopy.top]) + '</ul></div>' +
          '<div class="notice-other-column"><div>' + footerCopy.other + '</div><ul class="notice-main-links notice-other-links">' + list([footerCopy.tourism,footerCopy.news,footerCopy.cooperation,footerCopy.legal,footerCopy.rights,footerCopy.claim,footerCopy.useful,footerCopy.finance]) + '</ul></div>' +
          '<div class="notice-work-column"><div>' + footerCopy.work + '</div><ul class="notice-main-links notice-work-links">' + list([footerCopy.why,footerCopy.vacancies,footerCopy.mothers,footerCopy.education]) + '</ul></div>' +
          '<div class="notice-data-column"><div>' + footerCopy.data + '</div><ul class="notice-main-links notice-data-links">' +
            '<li><a href="tel:+37455466266">+374 55 466266</a></li><li><a href="tel:+37433499550">+374 33 499550</a></li><li><a href="mailto:dentalarmenia1@gmail.com">dentalarmenia1@gmail.com</a></li>' +
            '<li><a href="https://www.facebook.com/dentalarmenia24" target="_blank" rel="noopener noreferrer">Facebook</a></li><li><a href="https://www.instagram.com/dentalarmenia" target="_blank" rel="noopener noreferrer">Instagram</a></li><li><a href="https://t.me/dentalarmenia1" target="_blank" rel="noopener noreferrer">Telegram</a></li><li><a href="https://wa.me/37455466266" target="_blank" rel="noopener noreferrer">WhatsApp</a></li>' +
          '</ul></div>' +
        '</div>';
      const noticeStyle = document.createElement("style");
      noticeStyle.id = "da-shared-footer-style";
      noticeStyle.textContent =
        '#da-shared-language-notice{display:block;box-sizing:border-box;margin:0;padding:30px 24px;background:#1b5c53;color:#fff;text-align:center;font-size:16px;line-height:1.75;font-weight:600}' +
        '#da-shared-language-notice .da-notice-greeting{display:block;margin-bottom:6px}' +
        '#da-shared-language-notice .notice-sections{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));column-gap:0;row-gap:24px;max-width:1160px;margin:24px auto 0;border-top:1px solid rgba(255,255,255,.35);padding-top:18px}' +
        '#da-shared-language-notice .notice-sections>div{box-sizing:border-box;padding:8px 14px;font-weight:700;text-align:center}' +
        '#da-shared-language-notice .notice-sections>div+div{border-left:1px solid rgba(255,255,255,.35)}' +
        '#da-shared-language-notice .notice-sections>div:nth-child(3),#da-shared-language-notice .notice-sections>div:nth-child(4){border-left:0}' +
        '#da-shared-language-notice .notice-sections>div:nth-child(4){position:relative}' +
        '#da-shared-language-notice .notice-sections>div:nth-child(4)::before{content:"";position:absolute;top:0;bottom:0;left:23.33mm;border-left:1px solid rgba(255,255,255,.35);pointer-events:none}' +
        '#da-shared-language-notice .notice-sections::after{content:"";position:absolute;top:18px;bottom:0;left:50%;border-left:1px solid rgba(255,255,255,.35);pointer-events:none}' +
        '#da-shared-language-notice .notice-main-links{display:grid;gap:7px;margin:12px 0 0;padding:0;list-style:none;font-size:14px;font-weight:500;line-height:1.5;text-align:left}' +
        '#da-shared-language-notice .notice-main-links li{margin:0;text-align:left}' +
        '#da-shared-language-notice .notice-main-links a{color:inherit;text-decoration:none;overflow-wrap:anywhere}' +
        '#da-shared-language-notice .notice-main-links a:hover{text-decoration:underline}' +
        '@media(min-width:641px){#da-shared-language-notice .notice-sections>div:nth-child(1){transform:translateX(-35mm)}#da-shared-language-notice .notice-sections>div:nth-child(2){transform:translateX(-23.33mm)}#da-shared-language-notice .notice-sections>div:nth-child(3){transform:translateX(-11.67mm)}#da-shared-language-notice .notice-other-column>div:first-child{transform:translateX(11.67mm)}#da-shared-language-notice .notice-other-links{transform:translateX(4.33mm)}#da-shared-language-notice .notice-work-column>div:first-child,#da-shared-language-notice .notice-data-column>div:first-child{transform:translateX(23.33mm)}#da-shared-language-notice .notice-work-links{transform:translateX(14.67mm)}#da-shared-language-notice .notice-data-links{transform:translateX(26.33mm)}}' +
        '@media(max-width:640px){#da-shared-language-notice .notice-sections{grid-template-columns:repeat(2,minmax(0,1fr))}#da-shared-language-notice .notice-sections::after{display:none}#da-shared-language-notice .notice-sections>div:nth-child(3){border-left:0}#da-shared-language-notice .notice-sections>div:nth-child(n+3){border-top:1px solid rgba(255,255,255,.35)}}';
      document.head.appendChild(noticeStyle);
      const footer = document.querySelector("footer");
      if (footer) footer.parentNode.insertBefore(notice, footer);
      else document.body.appendChild(notice);
    }

    if (!document.querySelector(".sticky-contact")) {
      const contacts = document.createElement("div");
      contacts.className = "sticky-contact";
      contacts.innerHTML =
        '<a class="sticky-call" href="tel:+37455466266">' + footerCopy.call + '</a>' +
        '<a class="sticky-whatsapp" href="https://wa.me/37455466266" target="_blank" rel="noopener noreferrer">' + footerCopy.whatsapp + '</a>' +
        '<a class="sticky-telegram" href="https://t.me/dentalarmenia1" target="_blank" rel="noopener noreferrer">' + footerCopy.telegram + '</a>';
      const contactStyle = document.createElement("style");
      contactStyle.id = "da-shared-contact-style";
      contactStyle.textContent =
        '.sticky-contact{position:fixed;right:16px;bottom:88px;z-index:90;display:flex;flex-direction:column;gap:10px;transition:transform .24s ease,opacity .24s ease;will-change:transform,opacity}' +
        '.sticky-contact a{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:12px 18px;border-radius:999px;color:#fff;font-size:14px;font-weight:700;text-decoration:none;box-shadow:0 8px 22px rgba(0,0,0,.22);transition:transform .2s ease}' +
        '.sticky-contact a:hover{transform:translateY(-2px)}.sticky-call{background:#27796e}.sticky-whatsapp{background:#087a36}.sticky-telegram{background:#0866a6}' +
        'body.modal-open .sticky-contact,body.chat-open .sticky-contact{display:none}.sticky-contact.is-scroll-hidden{transform:translateY(calc(100% + 24px));opacity:0;pointer-events:none}' +
        '@media(max-width:760px){.sticky-contact{left:12px;right:12px;bottom:78px;flex-direction:row;gap:8px}.sticky-contact a{flex:1;min-height:46px;padding:10px 6px;font-size:12px}}';
      document.head.appendChild(contactStyle);
      document.body.appendChild(contacts);
    }

    if (!document.querySelector(".dac-root")) {
      if (!document.querySelector('link[href*="chat-widget.css"]')) {
        const chatCss = document.createElement("link");
        chatCss.rel = "stylesheet";
        chatCss.href = "/chat-widget.css";
        document.head.appendChild(chatCss);
      }
      const loadChatWidget = function() {
        if (document.querySelector('script[src*="chat-widget.js"]')) return;
        const widgetScript = document.createElement("script");
        widgetScript.src = "/chat-widget.js?v=20261227-fixed-launcher-v2";
        widgetScript.async = false;
        document.body.appendChild(widgetScript);
      };
      if (window.DA_CHAT_CONFIG) loadChatWidget();
      else if (!document.querySelector('script[src*="chat-config.js"]')) {
        const configScript = document.createElement("script");
        configScript.src = "/chat-config.js";
        configScript.async = false;
        configScript.onload = loadChatWidget;
        document.body.appendChild(configScript);
      } else {
        const existingConfig = document.querySelector('script[src*="chat-config.js"]');
        existingConfig.addEventListener("load", loadChatWidget, { once: true });
      }
    }
  }

  // Apply scroll-direction behavior to the contact buttons on every page,
  // including the homepage where the buttons are already present in the HTML.
  const sharedContactButtons = document.querySelector(".sticky-contact");
  if (sharedContactButtons && !sharedContactButtons.dataset.scrollDirectionReady) {
    sharedContactButtons.dataset.scrollDirectionReady = "true";
    const contactScrollStyle = document.createElement("style");
    contactScrollStyle.id = "da-contact-scroll-direction-style";
    contactScrollStyle.textContent =
      ".sticky-contact{transition:transform .24s ease,opacity .24s ease!important;will-change:transform,opacity}" +
      ".sticky-contact.is-scroll-hidden{transform:translateY(calc(100% + 36px))!important;opacity:0!important;pointer-events:none!important}";
    document.head.appendChild(contactScrollStyle);

    let previousContactScrollY = window.scrollY || window.pageYOffset || 0;
    let contactScrollFramePending = false;
    const updateContactButtonsByScroll = function() {
      const currentContactScrollY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
      const directionDelta = currentContactScrollY - previousContactScrollY;
      if (currentContactScrollY <= 40 || directionDelta < -3) {
        sharedContactButtons.classList.remove("is-scroll-hidden");
      } else if (directionDelta > 3) {
        sharedContactButtons.classList.add("is-scroll-hidden");
      }
      previousContactScrollY = currentContactScrollY;
      contactScrollFramePending = false;
    };
    window.addEventListener("scroll", function() {
      if (contactScrollFramePending) return;
      contactScrollFramePending = true;
      window.requestAnimationFrame(updateContactButtonsByScroll);
    }, { passive: true });
  }
})()  const css = [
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
    '.site-header .header-inner{background:#FFFFFF!important;border:1px solid rgba(23,61,45,.22)!important;border-radius:999px!important;box-shadow:0 3px 12px rgba(23,61,45,.08)!important}',
    '@media(max-width:760px){.site-header .header-inner{background:#FFFFFF!important;border:1px solid rgba(23,61,45,.22)!important;border-radius:999px!important;box-shadow:0 3px 12px rgba(23,61,45,.08)!important}}',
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
    '@media(max-width:760px){#da-utility-bar .da-social{display:none!important}html body #da-mobile-social-rail{display:flex!important;visibility:visible!important;opacity:1!important;position:fixed!important;right:0!important;top:50%!important;transform:translateY(-50%)!important;z-index:2147483000!important;width:max-content!important;height:auto!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;background:transparent!important;background-color:transparent!important;background-image:none!important;box-shadow:none!important;outline:0!important;pointer-events:auto!important}html body #da-mobile-social-rail>.da-social{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:6px!important;width:auto!important;height:auto!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;background:transparent!important;background-color:transparent!important;background-image:none!important;box-shadow:none!important;outline:0!important}html body #da-mobile-social-rail .da-social a{display:grid!important;place-items:center!important;width:32px!important;height:32px!important;min-width:32px!important;min-height:32px!important;padding:0!important;margin:0!important;border:0!important;border-radius:50%!important;color:#fff!important;background:#dcefe9!important;background-color:#dcefe9!important;color:#1b5c53!important;box-shadow:none!important;touch-action:manipulation;-webkit-tap-highlight-color:transparent}html body #da-mobile-social-rail .da-social a:active{background:#c3dcd6!important;background-color:#c3dcd6!important}html body #da-mobile-social-rail .da-social svg{width:17px!important;height:17px!important}}',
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

  // Shared homepage footer section, contact actions and online assistant on every inner page.
  if (!isHome) {
    const footerCopy = {
      hy: {
        greeting:"Հարգելի այցելու,", notice:"Կայքում ցանկացած խնդիր հայտնաբերելիս խնդրում ենք տեղեկացնել․ մեր մասնագետները կգտնեն պատճառը և կվերացնեն խնդիրը։",
        main:"Հիմնական բաժիններ", about:"Մեր մասին", doctors:"Մեր բժիշկները", register:"Ինչպես գրանցվել", achievements:"Մեր ձեռքբերումները", facts:"Էական փաստեր", hygiene:"Հիգիենա", ethics:"Էթիկայի կանոններ", team:"Մեր աշխատակազմը", assistant:"Օգնական", top:"Հատուկ առաջարկներ",
        other:"Այլ տեղեկատվություն", tourism:"Ատամնաբուժական տուրիզմ", news:"Նորություններ", cooperation:"Համագործակցության առաջարկ", legal:"Իրավական տեղեկատվություն", rights:"Պացիենտների իրավունքները", claim:"Կարծիքի/բողոքի օնլայն հայտ", useful:"Օգտակար հղումներ", finance:"Ֆինանսական անվտանգության խորհուրդներ",
        work:"Աշխատանք", why:"Ինչու մեզ հետ", vacancies:"Աշխատատեղեր", mothers:"Մայրերի համար", education:"Կրթություն", data:"Տվյալներ", call:"📞 Զանգել", whatsapp:"💬 WhatsApp", telegram:"✈️ Telegram"
      },
      ru: {
        greeting:"Уважаемый пользователь,", notice:"Если вы обнаружите какие-либо проблемы на сайте, пожалуйста, сообщите нам. Наши специалисты выяснят причину и устранят проблему.",
        main:"Основные разделы", about:"О нас", doctors:"Наши врачи", register:"Как зарегистрироваться", achievements:"Наши достижения", facts:"Важные факты", hygiene:"Гигиена", ethics:"Правила этики", team:"Наша команда", assistant:"Помощник", top:"Специальные предложения",
        other:"Другая информация", tourism:"Стоматологический туризм", news:"Новости", cooperation:"Предложение о сотрудничестве", legal:"Правовая информация", rights:"Права пациентов", claim:"Онлайн-заявка для отзыва/жалобы", useful:"Полезные ссылки", finance:"Советы по финансовой безопасности",
        work:"Работа", why:"Почему с нами", vacancies:"Вакансии", mothers:"Для матерей", education:"Образование", data:"Данные", call:"📞 Позвонить", whatsapp:"💬 WhatsApp", telegram:"✈️ Telegram"
      },
      en: {
        greeting:"Dear user,", notice:"If you notice any issues on the website, please let us know. Our specialists will identify the cause and resolve the problem.",
        main:"Main sections", about:"About us", doctors:"Our doctors", register:"How to register", achievements:"Our achievements", facts:"Key facts", hygiene:"Hygiene", ethics:"Code of ethics", team:"Our team", assistant:"Assistant", top:"Special offers",
        other:"Other information", tourism:"Dental tourism", news:"News", cooperation:"Cooperation proposal", legal:"Legal information", rights:"Patient rights", claim:"Online feedback/complaint form", useful:"Useful links", finance:"Financial security tips",
        work:"Work", why:"Why work with us", vacancies:"Job vacancies", mothers:"For mothers", education:"Education", data:"Data", call:"📞 Call us", whatsapp:"💬 WhatsApp", telegram:"✈️ Telegram"
      }
    }[lang];
    if (!document.getElementById("da-shared-language-notice") && !document.querySelector(".language-notice")) {
      const notice = document.createElement("section");
      notice.id = "da-shared-language-notice";
      notice.className = "language-notice";
      const list = (items) => items.map(x => "<li>" + x + "</li>").join("");
      notice.innerHTML =
        '<span class="da-notice-greeting">' + footerCopy.greeting + '</span>' +
        '<span class="da-notice-intro">' + footerCopy.notice + '</span>' +
        '<div class="notice-sections">' +
          '<div class="notice-main-column"><div>' + footerCopy.main + '</div><ul class="notice-main-links">' + list([footerCopy.about,footerCopy.doctors,footerCopy.register,footerCopy.achievements,footerCopy.facts,footerCopy.hygiene,footerCopy.ethics,footerCopy.team,footerCopy.assistant,footerCopy.top]) + '</ul></div>' +
          '<div class="notice-other-column"><div>' + footerCopy.other + '</div><ul class="notice-main-links notice-other-links">' + list([footerCopy.tourism,footerCopy.news,footerCopy.cooperation,footerCopy.legal,footerCopy.rights,footerCopy.claim,footerCopy.useful,footerCopy.finance]) + '</ul></div>' +
          '<div class="notice-work-column"><div>' + footerCopy.work + '</div><ul class="notice-main-links notice-work-links">' + list([footerCopy.why,footerCopy.vacancies,footerCopy.mothers,footerCopy.education]) + '</ul></div>' +
          '<div class="notice-data-column"><div>' + footerCopy.data + '</div><ul class="notice-main-links notice-data-links">' +
            '<li><a href="tel:+37455466266">+374 55 466266</a></li><li><a href="tel:+37433499550">+374 33 499550</a></li><li><a href="mailto:dentalarmenia1@gmail.com">dentalarmenia1@gmail.com</a></li>' +
            '<li><a href="https://www.facebook.com/dentalarmenia24" target="_blank" rel="noopener noreferrer">Facebook</a></li><li><a href="https://www.instagram.com/dentalarmenia" target="_blank" rel="noopener noreferrer">Instagram</a></li><li><a href="https://t.me/dentalarmenia1" target="_blank" rel="noopener noreferrer">Telegram</a></li><li><a href="https://wa.me/37455466266" target="_blank" rel="noopener noreferrer">WhatsApp</a></li>' +
          '</ul></div>' +
        '</div>';
      const noticeStyle = document.createElement("style");
      noticeStyle.id = "da-shared-footer-style";
      noticeStyle.textContent =
        '#da-shared-language-notice{display:block;box-sizing:border-box;margin:0;padding:30px 24px;background:#1b5c53;color:#fff;text-align:center;font-size:16px;line-height:1.75;font-weight:600}' +
        '#da-shared-language-notice .da-notice-greeting{display:block;margin-bottom:6px}' +
        '#da-shared-language-notice .notice-sections{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));column-gap:0;row-gap:24px;max-width:1160px;margin:24px auto 0;border-top:1px solid rgba(255,255,255,.35);padding-top:18px}' +
        '#da-shared-language-notice .notice-sections>div{box-sizing:border-box;padding:8px 14px;font-weight:700;text-align:center}' +
        '#da-shared-language-notice .notice-sections>div+div{border-left:1px solid rgba(255,255,255,.35)}' +
        '#da-shared-language-notice .notice-sections>div:nth-child(3),#da-shared-language-notice .notice-sections>div:nth-child(4){border-left:0}' +
        '#da-shared-language-notice .notice-sections>div:nth-child(4){position:relative}' +
        '#da-shared-language-notice .notice-sections>div:nth-child(4)::before{content:"";position:absolute;top:0;bottom:0;left:23.33mm;border-left:1px solid rgba(255,255,255,.35);pointer-events:none}' +
        '#da-shared-language-notice .notice-sections::after{content:"";position:absolute;top:18px;bottom:0;left:50%;border-left:1px solid rgba(255,255,255,.35);pointer-events:none}' +
        '#da-shared-language-notice .notice-main-links{display:grid;gap:7px;margin:12px 0 0;padding:0;list-style:none;font-size:14px;font-weight:500;line-height:1.5;text-align:left}' +
        '#da-shared-language-notice .notice-main-links li{margin:0;text-align:left}' +
        '#da-shared-language-notice .notice-main-links a{color:inherit;text-decoration:none;overflow-wrap:anywhere}' +
        '#da-shared-language-notice .notice-main-links a:hover{text-decoration:underline}' +
        '@media(min-width:641px){#da-shared-language-notice .notice-sections>div:nth-child(1){transform:translateX(-35mm)}#da-shared-language-notice .notice-sections>div:nth-child(2){transform:translateX(-23.33mm)}#da-shared-language-notice .notice-sections>div:nth-child(3){transform:translateX(-11.67mm)}#da-shared-language-notice .notice-other-column>div:first-child{transform:translateX(11.67mm)}#da-shared-language-notice .notice-other-links{transform:translateX(4.33mm)}#da-shared-language-notice .notice-work-column>div:first-child,#da-shared-language-notice .notice-data-column>div:first-child{transform:translateX(23.33mm)}#da-shared-language-notice .notice-work-links{transform:translateX(14.67mm)}#da-shared-language-notice .notice-data-links{transform:translateX(26.33mm)}}' +
        '@media(max-width:640px){#da-shared-language-notice .notice-sections{grid-template-columns:repeat(2,minmax(0,1fr))}#da-shared-language-notice .notice-sections::after{display:none}#da-shared-language-notice .notice-sections>div:nth-child(3){border-left:0}#da-shared-language-notice .notice-sections>div:nth-child(n+3){border-top:1px solid rgba(255,255,255,.35)}}';
      document.head.appendChild(noticeStyle);
      const footer = document.querySelector("footer");
      if (footer) footer.parentNode.insertBefore(notice, footer);
      else document.body.appendChild(notice);
    }

    if (!document.querySelector(".sticky-contact")) {
      const contacts = document.createElement("div");
      contacts.className = "sticky-contact";
      contacts.innerHTML =
        '<a class="sticky-call" href="tel:+37455466266">' + footerCopy.call + '</a>' +
        '<a class="sticky-whatsapp" href="https://wa.me/37455466266" target="_blank" rel="noopener noreferrer">' + footerCopy.whatsapp + '</a>' +
        '<a class="sticky-telegram" href="https://t.me/dentalarmenia1" target="_blank" rel="noopener noreferrer">' + footerCopy.telegram + '</a>';
      const contactStyle = document.createElement("style");
      contactStyle.id = "da-shared-contact-style";
      contactStyle.textContent =
        '.sticky-contact{position:fixed;right:16px;bottom:88px;z-index:90;display:flex;flex-direction:column;gap:10px;transition:transform .24s ease,opacity .24s ease;will-change:transform,opacity}' +
        '.sticky-contact a{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:12px 18px;border-radius:999px;color:#fff;font-size:14px;font-weight:700;text-decoration:none;box-shadow:0 8px 22px rgba(0,0,0,.22);transition:transform .2s ease}' +
        '.sticky-contact a:hover{transform:translateY(-2px)}.sticky-call{background:#27796e}.sticky-whatsapp{background:#087a36}.sticky-telegram{background:#0866a6}' +
        'body.modal-open .sticky-contact,body.chat-open .sticky-contact{display:none}.sticky-contact.is-scroll-hidden{transform:translateY(calc(100% + 24px));opacity:0;pointer-events:none}' +
        '@media(max-width:760px){.sticky-contact{left:12px;right:12px;bottom:78px;flex-direction:row;gap:8px}.sticky-contact a{flex:1;min-height:46px;padding:10px 6px;font-size:12px}}';
      document.head.appendChild(contactStyle);
      document.body.appendChild(contacts);
    }

    if (!document.querySelector(".dac-root")) {
      if (!document.querySelector('link[href*="chat-widget.css"]')) {
        const chatCss = document.createElement("link");
        chatCss.rel = "stylesheet";
        chatCss.href = "/chat-widget.css";
        document.head.appendChild(chatCss);
      }
      const loadChatWidget = function() {
        if (document.querySelector('script[src*="chat-widget.js"]')) return;
        const widgetScript = document.createElement("script");
        widgetScript.src = "/chat-widget.js?v=20261227-fixed-launcher-v2";
        widgetScript.async = false;
        document.body.appendChild(widgetScript);
      };
      if (window.DA_CHAT_CONFIG) loadChatWidget();
      else if (!document.querySelector('script[src*="chat-config.js"]')) {
        const configScript = document.createElement("script");
        configScript.src = "/chat-config.js";
        configScript.async = false;
        configScript.onload = loadChatWidget;
        document.body.appendChild(configScript);
      } else {
        const existingConfig = document.querySelector('script[src*="chat-config.js"]');
        existingConfig.addEventListener("load", loadChatWidget, { once: true });
      }
    }
  }

  // Apply scroll-direction behavior to the contact buttons on every page,
  // including the homepage where the buttons are already present in the HTML.
  const sharedContactButtons = document.querySelector(".sticky-contact");
  if (sharedContactButtons && !sharedContactButtons.dataset.scrollDirectionReady) {
    sharedContactButtons.dataset.scrollDirectionReady = "true";
    const contactScrollStyle = document.createElement("style");
    contactScrollStyle.id = "da-contact-scroll-direction-style";
    contactScrollStyle.textContent =
      ".sticky-contact{transition:transform .24s ease,opacity .24s ease!important;will-change:transform,opacity}" +
      ".sticky-contact.is-scroll-hidden{transform:translateY(calc(100% + 36px))!important;opacity:0!important;pointer-events:none!important}";
    document.head.appendChild(contactScrollStyle);

    let previousContactScrollY = window.scrollY || window.pageYOffset || 0;
    let contactScrollFramePending = false;
    const updateContactButtonsByScroll = function() {
      const currentContactScrollY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
      const directionDelta = currentContactScrollY - previousContactScrollY;
      if (currentContactScrollY <= 40 || directionDelta < -3) {
        sharedContactButtons.classList.remove("is-scroll-hidden");
      } else if (directionDelta > 3) {
        sharedContactButtons.classList.add("is-scroll-hidden");
      }
      previousContactScrollY = currentContactScrollY;
      contactScrollFramePending = false;
    };
    window.addEventListener("scroll", function() {
      if (contactScrollFramePending) return;
      contactScrollFramePending = true;
      window.requestAnimationFrame(updateContactButtonsByScroll);
    }, { passive: true });
  }
})();