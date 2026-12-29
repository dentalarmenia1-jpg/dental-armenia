(() => {
  "use strict";

  const copy = {
    hy: {
      title: "Որոնում կայքում",
      intro: "Գտեք ցանկացած էջ, վերնագիր կամ բառ Dental Armenia կայքում։",
      placeholder: "Գրեք որոնվող բառը կամ արտահայտությունը…",
      button: "Որոնել",
      loading: "Ստուգվում են կայքի էջերը…",
      indexing: "Բեռնվում է էջերի բովանդակությունը՝ {done}/{total}",
      ready: "Որոնումն ավարտված է։ Գտնվել է {count} համապատասխան էջ։",
      none: "Այս բառով կամ արտահայտությամբ արդյունք չի գտնվել։ Փորձեք այլ բառ։",
      error: "Որոնման տվյալները բեռնել չհաջողվեց։ Խնդրում ենք կրկին փորձել։",
      count: "Համապատասխան էջեր՝ {count}",
      home: "Գլխավոր էջ",
      pages: "էջ"
    },
    ru: {
      title: "Поиск по сайту",
      intro: "Найдите любую страницу, заголовок или слово на сайте Dental Armenia.",
      placeholder: "Введите слово или фразу…",
      button: "Найти",
      loading: "Проверяем страницы сайта…",
      indexing: "Загружается содержимое страниц: {done}/{total}",
      ready: "Поиск завершён. Найдено подходящих страниц: {count}.",
      none: "По этому слову или фразе ничего не найдено. Попробуйте другой запрос.",
      error: "Не удалось загрузить данные поиска. Попробуйте ещё раз.",
      count: "Подходящие страницы: {count}",
      home: "Главная",
      pages: "страниц"
    },
    en: {
      title: "Search the website",
      intro: "Find any page, heading, or word used on the Dental Armenia website.",
      placeholder: "Enter a word or phrase…",
      button: "Search",
      loading: "Checking website pages…",
      indexing: "Loading page content: {done}/{total}",
      ready: "Search complete. Matching pages: {count}.",
      none: "No results found for this word or phrase. Try another query.",
      error: "Could not load search data. Please try again.",
      count: "Matching pages: {count}",
      home: "Home",
      pages: "pages"
    }
  };

  const params = new URLSearchParams(window.location.search);
  const lang = ["hy", "ru", "en"].includes(params.get("lang")) ? params.get("lang") : "hy";
  const t = copy[lang];
  const form = document.getElementById("da-full-search-form");
  const input = document.getElementById("da-full-search-input");
  const status = document.getElementById("da-search-status");
  const results = document.getElementById("da-search-results");
  const homeLabel = document.getElementById("da-search-home-label");
  if (homeLabel) homeLabel.textContent = t.home;
  document.querySelectorAll("[data-search-lang]").forEach(link => {
    const target = link.getAttribute("data-search-lang");
    const next = new URLSearchParams(window.location.search);
    next.set("lang", target);
    link.href = window.location.pathname + "?" + next.toString();
    if (target === lang) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  const title = document.getElementById("da-search-title");
  const intro = document.getElementById("da-search-intro");
  const submit = document.getElementById("da-full-search-submit");
  if (!form || !input || !status || !results) return;

  document.documentElement.lang = lang;
  document.title = t.title + " | Dental Armenia";
  if (title) title.textContent = t.title;
  if (intro) intro.textContent = t.intro;
  input.placeholder = t.placeholder;
  input.setAttribute("aria-label", t.placeholder);
  submit.textContent = t.button;
  input.value = params.get("q") || "";

  let indexPromise;

  function normalize(value) {
    return String(value || "")
      .normalize("NFKC")
      .toLocaleLowerCase()
      .replace(/[’‘']/g, "'")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  }

  function getPageText(doc, baseUrl) {
    const titleText = doc.querySelector("title")?.textContent || "";
    const description = doc.querySelector('meta[name="description"]')?.content || "";
    const headings = Array.from(doc.querySelectorAll("h1,h2,h3,h4,h5,h6"))
      .map(node => node.textContent || "").join(" ");
    const clone = doc.body.cloneNode(true);
    clone.querySelectorAll("script,style,noscript,template,svg,iframe,canvas").forEach(node => node.remove());
    clone.querySelectorAll('[hidden],[aria-hidden="true"]').forEach(node => node.remove());
    const bodyText = clone.textContent || "";
    const altText = Array.from(doc.querySelectorAll("img[alt]")).map(img => img.alt).join(" ");
    const links = Array.from(doc.querySelectorAll("a[href]")).map(anchor => {
      try {
        const link = new URL(anchor.getAttribute("href"), baseUrl);
        if (link.origin !== window.location.origin) return null;
        link.search = "";
        link.hash = "";
        if (link.pathname === "/search.html" || link.pathname === "/sitemap.xml") return null;
        if (/\\.(?!html?$)[a-z0-9]{1,8}$/i.test(link.pathname)) return null;
        return link.href;
      } catch (_) { return null; }
    }).filter(Boolean);
    return {
      text: [titleText, description, headings, bodyText, altText].join(" ").replace(/\\s+/g, " ").trim(),
      links
    };
  }

  async function fetchPage(url) {
    try {
      let response = await fetch(url, { credentials: "same-origin" });
      if (!response.ok) {
        const parsedUrl = new URL(url);
        const path = parsedUrl.pathname;
        const fallbackPath = path.endsWith("/")
          ? path + "index.html"
          : (!/\\.[a-z0-9]{1,8}$/i.test(path) ? path + ".html" : "");
        if (!fallbackPath) return null;
        parsedUrl.pathname = fallbackPath;
        response = await fetch(parsedUrl.href, { credentials: "same-origin" });
        if (!response.ok) return null;
      }
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const extracted = getPageText(doc, response.url || url);
      if (!extracted.text) return null;
      return {
        url: response.url || url,
        title: (doc.querySelector("h1")?.textContent || doc.querySelector("title")?.textContent || url).trim(),
        text: extracted.text,
        links: extracted.links,
        normalized: normalize(extracted.text)
      };
    } catch (_) {
      return null;
    }
  }

  async function buildIndex() {
    const response = await fetch("/sitemap.xml", { cache: "no-cache" });
    if (!response.ok) throw new Error("sitemap unavailable");
    const xml = await response.text();
    const matches = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)];
    const urls = [...new Set(matches.map(match => {
      try {
        const parsed = new URL(match[1].trim(), window.location.origin);
        return parsed.origin === window.location.origin ? parsed.href : null;
      } catch (_) { return null; }
    }).filter(Boolean))];
    if (!urls.length) throw new Error("no sitemap URLs");

    const queue = urls.slice();
    const seen = new Set(queue);
    const pages = [];
    let cursor = 0;
    let done = 0;
    const workers = Array.from({ length: 6 }, async () => {
      while (cursor < queue.length && seen.size <= 400) {
        const url = queue[cursor++];
        const page = await fetchPage(url);
        if (page) {
          pages.push(page);
          for (const linkedUrl of page.links) {
            if (!seen.has(linkedUrl) && seen.size < 400) {
              seen.add(linkedUrl);
              queue.push(linkedUrl);
            }
          }
        }
        done++;
        status.textContent = t.indexing.replace("{done}", String(done)).replace("{total}", String(queue.length));
      }
    });
    await Promise.all(workers);
    return pages;
  }

  function getIndex() {
    if (!indexPromise) indexPromise = buildIndex();
    return indexPromise;
  }

  function makeSnippet(text, terms) {
    const normalized = text.replace(/\s+/g, " ");
    const lower = normalized.toLocaleLowerCase();
    let position = -1;
    for (const term of terms) {
      const found = lower.indexOf(term);
      if (found >= 0 && (position < 0 || found < position)) position = found;
    }
    if (position < 0) position = 0;
    const start = Math.max(0, position - 85);
    const end = Math.min(normalized.length, position + 190);
    return (start > 0 ? "… " : "") + normalized.slice(start, end) + (end < normalized.length ? " …" : "");
  }

  function appendHighlighted(parent, value, terms) {
    const escaped = terms.filter(Boolean).sort((a, b) => b.length - a.length)
      .map(term => term.replace(/[.*+?^{}()|[\]\\]/g, "\\$&"));
    if (!escaped.length) { parent.textContent = value; return; }
    const regex = new RegExp("(" + escaped.join("|") + ")", "giu");
    let last = 0;
    for (const match of value.matchAll(regex)) {
      if (match.index > last) parent.appendChild(document.createTextNode(value.slice(last, match.index)));
      const mark = document.createElement("mark");
      mark.textContent = match[0];
      parent.appendChild(mark);
      last = match.index + match[0].length;
    }
    if (last < value.length) parent.appendChild(document.createTextNode(value.slice(last)));
  }

  async function runSearch(query) {
    const terms = normalize(query).split(" ").filter(Boolean);
    results.textContent = "";
    if (!terms.length) {
      status.textContent = t.intro;
      return;
    }
    status.textContent = t.loading;
    try {
      const pages = await getIndex();
      const found = pages.map(page => {
        const positions = terms.map(term => page.normalized.indexOf(term));
        if (positions.some(position => position < 0)) return null;
        const score = positions.reduce((sum, position) => sum + (position < 100 ? 5 : 1), 0) +
          terms.reduce((sum, term) => sum + (normalize(page.title).includes(term) ? 10 : 0), 0);
        return { ...page, score };
      }).filter(Boolean).sort((a, b) => b.score - a.score);

      status.textContent = found.length
        ? t.ready.replace("{count}", String(found.length))
        : t.none;

      found.slice(0, 100).forEach(page => {
        const article = document.createElement("article");
        article.className = "da-search-result";
        const link = document.createElement("a");
        link.href = page.url;
        appendHighlighted(link, page.title, terms);
        const snippet = document.createElement("p");
        appendHighlighted(snippet, makeSnippet(page.text, terms), terms);
        const path = document.createElement("small");
        path.textContent = new URL(page.url).pathname;
        article.append(link, snippet, path);
        results.appendChild(article);
      });
    } catch (error) {
      console.error("Dental Armenia search error:", error);
      status.textContent = t.error;
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const query = input.value.trim();
    const next = new URL(window.location.href);
    next.searchParams.set("q", query);
    next.searchParams.set("lang", lang);
    history.replaceState({}, "", next.pathname + next.search);
    runSearch(query);
  });

  if (input.value.trim()) runSearch(input.value.trim());
})();