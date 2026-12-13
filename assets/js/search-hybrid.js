(function (root) {
  "use strict";
  const stop = new Set("a an and are as at be been being but by can could did do does doing for from had has have how i if in into is it its may me might my no not of on or our shall should so than that the their them then there these they this those to too under up us was we were what when where which who why will with would you your act section".split(" "));
  const norm = s => String(s || "").normalize("NFKC").replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}]+/gu, " ").toLowerCase().trim();
  const tokenize = s => norm(s).split(/ +/).filter(Boolean);
  const clean = s => String(s || "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_#`]/g, " ").replace(/\s+/g, " ").trim();
  const nameNorm = s => norm(s).replace(/^the /, "").replace(/ act$/, "");
  const keyOf = (e, index) => {
    if (e.t === "bill") return e.page;
    if (e.t === "section") return e.slug + "#" + e.anchor;
    if (e.t === "page") return "@" + e.slug;
    if (e.t === "card") return "%" + e.place + "/" + e.card;
    if (e.t === "note") return e.slug + "#note:" + e.note;
    if (e.t === "bullet") return e.slug + "#bullet:" + index;
    return null;
  };
  function documents(data, cards, aliases) {
    const bills = new Map(data.searchIndex.filter(e => e.t === "bill").map(e => [e.page, e]));
    const notes = new Map((data.notes?.sections || []).map(n => [n.anchor, n.body]));
    const docs = data.searchIndex.map((e, i) => {
      const key = keyOf(e, i);
      const common = { key, id: key, type: e.t, title: e.title, name: e.name || "", parent: "", aliases: "", body: clean(e.text) };
      if (e.t === "bill") return { ...common, bill: e.page, aliases: (aliases[e.page] || []).join(" ") };
      if (e.t === "section") {
        const s = data.bills[e.slug]?.sections.find(s => s.anchor === e.anchor);
        const b = bills.get(e.slug);
        if (!s || !b) throw Error("Missing public section " + key);
        return { ...common, bill: e.slug, title: clean(e.title), body: clean(s.body), parent: b.title, source: s.body };
      }
      if (e.t === "page") return { ...common, body: clean(data.pages[e.slug].markdown), source: data.pages[e.slug].markdown };
      if (e.t === "note" || e.t === "bullet") return { ...common, bill: e.slug, parent: bills.get(e.slug)?.title || "", body: clean(e.t === "note" ? notes.get(e.note) : e.text) };
      throw Error("Unsupported search result type " + e.t);
    });
    for (const [place, list] of Object.entries(cards.places)) for (const c of list) {
      const key = "%" + place + "/" + c.id;
      docs.push({ key, id: key, type: "card", title: c.headline, body: clean((c.today || "") + " " + c.after), parent: c.bill, aliases: "", name: "" });
    }
    if (new Set(docs.map(d => d.key)).size !== docs.length) throw Error("Duplicate search destinations");
    return docs;
  }
  function sourcePassages(data, cards, docs, links) {
    const byKey = new Map(docs.map(d => [d.key, d]));
    const bills = new Map(data.agenda.categories.flatMap(c => c.bills).map(b => [b.page, b]));
    const passages = [];
    const sentences = b => (b.overview?.summary || b.plan_summary || "").split(/(?<=[.!?])\s+/);
    for (const b of bills.values()) {
      const arr = [...sentences(b), ...(b.overview?.bullets || [])];
      for (const [i, text] of arr.entries()) if (text.trim()) passages.push({ key: b.page, id: b.page + "!" + i, body: clean(text) });
    }
    for (const l of links) {
      const b = bills.get(l.bill);
      let text;
      if (l.source === "bullet") text = b?.overview?.bullets[l.index];
      else if (l.source === "summary") text = sentences(b).find(s => s.includes(l.contains));
      else if (l.source === "card") {
        const c = cards.places[l.place]?.find(c => c.id === l.card);
        if (c?.page !== l.bill) throw Error("Card provenance drift: " + l.bill);
        text = c.headline + " " + c.after;
      }
      if (!text || text !== l.sourceText) throw Error("Search passage drift: " + l.bill + " / " + l.source);
      for (const [i, t] of l.targets.entries()) {
        const d = byKey.get(t.key);
        if (!d || d.bill !== l.bill || !norm(d.source).includes(norm(t.evidence))) throw Error("Search section evidence drift: " + t.key);
        passages.push({ key: d.key, id: d.key + "!link" + i + "-" + passages.length, body: clean(text), evidence: t.evidence });
      }
    }
    for (const d of docs.filter(d => d.type === "card")) passages.push({ key: d.key, id: d.key + "!card", body: d.body });
    return passages;
  }
  function expand(docs, passages) {
    const byKey = new Map(docs.map(d => [d.key, d]));
    return passages.map(p => {
      const d = byKey.get(p.key);
      if (!d) throw Error("Missing passage destination " + p.key);
      return { ...d, ...p };
    });
  }
  function legalPassages(docs) {
    const passages = [];
    for (const d of docs) {
      if (d.type !== "section" && d.type !== "page") continue;
      const body = d.source.replace(/~~[\s\S]+?~~/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`]/g, "")
        .replace(/^\s*\|?\s*:?-{3,}[-|: ]*$/gm, " ")
        .replace(/^\s*(?:>\s*)*(?:\d+[A-Za-z]?\.|[-*])\s+/gm, "")
        .replace(/^>\s?/gm, "").replace(/\s*\|\s*/g, " ")
        .replace(/\s+/g, " ").trim();
      const words = body.split(" ");
      for (let i = 0; i < words.length; i += 130) {
        const body = words.slice(i, i + 180).join(" ");
        passages.push({ ...d, id: d.key + "~" + i, body });
        if (i + 180 >= words.length) break;
      }
    }
    return passages;
  }
  function passageEvidence(passage, q) {
    if (!passage) return "";
    const words = passage.body.split(" ");
    const terms = new Set(tokenize(q).filter(t => !stop.has(t)));
    const matches = words.map(w => tokenize(w).some(t => terms.has(t)));
    let best = 0, bestCount = -1, count = 0;
    for (let i = 0; i < words.length; i++) {
      count += Number(matches[i]);
      if (i >= 12) count -= Number(matches[i - 12]);
      if (count > bestCount) { best = Math.max(0, i - 11); bestCount = count; }
    }
    return words.slice(best, best + 12).join(" ").replace(/[’‘]/g, "'");
  }
  function fingerprint(docs) {
    let h = 2166136261;
    for (const d of docs) {
      const text = JSON.stringify([d.key, d.id, d.title, d.name, d.body, d.parent, d.aliases]);
      for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    }
    return (h >>> 0).toString(16);
  }
  const decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  function embedding(model, Tokenizer) {
    const { dim, vocab } = model;
    const weights = new Int8Array(decode(model.weights).buffer);
    const scales = new Float32Array(decode(model.scales).buffer);
    if (weights.length !== vocab * dim || scales.length !== vocab) throw Error("Invalid Potion model shape");
    const tok = new Tokenizer(model.tokenizer, model.tokenizerConfig);
    const unk = tok.token_to_id("[UNK]");
    return { dim, embed(text) {
      const out = new Float32Array(dim);
      for (const id of tok.encode(text, { add_special_tokens: false }).ids) {
        if (id === unk) continue;
        if (id < 0 || id >= vocab) throw Error("Token outside model");
        for (let k = 0; k < dim; k++) out[k] += weights[id * dim + k] * scales[id];
      }
      const n = Math.hypot(...out);
      if (n) for (let k = 0; k < dim; k++) out[k] /= n;
      return out;
    }};
  }
  function pack(records, model, context) {
    const vectors = new Int8Array(records.length * model.dim);
    records.forEach((d, i) => {
      const v = model.embed([d.title, context ? d.parent : "", d.body].join(" "));
      vectors.set(Int8Array.from(v, x => Math.max(-127, Math.min(127, Math.round(x * 127)))), i * model.dim);
    });
    return vectors;
  }
  function packCompact(records, model, context) {
    if (model.dim % 2) throw Error("Invalid compact vector dimension");
    const vectors = new Uint8Array(records.length * model.dim / 2);
    records.forEach((d, i) => {
      const v = model.embed([d.title, context ? d.parent : "", d.body].join(" "));
      const max = Math.max(...v.map(Math.abs));
      const component = n => max ? Math.round(n / max * 7) + 7 : 7;
      for (let k = 0; k < v.length; k += 2) {
        vectors[(i * v.length + k) / 2] = component(v[k]) | (component(v[k + 1]) << 4);
      }
    });
    return vectors;
  }
  function unpackCompact(encoded, count, dim) {
    const packed = decode(encoded);
    if (dim % 2 || packed.length !== count * dim / 2) throw Error("Invalid compact vector shape");
    const vectors = new Int8Array(count * dim);
    for (let i = 0; i < count; i++) {
      const start = i * dim;
      let sum = 0;
      for (let k = 0; k < dim; k += 2) {
        const byte = packed[(start + k) / 2];
        const a = (byte & 15) - 7, b = (byte >> 4) - 7;
        if (a === 8 || b === 8) throw Error("Invalid compact vector component");
        vectors[start + k] = a;
        vectors[start + k + 1] = b;
        sum += a * a + b * b;
      }
      const scale = sum ? 127 / Math.sqrt(sum) : 0;
      for (let k = 0; k < dim; k++) vectors[start + k] = Math.round(vectors[start + k] * scale);
    }
    return vectors;
  }
  function collapse(rows) {
    const seen = new Set();
    return rows.filter(r => !seen.has(r.key) && seen.add(r.key));
  }
  function lexical(records, passage = false) {
    const idx = new root.MiniSearch({ fields: ["title", "parent", "body", "aliases", "name"], processTerm: t => stop.has(t) ? null : t, tokenize, storeFields: [] });
    idx.addAll(records);
    const keys = new Map(records.map(d => [d.id, d.key]));
    return q => collapse(idx.search(q, { boost: { title: passage ? 1.5 : 4, name: 2, parent: .55, aliases: 5, body: 1 }, combineWith: "OR",
      prefix: t => t.length >= 5, fuzzy: t => t.length >= 5 ? .16 : false }).map(r => ({ key: keys.get(r.id), id: r.id, score: r.score })));
  }
  function dense(records, packed, v) {
    if (!v.some(Boolean)) return [];
    return collapse(records.map((d, i) => {
      let score = 0;
      for (let k = 0; k < v.length; k++) score += v[k] * packed[i * v.length + k] / 127;
      return { key: d.key, id: d.id, score };
    }).sort((a, b) => b.score - a.score));
  }
  function fuse(lists, k, limit) {
    const scores = new Map();
    for (const [list, weight] of lists) list.slice(0, limit).forEach((r, i) => scores.set(r.key, (scores.get(r.key) || 0) + weight / (k + i + 1)));
    return [...scores].map(([key, score]) => ({ key, score })).sort((a, b) => b.score - a.score);
  }
  function engine(data, cards) {
    const index = data.searchHybrid;
    if (!index || index.version !== 2 || !root.MiniSearch) throw Error("Concept search index unavailable");
    const docs = documents(data, cards, index.aliases);
    const source = expand(docs, sourcePassages(data, cards, docs, index.bridges));
    const passages = legalPassages(docs);
    if (fingerprint(docs) !== index.fullFingerprint || fingerprint(source) !== index.sourceFingerprint ||
        fingerprint(passages) !== index.legalFingerprint) throw Error("Stale concept search index");
    const byKey = new Map(docs.map(d => [d.key, d]));
    const sourceById = new Map(source.map(d => [d.id, d]));
    const passageById = new Map(passages.map(d => [d.id, d]));
    const names = docs.filter(d => d.type === "bill").flatMap(d => [d.name, d.title, ...(index.aliases[d.key] || [])].map(n => ({ key: d.key, name: nameNorm(n) })));
    const named = q => names.filter(n => n.name && n.name === nameNorm(q)).map(n => n.key);
    const exactName = q => {
      const cite = q.match(/(?:§|\bsec(?:tion)?\.?)\s*(\d+[a-z]?(?:-\d+[a-z]*)*)/i);
      if (cite) return [...new Set(named(q.slice(0, cite.index)).map(k => k + "#sec-" + cite[1].toLowerCase()).filter(k => byKey.has(k)))];
      return [...new Set(named(q))];
    };
    let fullLex, sourceLex, passageLex, model, fullVec, sourceVec, passageVec;
    const structural = k => { const d = byKey.get(k); return d.type === "section" && (/\b(findings|short title|definitions|schedule|severability|construction|effective date)\b/i.test(d.title) || k.endsWith("#schedule")); };
    const operative = list => list.map((r, i) => ({ ...r, priority: i + (structural(r.key) ? 30 : 0) })).sort((a, b) => a.priority - b.priority);
    return {
      exactName,
      enableSemantic() {
        const candidate = embedding(root.SearchPotion, root.SearchTokenizer);
        fullVec = unpackCompact(index.full, docs.length, candidate.dim);
        sourceVec = new Int8Array(decode(index.source).buffer);
        passageVec = unpackCompact(index.legal, passages.length, candidate.dim);
        if (sourceVec.length !== source.length * candidate.dim) throw Error("Invalid source vector shape");
        model = candidate;
      },
      rank(q) {
        fullLex ||= lexical(docs);
        sourceLex ||= lexical(source);
        passageLex ||= lexical(passages, true);
        const l = fullLex(q), pl = sourceLex(q), cl = passageLex(q);
        const v = model?.embed(q);
        const d = v ? dense(docs, fullVec, v) : [], pd = v ? dense(source, sourceVec, v) : [];
        const cd = v ? dense(passages, passageVec, v) : [];
        if (!l.length && !pl.length && !cl.length && Math.max(pd[0]?.score || 0, cd[0]?.score || 0) < .4) return [];
        const ordinary = fuse([[operative(l), 1], [operative(d), 1]], 30, 100);
        const publicLanguage = fuse([[pl, 1], [pd, 1]], 30, 80);
        const legal = fuse([[operative(cl), 1], [operative(cd), 1]], 30, 100);
        const lexicalKeys = new Set(l.concat(pl, cl).map(r => r.key));
        const sourceHits = new Map();
        for (const r of pl.concat(pd)) if (!sourceHits.has(r.key)) sourceHits.set(r.key, sourceById.get(r.id));
        const passageHits = new Map();
        for (let i = 0; i < Math.max(cl.length, cd.length); i++) {
          for (const r of [cl[i], cd[i]]) if (r && !passageHits.has(r.key)) {
            passageHits.set(r.key, passageById.get(r.id));
          }
        }
        const denseSupport = new Set(d.concat(pd, cd).filter(r => r.score >= .4).map(r => r.key));
        const rank = fuse([[ordinary, 1], [publicLanguage, 1.5], [legal, .45]], 25, 80);
        const legalRanks = new Set(legal.map(r => r.key));
        const publicRanks = new Set(publicLanguage.slice(0, 40).map(r => r.key));
        const denseScores = new Map(cd.map(r=>[r.key,r.score]));
        const lexicalScores = new Map(cl.map(r=>[r.key,r.score]));
        const topLex = cl[0]?.score || 1;
        const topDense = Math.max(.4, cd[0]?.score || 0);
        for (const r of rank) {
          if (publicRanks.has(r.key) && sourceHits.get(r.key)?.evidence) r.score += .015;
          if (legalRanks.has(r.key)) {
            const lexical = (lexicalScores.get(r.key)||0)/topLex;
            const semantic = Math.max(0, (denseScores.get(r.key)||0) - .3) / Math.max(.1, topDense-.3);
            const agreement = Math.sqrt(lexical * semantic);
            r.score += .02 * agreement;
            if (byKey.get(r.key).type === "page" && lexical >= .7 &&
                (denseScores.get(r.key)||0) >= .55 && semantic >= .8) {
              r.score += .035 * agreement;
            }
          }
        }
        return rank.sort((a,b)=>b.score-a.score)
          .map(r => ({ ...r, evidence: sourceHits.get(r.key)?.evidence || passageEvidence(passageHits.get(r.key), q) || "",
            supported: lexicalKeys.has(r.key) || denseSupport.has(r.key) }));
      }
    };
  }
  root.SearchHybrid = { documents, sourcePassages, legalPassages, expand, fingerprint, keyOf, embedding, pack, packCompact, engine };
})(typeof window === "undefined" ? globalThis : window);
