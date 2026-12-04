(function () {
  window.siteReady(() => {
    const A = window.AGENDA;
    const esc = window.escapeHtml;
    const form = document.getElementById("bills-filters");
    const results = document.getElementById("bills-results");
    const context = document.getElementById("bills-family-context");
    const count = document.getElementById("bills-count");
    const view = document.getElementById("bills-view");
    let renderedSearch;
    const families = A.categories();
    const topics = window.TOWN_MAP_TOPICS || [];
    const places = (window.TOWN_MAP_DATA || {}).places || [];
    const entries = families.flatMap((family) => family.bills.map((bill) => ({ bill, family })));
    const unique = [...new Map(entries.map((entry) => [entry.bill.page, entry])).values()];
    const topicPages = new Map(topics.map((topic) => {
      const members = new Set(topic.places);
      return [topic.id, new Set(places.filter((place) => members.has(place.id)).flatMap((place) => [...(place.bills || []), ...(place.amendments || [])]))];
    }));
    let legacyFamily = "";
    const DEFAULT_OPEN = "prosperity";
    let openFamilies = new Set();
    let openKey = null;
    let fromAddress = false;
    const fields = Object.fromEntries(["topic", "stage", "promise", "q"].map((key) => [key, form.elements.namedItem(key)]));
    const more = document.getElementById("bills-more");
    const secondary = document.getElementById("bills-secondary");
    const active = document.getElementById("bills-active-filters");
    more.addEventListener("click", () => {
      const expanded = more.getAttribute("aria-expanded") !== "true";
      more.setAttribute("aria-expanded", String(expanded));
    });
    if (window.matchMedia) {
      window.matchMedia("(max-width: 36rem)").addEventListener("change", (event) => {
        if (event.matches && secondary.contains(document.activeElement)) more.setAttribute("aria-expanded", "true");
      });
    }
    fields.q.maxLength = window.MAX_QUERY || 200;
    const option = (value, label) => `<option value="${esc(String(value))}">${esc(label)}</option>`;
    fields.topic.insertAdjacentHTML("beforeend", topics.map((topic) => option(topic.id, topic.name)).join(""));
    fields.stage.insertAdjacentHTML("beforeend", A.stagesInUse().map((stage) => option(stage.n, stage.name)).join(""));
    fields.promise.insertAdjacentHTML("beforeend", A.promises().map((promise) => option(promise.n, A.promiseWord(promise.n))).join("") + option("all", "All three promises"));
    document.getElementById("bills-stage-explanations").innerHTML = `<dl>${A.stagesInUse().map((stage) => `<dt>${esc(stage.name)}</dt><dd>${esc(stage.explain || stage.legend || "")}</dd>`).join("")}</dl>`;

    const counted = unique.map(({ bill }) => bill).filter((bill) => A.counted(bill));
    const staged = unique.map(({ bill }) => bill);
    document.getElementById("bills-readiness-title").textContent = `Drafting stages of all ${staged.length} bills, amendments, and rule changes`;
    document.getElementById("bills-readiness-counts").innerHTML = A.stagesInUse().map((stage) =>
      `<li data-stage="${stage.n}"><strong>${staged.filter((bill) => bill.stage === stage.n).length}</strong> <span>${esc(stage.name)}</span><span class="bills-readiness-gloss">: ${esc(stage.legend || "")}</span></li>`
    ).join("");
    document.getElementById("bills-related-measures").textContent = "The amendments and the rule changes are counted in the stages above but not among the hundred, because none is a bill.";
    const catalogTotal = (() => {
      const all = unique.map(({ bill }) => bill);
      const amendments = all.filter((bill) => bill.kind === "Constitutional amendment").length;
      const rules = all.filter((bill) => bill.kind === "House and Senate rules").length;
      const parts = [`${counted.length} bills`];
      if (amendments) parts.push(`${amendments} constitutional ${amendments === 1 ? "amendment" : "amendments"}`);
      if (rules) parts.push(rules === 1 ? "one set of congressional rule changes" : `${rules} sets of congressional rule changes`);
      return counted.length + amendments + rules === all.length ? parts.join(" plus ") : null;
    })();
    document.getElementById("bills-readiness").hidden = false;

    function readUrl() {
      const params = new URLSearchParams(window.location.search);
      if (!params.has("family") && families.some((family) => family.slug === params.get("topic"))) {
        params.set("family", params.get("topic"));
        params.delete("topic");
      }
      legacyFamily = families.some((family) => family.slug === params.get("family")) ? params.get("family") : "";
      if (!params.has("promise") && params.has("keeps")) params.set("promise", params.get("keeps"));
      view.value = params.get("view") === "list" ? "list" : "cards";
      for (const [key, field] of Object.entries(fields)) {
        const value = params.get(key) || "";
        field.value = key === "q" ? value.slice(0, field.maxLength) : [...field.options].some((o) => o.value === value) ? value : "";
      }
      if (window.location.hash === "#bill-stages") document.getElementById("bill-stages").open = true;
      fromAddress = true;
    }

    function writeUrl() {
      try {
        const url = new URL(window.location.href);
        if (legacyFamily) url.searchParams.set("family", legacyFamily); else url.searchParams.delete("family");
        for (const key of ["shuffle", "all", "keeps"]) url.searchParams.delete(key);
        if (view.value === "list") url.searchParams.set("view", "list"); else url.searchParams.delete("view");
        for (const [key, field] of Object.entries(fields)) {
          if (field.value.trim()) url.searchParams.set(key, field.value.trim());
          else url.searchParams.delete(key);
        }
        window.history.replaceState(null, "", url);
      } catch (error) { }
    }

    const normalize = (text) => String(text || "").toLowerCase().replace(/[’‘]/g, "'");
    function hashId() {
      try { return decodeURIComponent(window.location.hash.slice(1)); } catch (error) { return ""; }
    }
    function hashFamily() {
      const id = hashId();
      if (!id) return "";
      const named = families.find((family) => `catalog-${family.slug}` === id);
      if (named) return named.slug;
      const entry = unique.find(({ bill }) => A.cardId(bill) === id);
      return entry ? entry.family.slug : "";
    }
    function setFamily(section, open) {
      const button = section.querySelector(".bills-section-toggle");
      const body = document.getElementById(button.getAttribute("aria-controls"));
      if (open) openFamilies.add(section.dataset.family); else openFamilies.delete(section.dataset.family);
      button.setAttribute("aria-expanded", String(open));
      body.hidden = !open;
    }
    function openLinkedDetails(scroll) {
      const id = hashId();
      const target = id && document.getElementById(id);
      if (!target) return;
      if (target.tagName === "DETAILS") target.open = true;
      const section = target.closest(".bills-section");
      if (section && !openFamilies.has(section.dataset.family)) {
        setFamily(section, true);
        if (scroll) target.scrollIntoView({ block: "start" });
      }
    }
    function render(updateUrl) {
      if (updateUrl) writeUrl();
      renderedSearch = window.location.search;
      const terms = normalize(fields.q.value.trim()).split(/\s+/).filter(Boolean);
      const selectedTopic = topicPages.get(fields.topic.value);
      const kept = unique.filter(({ bill, family }) => {
        if (selectedTopic && !selectedTopic.has(bill.page) && !selectedTopic.has(bill.slug)) return false;
        if (legacyFamily && family.slug !== legacyFamily) return false;
        if (fields.stage.value && String(bill.stage) !== fields.stage.value) return false;
        const promises = (bill.promises || []).map((promise) => String(promise.promise));
        if (fields.promise.value === "all" && !["1", "2", "3"].every((n) => promises.includes(n))) return false;
        if (fields.promise.value && fields.promise.value !== "all" && !promises.includes(fields.promise.value)) return false;
        const text = normalize([bill.name, bill.display_name, bill.summary, (bill.overview || {}).summary, ...((bill.overview || {}).bullets || []), bill.plan_summary, family.title, ...(bill.promises || []).map((promise) => promise.how)].filter(Boolean).join(" "));
        return terms.every((term) => text.includes(term));
      });
      const kinds = kept.map(({ bill }) => A.kindWord(bill));
      const filtered = Object.values(fields).some((field) => field.value) || !!legacyFamily;
      const total = !kept.length ? "0 measures" : !filtered && catalogTotal && kept.length === unique.length ? catalogTotal : kept.length === 1 && kinds[0] === "rules" ? "1 set of rules" : A.countOf(kept.length, kinds);
      count.textContent = `${total}${filtered ? (kept.length === 1 ? " matches your filters" : " match your filters") : " in the catalog"}.`;
      const family = families.find((item) => item.slug === legacyFamily);
      const selections = [family && family.title, ...["topic", "stage", "promise"].filter((key) => fields[key].value).map((key) => fields[key].selectedOptions[0].textContent)].filter(Boolean);
      active.textContent = selections.length ? `Active filters: ${selections.join(" · ")}` : "";
      active.hidden = !selections.length;
      const coverage = family && family.coverage;
      const md = window.inlineMd;
      context.innerHTML = family ? `<section class="bills-family-intro"><h2>${esc(family.title)}</h2>${family.explainer ? `<p>${md(family.explainer)}</p>` : ""}` +
        (coverage ? `<details class="topic-coverage" id="${esc(coverage.id)}"><summary>${esc(coverage.title)}</summary>` +
          `${coverage.intro ? `<p>${md(coverage.intro)}</p>` : ""}<ul>${coverage.items.map((item) => `<li><strong>${md(item.lead)}</strong> ${md(item.text)}</li>`).join("")}</ul></details>` : "") + `</section>` : "";
      const groups = families.map((group) => ({ group, rows: kept.filter(({ family }) => family.slug === group.slug) })).filter(({ rows }) => rows.length);
      const key = filtered ? JSON.stringify([legacyFamily, ...Object.values(fields).map((field) => field.value.trim())]) : "";
      if (key !== openKey) {
        openKey = key;
        openFamilies = new Set(filtered ? groups.map(({ group }) => group.slug) : [DEFAULT_OPEN]);
      }
      const linked = fromAddress && hashFamily();
      fromAddress = false;
      if (linked) openFamilies.add(linked);
      results.innerHTML = kept.length ? groups.map(({ group, rows }) => {
        const slug = esc(group.slug);
        const open = openFamilies.has(group.slug);
        const compact = view.value === "list";
        const cards = rows.map(({ bill }) => A.billCard(bill, { level: 3, from: "bills", compact }));
        return `<section class="bills-section" data-family="${slug}" aria-labelledby="catalog-${slug}"><h2 id="catalog-${slug}" tabindex="-1">` +
          `<button type="button" class="bills-section-toggle" aria-expanded="${open}" aria-controls="catalog-${slug}-measures">${esc(group.title)} <span class="bills-section-count">(${rows.length})</span></button></h2>` +
          `<div class="bills-section-body" id="catalog-${slug}-measures"${open ? "" : " hidden"}>` +
          (compact ? `<ul class="bills-list" role="list">${cards.map((card) => `<li>${card}</li>`).join("")}</ul>` : `<div class="bill-grid">${cards.join("")}</div>`) + `</div></section>`;
      }).join("") : `<p class="bills-empty">No measures match these filters. Clear a filter or <a href="search.html?q=${encodeURIComponent(fields.q.value)}">search the site</a>.</p>`;
      openLinkedDetails(false);
    }

    readUrl();
    render(true);
    document.getElementById("bills-view-control").hidden = false;
    view.addEventListener("change", () => render(true));
    results.addEventListener("click", (event) => {
      const button = event.target.closest(".bills-section-toggle");
      if (button) setFamily(button.closest(".bills-section"), button.getAttribute("aria-expanded") !== "true");
    });
    form.addEventListener("submit", (event) => { event.preventDefault(); render(true); });
    form.addEventListener("change", () => render(true));
    fields.q.addEventListener("input", () => render(true));
    document.getElementById("bills-reset").addEventListener("click", () => {
      legacyFamily = "";
      form.reset();
      render(true);
    });
    window.addEventListener("popstate", () => {
      if (window.location.search !== renderedSearch) { readUrl(); render(false); }
      else openLinkedDetails(true);
    });
    window.addEventListener("hashchange", () => openLinkedDetails(true));
  });
})();
