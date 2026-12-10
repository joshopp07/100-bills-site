(function () {
  const query = new URLSearchParams(window.location.search).get("p");
  if (query === "about" && document.body.dataset.page === "page") { window.location.replace("about.html" + window.location.hash); return; }
  const current = query || document.body.dataset.slug;
  function forwardOldAISection() {
    if (current !== "ai" || window.location.hash !== "#using-ai-ethically-to-write-these-bills") return false;
    window.location.replace("page.html?p=methodology");
    return true;
  }
  if (forwardOldAISection()) return;
  if (current === "ai") window.addEventListener("hashchange", forwardOldAISection);
  const INAUGURATION = new Date(2029, 0, 20);

  function fillCountdown(html) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.round((INAUGURATION - today) / 86400000);
    const replacement = days > 0
      ? `<span class="countdown" title="Days remaining before January 20, 2029"><span class="countdown-num">${days.toLocaleString()}</span> days</span>`
      : `<span class="countdown">days</span>`;
    return html.split("{{COUNTDOWN}}").join(replacement);
  }

  if ((query || document.body.dataset.slug) === "possible") window.siteNeeds("calendar");

  function placeCalendar(html) {
    const box = (window.SITE_DATA || {}).calendar && window.renderCalendar ? '<div class="cal" id="calendar-2029"></div>' : "";
    return html.split("<p>{{CALENDAR}}</p>").join(box).split("{{CALENDAR}}").join("");
  }

  const connections = new Promise((resolve) => {
    if (window.renderReadingConnections) { resolve(); return; }
    const script = document.createElement("script");
    script.src = "assets/js/reading-connections.js?v=7d0fc86843";
    script.addEventListener("load", resolve, { once: true });
    script.addEventListener("error", resolve, { once: true });
    document.head.appendChild(script);
  });
  function addConnections(slug, mount) {
    connections.then(() => { if (window.renderReadingConnections) window.renderReadingConnections(slug, mount); });
  }

  function adaptAmendmentComparison(content) {
    const table = Array.from(content.querySelectorAll(".table-wrap > .md-table")).find(t =>
      Array.from(t.tHead?.rows[0]?.cells || [], c => c.textContent).join("|") ===
      "Amendment|What it does|Why a statute can’t do it");
    if (!table || !Array.from(table.tBodies[0].rows).every(r => r.cells.length === 3)) return;
    table.parentElement.classList.add("amendment-comparison");
    table.setAttribute("role", "table");
    table.tHead.setAttribute("role", "rowgroup");
    table.tHead.rows[0].setAttribute("role", "row");
    const headers = Array.from(table.tHead.rows[0].cells);
    headers.forEach(th => {
      th.scope = "col";
      th.setAttribute("role", "columnheader");
    });
    table.tBodies[0].setAttribute("role", "rowgroup");
    Array.from(table.tBodies[0].rows).forEach(row => {
      row.setAttribute("role", "row");
      const name = document.createElement("th");
      name.scope = "row";
      name.setAttribute("role", "rowheader");
      name.className = "amendment-name";
      name.append(...row.cells[0].childNodes);
      row.cells[0].replaceWith(name);
      Array.from(row.cells).slice(1).forEach((cell, i) => {
        cell.setAttribute("role", "cell");
        const label = document.createElement("span");
        label.className = "amendment-field-label";
        label.setAttribute("aria-hidden", "true");
        label.dataset.label = headers[i + 1].textContent;
        cell.prepend(label);
      });
    });
  }

  window.siteReady(() => {
    const slug = query || document.body.dataset.slug || "";
    const pages = (window.SITE_DATA || {}).pages || {};
    const page = Object.prototype.hasOwnProperty.call(pages, slug) ? pages[slug] : null;
    const title = document.getElementById("page-title");
    const content = document.getElementById("page-content");
    if (!page || slug === "home") {
      title.textContent = "Page not found";
      document.title = "Page not found — Project ’27 to ’29";
      content.innerHTML = `<p>There is no page by that name. <a href="index.html">Return home</a>.</p>`;
      return;
    }
    title.textContent = page.title;
    if (!document.body.dataset.slug) document.title = `${page.title} — Project ’27 to ’29`;
    if (!document.body.dataset.slug && (document.body.dataset.essayPages || "").split(" ").includes(slug)) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete("p");
        url.pathname = url.pathname.replace(/[^/]*$/, `essay-${slug}.html`);
        history.replaceState(null, "", url);
      } catch (err) { }
    }
    content.dataset.essaySlug = slug;
    content.innerHTML = placeCalendar(fillCountdown(window.renderMarkdownBlock(page.markdown)));
    if (slug === "amendments") adaptAmendmentComparison(content);
    const usedIds = new Set(Array.from(document.querySelectorAll("[id]")).map((el) => el.id));
    content.querySelectorAll("h2, h3, h4").forEach((heading) => {
      if (heading.id) return;
      const base = heading.textContent.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
      let id = base, n = 2;
      while (usedIds.has(id)) id = `${base}-${n++}`;
      heading.id = id;
      usedIds.add(id);
    });
    content.querySelectorAll("a[href]").forEach((link) => {
      const raw = link.getAttribute("href");
      if (!/^(?:topic|progress|promises)\.html(?:[?#]|$)/.test(raw)) return;
      const url = new URL(raw, window.location.href);
      if (/progress\.html$/.test(url.pathname)) {
        link.setAttribute("href", "bills.html#bill-stages");
      } else {
        const query = new URLSearchParams();
        if (url.searchParams.get("topic")) query.set("family", url.searchParams.get("topic"));
        if (url.searchParams.get("promise")) query.set("promise", url.searchParams.get("promise"));
        link.setAttribute("href", "bills.html" + (query.size ? `?${query}` : "") + url.hash);
      }
    });
    addConnections(slug, content);
    const anchor = (() => { try { return decodeURIComponent(window.location.hash.slice(1)); } catch (err) { return ""; } })();
    const target = anchor && document.getElementById(anchor);
    if (target && target.scrollIntoView) requestAnimationFrame(() => target.scrollIntoView());
    const cal = document.getElementById("calendar-2029");
    if (cal) window.renderCalendar(cal, window.SITE_DATA.calendar);
  });
})();
