
(function () {
  const FEEDBACK_URL = "mailto:feedback@project27to29.org";

  window.contextualFeedback = (label, includeLink = "") => {
    const note = document.createElement("p");
    note.className = "contextual-feedback";
    const link = document.createElement("a");
    link.href = FEEDBACK_URL;
    link.textContent = label + ".";
    note.append(link, document.createTextNode(" Corrections, evidence, and suggested changes are welcome." + (includeLink ? " " + includeLink : "")));
    return note;
  };

  const HOW_PAGES = [
    { slug: "philosophy", label: "Political Philosophy" },
    { slug: "congress", label: "Why Congress Needs to Lead" },
    { slug: "amendments", label: "Five Constitutional Amendments" },
    { slug: "filibuster", label: "The Filibuster" },
    { slug: "courts", label: "Writing for Today’s Court" },
    { slug: "game-theory", label: "Game Theory" },
    { slug: "built-to-survive", label: "Built to Survive" },
    { slug: "evidence", label: "Following the Evidence" },
    { slug: "goals-conflict", label: "Where the Goals Conflict" },
    { slug: "ai", label: "Artificial Intelligence" },
    { slug: "methodology", label: "Methodology" },
    { slug: "sources", label: "Sources of Policy Ideas" },
    { slug: "reality", label: "Bringing this vision to reality" },
  ];
  window.HOW_PAGES = HOW_PAGES;

  window.trackIcon = (dir) => {
    const shape = dir === "prev"
      ? `<path d="M18 5 8 12l10 7z" fill="currentColor"/><path d="M6 5v14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`
      : `<path d="M6 5l10 7-10 7z" fill="currentColor"/><path d="M18 5v14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`;
    return `<svg class="track-icon track-icon-${dir === "prev" ? "prev" : "next"}" viewBox="0 0 24 24" width="0.95em" height="0.95em" aria-hidden="true">${shape}</svg>`;
  };
  window.trackNum = (n) => String(n).padStart(2, "0");

  window.searchIcon = (size) => `<svg class="search-icon" viewBox="0 0 24 24" width="${size || 18}" height="${size || 18}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>`;
  const NAV_ITEMS = [
    { id: "town", label: "Explore the town", href: "town.html" },
    { id: "bills", label: "100 bills in 100 days", href: "bills.html" },
    { id: "read", label: "The theory of change", href: "read.html" },
  ];

  const FROM_TABS = { playlists: "bills", promises: "bills", shuffle: "bills", bills: "bills", search: "search", home: "read", town: "town", read: "read" };
  function activeIds(activePage) {
    if (/\/(?:law|bill-[^/]+)(\.html)?$/.test(window.location.pathname)) {
      return { top: FROM_TABS[new URLSearchParams(window.location.search).get("from")] || "bills" };
    }
    if (activePage === "page" || activePage === "home") return { top: "read" };
    if (["agenda", "promises", "progress", "shuffle"].includes(activePage)) return { top: "bills" };
    return { top: activePage };
  }

  const navigationStyle = document.createElement("link");
  navigationStyle.rel = "stylesheet";
  const navigationScript = document.currentScript && document.currentScript.src;
  navigationStyle.href = navigationScript ? new URL("../css/site-navigation.css", navigationScript).href : new URL("assets/css/site-navigation.css", document.baseURI).href;
  document.head.appendChild(navigationStyle);
  const headingScript = document.createElement("script");
  headingScript.src = navigationScript ? new URL("heading-case.js", navigationScript).href : new URL("assets/js/heading-case.js", document.baseURI).href;
  document.head.appendChild(headingScript);

  const svg = (cls, body) => `<svg class="${cls}" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const ICON_SUN = svg("icon-sun", `<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>`);
  const ICON_MOON = svg("icon-moon", `<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/>`);

  function renderTextSize(where) {
    const id = `text-size-label-${where}`;
    return `<div class="text-size text-size-${where}" role="group" aria-labelledby="${id}">
        <span class="text-size-label" id="${id}">Text size</span>
        <button type="button" class="text-size-btn" data-text-size-act="smaller" aria-label="Smaller text" title="Smaller text">A<span aria-hidden="true">−</span></button>
        <button type="button" class="text-size-btn" data-text-size-act="larger" aria-label="Larger text" title="Larger text">A<span aria-hidden="true">+</span></button>
      </div>`;
  }

  function renderHeader(activePage) {
    const active = activeIds(activePage);
    const nav = NAV_ITEMS.map((item) => {
      const current = item.id === active.top ? ' aria-current="page"' : "";
      return `<a href="${item.href}"${current}>${item.label}</a>`;
    }).join("");
    const search = `<a href="search.html" class="navigation-search"${active.top === "search" ? ' aria-current="page"' : ""}>${window.searchIcon(18)}<span>Search</span></a>`;
    return `
      <header class="site-header">
        <div class="site-header-inner">
          <div class="site-header-bar">
            <a class="site-title" href="index.html" aria-label="Project ’27 to ’29, home"><img class="site-mark" src="assets/img/mark-project2729-small-48.png" srcset="assets/img/mark-project2729-small-96.png 2x" width="44" height="44" alt=""><span class="site-title-main">Project ’27 to ’29</span></a>
            <div class="site-header-tools">
              ${search}
              ${renderTextSize("bar")}
              <button type="button" class="theme-toggle" aria-pressed="false" aria-label="Dark theme" title="Switch to the dark theme">${ICON_MOON}${ICON_SUN}</button>
              <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="site-nav"><span class="nav-toggle-word">Menu</span></button>
            </div>
          </div>
          <nav class="site-nav" id="site-nav" aria-label="Main">${nav}<a class="navigation-search-menu" href="search.html"${active.top === "search" ? ' aria-current="page"' : ""}>${window.searchIcon(18)} Search</a>${renderTextSize("menu")}</nav>
        </div>
      </header>`;
  }

  function renderFooter() {
    return `
      <footer class="site-footer">
        <div class="site-footer-inner">
          <div class="site-footer-text">
            <p>Model federal legislation published for discussion. Nothing here is enacted law or legal advice.</p>
            <p class="site-footer-updated" hidden></p>
          </div>
          <ul class="site-footer-links">
            <li><a href="about.html">About the project</a></li>
            <li><a href="page.html?p=sources">Sources</a></li>
            <li><a href="page.html?p=methodology">Methodology</a></li>
            <li><a href="${FEEDBACK_URL}">Feedback</a></li>
          </ul>
        </div>
      </footer>`;
  }

  function fillFooterDate() {
    const el = document.querySelector(".site-footer-updated");
    const data = window.SITE_DATA || {};
    if (!el) return;
    let iso = data.builtOn || "", shown = "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      shown = new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
    } else if (data.progress && data.progress.as_of) {
      shown = data.progress.as_of;
      iso = "";
    }
    if (!shown) return;
    el.innerHTML = `Last updated <time${iso ? ` datetime="${iso}"` : ""}>${window.escapeHtml ? window.escapeHtml(shown) : shown}</time>.`;
    el.hidden = false;
  }

  function trackHeaderHeight() {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const set = () => document.documentElement.style.setProperty("--header-h", `${header.offsetHeight}px`);
    set();
    window.addEventListener("resize", set);
    if (window.ResizeObserver) new ResizeObserver(set).observe(header);
  }

  function wireThemeToggle() {
    const button = document.querySelector(".theme-toggle");
    if (!button || !window.siteTheme) { if (button) button.hidden = true; return; }
    const show = () => {
      const dark = window.siteTheme.current() === "dark";
      button.setAttribute("aria-pressed", String(dark));
      button.title = dark ? "Switch to the light theme" : "Switch to the dark theme";
    };
    show();
    button.addEventListener("click", () => { window.siteTheme.toggle(); show(); });
    document.addEventListener("site-themechange", show);
  }

  function wireTextSize() {
    const groups = document.querySelectorAll(".text-size");
    const ts = window.siteTextSize;
    if (!ts) { groups.forEach((g) => { g.hidden = true; }); return; }
    const PERCENT = ["87.5%", "100%", "112.5%", "125%", "150%"];
    const live = document.createElement("span");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    document.body.appendChild(live);
    const show = (announce) => {
      const i = ts.step();
      for (const b of document.querySelectorAll(".text-size-btn")) {
        const act = b.dataset.textSizeAct;
        const off = (act === "smaller" && i === 0) || (act === "larger" && i === ts.max);
        b.setAttribute("aria-disabled", String(off));
      }
      if (announce) live.textContent = `Text size ${PERCENT[i] || ""}`;
    };
    show(false);
    for (const b of document.querySelectorAll(".text-size-btn")) {
      b.addEventListener("click", () => {
        if (b.getAttribute("aria-disabled") === "true") return;
        ts[b.dataset.textSizeAct]();
      });
    }
    document.addEventListener("site-textsizechange", () => show(true));
  }

  function rootHeaderAndFooter(root) {
    if (!root) return;
    const relative = (u) => !/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(u);
    const fix = (el, attr) => {
      const u = el.getAttribute(attr);
      if (u && relative(u)) el.setAttribute(attr, root + u);
    };
    for (const el of document.querySelectorAll(".site-header a, .site-footer a")) fix(el, "href");
    for (const img of document.querySelectorAll(".site-header img, .site-footer img")) {
      fix(img, "src");
      const set = img.getAttribute("srcset");
      if (set) img.setAttribute("srcset", set.split(",").map((c) => root + c.trim()).join(", "));
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.dataset.page || "";
    const headerMount = document.getElementById("site-header");
    const footerMount = document.getElementById("site-footer");
    if (headerMount) headerMount.outerHTML = renderHeader(page);
    if (footerMount) footerMount.outerHTML = renderFooter();
    rootHeaderAndFooter(document.body.dataset.root);
    trackHeaderHeight();
    wireMenus();
    wireThemeToggle();
    wireTextSize();
    if (window.siteReady) window.siteReady(fillFooterDate);
  });

  if (window.siteReady && window.location.hash && !/law\.html$/.test(window.location.pathname)) {
    window.siteReady(() => setTimeout(() => {
      let id = "";
      try { id = decodeURIComponent(window.location.hash.slice(1)); } catch (e) { return; }
      const el = id && document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ block: "center" });
      el.classList.add("is-highlighted");
    }, 0));
  }

  function wireMenus() {
    const menus = [...document.querySelectorAll(".nav-menu")];
    const setOpen = (menu, open) => {
      menu.classList.toggle("nav-menu-open", open);
      menu.querySelector(".nav-menu-button").setAttribute("aria-expanded", String(open));
    };
    for (const menu of menus) {
      const button = menu.querySelector(".nav-menu-button");
      button.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = !menu.classList.contains("nav-menu-open");
        menus.forEach((m) => setOpen(m, false));
        setOpen(menu, open);
      });
      menu.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && menu.classList.contains("nav-menu-open")) {
          e.stopPropagation();
          setOpen(menu, false);
          button.focus();
        }
      });
      menu.addEventListener("focusout", (e) => {
        if (!e.relatedTarget || !menu.contains(e.relatedTarget)) setOpen(menu, false);
      });
    }
    document.addEventListener("click", () => menus.forEach((m) => setOpen(m, false)));

    const header = document.querySelector(".site-header");
    const toggle = header && header.querySelector(".nav-toggle");
    if (!toggle) return;
    const setNav = (open, refocus) => {
      header.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      if (!open) menus.forEach((m) => setOpen(m, false));
      if (!open && refocus) toggle.focus();
    };
    toggle.addEventListener("click", () => setNav(!header.classList.contains("nav-open")));
    header.addEventListener("click", (e) => { if (e.target.closest(".site-nav a")) setNav(false); });
    header.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && header.classList.contains("nav-open")) setNav(false, true);
    });
    header.addEventListener("focusout", (e) => {
      if (header.classList.contains("nav-open") && (!e.relatedTarget || !header.contains(e.relatedTarget))) setNav(false);
    });
    document.addEventListener("click", (e) => {
      if (header.classList.contains("nav-open") && !header.contains(e.target)) setNav(false);
    });
    const wide = window.matchMedia ? window.matchMedia("(min-width: 60.01rem)") : null;
    if (wide && wide.addEventListener) wide.addEventListener("change", () => { if (wide.matches) setNav(false); });
  }

  const PROMISE_LETTERS = { 1: "A", 2: "F", 3: "I" };

  const ANIM_LAYERS = { 1: ["envelope"], 2: ["tophat", "hardhat"], 3: ["s1", "s2", "s3", "s4", "s5", "thread", "needle"] };

  const darkMedia = () => (window.siteTheme ? window.siteTheme.darkMedia() : "(prefers-color-scheme: dark)");

  function promiseImage(stem, px) {
    return `<picture class="promise-img"><source srcset="assets/img/${stem}-dark.webp" media="${darkMedia()}" data-theme-dark>` +
      `<img src="assets/img/${stem}-light.webp" width="${px}" height="${px}" alt=""></picture>`;
  }

  window.AGENDA = {
    categories() {
      return ((window.SITE_DATA || {}).agenda || { categories: [] }).categories;
    },
    findBill(page) {
      for (const c of this.categories()) {
        for (const b of c.bills) if (b.page === page) return { bill: b, category: c };
      }
      return null;
    },
    movedTo(page) {
      const moved = ((window.SITE_DATA || {}).agenda || {}).moved || {};
      return Object.prototype.hasOwnProperty.call(moved, page) ? moved[page] : null;
    },
    stages() {
      return ((window.SITE_DATA || {}).progress || { stages: [] }).stages;
    },
    stagesInUse() {
      return this.stages().filter((s) => s.count > 0);
    },
    stageName(b) {
      const s = this.stages().find((x) => x.n === b.stage);
      return s ? s.name : "";
    },
    stagePill(b) {
      return `<span class="pill-status pill-stage-${b.stage}">${window.escapeHtml(this.stageName(b))}</span>`;
    },
    placeOf(b) {
      for (const c of this.categories()) {
        const i = c.bills.findIndex((x) => x === b || x.name === b.name);
        if (i >= 0) return { category: c, track: i + 1 };
      }
      return null;
    },
    counted(b) { return b.counts !== false; },
    notCountedNote(onPage) {
      const others = (onPage || this.categories().flatMap((c) => c.bills)).filter((b) => !this.counted(b));
      const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
      const word = (n) => WORDS[n] || String(n);
      const NOUN = { "Constitutional amendment": ["constitutional amendment", "constitutional amendments"], "House and Senate rules": ["set of House and Senate rules", "sets of House and Senate rules"] };
      const parts = [...new Set(others.map((b) => b.kind))].map((k) => {
        const n = others.filter((b) => b.kind === k).length;
        const [one, many] = NOUN[k] || [String(k).toLowerCase(), `${String(k).toLowerCase()}s`];
        return n === 1 ? `a ${one}` : `${word(n)} ${many}`;
      });
      const list = parts.length > 2 ? `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}` : parts.join(" and ");
      const lead = word(others.length);
      const one = others.length === 1;
      return `${lead.charAt(0).toUpperCase()}${lead.slice(1)} ${one ? "measure is" : "measures are"} listed with ${onPage ? "these" : "the"} bills but ${one ? "is" : "are"} not counted among the hundred, because ${one ? "it is not" : "none is"} a bill: ${list}.`;
    },
    legend() {
      const esc = (s) => window.escapeHtml(String(s));
      const pending = this.categories().some((c) => c.bills.some((b) => b.draft || (b.promises || []).some((t) => t.draft)));
      return `<p class="card-legend">${this.stagesInUse().map((s) => `<span>${esc(s.name)}: ${esc(s.legend)}</span>`).join(" ")} ` +
        `<span class="card-legend-ai">The sentences under each title were drafted by AI and edited by the author${pending ? "; new ones are under the author’s review" : ""}.</span></p>`;
    },
    kindWord(b) {
      if (this.counted(b)) return "bill";
      return { "Constitutional amendment": "amendment", "House and Senate rules": "rules" }[b.kind] || "bill";
    },
    countOf(n, words) {
      const PL = { bill: "bills", amendment: "amendments", rules: "rules" };
      const kinds = ["bill", "amendment", "rules"].filter((k) => words.includes(k));
      if (kinds.length <= 1) {
        const k = kinds[0] || "bill";
        return `${n} ${n === 1 && k !== "rules" ? k : PL[k]}`;
      }
      const pl = kinds.map((k) => PL[k]);
      return `${n} ${pl.length === 2 ? pl.join(" and ") : `${pl.slice(0, -1).join(", ")}, and ${pl[pl.length - 1]}`}`;
    },
    countLine(bills) {
      const counted = bills.filter((b) => this.counted(b));
      const parts = this.stages().map((s) => [counted.filter((b) => b.stage === s.n).length, `at the ${s.name.toLowerCase()} stage`]).filter(([k]) => k > 0);
      const noun = counted.length === 1 ? "bill" : "bills";
      if (parts.length === 1) return `${counted.length} ${noun}, ${counted.length === 1 ? "" : "all "}${parts[0][1]}.`;
      const said = parts.map(([k, w]) => `${k} ${w}`);
      return `${counted.length} ${noun}: ${said.length === 2 ? said.join(" and ") : `${said.slice(0, -1).join(", ")}, and ${said[said.length - 1]}`}.`;
    },
    promises() {
      return ((window.SITE_DATA || {}).agenda || {}).promises || [];
    },
    inPromiseOrder(ns) {
      const rank = Object.fromEntries(this.promises().map((p, i) => [p.n, i]));
      return [...ns].sort((a, b) => (rank[a] ?? a) - (rank[b] ?? b));
    },
    allThreeTitle() {
      return ((window.SITE_DATA || {}).agenda || {}).allThree || "";
    },
    promiseWord(n) {
      const p = this.promises().find((x) => x.n === n);
      return p ? p.title.split(":")[0] : `Promise ${n}`;
    },
    wheel(kept, px, decorative) {
      const has = new Set(kept);
      const pt = (deg, r) => [50 + r * Math.cos(deg * Math.PI / 180), 50 + r * Math.sin(deg * Math.PI / 180)].map((v) => v.toFixed(2));
      const mid = { 1: 90, 2: 210, 3: 330 };
      const on = (n) => (has.has(n) ? `${n}` : `${n} mk-off`);
      const sectors = [1, 2, 3].map((n) => {
        const [x0, y0] = pt(mid[n] - 60, 48), [x1, y1] = pt(mid[n] + 60, 48);
        return `<path class="mk-p${on(n)}" d="M50,50 L${x0},${y0} A48,48 0 0 1 ${x1},${y1} Z"/>`;
      }).join("");
      const gaps = [1, 2, 3].map((n) => { const [x, y] = pt(mid[n] + 60, 50); return `<line class="mk-gap" x1="50" y1="50" x2="${x}" y2="${y}"/>`; }).join("");
      const letters = [1, 2, 3].map((n) => { const [x, y] = pt(mid[n], 27); return `<text class="mk-t mk-t${on(n)}" x="${x}" y="${y}">${PROMISE_LETTERS[n]}</text>`; }).join("");
      const words = this.inPromiseOrder([...has]).map((n) => this.promiseWord(n));
      const label = "Keeps " + (words.length < 3 ? words.join(" and ") : `${words.slice(0, -1).join(", ")}, and ${words[words.length - 1]}`);
      const a11y = decorative ? 'aria-hidden="true"' : `role="img" aria-label="${window.escapeHtml(label)}"`;
      const title = decorative ? "" : `<title>${window.escapeHtml(label)}</title>`;
      return `<svg class="mark mark-wheel" width="${px}" height="${px}" viewBox="0 0 100 100" ${a11y}>${title}${sectors}${gaps}${letters}</svg>`;
    },
    chip(n, px) {
      return `<svg class="mark mark-chip" width="${px}" height="${px}" viewBox="0 0 100 100" aria-hidden="true">` +
        `<circle class="mk-p${n}" cx="50" cy="50" r="48"/><text class="mk-t mk-t${n} mk-chip-t" x="50" y="52">${PROMISE_LETTERS[n]}</text></svg>`;
    },
    symbol(n, px) {
      return promiseImage(`promise-${n}`, px);
    },
    animatedSymbol(n, px) {
      const layers = ANIM_LAYERS[n];
      if (!layers) return this.symbol(n, px);
      const pic = (l) => `<picture class="pa pa-${l}"><source srcset="assets/img/promise-${n}-dark-${l}.webp" media="${darkMedia()}" data-theme-dark>` +
        `<img src="assets/img/promise-${n}-light-${l}.webp" width="${px}" height="${px}" alt=""></picture>`;
      return `<span class="promise-anim promise-anim-${n}">${["base", ...layers].map(pic).join("")}</span>`;
    },
    sourcesList(b) {
      const list = b.sources || [];
      if (!list.length) return "";
      const esc = window.escapeHtml;
      const sentence = (t) => /[.?!]$/.test(t) ? t : `${t}.`;
      const groups = [["built_on", "Built on"], ["idea", "Ideas from"], ["evidence", "Evidence"], ["related", "Similar earlier proposals"]]
        .map(([rel, label]) => ({ rel, label, items: list.filter((s) => s.relation === rel) }))
        .filter(({ items }) => items.length);
      return `<h2 class="sources-title" id="sources-title">Sources</h2>
        <p class="sources-lead">Listing a source does not mean its authors endorse this bill.</p>
        <nav class="sources-jumps" aria-label="Sources by category">${groups.map(({ rel, label, items }) =>
          `<a href="#sources-${rel}">${label} (${items.length})</a>`).join("")}</nav>` +
        groups.map(({ rel, label, items }) => {
          return `<h3 class="sources-group" id="sources-${rel}" tabindex="-1">${label}</h3><ul class="sources-list">${items.map((s) => {
            const by = [s.authors, s.year].filter(Boolean).join(", ");
            return `<li><a href="${esc(s.url)}" rel="noopener noreferrer">${esc(s.title)}</a>${/[.?!]$/.test(s.title) ? "" : "."}` +
              `${by ? ` ${esc(sentence(by))}` : ""} ${esc(sentence(s.used_for))}</li>`;
          }).join("")}</ul>`;
        }).join("");
    },

    promiseHows(b, only) {
      const order = this.inPromiseOrder((b.promises || []).map((t) => t.promise));
      const tags = (b.promises || []).filter((t) => !only || t.promise === only)
        .sort((x, y) => order.indexOf(x.promise) - order.indexOf(y.promise));
      if (!tags.length) return "";
      const titles = Object.fromEntries(this.promises().map((p) => [p.n, p.title]));
      const md = (s) => (window.inlineMd ? window.inlineMd(s) : s);
      if (only) return `<p class="promise-how">${md(tags[0].how)}</p>`;
      return `<ul class="promise-hows">${tags.map((t) =>
        `<li><span class="promise-mark promise-mark-${t.promise}" title="${window.escapeHtml ? window.escapeHtml(titles[t.promise] || "") : ""}">${this.promiseWord(t.promise)}:</span> ${md(t.how)}</li>`
      ).join("")}</ul>`;
    },
    cardId(b) {
      return "bill-" + String(b.name || "").replace(/[’‘]/g, "'").toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    },
    billCard(b, opts) {
      const o = opts || {};
      const esc = (s) => window.escapeHtml(String(s));
      const pill = this.stagePill(b);
      const kind = !this.counted(b) && b.kind ? `<span class="pill-kind" title="Not counted among the 100">${esc(b.kind)}</span>` : "";
      const tags = b.promises || [];
      const shown = String(b.display_name || b.name).replace(/'/g, "’");
      const alt = b.display_name ? ` title="${esc(b.name)}"` : "";
      const wheel = tags.length ? `<span class="bill-card-mark">${this.wheel(tags.map((t) => t.promise), 52)}</span>` : "";
      const track = o.track ? `<span class="track-num" aria-label="Track ${o.track}">${window.trackNum(o.track)}</span>` : "";
      const h = [2, 3, 4].includes(o.level) ? o.level : 3;
      const inner = `<div class="bill-card-top">${track}${pill}${kind}${wheel}</div>
        <h${h} class="bill-card-title"${alt}>${shown}</h${h}>
        ${this.promiseHows(b, o.promise)}`;
      const id = (o.id === false ? "" : ` id="${this.cardId(b)}"`) +
        ` data-stage="${b.stage}" data-keeps="${tags.map((t) => t.promise).join(" ")}" data-kind="${this.kindWord(b)}"`;
      const from = o.from ? `&from=${encodeURIComponent(o.from)}` : "";
      if (o.compact) {
        const labels = this.inPromiseOrder(tags.map((t) => t.promise)).map((n) =>
          `<span class="promise-mark promise-mark-${n}">${esc(this.promiseWord(n))}</span>`).join("");
        return `<a class="bill-card bill-card-link bills-list-row"${id} href="law.html?bill=${b.page}${from}"><h${h} class="bill-card-title"${alt}>${shown}</h${h}><div class="bills-list-status">${pill}${kind}</div><div class="bills-list-promises">${labels}</div></a>`;
      }
      const cta = b.slug ? `Open the ${this.kindWord(b)} →` : "See the proposal →";
      return `<a class="bill-card bill-card-link"${id} href="law.html?bill=${b.page}${from}">${inner}<span class="bill-card-cta">${cta}</span></a>`;
    },
  };
})();
