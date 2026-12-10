
(function () {
  function safeDecode(s) {
    try { return decodeURIComponent(s); } catch (err) { return s; }
  }

  const params = new URLSearchParams(window.location.search);
  const billSlug = document.body.dataset.bill || params.get("bill") || "prosperity";
  const hashAnchor = safeDecode((window.location.hash || "").slice(1));
  const focusSec = params.get("sec");
  let initialTab = params.get("tab") || (hashAnchor ? "text" : "policy");
  const openOnLoad = params.get("open") === "1";
  const focusWhy = params.get("why");
  const query = window.clipQuery(params.get("q"));

  const SITE_NAME = "Project ’27 to ’29";
  const DRAFT_LABEL = "Discussion draft, November 2026.";

  const BOILER_WORDS = "short title|definitions?|effective dates?|table of contents";
  const BOILERPLATE = new RegExp(`^(?:${BOILER_WORDS})(?:\\s*(?:;|,|and)\\s*(?:${BOILER_WORDS}))*\\.?$`, "i");
  const TEXT_HEADING = /^(?:§|SEC(?:TION)?\b|Sec\.|\(|RESOLUTION\b|ARTICLE\b|SCHEDULE\b|ANNEX\b|TITLE\b)/i;
  const AMENDS = /~~|\b(?:is|are) (?:hereby )?amended\b|to read as follows|\bby (?:adding|inserting|striking)\b/i;
  const STOP = new Set(["the", "a", "an", "of", "and", "act", "to", "in", "for", "all", "on", "or", "by", "with"]);

  let BILL = null;
  let BILL_NAME = "";
  let AS_OF = "";

  function md(s) { return window.inlineMd(s || ""); }
  function cssEsc(s) { return window.CSS && window.CSS.escape ? window.CSS.escape(s) : String(s).replace(/["\\]/g, "\\$&"); }
  function esc(s) { return window.escapeHtml(String(s == null ? "" : s)); }
  function plainHeading(h) { return window.stripMd(h || ""); }
  function headingWords(h) { return plainHeading(h).replace(/^(?:§+\s*[0-9A-Za-z.-]+|SEC(?:TION)?\.?\s*[0-9A-Za-z-]+)\.?\s*/i, "").trim(); }
  const TEXT_PART = /^RESOLUTION\b/i;
  function isNote(s) { return !TEXT_HEADING.test(plainHeading(s.heading)) && !TEXT_PART.test(plainHeading(s.part)); }
  function isBoiler(s) { return BOILERPLATE.test(headingWords(s.heading)); }
  function amends(s) { return !isNote(s) && AMENDS.test(s.body || ""); }

  function secLabel(s) {
    const h = plainHeading(s.heading);
    let m = h.match(/^§+\s*([0-9]+[A-Za-z]?(?:-[0-9]+[A-Za-z]?)?)/);
    if (m) return `§ ${m[1]}`;
    m = h.match(/^SEC(?:TION)?\.?\s*([0-9]+[A-Za-z]?)/i);
    if (m) return `Section ${m[1]}`;
    return "";
  }

  function jumpLabel(s) {
    return secLabel(s) || (/^SCHEDULE\b/i.test(plainHeading(s.heading)) ? "the Schedule" : "this section");
  }

  function body(s, extra) {
    const amend = amends(s);
    const html = window.renderMarkdownBlock(s.body || "", Object.assign({ amend }, extra || {}));
    const legend = amend && /<(?:ins|del)>/.test(html)
      ? `<p class="redline-key">Underlined text is inserted into existing law; struck text is removed.</p>`
      : "";
    return legend + html;
  }

  function excerpt(s, n) {
    const limit = n || 220;
    let paras = (s.body || "").split(/\n\s*\n/).filter((p) => p.trim() && !/^\s*-{3,}\s*$/.test(p));
    if (amends(s)) {
      const isInstruction = (p) => !/^\s*>/.test(p) &&
        ((/:\s*$/.test(p.trim()) && /amended|as follows|the following|adding|inserting|striking/i.test(p)) || /^\s*\*[^*]*\bAmends?\b[^*]*\*\s*$/.test(p.trim()));
      while (paras.length > 1 && isInstruction(paras[0])) paras = paras.slice(1);
    }
    const t = window.plainText(paras.join("\n\n"));
    if (t.length <= limit) return t;
    const cut = t.slice(0, limit);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; "));
    if (end > 80) return cut.slice(0, end + 1);
    const c = cut.trimEnd();
    return /[.;:]$/.test(c) ? c : c + "…";
  }

  function sectionsByAnchor(bill) {
    const map = {};
    for (const s of bill.sections) map[s.anchor] = s;
    return map;
  }

  function notesByAnchor() {
    const map = {};
    const notes = (window.SITE_DATA.notes || {}).sections || [];
    for (const n of notes) map[n.anchor] = n;
    return map;
  }

  function bulletsBySection(links) {
    const map = {};
    const loose = [];
    if (!links) return { map, loose };
    let n = 0;
    for (const g of links.groups || []) {
      for (const b of g.bullets || []) {
        const item = { id: `pt-${n++}`, text: b.text, anchors: b.billAnchors || [], notes: b.noteAnchors || [], lead: g.lead || "" };
        if (!item.anchors.length) { loose.push(item); continue; }
        for (const a of item.anchors) (map[a] = map[a] || []).push(item);
      }
    }
    return { map, loose };
  }


  function setOpen(btn, panel, open) {
    if (!btn || !panel) return;
    if (open) panel.removeAttribute("hidden");
    else panel.setAttribute("hidden", "until-found");
    btn.setAttribute("aria-expanded", String(open));
    btn.classList.toggle("is-open", open);
    const host = btn.matches(".zoom-head, .zoom-point-head") ? btn.closest(".zoom-section, .zoom-point") : null;
    if (host) host.classList.toggle("is-open", open);
  }
  function toggle(btn, panel) {
    if (!panel) return false;
    const open = panel.hasAttribute("hidden");
    setOpen(btn, panel, open);
    return open;
  }
  function controller(panel) {
    return panel && panel.id ? document.querySelector(`[aria-controls="${cssEsc(panel.id)}"]`) : null;
  }


  function renderStatute(sections) {
    return sections.map((s) => `
      <div class="statute-body">
        <div class="bullet-detail-label">${md(s.heading)}</div>
        ${body(s)}
      </div>`).join("");
  }

  function noteName(n) {
    return plainHeading(n.heading).replace(/^[A-Z]+\.?[0-9]+[A-Za-z]?\.?\s+/, "").replace(/^[IVX]+\.\s+/, "");
  }

  function renderNote(note) {
    if (!note) return "";
    return `<div class="why-inline">
      <div class="why-inline-label">Why this? From the companion: ${md(note.heading)}</div>
      ${window.renderMarkdownBlock(note.body)}
    </div>`;
  }

  function renderPoint(item, byAnchor, notes, where) {
    const pid = `${item.id}-${where}`;
    const statute = renderStatute(item.anchors.map((a) => byAnchor[a]).filter(Boolean));
    const found = item.notes.map((a) => notes[a]).filter(Boolean);
    const whyBtns = found.map((n) => {
      const id = `why-${pid}-${n.anchor}`;
      return `<button class="why-btn" type="button" data-why="${pid}-${n.anchor}" data-note="${esc(n.anchor)}" aria-expanded="false" aria-controls="${id}">Why this? ${esc(noteName(n))}</button>`;
    }).join("");
    const whyPanels = found.map((n) => `<div class="why-panel" id="why-${pid}-${n.anchor}" hidden="until-found">${renderNote(n)}</div>`).join("");
    const jump = item.anchors.filter((a) => byAnchor[a]).map((a) => {
      const label = jumpLabel(byAnchor[a]);
      return `<a href="#${a}" data-jump-tab="text">Read ${esc(label)} in the full text ↓</a>`;
    }).join("");
    return `<li class="zoom-point" id="${pid}">
      <button class="zoom-point-head" type="button" aria-expanded="false" aria-controls="body-${pid}" data-point="${pid}">
        <span class="zoom-point-text">${md(item.text)}</span>
      </button>
      <div class="zoom-point-body" id="body-${pid}" hidden="until-found">
        <div class="zoom-level-label">The statutory text</div>
        ${statute || "<p><em>No matching section found.</em></p>"}
        <div class="bullet-detail-footer">${jump}${whyBtns}</div>
        ${whyPanels}
      </div>
    </li>`;
  }

  function renderPoints(points, byAnchor, notes, where) {
    const out = [];
    let lead = null;
    let open = false;
    for (const p of points) {
      if (p.lead !== lead || !open) {
        if (open) out.push("</ul>");
        if (p.lead && p.lead !== lead) out.push(`<p class="point-lead">${md(p.lead)}</p>`);
        out.push(`<ul class="zoom-points">`);
        open = true;
        lead = p.lead;
      }
      out.push(renderPoint(p, byAnchor, notes, where));
    }
    if (open) out.push("</ul>");
    return out.join("");
  }

  function renderSectionCard(s, points, byAnchor, notes, level) {
    const note = isNote(s);
    const n = points.length;
    const count = n ? `${n} policy point${n === 1 ? "" : "s"}` : "";
    const inner = n
      ? `<div class="zoom-level-label">What it does</div>${renderPoints(points, byAnchor, notes, s.anchor)}`
      : `<div class="zoom-level-label">${note ? "Note" : "The statutory text"}</div><div class="statute-body">${body(s)}</div>`;
    const label = note ? `<span class="note-label">Note — not bill text</span>` : "";
    const where = note ? "Read this note in the full text ↓" : `Read ${esc(jumpLabel(s))} in the full text ↓`;
    return `<section class="zoom-section${note ? " zoom-note" : ""}" id="zs-${s.anchor}" data-anchor="${s.anchor}">
      <h${level} class="zoom-h"><button class="zoom-head" type="button" aria-expanded="false" aria-controls="zb-${s.anchor}" data-section="${s.anchor}">
        ${label}<span class="zoom-heading">${md(s.heading)}</span>
        <span class="zoom-excerpt">${esc(excerpt(s))}</span>
        <span class="zoom-meta">${count}</span>
      </button></h${level}>
      <div class="zoom-body" id="zb-${s.anchor}" hidden="until-found">
        ${inner}
        <div class="bullet-detail-footer"><a href="#${s.anchor}" data-jump-tab="text">${where}</a></div>
      </div>
    </section>`;
  }

  function theoryIntro(bill) {
    const t = bill.sections.find((s) => /^the single theory$/i.test(plainHeading(s.heading)));
    if (!t) return "";
    const paras = t.body.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !/^[>|#-]/.test(p));
    const take = [];
    for (const p of paras) {
      take.push(p);
      if (take.join(" ").length >= 250 || take.length >= 2) break;
    }
    if (!take.length) return "";
    return `<div class="law-summary law-theory"><h2 class="intro-label">What this bill does</h2>${take.map((p) => `<p>${md(p)}</p>`).join("")}<p class="intro-source">From the note at the head of the bill.</p></div>`;
  }

  function renderPolicyTab(bill, links) {
    const el = document.getElementById("panel-policy");
    const byAnchor = sectionsByAnchor(bill);
    const notes = notesByAnchor();
    const { map, loose } = bulletsBySection(links);
    const hasLinks = !!links;
    const main = [];
    const boiler = [];
    const parts = [];
    let lastPart = null;
    for (const s of bill.sections) {
      if (!(s.body || "").trim()) continue;
      const points = map[s.anchor] || [];
      const target = isBoiler(s) && !points.length ? boiler : main;
      if (target === main && s.part && s.part !== lastPart) {
        const id = `pp-${parts.length}`;
        parts.push({ id, label: s.part });
        main.push(`<h2 class="statute-part zoom-part" id="${id}">${md(s.part)}</h2>`);
        lastPart = s.part;
      }
      target.push(renderSectionCard(s, points, byAnchor, notes, s.part && target === main ? 3 : 2));
    }
    const intro = links && links.summary ? `<p class="law-summary">${md(links.summary)}</p>` : theoryIntro(bill);
    const anyWhy = hasLinks && /class="why-btn"/.test(main.join(""));
    const anyPoints = hasLinks && Object.keys(map).length > 0;
    const hint = anyPoints
      ? `Open a section to see what it does. Open a policy point to see the text that does it.${anyWhy ? " Open “Why this?” for the reasoning." : ""}`
      : "Open a section to read its text.";
    const looseHtml = loose.length
      ? `<section class="zoom-section zoom-loose"><div class="zoom-level-label">Policy points not tied to one section</div>${renderPoints(loose, byAnchor, notes, "loose")}</section>`
      : "";
    const boilerHtml = boiler.length
      ? `<details class="zoom-boiler"><summary>Also in this measure: ${boiler.length} housekeeping section${boiler.length === 1 ? "" : "s"}</summary>${boiler.join("")}</details>`
      : "";
    const index = parts.length >= 3
      ? `<details class="policy-index" data-collapse-narrow><summary>Parts (${parts.length})</summary><nav class="policy-index-nav" aria-label="Parts of this bill">${parts.map((p) => `<a href="#${p.id}">${md(p.label)}</a>`).join("")}</nav></details>`
      : "";
    el.innerHTML = `${intro}<p class="zoom-hint">${hint}</p><div class="policy-layout${index ? " has-index" : ""}"><div class="policy-main">${main.join("\n")}${looseHtml}${boilerHtml}</div>${index}</div>`;

    el.addEventListener("click", (e) => {
      const head = e.target.closest("[data-section]");
      if (head) {
        const opened = toggle(head, document.getElementById(`zb-${head.dataset.section}`));
        rememberCard(head.dataset.section, opened);
        return;
      }
      const pt = e.target.closest("[data-point]");
      if (pt) return toggle(pt, document.getElementById(`body-${pt.dataset.point}`));
      const why = e.target.closest("[data-why]");
      if (why) toggle(why, document.getElementById(`why-${why.dataset.why}`));
    });
  }

  function rememberCard(anchor, opened) {
    try {
      const url = new URL(window.location);
      if (opened) {
        url.searchParams.set("tab", "policy");
        url.searchParams.set("sec", anchor);
        url.searchParams.set("open", "1");
        url.searchParams.delete("why");
      } else if (url.searchParams.get("sec") === anchor) {
        url.searchParams.delete("sec");
        url.searchParams.delete("open");
        url.searchParams.delete("why");
      }
      url.hash = "";
      history.replaceState(null, "", url);
    } catch (err) { }
  }


  function pageUrl(extra, hash) {
    let base;
    let ownFile = false;
    try {
      const u = new URL(window.location);
      u.search = "";
      u.hash = "";
      ownFile = /(?:^|\/)bill-[a-z0-9-]+\.html$/.test(u.pathname);
      base = u.toString();
    } catch (err) { base = "law.html"; }
    const query = ownFile ? (extra ? `?${extra.slice(1)}` : "") : `?bill=${encodeURIComponent(billSlug)}${extra || ""}`;
    return `${base}${query}${hash ? `#${hash}` : ""}`;
  }

  function renderTextTab(bill, hasPoints, single) {
    const el = document.getElementById("panel-text");
    const toc = [];
    const html = [];
    let lastPart = null;
    let count = 0;
    const usedIds = new Set();
    for (const s of bill.sections) {
      const heads = Array.isArray(s.partHeads) && s.partHeads.length ? s.partHeads
        : s.part && s.part !== lastPart ? [{ heading: s.part, body: "" }] : [];
      for (const h of heads) {
        html.push(`<h2 class="statute-part">${md(h.heading)}</h2>`);
        if ((h.body || "").trim()) html.push(`<div class="statute-body part-intro">${window.renderMarkdownBlock(h.body)}</div>`);
        toc.push(`<div class="notes-toc-part">${md(h.heading)}</div>`);
      }
      if (heads.length) lastPart = s.part;
      const note = isNote(s);
      const empty = !(s.body || "").trim();
      if (!empty) {
        count += 1;
        toc.push(`<a href="#${s.anchor}" data-toc="${s.anchor}"${note ? ' class="toc-note"' : ""}>${md(s.heading)}</a>`);
      }
      const level = s.part ? 3 : 2;
      const what = !note && hasPoints(s.anchor)
        ? `<a class="why-link" href="law.html?bill=${billSlug}&amp;sec=${s.anchor}&amp;open=1">What it does</a>` : "";
      html.push(`
        <section class="statute-section${note ? " statute-note" : ""}" id="${s.anchor}">
          <div class="statute-heading-row"><h${level} class="statute-heading"><a class="sec-link" href="${esc(pageUrl("&tab=text", s.anchor))}">${md(s.heading)}</a></h${level}>
            <span class="sec-tools"><button class="copy-link" type="button" data-copy-link="${s.anchor}" aria-label="Copy link to ${esc(plainHeading(s.heading))}">Copy link</button>${what}</span></div>
          ${note ? `<p class="note-label">Note — not bill text</p>` : ""}
          ${empty ? "" : `<div class="statute-body">${body(s, note ? {} : { idPrefix: s.anchor, usedIds })}</div>`}
        </section>`);
    }
    const head = single
      ? `<div class="text-head"><h2 class="text-title">Text of the bill</h2><p class="text-count">${count} section${count === 1 ? "" : "s"}</p></div>`
      : "";
    const num = numberingLine(bill);
    const guidance = num ? `<p class="law-numbering">${esc(num)}</p>` : "";
    el.innerHTML = `${head}${guidance}<div class="notes-layout">
        <details class="toc-disclosure" data-collapse-narrow open><summary>Sections (${count})</summary><nav class="notes-toc" aria-label="Sections">${toc.join("")}</nav></details>
        <div class="notes-content"><div class="statute">${html.join("\n")}</div></div>
      </div>`;
    el.querySelectorAll(".statute-section").forEach((sec) => {
      const s = BILL.sections.find((x) => x.anchor === sec.id);
      const label = s ? secLabel(s) : "";
      if (!label) return;
      sec.querySelectorAll(".subsec").forEach((p) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cite-btn";
        b.dataset.cite = p.id;
        b.dataset.citeLabel = `${label}(${p.dataset.sub})`;
        b.textContent = "Copy citation";
        b.setAttribute("aria-label", `Copy citation to ${label}(${p.dataset.sub})`);
        p.appendChild(b);
      });
    });
    el.addEventListener("click", (e) => {
      const copy = e.target.closest("[data-copy-link]");
      if (copy) return copyText(pageUrl("&tab=text", copy.dataset.copyLink), copy, "Link copied");
      const cite = e.target.closest("[data-cite]");
      if (cite) {
        const text = `${BILL_NAME} ${cite.dataset.citeLabel}, ${SITE_NAME} model text${AS_OF ? ` as of ${AS_OF}` : ""}, ${pageUrl("&tab=text", cite.dataset.cite)}`;
        return copyText(text, cite, "Citation copied");
      }
      const sub = e.target.closest(".subsec");
      if (noHover() && !e.target.closest("a, button")) {
        const sel = window.getSelection ? String(window.getSelection()) : "";
        if (sel) return;
        el.querySelectorAll(".subsec.cite-on").forEach((x) => { if (x !== sub) x.classList.remove("cite-on"); });
        if (sub) sub.classList.toggle("cite-on");
      }
    });
  }

  function noHover() {
    return !!(window.matchMedia && window.matchMedia("(hover: none)").matches);
  }

  function copyText(text, btn, done) {
    const label = btn.textContent;
    const finish = (ok) => {
      btn.textContent = ok ? done : "Copy failed";
      btn.classList.toggle("is-done", ok);
      setTimeout(() => { btn.textContent = label; btn.classList.remove("is-done"); }, 1800);
    };
    const fallback = () => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.className = "copy-scratch";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand && document.execCommand("copy");
        ta.remove();
        finish(!!ok);
      } catch (err) { finish(false); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => finish(true), fallback);
    } else fallback();
    btn.dataset.copied = text;
  }


  function siteBills() {
    const out = [];
    for (const c of window.AGENDA.categories()) {
      for (const b of c.bills) {
        if (!b.slug) continue;
        const core = b.name.replace(/^The\s+/, "");
        const re = core.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]");
        out.push({ slug: b.slug, name: b.name, display: b.display_name || b.name, core, re });
      }
    }
    return out.sort((a, b) => b.core.length - a.core.length);
  }

  function sectionTarget(slug, num, subs) {
    const sections = (window.SITE_DATA.billSections || {})[slug];
    if (!sections) return null;
    const anchor = `sec-${num.toLowerCase()}`;
    const labels = sections[anchor];
    if (!labels) return null;
    const first = (subs.match(/^\(([a-z]{1,3}(?:-[0-9a-z]+)?)\)/) || [])[1];
    if (first && labels.includes(first)) return `${anchor}-${first}`;
    if (subs && !num.includes("-")) return null;
    return anchor;
  }

  function linkRefs(root, bills) {
    if (!root) return;
    const others = bills.filter((b) => b.slug !== billSlug);
    const nameAtEnd = bills.map((b) => ({ b, re: new RegExp(`${b.re}\\s*,?\\s*$`, "i") }));
    const nameAtStart = bills.map((b) => ({ b, re: new RegExp(`^${b.re}\\b`, "i") }));
    const NUM = String.raw`\d+[A-Z]?-\d+[A-Za-z]?|\d{3}[A-Z]?(?![\d-])`;
    const SUBS = String.raw`(?:\([A-Za-z0-9-]+\))*`;
    const SEP = String.raw`\s*,\s*(?:(?:and|or|through|to)\s+)?|\s+(?:and|or|through|to)\s+|\s*[–—]\s*`;
    const UNIT = String.raw`(?!\s+(?:calendar\s+|business\s+)?(?:days?|weeks?|months?|years?|hours?|percent)\b|\s*%)`;
    const refRe = new RegExp(String.raw`(§§?\s*|\b[Ss]ections?\s+)(${NUM})(${SUBS})${UNIT}((?:(?:${SEP})(?:${NUM})${SUBS}${UNIT})*)`, "g");
    const itemRe = new RegExp(String.raw`(${SEP})(${NUM})(${SUBS})`, "y");
    const nameRe = others.length ? new RegExp(`\\b(?:[Tt]he\\s+)?(?:${others.map((b) => b.re).join("|")})(?![\\w’'-])`, "g") : null;

    const skip = (node) => !!(node.parentElement && node.parentElement.closest("a, button, del, h1, h2, h3, h4, h5, h6, .zoom-head, summary, code, .bullet-detail-label"));
    const textNodes = (r) => {
      const out = [];
      const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) if (n.nodeValue.trim() && !skip(n)) out.push(n);
      return out;
    };
    const replaceWith = (node, pieces) => {
      const frag = document.createDocumentFragment();
      for (const p of pieces) {
        if (typeof p === "string") { if (p) frag.appendChild(document.createTextNode(p)); continue; }
        const a = document.createElement("a");
        a.href = p.href;
        a.className = p.cls;
        a.textContent = p.text;
        frag.appendChild(a);
      }
      node.parentNode.replaceChild(frag, node);
    };

    for (const node of textNodes(root)) {
      const text = node.nodeValue;
      const quoted = !!node.parentElement.closest("blockquote");
      const pieces = [];
      let last = 0;
      let m;
      refRe.lastIndex = 0;
      while ((m = refRe.exec(text))) {
        const before = text.slice(Math.max(0, m.index - 160), m.index);
        const after = text.slice(m.index + m[0].length, m.index + m[0].length + 160);
        let slug = null;
        const of = after.match(/^\s*of\s+(?:the\s+)?(.*)$/s);
        if (/U\.\s?S\.\s?C\.\s*$|\btitle\s+\d+\s*,?\s*$|\bsuch\s+$/i.test(before)) slug = null;
        else if (of) {
          if (/^this\s+(?:Act|Resolution|Amendment)\b/i.test(of[1])) slug = quoted ? null : billSlug;
          else { const hit = nameAtStart.find((x) => x.re.test(of[1])); slug = hit ? hit.b.slug : null; }
        } else {
          const hit = nameAtEnd.find((x) => x.re.test(before));
          if (hit) slug = hit.b.slug;
          else if (/\b(?:Act|Amendment|Resolution|Code|Constitution)\s*,?\s*$/.test(before)) slug = null;
          else slug = quoted ? null : billSlug;
        }
        if (!slug) continue;
        const items = [[m.index, m[1] + m[2] + m[3], m[2], m[3] || ""]];
        let at = m.index + m[1].length + m[2].length + m[3].length;
        itemRe.lastIndex = at;
        let it;
        while (at < m.index + m[0].length && (it = itemRe.exec(text))) {
          items.push([at + it[1].length, it[2] + it[3], it[2], it[3] || ""]);
          at = itemRe.lastIndex;
        }
        for (const [start, label, num, subs] of items) {
          const target = sectionTarget(slug, num, subs);
          if (!target) continue;
          pieces.push(text.slice(last, start));
          pieces.push(slug === billSlug
            ? { href: `#${target}`, cls: "xref", text: label }
            : { href: `law.html?bill=${slug}&tab=text#${target}`, cls: "xref", text: label });
          last = start + label.length;
        }
      }
      if (pieces.length) { pieces.push(text.slice(last)); replaceWith(node, pieces); }
    }
    if (!nameRe) return;
    for (const node of textNodes(root)) {
      const text = node.nodeValue;
      const pieces = [];
      let last = 0;
      let m;
      nameRe.lastIndex = 0;
      while ((m = nameRe.exec(text))) {
        const core = m[0].replace(/^[Tt]he\s+/, "");
        const hit = others.find((b) => new RegExp(`^${b.re}$`, "i").test(core));
        if (!hit) continue;
        pieces.push(text.slice(last, m.index));
        pieces.push({ href: `law.html?bill=${hit.slug}`, cls: "bill-ref", text: m[0] });
        last = m.index + m[0].length;
      }
      if (pieces.length) { pieces.push(text.slice(last)); replaceWith(node, pieces); }
    }
  }

  function renderRelated(bill, bills) {
    const mount = document.getElementById("related-bills");
    if (!mount) return;
    const text = bill.sections.map((s) => `${s.heading}\n${s.body}`).join("\n");
    const related = bills.filter((b) => b.slug !== billSlug && new RegExp(`\\b${b.re}(?![\\w’'-])`, "i").test(text));
    const pair = { executive: "congressional", congressional: "executive" }[billSlug];
    if (pair && !related.some((b) => b.slug === pair)) {
      const p = bills.find((b) => b.slug === pair);
      if (p) related.unshift(p);
    }
    if (!related.length) { mount.hidden = true; mount.removeAttribute("aria-labelledby"); return; }
    mount.innerHTML = `<h2 class="related-title" id="related-title">Related bills</h2>
      <p class="related-lead">Bills this one names in its text${pair ? ", and the bill that mirrors it for the other branch" : ""}.</p>
      <ul class="related-list">${related.map((b) => `<li><a href="law.html?bill=${b.slug}">${esc(b.display)}</a></li>`).join("")}</ul>`;
    mount.setAttribute("aria-labelledby", "related-title");
    mount.hidden = false;
  }


  const NO_STEM = new Set(["news", "series", "species", "means", "this", "its", "has", "was", "does",
    "less", "unless", "across", "whereas", "always", "perhaps", "thus", "status", "bus", "gas", "plus",
    "bonus", "census", "focus", "virus", "lens"]);
  const TERM_SEP = "[-.\\s]";
  const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  function queryTerms(q) {
    const text = (q || "").replace(/[’‘]/g, "'").replace(/ /g, " ").replace(/[“”"]/g, " ").toLowerCase();
    const words = text.replace(/'s\b/g, "").split(/[^a-z0-9-]+/).map((t) => t.replace(/^-+|-+$/g, "")).filter(Boolean);
    const all = [];
    for (const w of window.splitCompounds(words)) {
      const prev = all[all.length - 1];
      if (/^[a-z]$/.test(w) && !STOP.has(w) && prev && /[a-z]$/.test(prev) && !STOP.has(prev)) all[all.length - 1] = `${prev}-${w}`;
      else all.push(w);
    }
    return all.filter((t) => !STOP.has(t));
  }

  function termSrc(term) {
    return escapeRe(term).replace(/([a-z])-(?=[a-z])/g, `$1${TERM_SEP}`);
  }

  function forms(t) {
    if (t.length < 4 || !/^[a-z]+$/.test(t) || NO_STEM.has(t)) return [];
    const bases = new Set([t]);
    const undouble = (b) => (/([b-df-hj-np-tv-z])\1$/.test(b) && !/(ll|ss|ff|zz)$/.test(b) ? b.slice(0, -1) : null);
    const verbBase = (b) => { bases.add(b); bases.add(b + "e"); const u = undouble(b); if (u) bases.add(u); };
    if (/ies$/.test(t)) bases.add(t.slice(0, -3) + "y");
    else if (/(ss|x|z|ch|sh)es$/.test(t)) bases.add(t.slice(0, -2));
    else if (/[^siu]s$/.test(t)) bases.add(t.slice(0, -1));
    else if (/ing$/.test(t) && t.length > 5) verbBase(t.slice(0, -3));
    else if (/ied$/.test(t)) bases.add(t.slice(0, -3) + "y");
    else if (/ed$/.test(t) && t.length > 4) verbBase(t.slice(0, -2));
    else if (/ery$/.test(t) && t.length > 6) bases.add(t.slice(0, -2));
    const out = new Set();
    for (const b of bases) {
      if (b.length < 3) continue;
      for (const f of [b, b + "s", b + "es", b + "ing", b + "ed"]) out.add(f);
      if (/e$/.test(b)) { out.add(b.slice(0, -1) + "ing"); out.add(b + "d"); }
      if (/[^aeiou]y$/.test(b)) { out.add(b.slice(0, -1) + "ies"); out.add(b.slice(0, -1) + "ied"); }
      if (b.length <= 5 && /[^aeiou][aeiou][b-df-hj-np-tv-z]$/.test(b)) { out.add(b + b.slice(-1) + "ing"); out.add(b + b.slice(-1) + "ed"); }
    }
    out.delete(t);
    return [...out];
  }

  function markQuery(root, q) {
    if (!root || !q) return;
    const cite = q.trim().match(/^(?:§+|sec(?:tion|\.)?)\s*(\d+[a-z]?(?:-\d+[a-z]*)*)\.?$/i);
    const terms = cite ? [] : queryTerms(q);
    if (!cite && !terms.length) return;
    const parts = cite ? [`\\b${escapeRe(cite[1].toLowerCase())}(?![\\w-])`] : [];
    for (const [i, t] of terms.entries()) {
      const joined = window.compoundJoined(t, terms[i + 1]) || window.compoundJoined(terms[i - 1], t);
      if (joined) parts.push(`\\b${joined}s?\\b`);
      parts.push(`\\b${termSrc(t)}${t.length <= 2 ? "\\b" : ""}`);
      const alt = forms(t);
      if (alt.length) parts.push(`\\b(?:${alt.join("|")})\\b`);
    }
    const re = new RegExp(`(${parts.join("|")})`, "gi");
    const nodes = [];
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) if (n.nodeValue.trim() && !(n.parentElement && n.parentElement.closest("button, mark"))) nodes.push(n);
    for (const node of nodes) {
      const text = node.nodeValue;
      re.lastIndex = 0;
      if (!re.test(text)) continue;
      re.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0;
      let m;
      while ((m = re.exec(text))) {
        frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        const mark = document.createElement("mark");
        mark.textContent = m[0];
        frag.appendChild(mark);
        last = m.index + m[0].length;
      }
      frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    }
  }


  let activate = () => {};

  function flash(target) {
    target.classList.add("is-highlighted");
    setTimeout(() => target.classList.remove("is-highlighted"), 2200);
    if (!target.classList.contains("subsec")) return;
    document.querySelectorAll(".subsec.cite-on").forEach((x) => x.classList.remove("cite-on"));
    target.classList.add("cite-on");
  }

  function wireTabs() {
    const reading = document.getElementById("bill-reading");
    const buttons = [...document.querySelectorAll(".tab-btn")];
    const tabbed = buttons.length > 1;
    activate = (tabId, focusAnchor, reveal = true) => {
      if (reading && reveal) reading.open = true;
      if (!document.getElementById(`panel-${tabId}`)) tabId = "text";
      buttons.forEach((b) => {
        const on = b.dataset.tab === tabId;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
      });
      document.querySelectorAll(".tab-panel").forEach((p) => p.toggleAttribute("hidden", p.id !== `panel-${tabId}`));
      if (tabbed) try {
        const url = new URL(window.location);
        url.searchParams.set("tab", tabId);
        if (tabId === "text") { url.searchParams.delete("open"); url.searchParams.delete("why"); url.searchParams.delete("sec"); }
        if (focusAnchor && tabId === "text") url.hash = focusAnchor;
        else if (tabId !== "text") url.hash = "";
        history.replaceState(null, "", url);
      } catch (err) { }
      document.body.classList.toggle("on-text-tab", tabId === "text");
      if (focusAnchor) {
        requestAnimationFrame(() => {
          const target = document.getElementById(focusAnchor);
          if (!target) return;
          scrollToEl(target);
          flash(target);
        });
      }
    };
    buttons.forEach((b, i) => {
      b.addEventListener("click", () => activate(b.dataset.tab));
      b.addEventListener("keydown", (e) => {
        let j = null;
        if (e.key === "ArrowRight") j = (i + 1) % buttons.length;
        else if (e.key === "ArrowLeft") j = (i - 1 + buttons.length) % buttons.length;
        else if (e.key === "Home") j = 0;
        else if (e.key === "End") j = buttons.length - 1;
        if (j === null) return;
        e.preventDefault();
        buttons[j].focus();
        activate(buttons[j].dataset.tab);
      });
    });
    document.addEventListener("click", (e) => {
      const link = e.target.closest("[data-jump-tab]");
      if (!link) return;
      e.preventDefault();
      activate(link.dataset.jumpTab, link.getAttribute("href").replace("#", ""));
    });
    window.addEventListener("hashchange", () => {
      const a = safeDecode(window.location.hash.slice(1));
      const t = a && document.getElementById(a);
      if (!t || !t.closest("#panel-text")) return;
      if (document.getElementById("panel-text").hidden || (reading && !reading.open)) activate("text", a);
      else flash(t);
    });
  }

  function wireFindInPage() {
    const policy = document.getElementById("panel-policy");
    if (!policy) return;
    policy.addEventListener("beforematch", (e) => {
      const panel = e.target;
      const btn = controller(panel);
      if (!btn) return;
      btn.setAttribute("aria-expanded", "true");
      btn.classList.add("is-open");
      const host = btn.closest(".zoom-section, .zoom-point");
      if (host) host.classList.add("is-open");
    }, true);
  }

  function openOnLoadSection() {
    if (!focusSec) return;
    if (initialTab === "text") {
      if (document.getElementById(focusSec)) activate("text", focusSec);
      return;
    }
    const head = document.querySelector(`[data-section="${cssEsc(focusSec)}"]`);
    if (!head) return;
    const boiler = head.closest("details");
    if (boiler) boiler.open = true;
    const panel = document.getElementById(`zb-${focusSec}`);
    if (openOnLoad) {
      setOpen(head, panel, true);
      let point = null;
      let whyBtn = null;
      if (focusWhy) {
        whyBtn = panel.querySelector(`[data-note="${cssEsc(focusWhy)}"]`);
        if (whyBtn) point = whyBtn.closest(".zoom-point").querySelector("[data-point]");
      }
      if (!point) point = panel.querySelector("[data-point]");
      if (point) setOpen(point, document.getElementById(`body-${point.dataset.point}`), true);
      if (whyBtn) setOpen(whyBtn, document.getElementById(`why-${whyBtn.dataset.why}`), true);
    }
    markQuery(panel, query);
    requestAnimationFrame(() => {
      scrollToEl(head.closest(".zoom-section"));
      head.closest(".zoom-section").classList.add("is-highlighted");
    });
  }

  function scrollToEl(el, behavior = "auto") {
    if (!el) return;
    const go = () => {
      const header = document.querySelector(".site-header");
      const h = header ? header.getBoundingClientRect().height : 0;
      const top = el.getBoundingClientRect().top + window.scrollY - h - 16;
      window.scrollTo({ top: Math.max(0, top), behavior });
    };
    go();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(go));
  }

  function trackHeader() {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const set = () => document.documentElement.style.setProperty("--header-h", `${header.offsetHeight}px`);
    set();
    window.addEventListener("resize", set);
    if (window.ResizeObserver) new ResizeObserver(set).observe(header);
  }

  function wireNarrow() {
    const mq = window.matchMedia ? window.matchMedia("(max-width: 55rem)") : null;
    const apply = () => document.querySelectorAll("[data-collapse-narrow]").forEach((d) => { d.open = !(mq && mq.matches); });
    apply();
    if (mq && mq.addEventListener) mq.addEventListener("change", apply);
    document.querySelectorAll("[data-collapse-narrow] a").forEach((a) => a.addEventListener("click", () => {
      if (mq && mq.matches) a.closest("details").open = false;
    }));
  }

  function wireCurrentSection() {
    const toc = document.querySelector("#panel-text .toc-disclosure");
    const links = {};
    document.querySelectorAll("#panel-text [data-toc]").forEach((a) => { links[a.dataset.toc] = a; });
    if (!toc || !window.IntersectionObserver) return;
    const visible = new Set();
    let current = null;
    const pick = () => {
      const line = (header ? header.getBoundingClientRect().height : 0) + 48;
      const els = [...visible].map((id) => document.getElementById(id)).filter(Boolean)
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      const passed = els.filter((el) => el.getBoundingClientRect().top <= line);
      const top = passed.length ? passed[passed.length - 1] : els[0];
      if (!top || top.id === current) return;
      if (current && links[current]) links[current].removeAttribute("aria-current");
      current = top.id;
      const a = links[current];
      if (!a) return;
      a.setAttribute("aria-current", "true");
      if (toc.scrollHeight > toc.clientHeight) {
        const aTop = a.offsetTop - toc.offsetTop;
        if (aTop < toc.scrollTop || aTop > toc.scrollTop + toc.clientHeight - a.offsetHeight) toc.scrollTop = Math.max(0, aTop - toc.clientHeight / 3);
      }
    };
    const header = document.querySelector(".site-header");
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) { if (e.isIntersecting) visible.add(e.target.id); else visible.delete(e.target.id); }
      pick();
    }, { rootMargin: `-${(header ? header.offsetHeight : 120) + 8}px 0px -55% 0px` });
    document.querySelectorAll("#panel-text .statute-section").forEach((s) => io.observe(s));
  }

  function wireBackToTop(bill) {
    const btn = document.getElementById("back-to-top");
    if (!btn) return;
    if (bill.sections.length < 15) { btn.remove(); return; }
    const header = document.querySelector(".site-header-inner");
    if (header) header.append(btn);
    btn.hidden = false;
    btn.addEventListener("click", () => {
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      let target = document.querySelector('.tab-btn[aria-selected="true"]');
      if (!target) {
        target = document.getElementById("law-title");
        if (target) target.setAttribute("tabindex", "-1");
      }
      if (target) target.focus({ preventScroll: true });
    });
  }


  function numberingLine(bill) {
    const roman = (r) => { const v = { I: 1, V: 5, X: 10, L: 50, C: 100 }; let t = 0; for (let i = 0; i < r.length; i++) { const a = v[r[i]], b = v[r[i + 1]]; t += b > a ? -a : a; } return t; };
    const partNum = (p) => {
      const m = (p || "").match(/^(SECTION|TITLE)\s+([0-9]+[A-Z]?|[IVXLC]+)(?![A-Za-z0-9])/);
      return m ? { kind: m[1], raw: m[2], n: /^\d/.test(m[2]) ? parseInt(m[2], 10) : roman(m[2]), digits: /^\d/.test(m[2]) } : null;
    };
    let hy = 0, fits = 0, three = 0, fits3 = 0, parts = 0, example = null, example3 = null;
    for (const s of bill.sections) {
      const h = plainHeading(s.heading);
      const pn = partNum(s.part);
      if (pn) parts += 1;
      const m = h.match(/^§\s*([0-9]+[A-Z]?)-([0-9]+[A-Z]?)/);
      const m3 = h.match(/^§\s*([0-9]{3,4})[A-Z]?\./);
      if (m) {
        hy += 1;
        if (!pn) continue;
        const ok = pn.digits ? m[1].toUpperCase() === pn.raw.toUpperCase() : parseInt(m[1], 10) === pn.n && /^\d+$/.test(m[1]);
        if (!ok) return "";
        fits += 1;
        if (!example && pn.n > 0) example = { sec: `${m[1]}-${m[2]}`, pn };
      } else if (m3) {
        three += 1;
        if (!pn) continue;
        if (Math.floor(Number(m3[1]) / 100) !== pn.n) return "";
        fits3 += 1;
        if (!example3 && pn.n > 1) example3 = { sec: m3[1], pn };
      }
    }
    if (fits >= 3 && example) {
      const unit = example.pn.kind === "TITLE" ? `Title ${example.pn.raw}` : `Section ${example.pn.raw}`;
      return `The number before the hyphen is the ${example.pn.kind === "TITLE" ? "Title" : "Section"} a section sits in: § ${example.sec} is in ${unit}.`;
    }
    if (fits3 >= 3 && example3) {
      return `The leading digit${example3.sec.length > 3 ? "s give" : " gives"} the Title: § ${example3.sec} is in Title ${example3.pn.raw}.`;
    }
    if (hy >= 3 && parts === 0) {
      return "Section numbers are shared across the health care bills: the number before the hyphen names a topic and stays the same in whichever bill carries it, so the numbers here are not consecutive.";
    }
    return "";
  }

  function renderHeader(meta, found, bill) {
    const title = (found ? found.bill.name : meta.title).replace(/'/g, "’");
    BILL_NAME = title.replace(/^The\s+/, "");
    document.title = `${title} — ${SITE_NAME}`;
    document.getElementById("law-title").textContent = title;
    const aka = document.getElementById("law-aka");
    if (aka && found && found.bill.display_name && found.bill.display_name !== title) {
      aka.textContent = `Also listed as ${found.bill.display_name}`;
      aka.hidden = false;
    }
    AS_OF = (bill && bill.asOf) || "";
    const metaEl = document.getElementById("law-meta");
    if (metaEl && bill) {
      const bits = [`<span class="law-draft-label">${esc(DRAFT_LABEL)}</span>`];
      if (AS_OF) bits.push(`<span class="law-asof">Text as of <time datetime="${esc(AS_OF)}">${esc(AS_OF)}</time></span>`);
      if (found && found.bill.method) bits.push(`<span class="law-method-line">${esc(found.bill.method)}</span>`);
      metaEl.innerHTML = bits.join("");
      metaEl.hidden = !bits.length;
    }
    const askEl = document.getElementById("law-ask");
    if (askEl) {
      const ask = found && found.bill.ask;
      askEl.innerHTML = ask ? md(ask) : "";
      askEl.hidden = !ask;
    }
    const urgeEl = document.getElementById("law-urge");
    if (urgeEl && found) {
      const toPresident = !found.bill.kind;
      const HOUSE = "https://www.house.gov/representatives/find-your-representative";
      const SENATE = "https://www.senate.gov/senators/senators-contact.htm";
      const billLink = `<a href="${esc(pageUrl())}">${esc(BILL_NAME)}</a>`;
      urgeEl.innerHTML = (toPresident
          ? `Tell your <a href="${SENATE}">senators</a>: “Please vote to end the filibuster in 2027 so that Congress can put the ${billLink} on President Trump’s desk to sign or veto.” `
          : "")
        + `Tell your <a href="${HOUSE}">representative</a> and <a href="${SENATE}">senators</a>: “Please work to pass the ${billLink} in 2027.” `
        + '<a href="page.html?p=reality">Why this ask</a>';
      urgeEl.hidden = false;
      const lookupEl = document.getElementById("urge-lookup");
      if (lookupEl && window.MemberLookup) {
        const message = `Please work to pass the ${BILL_NAME} (${pageUrl()}) in 2027.`;
        const senateMessage = toPresident
          ? `Please vote to end the filibuster in 2027 so that Congress can put the ${BILL_NAME} (${pageUrl()}) on President Trump’s desk to sign or veto. ${message}`
          : "";
        lookupEl.hidden = !window.MemberLookup.mount(lookupEl, { message, senateMessage, copy: copyText });
      }
    }
    document.getElementById("law-line").innerHTML = found ? window.AGENDA.promiseHows(found.bill) : "";
    const overview = found && found.bill.overview;
    const overviewEl = document.getElementById("law-overview");
    const principleEl = document.getElementById("law-guiding-principle");
    const principle = found && found.bill.guidingPrinciple;
    const summary = overview ? overview.summary : (!bill && found && found.bill.plan_summary);
    overviewEl.innerHTML = summary ? `<p>${md(summary)}</p>` : "";
    principleEl.replaceChildren();
    principleEl.hidden = !principle;
    if (principle) {
      const label = document.createElement("strong");
      label.textContent = "Guiding principle:";
      principleEl.append(label, " " + principle);
    }
    overviewEl.append(principleEl);
    if (overview && overview.bullets.length) {
      overviewEl.insertAdjacentHTML("beforeend", `<ul>${overview.bullets.map((x) => `<li>${md(x)}</li>`).join("")}</ul>`);
    }
    overviewEl.hidden = !(summary || principle);
    if(found){
      const packageAnchor=found.category.title.toLowerCase().replace(/[’']/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
      overviewEl.insertAdjacentHTML("beforeend",`<p class="law-family-link">Part of <a href="page.html?p=agenda-achievements#${esc(packageAnchor)}">${esc(found.category.title)}</a>.</p>`);
    }
    const cov = found && found.category.coverage;
    if (cov && overview && (cov.link_from || []).includes(found.bill.name)) {
      overviewEl.insertAdjacentHTML("beforeend", `<p class="law-family-link"><a href="bills.html?family=${encodeURIComponent(found.category.slug)}#${esc(cov.id)}">${esc(cov.link_text)} →</a></p>`);
    }
    const sourcesEl = document.getElementById("law-sources");
    const sourcesHtml = found ? window.AGENDA.sourcesList(found.bill) : "";
    if (sourcesHtml) {
      sourcesEl.innerHTML = `<summary>Sources and precedents</summary>${sourcesHtml}`;
      sourcesEl.setAttribute("aria-labelledby", "sources-title");
      sourcesEl.hidden = false;
      const revealSources = () => {
        const target = document.getElementById(safeDecode(window.location.hash.slice(1)));
        if (target && sourcesEl.contains(target)) sourcesEl.open = true;
      };
      revealSources();
      window.addEventListener("hashchange", revealSources);
      const initialGroup = document.getElementById(hashAnchor);
      if (initialGroup?.matches(".sources-group")) {
        requestAnimationFrame(() => scrollToEl(initialGroup, "instant"));
      }
      for (const jump of sourcesEl.querySelectorAll(".sources-jumps a")) {
        jump.addEventListener("click", () => {
          const heading = document.getElementById(jump.hash.slice(1));
          requestAnimationFrame(() => heading.focus({ preventScroll: true }));
        });
      }
    }
    if (found) {
      document.getElementById("law-provenance").hidden = false;
      document.getElementById("law-references").hidden = false;
      document.getElementById("law-feedback").hidden = false;
      const copy = document.getElementById("law-copy-link");
      copy.hidden = false;
      copy.addEventListener("click", () => copyText(pageUrl(), copy, "Link copied"));
      for (const [id, details, show] of [
        ["law-read-link", document.getElementById("bill-reading"), !!bill],
        ["law-source-link", sourcesEl, !!sourcesHtml],
      ]) {
        const link = document.getElementById(id);
        link.hidden = !show;
        if (show) {
          details.hidden = false;
          link.addEventListener("click", () => {
            if (id === "law-read-link") activate("text");
            details.open = true;
            requestAnimationFrame(() => details.querySelector("summary").focus({ preventScroll: true }));
          });
        }
      }
    }
    const crumbs = document.getElementById("crumbs");
    const primaryTopic=(window.TOWN_MAP_TOPICS||[]).find(t=>t.id===(window.BILL_CATALOG_PRIMARY_TOPICS||{})[found?.bill.page]);
    crumbs.innerHTML = found
      ? `<a href="bills.html">All bills</a> <span>›</span> ${primaryTopic?`<a href="bills.html?topic=${encodeURIComponent(primaryTopic.id)}">${esc(primaryTopic.name)}</a>`:`<a href="bills.html?family=${encodeURIComponent(found.category.slug)}">${esc(found.category.title)}</a>`} <span class="law-stage-link"><a href="bills.html#bill-stages" aria-label="Drafting stage: ${esc(window.AGENDA.stageName(found.bill))}. See what the stages mean.">${window.AGENDA.stagePill(found.bill)}</a></span>`
      : `<a href="bills.html">All bills</a>`;
    const requestedTownPlace = params.get("townPlace");
    const townPlace = window.TOWN_RETIRED_PLACES?.[requestedTownPlace] || requestedTownPlace;
    const townTopic = params.get("townTopic");
    const townTopics = window.TOWN_MAP_TOPICS || [];
    if (townTopics.some(topic => topic.places.includes(townPlace))) {
      const townUrl = new URL("town.html", window.location.href);
      townUrl.searchParams.set("place", townPlace);
      if (townTopics.some(topic => topic.id === townTopic)) townUrl.searchParams.set("topic", townTopic);
      const townCard=params.get("townCard");
      if(townCard && /^card-\d{2}-\d{2}$/.test(townCard))townUrl.searchParams.set("card",townCard);
      if(params.get("townView")==="list")townUrl.searchParams.set("view","list");
      crumbs.insertAdjacentHTML("beforebegin", `<p class="law-town-return"><a href="${esc(townUrl.href)}">Back to your place in the town</a></p>`);
    }
    if (found && primaryTopic) {
      const primaryOf = window.BILL_CATALOG_PRIMARY_TOPICS || {};
      const impactRank = new Map((window.BILL_CATALOG_IMPACT_ORDER || []).map((page, index) => [page, index]));
      const rank = (b) => impactRank.get(b.page) ?? impactRank.size;
      const entries = [...new Map(window.AGENDA.categories().flatMap((c) => c.bills).map((b) => [b.page, b])).values()];
      const bills = entries.filter((b) => primaryOf[b.page] === primaryTopic.id).sort((a, b) => rank(a) - rank(b));
      const i = bills.findIndex((b) => b.page === found.bill.page);
      const prev = i > 0 ? bills[i - 1] : null;
      const next = i >= 0 ? bills[i + 1] : null;
      const from = params.get("from");
      const fromQuery = from && /^[a-z]+$/.test(from) ? `&from=${from}` : "";
      const topicName = esc(primaryTopic.name);
      const nav = document.getElementById("bill-prev-next");
      nav.setAttribute("aria-label", `Proposals in ${primaryTopic.name}`);
      nav.innerHTML =
        `${prev ? `<a class="track-link" href="law.html?bill=${esc(prev.page)}${fromQuery}">${window.trackIcon("prev")} <span><span class="track-label">Previous in ${topicName}</span>${esc(prev.name)}</span></a>` : "<span></span>"}` +
        `${next ? `<a class="track-link track-link-next" href="law.html?bill=${esc(next.page)}${fromQuery}"><span><span class="track-label">Next in ${topicName}</span>${esc(next.name)}</span> ${window.trackIcon("next")}</a>` : "<span></span>"}`;
    } else {
      const nav = document.getElementById("bill-prev-next");
      if (nav) nav.remove();
    }
    const printNote = document.getElementById("print-note");
    if (printNote) printNote.textContent = bill
      ? `${pageUrl("&tab=text")} · ${SITE_NAME} model text${AS_OF ? ` as of ${AS_OF}` : ""}. ${DRAFT_LABEL} Nothing here is enacted law.`
      : `${pageUrl()} · ${SITE_NAME}. Nothing here is enacted law.`;
  }

  function renderNoText(found) {
    const b = found.bill;
    renderHeader({ title: b.name }, found, null);
    const stage = window.AGENDA.stages().find((s) => s.n === b.stage);
    const metaEl = document.getElementById("law-meta");
    if (stage) {
      metaEl.innerHTML = `<span class="law-stage-line">${esc(stage.explain)}</span>` +
        (b.method ? `<span class="law-method-line">${esc(b.method)}</span>` : "");
      metaEl.hidden = false;
    }
    removeEls("#bill-reading", "#law-read-link", "#related-bills", "#back-to-top");
    document.querySelector(".law-header-bill").classList.add("is-single", "is-no-text");
  }

  function removeEls(...sel) {
    for (const s of sel) { const el = document.querySelector(s); if (el) el.remove(); }
  }

  function renderNotFound() {
    const title = "Bill not found";
    document.title = `${title} — ${SITE_NAME}`;
    document.getElementById("law-title").textContent = title;
    removeEls(".tab-row", "#panel-text", "#crumbs", "#bill-prev-next", "#related-bills");
    document.querySelector(".law-header-bill").classList.add("is-single");
    const panel = document.getElementById("panel-policy");
    const reading = document.getElementById("bill-reading");
    if (reading) reading.replaceWith(panel);
    panel.hidden = false;
    panel.removeAttribute("role");
    panel.removeAttribute("aria-labelledby");
    panel.innerHTML = `<p class="law-summary">No bill on this site has the address “${esc(billSlug)}”. ` +
      `Browse <a href="bills.html">all bills</a>, or <a href="search.html?q=${encodeURIComponent(billSlug)}">search for “${esc(billSlug)}”</a>.</p>`;
    const top = document.getElementById("back-to-top");
    if (top) top.remove();
  }

  let printState = null;
  window.addEventListener("beforeprint", () => {
    if (printState) return;
    printState = ["law-provenance", "bill-reading", "law-sources"]
      .map((id) => document.getElementById(id))
      .filter((el) => el && !el.hidden)
      .map((el) => [el, el.open]);
    printState.forEach(([el]) => { el.open = true; });
  });
  window.addEventListener("afterprint", () => {
    if (!printState) return;
    printState.forEach(([el, open]) => { el.open = open; });
    printState = null;
  });

  window.siteNeeds(`bill:${billSlug}`, "refs", `sources:${billSlug}`);
  window.siteReady(() => {
    const movedTo = window.AGENDA.movedTo(billSlug);
    if (movedTo) {
      const url = new URL(window.location.href);
      url.searchParams.set("bill", movedTo);
      window.location.replace(url.href);
      return;
    }
    trackHeader();
    const own = (obj, key) => (Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined);
    const bill = own(window.SITE_DATA.bills, billSlug);
    const linkData = own(window.SITE_DATA.links || {}, billSlug);
    const links = linkData && linkData.policyReady === true ? linkData : null;
    const meta = (window.SITE_DATA.billsIndex || []).find((b) => b.slug === billSlug) || { slug: billSlug, title: billSlug };
    const found = window.AGENDA.findBill(billSlug);
    if (found && document.body.dataset.billPages === "1" && !document.body.dataset.bill) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete("bill");
        url.pathname = url.pathname.replace(/[^/]*$/, `bill-${found.bill.page}.html`);
        history.replaceState(null, "", url);
      } catch (err) { }
    }
    if (!bill) {
      if (found) renderNoText(found);
      else renderNotFound();
      return;
    }
    BILL = bill;
    document.getElementById("bill-reading").hidden = false;
    renderHeader(meta, found, bill);
    const single = !links;
    if (links) {
      document.querySelector(".tab-row").hidden = false;
      renderPolicyTab(bill, links);
    }
    else {
      initialTab = "text";
      removeEls(".tab-row", "#panel-policy");
      const text = document.getElementById("panel-text");
      text.removeAttribute("role");
      text.removeAttribute("aria-labelledby");
      document.querySelector(".law-header-bill").classList.add("is-single");
    }
    const pointed = new Set();
    document.querySelectorAll("#panel-policy .zoom-section[data-anchor]").forEach((s) => { if (s.querySelector(".zoom-point")) pointed.add(s.dataset.anchor); });
    renderTextTab(bill, (a) => pointed.has(a), single);
    const bills = siteBills();
    linkRefs(document.getElementById("panel-text"), bills);
    linkRefs(document.getElementById("panel-policy"), bills);
    renderRelated(bill, bills);
    wireBackToTop(bill);
    const hashEl = hashAnchor ? document.getElementById(hashAnchor) : null;
    const hashInText = !!(hashEl && hashEl.closest("#panel-text"));
    if (!params.get("tab") || !["policy", "text"].includes(initialTab) || !document.getElementById(`panel-${initialTab}`)) {
      initialTab = hashInText || hashAnchor === "bill-reading" || single ? "text" : "policy";
    }
    wireTabs();
    wireFindInPage();
    wireNarrow();
    activate(initialTab, null, !!(hashInText || hashAnchor === "bill-reading" || focusSec || ["text", "policy"].includes(params.get("tab"))));
    if (hashInText) {
      activate("text", hashAnchor);
      markQuery(document.getElementById(hashAnchor), query);
    } else if (focusSec) {
      openOnLoadSection();
      if (initialTab === "text") markQuery(document.getElementById(focusSec), query);
    }
    wireCurrentSection();
  });
})();
