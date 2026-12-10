(function () {
  const params = new URLSearchParams(window.location.search);
  const PAGE = 60;
  const PARTIAL_BELOW = 3;
  const BILL_TITLE_WORD = 4;
  const VOCAB_FLOOR = 2;
  const CONFIDENT_RATIO = 5;
  const STOP = new Set(["the", "a", "an", "of", "and", "act", "to", "in", "for", "all", "on", "or", "by", "with"]);
  const EXAMPLES = ["overdraft", "wetlands", "recusal", "child care", "climate"];
  const INTEGRITY_SUBJECTS = {
    executive: "financial conflicts",
    congressional: "every vote that could change the asset's value",
    judiciary: "checked against the companies in every case",
    candidate: "cannot pay a company the candidate or a relative has a stake in",
  };
  const CLIMATE_SUBJECTS = {
    grid: "match their power with clean energy",
    cleanelectricity: "back a rising share of their sales with clean power",
    cleanenergyspeed: "cannot ban a clean energy project",
    cleanindustry: "for each extra ton of carbon",
    energyfairmarket: "new federal vehicles move to zero-emission",
    "clean-transportation-act": "greenhouse-gas limits of the repealed 2024 standards",
    "floods-and-fires-act": "floods, wildfires, storm surge, and extreme heat",
  };
  const SUBJECT_ALIASES = new Map([
    ["climate", CLIMATE_SUBJECTS],
    ["climate change", CLIMATE_SUBJECTS],
    ["corruption", INTEGRITY_SUBJECTS],
    ["political corruption", INTEGRITY_SUBJECTS],
    ["conflicts of interest", { executive: INTEGRITY_SUBJECTS.executive,
      congressional: INTEGRITY_SUBJECTS.congressional, judiciary: INTEGRITY_SUBJECTS.judiciary }],
    ["stock trading", { executive: "stock trading", congressional: "Stocks and similar investments" }],

  ]);

  const TYPES = [
    { id: "all", label: "All" },
    { id: "place", label: "Places" },
    { id: "card", label: "Proposals" },
    { id: "bill", label: "Bills, amendments, and rules" },
    { id: "section", label: "Sections" },
    { id: "page", label: "Articles" },
    { id: "bullet", label: "Policy points" },
    { id: "note", label: "Why this? notes" },
  ];
  const NO_STEM = new Set(["news", "series", "species", "means", "this", "its", "has", "was", "does",
    "less", "unless", "across", "whereas", "always", "perhaps", "thus", "status", "bus", "gas", "plus",
    "bonus", "census", "focus", "virus", "lens"]);
  const SEP = "[-.\\s]";
  let corpus = null;
  let types = null;
  let vocab = null;
  let shown = PAGE;
  let type = TYPES.some((t) => t.id === params.get("type")) ? params.get("type") : "all";
  let lastQuery = "";
  let exact = params.get("exact") === "1";
  let hybrid = null;
  let hybridChecked = false;
  let byHybridKey = null;
  let modelState = "idle";
  function conceptEngine() {
    if (!hybridChecked) {
      hybridChecked = true;
      try {
        hybrid = window.SearchHybrid.engine(window.SITE_DATA, window.TOWN_CARDS);
        byHybridKey = new Map(corpus.map((row, i) => [window.SearchHybrid.keyOf(row.e, i), row]));
      } catch (error) {
        console.warn("Concept search unavailable; using word search.", error);
      }
    }
    return hybrid;
  }

  function loadModel() {
    if (modelState !== "idle") return;
    modelState = "loading";
    const load = src => new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      const timer = setTimeout(() => reject(Error("Search asset timed out")), 10000);
      script.onload = () => { clearTimeout(timer); resolve(); };
      script.onerror = () => { clearTimeout(timer); reject(Error("Search asset unavailable")); };
      document.head.appendChild(script);
    });
    Promise.all([load("assets/search/tokenizers-0.2.0.js?v=3281e378af"), load("assets/search/potion-389b9f64.js?v=14028ca650")])
      .then(() => { hybrid.enableSemantic(); modelState = "ready"; })
      .catch(() => { modelState = "unavailable"; })
      .then(() => {
        const mount = window.document?.getElementById("search-results");
        if (!mount || mount.dataset.searchState !== "loading") return;
        const focus = document.activeElement;
        if (mount.contains(focus)) {
          mount.dataset.searchState = modelState;
          const notice = mount.querySelector(".search-concept-status");
          if (notice?.firstChild?.nodeType === Node.TEXT_NODE) notice.firstChild.nodeValue = modelState === "ready"
            ? "Related search is ready. Search again to update these results. "
            : "Related search is unavailable. Word matches are still shown. ";
          return;
        }
        run(lastQuery, true);
      });
  }

  function missingWords(q) {
    return (q.required || []).filter((term, i) => {
      const p = q.pats[i];
      return !corpus.some(row => p.fragment.test(row.lower) || (!p.wordOnly && p.prefix.test(row.lower)));
    });
  }

  function isPrefix(q) {
    return q.pats.length <= 3 && q.pats.some(p => !p.wordOnly && !corpus.some(row => p.fragment.test(row.lower)) &&
      corpus.some(row => p.prefix.test(row.lower)));
  }

  function conceptHits(rank, full) {
    const direct = new Map(full.map(h => [h.row, h]));
    const seen = new Set();
    const first = [], later = [], groups = new Map();
    const weakLimit = full.length ? 60 : 30;
    for (const [i, r] of rank.entries()) {
      const row = byHybridKey.get(r.key);
      if (!row || seen.has(row) || (!r.supported && !direct.has(row) && i >= 12)) continue;
      seen.add(row);
      const hit = { ...(direct.get(row) || { row, full: false }), concept: !direct.has(row), weak: !r.supported, evidence: r.evidence };
      const key = groupOf(row).key;
      const count = groups.get(key) || 0;
      groups.set(key, count + 1);
      (count < 3 && first.length < weakLimit ? first : later).push(hit);
    }
    return { rows: first.concat(later.slice(0, weakLimit), full.filter(h => !seen.has(h.row))), firstCount: first.length };
  }


  const norm = (s) => (s || "").replace(/[’‘]/g, "'").replace(/ /g, " ");

  function escapeRe(t) {
    return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function words(s) {
    return s.replace(/'s\b/g, "").split(/[^a-z0-9-]+/).map((t) => t.replace(/^-+|-+$/g, "")).filter(Boolean);
  }

  function parse(q) {
    const text = norm(q).replace(/[“”]/g, '"').toLowerCase();
    const phrases = [];
    const rest = text.replace(/"([^"]*)"/g, (m, p) => {
      const w = window.splitCompounds(words(p));
      if (w.length) phrases.push(w);
      return " ";
    });
    const all = [];
    for (const w of window.splitCompounds(words(rest))) {
      const prev = all[all.length - 1];
      if (/^[a-z]$/.test(w) && !STOP.has(w) && prev && /[a-z]$/.test(prev) && !STOP.has(prev)) all[all.length - 1] = `${prev}-${w}`;
      else all.push(w);
    }
    return { all, phrases };
  }

  function termSrc(term) {
    return escapeRe(term).replace(/([a-z])-(?=[a-z])/g, `$1${SEP}`);
  }

  function forms(t) {
    if (t === "child") return ["children"];
    if (t.length === 3 && /^[a-z]+$/.test(t) && !NO_STEM.has(t)) return [t + "s", t + "es"];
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

  function aloneRe(src) {
    return new RegExp(`(?:^|[^\\w-])(?:${src})(?![\\w-])`, "i");
  }

  function pattern(term, joined) {
    const src = joined ? `(?:${joined}s?|${termSrc(term)})` : termSrc(term);
    const alt = forms(term);
    return {
      term,
      src,
      whole: joined ? new RegExp(`\\b${src}\\b`, "i") : aloneRe(src),
      prefix: new RegExp(`\\b${src}`, "i"),
      variant: alt.length ? aloneRe(alt.join("|")) : null,
      fragment: new RegExp(`\\b(?:${[src, ...alt].join("|")})\\b`, "i"),
      variantSrc: alt.join("|"),
      wordOnly: term.length <= 2,
    };
  }

  function phraseSrc(ws) {
    return ws.map((w, i) => termSrc(w) + (i < ws.length - 1 ? `(?:'s)?${SEP}${window.compoundJoined(w, ws[i + 1]) ? "*" : "+"}` : "")).join("");
  }

  function phrasePattern(ws) {
    const src = phraseSrc(ws);
    const re = new RegExp(`\\b${src}\\b`, "i");
    return { term: ws.join(" "), src, whole: re, prefix: re, variant: null, fragment: re, variantSrc: "", wordOnly: true };
  }

  function slugify(name) {
    return "bill-" + norm(name).toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function buildCorpus() {
    const data = window.SITE_DATA || {};
    const index = [...(data.searchIndex || [])];
    const topics = window.TOWN_MAP_TOPICS || [];
    const places = (window.TOWN_MAP_DATA || {}).places || [];
    const cardsByPlace = (window.TOWN_CARDS || {}).places || {};
    for (const place of places) {
      const memberships = topics.filter((topic) => topic.places.includes(place.id));
      const topic = memberships[0];
      const cards = cardsByPlace[place.id] || [];
      const context = memberships.map((member) => member.name).join(" ");
      index.push({ t: "place", title: place.name, place: place.id, topic: topic ? topic.id : "",
        text: [...(place.aliases || []), context, ...cards.map((card) => `${card.headline} ${card.today || ""} ${card.after} ${card.bill}`)].join(" ") });
      for (const card of cards) index.push({ t: "card", title: card.headline, place: place.id,
        placeName: place.name, topic: topic ? topic.id : "", card: card.id,
        text: `${card.today || ""} ${card.after} ${card.bill} ${place.name} ${context}` });
    }
    const byAnchor = {};
    for (const slug of Object.keys(data.bills || {})) {
      const map = (byAnchor[slug] = {});
      for (const s of data.bills[slug].sections) map[s.anchor] = s.body;
    }
    const notes = {};
    for (const n of ((data.notes || {}).sections || [])) notes[n.anchor] = n.body;
    const pages = data.pages || {};
    const billName = {};
    for (const slug of Object.keys(data.bills || {})) billName[slug] = data.bills[slug].title;
    for (const c of ((data.agenda || {}).categories || [])) {
      for (const b of c.bills) if (b.slug) billName[b.slug] = b.display_name || b.name;
    }
    return index.map((e) => {
      let full = null;
      if (e.t === "section") full = byAnchor[e.slug] && byAnchor[e.slug][e.anchor];
      if (e.t === "note") full = notes[e.note];
      if (e.t === "page") full = pages[e.slug] && (pages[e.slug].markdown || "").replace(/\{\{COUNTDOWN\}\}/g, "days");
      const title = norm(e.title || "");
      const body = norm(full || e.text || "");
      return { e, title, body, bill: (e.t !== "bill" && e.t !== "page" && (billName[e.slug] || e.bill)) || "", lower: (title + "\n" + body).toLowerCase().replace(/\s+/g, " ") };
    });
  }

  function buildVocab() {
    const counts = new Map();
    const always = new Set(window.compoundWords);
    for (const row of corpus) {
      for (const w of row.lower.split(/[^a-z]+/)) if (w.length >= 4) counts.set(w, (counts.get(w) || 0) + 1);
      for (const w of row.title.toLowerCase().split(/[^a-z]+/)) if (w.length >= 4) always.add(w);
    }
    const out = new Map();
    for (const [w, n] of counts) if (n >= VOCAB_FLOOR) out.set(w, n);
    for (const w of always) out.set(w, counts.get(w) || 0);
    return out;
  }

  function distance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    let before = null;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, before[j - 2] + 1);
        row[j] = d;
      }
      before = prev;
      prev = row;
    }
    return prev[b.length];
  }

  function suggest(terms, unknown) {
    if (!vocab) vocab = buildVocab();
    let changed = false;
    let confident = true;
    const fixed = terms.map((t, i) => {
      if (!unknown[i] || t.length < 4 || /[\d-]/.test(t) || vocab.has(t)) return t;
      const limit = t.length >= 9 ? 2 : 1;
      let best = null;
      let rival = null;
      for (const [w, n] of vocab) {
        const d = distance(t, w);
        if (d > limit) continue;
        const first = w[0] === t[0];
        const c = { w, d, first, n };
        if (!best || d < best.d || (d === best.d && (first > best.first || (first === best.first && n > best.n)))) {
          if (best && best.d === d && best.first === first) rival = best;
          else rival = null;
          best = c;
        } else if (d === best.d && first === best.first && (!rival || n > rival.n)) rival = c;
      }
      if (!best) return t;
      if (rival && best.n < CONFIDENT_RATIO * rival.n) confident = false;
      changed = true;
      return best.w;
    });
    return changed ? { text: fixed.join(" "), confident } : null;
  }

  function score(row, q) {
    let s = 0;
    let mask = 0n;
    let inTitle = 0;
    q.pats.forEach((p, i) => {
      let hit = 0;
      if (p.whole.test(row.title)) { hit += 6; inTitle += 1; }
      else if (p.variant && p.variant.test(row.title)) { hit += 5; inTitle += 1; }
      else if (p.fragment.test(row.title) || (!p.wordOnly && p.prefix.test(row.title))) hit += 3;
      if (p.whole.test(row.body)) hit += 3;
      else if (p.variant && p.variant.test(row.body)) hit += 2;
      else if (p.fragment.test(row.body) || (!p.wordOnly && p.prefix.test(row.body))) hit += 1;
      if (hit) mask |= p.bit;
      s += hit;
    });
    const lit = !!q.literal && row.lower.includes(q.literal);
    if (lit) s += 8;
    if (q.phraseRe && (q.phraseRe.test(row.title) || q.phraseRe.test(row.body))) s += 6;
    if (q.citeRe && row.e.t === "section" && q.citeRe.test(row.title)) s += 100;
    if (row.e.t === "bill") s += 1;
    const named = row.e.t === "bill" && q.titleMayOmit && inTitle >= q.pats.length - 1;
    const full = lit || named || (q.pats.length > 0 && mask === q.fullMask);
    if (full && row.e.t === "bill") s += inTitle * BILL_TITLE_WORD;
    return { s, mask, full, billTitleHits: full && row.e.t === "bill" ? inTitle : 0 };
  }

  function bits(n) {
    let c = 0;
    for (; n; n &= n - 1n) c += 1;
    return c;
  }

  function groupOf(row) {
    const e = row.e;
    if (e.t === "page") return { key: "pages", slug: null, name: "Articles on this site" };
    if (e.t === "place" || e.t === "card") return { key: `place:${e.place}`, slug: null, name: e.placeName || e.title,
      href: townHref(e) };
    if (e.t === "bill") return { key: `bill:${e.slug || e.title}`, slug: e.page, name: e.title };
    return { key: `bill:${e.slug}`, slug: e.slug, name: row.bill };
  }

  function compile(raw) {
    const q = (raw || "").trim();
    const cite = q.match(/^(?:§+|sec(?:tion|\.)?)\s*(\d+[a-z]?(?:-\d+[a-z]*)*)\.?$/i);
    if (cite) {
      const num = cite[1].toLowerCase();
      const pats = [{ ...pattern(num), wordOnly: true, bit: 1n }];
      return { pats, fullMask: 1n, literal: "", phraseRe: null, partialOk: false, titleMayOmit: false,
        citeRe: new RegExp(`^(?:§+|sec(?:tion|\\.)?)\\s*${escapeRe(num)}(?![\\w-])`, "i") };
    }
    const { all, phrases } = parse(q);
    const terms = all.filter((t) => !STOP.has(t));
    const required = terms.length || phrases.length ? terms : all;
    const literal = /[.§]/.test(q) ? norm(q).toLowerCase().replace(/\s+/g, " ") : "";
    const pats = required.map((t, i) => pattern(t, window.compoundJoined(t, required[i + 1]) || window.compoundJoined(required[i - 1], t))).concat(phrases.map(phrasePattern));
    pats.forEach((p, i) => { p.bit = 1n << BigInt(i); });
    if (pats.length > 1) for (const p of pats) if (!p.wordOnly && corpus.some((row) => p.fragment.test(row.lower))) p.wordOnly = true;
    const phraseRe = all.length > 1 ? aloneRe(phraseSrc(all)) : null;
    return { pats, fullMask: (1n << BigInt(pats.length)) - 1n, literal, phraseRe, citeRe: null, partialOk: pats.length > 1 && !literal, titleMayOmit: pats.length >= 3 && !literal && !phrases.length, required };
  }

  function find(q) {
    const scored = corpus.map((row) => ({ row, ...score(row, q) })).filter((h) => h.s > 0 && (h.full || h.mask));
    const full = scored.filter((h) => h.full).sort((a, b) => b.billTitleHits - a.billTitleHits || b.s - a.s);
    let partial = [];
    const legislativeFull = full.filter((h) => h.row.e.t !== "place" && h.row.e.t !== "card");
    if (q.partialOk && legislativeFull.length < PARTIAL_BELOW) {
      const billMask = {};
      for (const h of scored) { const k = groupOf(h.row).key; billMask[k] = (billMask[k] || 0n) | h.mask; }
      partial = scored.filter((h) => !h.full).map((h) => ({ ...h, tier: billMask[groupOf(h.row).key] === q.fullMask ? 1 : 2 }))
        .sort((a, b) => a.tier - b.tier || bits(b.mask) - bits(a.mask) || b.s - a.s);
    }
    return { full, partial };
  }

  function subjectOf(raw) {
    const key = norm(raw).toLowerCase().trim().replace(/\s+/g, " ");
    const extra = window.SITE_DATA?.searchHybrid?.subjects || {};
    return SUBJECT_ALIASES.get(key) || (Object.prototype.hasOwnProperty.call(extra, key) ? extra[key] : null);
  }

  function subjectPassage(aliases, row) {
    if (row.e.t !== "bill" || !Object.prototype.hasOwnProperty.call(aliases, row.e.page)) return "";
    const passage = norm(aliases[row.e.page]).toLowerCase();
    return row.lower.includes(passage) ? passage : "";
  }

  function relatedBills(raw, direct) {
    const aliases = subjectOf(raw);
    if (!aliases) return [];
    const seen = new Set(direct.map((h) => h.row));
    return corpus.filter((row) => !seen.has(row) && subjectPassage(aliases, row))
      .map((row) => ({ row, full: true, related: subjectPassage(aliases, row) }));
  }

  function leadWithSubject(raw, cq, full, partial, related) {
    const aliases = subjectOf(raw);
    if (!aliases) return { full, partial, related };
    const named = full.filter((h) => h.row.e.t === "bill" && h.billTitleHits >= cq.pats.length);
    const rest = full.filter((h) => !named.includes(h));
    const lead = rest.filter((h) => subjectPassage(aliases, h.row))
      .concat(partial.filter((h) => subjectPassage(aliases, h.row))
        .map((h) => ({ ...h, full: true, tier: undefined, related: subjectPassage(aliases, h.row) })), related);
    const led = new Set(lead.map((h) => h.row));
    return {
      full: named.concat(lead, rest.filter((h) => !led.has(h.row))),
      partial: partial.filter((h) => !led.has(h.row)),
      related: [],
    };
  }

  function snippet(text, pats, literal, len) {
    const width = len || 240;
    let at = -1;
    if (literal) at = text.toLowerCase().indexOf(literal);
    for (const p of pats) {
      for (const re of [p.wordOnly ? p.fragment : p.prefix, p.fragment]) {
        const m = re && text.match(re);
        if (m && m.index !== undefined && (at < 0 || m.index < at)) at = m.index;
      }
    }
    if (at < 0) return text.slice(0, width) + (text.length > width ? "…" : "");
    const start = Math.max(0, at - 90);
    const cut = text.slice(start, start + width);
    return (start > 0 ? "…" : "") + cut.trim() + (start + width < text.length ? "…" : "");
  }

  function clean(t) {
    return window.plainText ? window.plainText(t) : (window.stripMd ? window.stripMd(t) : t);
  }

  function highlight(text, pats, literal) {
    let out = window.escapeHtml(text);
    const parts = [];
    for (const p of pats) {
      parts.push(`\\b${p.src}${p.wordOnly ? "\\b" : ""}`);
      if (p.variantSrc) parts.push(`\\b(?:${p.variantSrc})\\b`);
    }
    if (literal) parts.unshift(escapeRe(window.escapeHtml(literal)));
    if (!parts.length) return out;
    const re = new RegExp(`(${parts.join("|")})`, "ig");
    return out.split(/(&[a-z#0-9]+;)/i).map((seg) => (/^&[a-z#0-9]+;$/i.test(seg) ? seg : seg.replace(re, "<mark>$1</mark>"))).join("");
  }

  function townHref(entry) {
    const query = new URLSearchParams();
    if (entry.topic) query.set("topic", entry.topic);
    query.set("place", entry.place);
    if (entry.card) query.set("card", entry.card);
    return `town.html?${query}`;
  }

  function href(entry, q) {
    if (entry.t === "place" || entry.t === "card") return townHref(entry);
    const qq = q ? `&q=${encodeURIComponent(q)}` : "";
    if (entry.t === "page") {
      const routes = { home: "three-promises.html", about: "about.html", entry: "index.html", reading: "read.html" };
      return Object.prototype.hasOwnProperty.call(routes, entry.slug) ? routes[entry.slug] : `page.html?p=${encodeURIComponent(entry.slug)}`;
    }
    if (entry.t === "bill") {
      return `law.html?bill=${entry.page}&from=search`;
    }
    const sec = entry.anchor ? `&sec=${encodeURIComponent(entry.anchor)}&open=1` : "";
    const why = entry.t === "note" && entry.note ? `&why=${encodeURIComponent(entry.note)}` : "";
    return `law.html?bill=${entry.slug}&from=search${sec}${why}${qq}`;
  }

  function kind(entry) {
    if (entry.t === "bill") {
      const found = window.AGENDA.findBill(entry.page);
      const name = found ? { bill: "Bill", amendment: "Constitutional amendment", rules: "House and Senate rules" }[window.AGENDA.kindWord(found.bill)] : "Bill";
      return entry.slug ? name : `${name} · Platform, text not yet published`;
    }
    return { place: "Town place", card: "Proposal", section: "Section", page: "Article", bullet: "Policy point", note: "Why this? note" }[entry.t] || "";
  }

  function setUrl(q) {
    try {
      const url = new URL(window.location);
      if (q) url.searchParams.set("q", q); else url.searchParams.delete("q");
      if (type !== "all") url.searchParams.set("type", type); else url.searchParams.delete("type");
      if (exact && q) url.searchParams.set("exact", "1"); else url.searchParams.delete("exact");
      history.replaceState(null, "", url);
    } catch (err) { }
  }

  function emptyState() {
    return `<p class="search-empty">Try one of these:</p><ul class="search-chips">${EXAMPLES.map((x) =>
      `<li><a href="search.html?q=${encodeURIComponent(x)}" data-example="${window.escapeHtml(x)}">${window.escapeHtml(x)}</a></li>`).join("")}</ul>`;
  }

  function filters(counts) {
    return `<div class="search-tools" role="group" aria-label="Filter by type"><span class="search-control-label" aria-hidden="true">Filter:</span>${TYPES.filter((t) => t.id === "all" || counts[t.id]).map((t) => {
      const n = t.id === "all" ? counts.all : counts[t.id];
      return `<button type="button" class="search-filter" data-type="${t.id}" aria-pressed="${t.id === type}">${t.label} (${n})</button>`;
    }).join("")}</div>`;
  }

  function jumps(counts) {
    const available = TYPES.filter((t) => t.id !== "all" && counts[t.id]);
    if (type !== "all" || available.length < 2) return "";
    return `<div class="search-jumps" role="group" aria-label="Jump to first result of a type"><span class="search-control-label" aria-hidden="true">Jump to first:</span>${available.map((t) =>
      `<button type="button" class="search-jump" data-jump="${t.id}" aria-label="Jump to first result in ${t.label}">${t.label}</button>`).join("")}</div>`;
  }

  function groupsHtml(rows, q, pats, literal) {
    const groups = [];
    const byKey = {};
    for (const h of rows) {
      const g = groupOf(h.row);
      if (!byKey[g.key]) {
        byKey[g.key] = { ...g, rows: [] };
        groups.push(byKey[g.key]);
      }
      byKey[g.key].rows.push(h);
    }
    return groups.map((g) => {
      const groupHref = g.href || (g.slug ? `law.html?bill=${g.slug}&from=search` : "");
      const title = groupHref ? `<a href="${window.escapeHtml(groupHref)}">${window.escapeHtml(g.name)}</a>` : window.escapeHtml(g.name);
      return `<section class="search-group"><h2 class="search-group-title">${title}<span class="search-group-count">${g.rows.length} result${g.rows.length === 1 ? "" : "s"}</span></h2>` +
        g.rows.map(({ row, full, related, concept, weak, evidence }) => {
          const e = row.e;
          const body = clean(e.t === "page" ? row.body
            .replace(/^\s*#{1,6}\s+/gm, "")
            .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") : row.body);
          const offset = evidence ? body.toLowerCase().indexOf(clean(evidence).toLowerCase()) : -1;
          const start = Math.max(0, body.lastIndexOf(" ", Math.max(0, offset - 96)) + 1);
          const end = start + 400 >= body.length ? body.length : body.lastIndexOf(" ", start + 400);
          const excerpt = offset >= 0 ? (start ? "…" : "") + body.slice(start, end) +
            (end < body.length ? "…" : "") : snippet(body, related ? [] : pats, related || literal);
          return `<a class="result" data-result-type="${e.t}" href="${href(e, q)}">
            <div class="result-kind">${window.escapeHtml(kind(e) + (related ? " · related subject" : concept ? (weak ? " · weak related result" : " · related result") : full ? "" : " · partial match"))}</div>
            <div class="result-title">${highlight(clean(row.title), pats, literal)}</div>
            <div class="result-text">${highlight(excerpt, pats, literal)}</div>
          </a>`;
        }).join("") + `</section>`;
    }).join("");
  }

  function run(raw, keepShown, jumpType) {
    const mount = document.getElementById("search-results");
    let q = window.clipQuery(raw).trim();
    lastQuery = q;
    mount.dataset.searchState = "direct";
    if (!keepShown) shown = PAGE;
    if (!corpus) {
      corpus = buildCorpus();
      types = new Set(corpus.map((row) => row.e.t));
      if (!types.has(type)) type = "all";
    }
    setUrl(q);
    let cq = compile(q);
    if (!cq.pats.length && !cq.literal) {
      mount.innerHTML = emptyState();
      return;
    }
    let { full, partial } = find(cq);
    let related = relatedBills(q, full.concat(partial));
    let suggestion = "";
    const typed = q;
    if (cq.required && !related.length) {
      const reqPats = cq.pats.slice(0, cq.required.length);
      const unknown = reqPats.map((p) => !p.wordOnly && !corpus.some((row) => p.prefix.test(row.lower) || p.fragment.test(row.lower)));
      const fix = unknown.some(Boolean) ? suggest(cq.required, unknown) : null;
      const fixCq = fix && fix.text !== cq.required.join(" ") ? compile(fix.text) : null;
      const fixed = fixCq ? find(fixCq) : null;
      if (fixed && fixed.full.length) {
        const text = fix.text;
        const link = (query, attrs) => `<a href="search.html?q=${encodeURIComponent(query)}${attrs.exact ? "&amp;exact=1" : ""}" ${attrs.data}>${window.escapeHtml(query)}</a>`;
        if (fix.confident && !exact && full.length < PARTIAL_BELOW && fixed.full.length > full.length) {
          suggestion = `<p class="search-suggest search-corrected">Showing results for ${link(text, { data: `data-example="${window.escapeHtml(text)}"` })}. ` +
            `Search instead for ${link(typed, { exact: true, data: `data-exact="${window.escapeHtml(typed)}"` })}.</p>`;
          q = text;
          cq = fixCq;
          ({ full, partial } = fixed);
          related = relatedBills(q, full.concat(partial));
        } else {
          suggestion = `<p class="search-suggest">Did you mean ${link(text, { data: `data-example="${window.escapeHtml(text)}"` })}?</p>`;
        }
      }
    }
    ({ full, partial, related } = leadWithSubject(q, cq, full, partial, related));
    let conceptNotice = "";
    let conceptFirstCount = null;
    const engine = !exact && !suggestion && !subjectOf(q) ? conceptEngine() : null;
    const namedKeys = engine && !/["“”]/.test(q) ? engine.exactName(q) : [];
    if (namedKeys.length) {
      const namedRows = namedKeys.map(k => byHybridKey.get(k)).filter(Boolean);
      const namedSet = new Set(namedRows);
      full = namedRows.map(row => ({ row, full: true })).concat(full.filter(h => !namedSet.has(h.row)));
      partial = partial.filter(h => !namedSet.has(h.row));
    } else if (engine && !/[§]|\b(?:U\.S\.C\.|C\.F\.R\.)/i.test(q) && !cq.citeRe && !/["“”]/.test(q) &&
        !/\b(?:sec(?:tion)?\.?)\s*\d/i.test(q) &&
        !full.some(h => h.row.e.t === "bill" && h.billTitleHits >= cq.pats.length) &&
        !(cq.pats.length <= 2 && (full.length || partial.length) && !missingWords(cq).length) &&
        !isPrefix(cq)) {
      try {
        const directCount = full.length;
        const rank = engine.rank(q);
        const concept = conceptHits(rank, full);
        full = concept.rows;
        conceptFirstCount = concept.firstCount;
        partial = [];
        related = [];
        loadModel();
        mount.dataset.searchState = modelState;
        const msg = modelState === "loading" ? "Finding related results… Word matches are available now."
          : modelState === "unavailable" ? "Related search is unavailable. Showing word-based results."
          : "Related results are suggestions, not statements that a proposal covers your question.";
        conceptNotice = `<p class="search-concept-status" role="status">${directCount ? "" : "No direct word match found. "}${msg} <a href="search.html?q=${encodeURIComponent(typed)}&amp;exact=1" data-exact="${window.escapeHtml(typed)}">Search only the words typed.</a></p>`;
      } catch (error) {
        console.warn("Concept search unavailable; using word search.", error);
      }
    }
    const missing = partial.length || conceptNotice ? missingWords(cq) : [];
    const missingNotice = missing.length ? ` No word match for ${missing.map(w => "“" + window.escapeHtml(w) + "”").join(", ")}.` : "";
    if (conceptNotice && missingNotice) conceptNotice = conceptNotice.replace("</p>", missingNotice + "</p>");
    const hits = full.concat(partial, related);
    if (!hits.length) {
      mount.innerHTML = conceptNotice + `<p class="search-empty">${modelState === "loading" && conceptNotice ? "No word matches yet." : "Nothing matched “" + window.escapeHtml(typed) + "”."}</p>${suggestion}` +
        `<p class="search-empty"><a href="bills.html">Browse the bills by topic instead.</a></p>`;
      return;
    }
    const counts = { all: hits.length };
    for (const h of hits) counts[h.row.e.t] = (counts[h.row.e.t] || 0) + 1;
    if (type !== "all" && !counts[type]) { type = "all"; setUrl(typed); }
    const keep = (h) => type === "all" || h.row.e.t === type;
    const fullShown = full.filter(keep);
    const partialShown = partial.filter(keep);
    const relatedShown = related.filter(keep);
    const total = fullShown.length + partialShown.length + relatedShown.length;
    if (jumpType) {
      const first = fullShown.concat(partialShown, relatedShown).findIndex((h) => h.row.e.t === jumpType);
      if (first >= 0) shown = Math.max(shown, Math.ceil((first + 1) / PAGE) * PAGE);
    }
    const pageSize = conceptFirstCount !== null && conceptFirstCount > 0 && type === "all" && shown === PAGE && !jumpType
      ? Math.min(shown, conceptFirstCount) : shown;
    const fullPage = fullShown.slice(0, pageSize);
    const partialPage = partialShown.slice(0, Math.max(0, pageSize - fullPage.length));
    const relatedPage = relatedShown.slice(0, Math.max(0, pageSize - fullPage.length - partialPage.length));
    const onPage = fullPage.length + partialPage.length + relatedPage.length;
    const count = total > onPage
      ? `Showing ${onPage} of ${total} results`
      : `${total} result${total === 1 ? "" : "s"}`;
    const fullKeys = new Set(fullPage.map((h) => groupOf(h.row).key));
    const joined = partialPage.filter((h) => fullKeys.has(groupOf(h.row).key));
    const apart = partialPage.filter((h) => !fullKeys.has(groupOf(h.row).key));
    const partialKeys = new Set(apart.map((h) => groupOf(h.row).key));
    const relatedFull = relatedPage.filter((h) => fullKeys.has(groupOf(h.row).key));
    const relatedPartial = relatedPage.filter((h) => partialKeys.has(groupOf(h.row).key));
    const relatedApart = relatedPage.filter((h) => !fullKeys.has(groupOf(h.row).key) && !partialKeys.has(groupOf(h.row).key));
    let partialHtml = "";
    if (apart.length) {
      const tiers = new Set(apart.map((h) => h.tier));
      const which = [tiers.has(1) ? "bills with every word, but not all in one section" : "", tiers.has(2) ? "results with some of the words" : ""].filter(Boolean).join(", then ");
      partialHtml = `<p class="search-count search-partial">${fullShown.some((h) => !h.related) ? "Partial matches" : "No result has every word in one section. Partial matches"}: ${which}.${missingNotice}</p>` +
        groupsHtml(apart.concat(relatedPartial), q, cq.pats, cq.literal);
    }
    mount.innerHTML = `${suggestion}${conceptNotice}${filters(counts)}<p class="search-count" aria-live="polite">${count}</p>${jumps(counts)}` +
      groupsHtml(fullPage.concat(joined, relatedFull), q, cq.pats, cq.literal) + partialHtml +
      groupsHtml(relatedApart, q, cq.pats, cq.literal) +
      (total > onPage ? `<button type="button" class="btn search-more" data-more data-next-page="${onPage + PAGE}">Show ${Math.min(PAGE, total - onPage)} more</button>` : "");
  }

  window.siteNeeds("search");
  window.siteReady(() => {
    const box = document.getElementById("search-box");
    const form = document.getElementById("search-form");
    const mount = document.getElementById("search-results");
    const initial = window.clipQuery(params.get("q"));
    box.maxLength = window.MAX_QUERY;
    box.value = initial;
    run(initial);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (window.clipQuery(box.value).trim() !== lastQuery) exact = false;
      run(box.value);
    });
    let timer = null;
    box.addEventListener("input", () => {
      clearTimeout(timer);
      exact = false;
      const v = box.value.trim();
      if (!v) { run(""); return; }
      timer = setTimeout(() => { if (v.length >= 2) run(box.value); }, 150);
    });
    mount.addEventListener("click", (e) => {
      const ex = e.target.closest("[data-example]");
      if (ex) { e.preventDefault(); exact = false; box.value = ex.dataset.example; run(box.value); return; }
      const asTyped = e.target.closest("[data-exact]");
      if (asTyped) { e.preventDefault(); exact = true; box.value = asTyped.dataset.exact; run(box.value); return; }
      const f = e.target.closest("[data-type]");
      if (f) {
        type = f.dataset.type;
        run(lastQuery);
        const selected = mount.querySelector(`.search-filter[data-type="${type}"]`);
        if (selected) selected.focus();
        return;
      }
      const jump = e.target.closest("[data-jump]");
      if (jump) {
        const jumpType = jump.dataset.jump;
        const selector = `.result[data-result-type="${jumpType}"]`;
        if (!mount.querySelector(selector)) run(lastQuery, true, jumpType);
        const target = mount.querySelector(selector);
        if (target) {
          target.focus({ preventScroll: true });
          target.scrollIntoView({ block: "start", behavior: "instant" });
        }
        return;
      }
      const more = e.target.closest("[data-more]");
      if (more) { shown = Number(more.dataset.nextPage); run(lastQuery, true); }
    });
    box.focus();
  });
})();
