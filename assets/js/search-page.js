(function () {
  const params = new URLSearchParams(window.location.search);
  const PAGE = 60;
  const PARTIAL_BELOW = 3;
  const BILL_TITLE_WORD = 4;
  const VOCAB_FLOOR = 2;
  const CONFIDENT_RATIO = 5;
  const STOP = new Set(["the", "a", "an", "of", "and", "act", "to", "in", "for", "all", "on", "or", "by", "with"]);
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

  let job;
  function sourceStep(){
    if(hybridChecked)return true;
    try{
      job ||= window.SearchHybrid.setup(window.SITE_DATA,window.TOWN_CARDS);
      const item=job.next();
      if(!item.done)return false;
      byHybridKey=new Map(corpus.map((row,i)=>[window.SearchHybrid.keyOf(row.e,i),row]));
      hybrid=item.value;
    }catch(error){
      console.warn("Concept search unavailable; using word search.",error);
    }
    job=null;hybridChecked=true;return true;
  }
  function conceptEngine(){while(!sourceStep()){}return hybrid;}

  let occurrence,work;
  function wordStep(){
    if(occurrence)return true;
    work ||= postings(corpus);
    const item=work.next();
    if(item.done){occurrence=item.value;work=null;}
    return !!occurrence;
  }
  function* postings(rows) {
    const map = new Map();
    for (let i=0;i<rows.length;i++){
      if(i&&!(i%24))yield;
      const row=rows[i];
      row.ordinal = i;
      function observe(text,shift){
        const lower=/[\u0130\u212a]/.test(text)?text.replace(/[A-Z]/g,ch=>ch.toLowerCase()):text.toLowerCase();
        let at=-1;
        for(let j=0;j<=lower.length;j++){
          const value=lower.charCodeAt(j);
          if(value>=97&&value<=122||value>=48&&value<=57||value===95){
            if(at<0)at=j;
          }else if(at>=0){
            const name=lower.slice(at,j);
            const bare=lower.charCodeAt(at-1)!==45&&value!==45;
            const code=(bare?3:1)<<shift;
            const list=map.get(name);
            if(list){
              const h=list.length-1;
              if((list[h]>>>4)===i)list[h]|=code;
              else list.push(i*16+code);
            }else map.set(name,[i*16+code]);
            at=-1;
          }
        }
      }
      observe(row.title,2);
      observe(row.body,0);
    }
    yield;
    let processed=0;
    for(const [k,v] of map){
      if(!(++processed%1200))yield;
      map.set(k,Uint32Array.from(v));
    }
    yield;
    const dictionary = Array.from(map.keys()).sort();
    function prefixIndex(key) {
      let lo=0, hi=dictionary.length;
      while (lo<hi) {
        const mid=(lo+hi)>>>1;
        if (dictionary[mid]<key) lo=mid+1;
        else hi=mid;
      }
      return lo;
    }
    return (p,multiple)=>{
      if (p.term!==p.src || !/^[a-z0-9]+$/.test(p.term)) return;
      const totals = new Uint8Array(rows.length);
      const write = (list,rank) => {
        if (!list) return;
        for (const entry of list) {
          const i=entry>>>4;
          let t=totals[i]>>>2, b=totals[i]&3;
          if (entry&4) t=Math.max(t,(entry&8)?rank:1);
          if (entry&1) b=Math.max(b,(entry&2)?rank:1);
          totals[i]=(t<<2)|b;
        }
      };
      write(map.get(p.term),3);
      const variants = p.variantSrc ? p.variantSrc.split("|") : [];
      for (const term of variants) write(map.get(term),2);
      p.found=map.has(p.term) || variants.some(t=>map.has(t));
      if (multiple && p.found) p.wordOnly=true;
      p.starts=false;
      if (!p.wordOnly) {
        for (let i=prefixIndex(p.term);i<dictionary.length && dictionary[i].startsWith(p.term);i++) {
          p.starts=true;
          write(map.get(dictionary[i]),1);
        }
      }
      p.fieldHits=totals;
    };
  }

  function contiguous(cq,full) {
    const forms=cq.pats.map(p=>'(?:(?:'+p.src+')'+(p.variantSrc?'|(?:'+p.variantSrc+')':'')+')');
    const re=new RegExp("\\b"+forms.join("[-.\\s]+")+"\\b","i");
    return full.some(h=>re.test(h.row.lower));
  }
  function missingWords(q) {
    return (q.required || []).filter((term, i) => {
      const p = q.pats[i];
      if (p.fieldHits) return !p.found && !p.starts;
      return !corpus.some(row => p.fragment.test(row.lower) || (!p.wordOnly && p.prefix.test(row.lower)));
    });
  }

  function isPrefix(q) {
    return q.pats.length<=3 && q.pats.some(p=>!p.wordOnly && (p.fieldHits?
      !p.found && p.starts : !corpus.some(row=>p.fragment.test(row.lower)) && corpus.some(row=>p.prefix.test(row.lower))));
  }

  function conceptHits(rank, full, keepPartial) {
    const direct = new Map(full.map(h => [h.row, h]));
    const seen = new Set();
    const first = [], later = [], groups = new Map();
    const weakLimit = full.length ? 60 : 30;
    for (const [i, r] of rank.entries()) {
      const row = byHybridKey.get(r.key);
      if (!row || seen.has(row) || (!r.supported && !direct.has(row) && (keepPartial || i >= 12))) continue;
      seen.add(row);
      const hit = { ...(direct.get(row) || { row, full: false }), concept: !direct.has(row), weak: !r.supported, evidence: r.evidence, focus: r.focus };
      const key = groupOf(row).key;
      const count = groups.get(key) || 0;
      groups.set(key, count + 1);
      const overview = row.e.t === "bill" && r.supported;
      ((i < 10 || count < 3 || overview) && first.length < weakLimit ? first : later).push(hit);
    }
    return { rows: first.concat(later.slice(0, weakLimit), full.filter(h => !seen.has(h.row))), firstCount: first.length };
  }


  const norm = (s) => (s || "").replace(/[’‘]/g, "'");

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
      if (w.length) { w.typed=p; phrases.push(w); }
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

  function formOfQuote(ws,mode){
    const original=phraseSrc(ws), raw=ws.typed?.trim()||"";
    if(!raw)return original;
    const literal=escapeRe(raw).replace(/\s+/g,"\\s+");
    const groups=Array.from(raw.matchAll(/[a-z0-9]+|[^\sa-z0-9.,;:()—–]/gi));
    if(groups.length<2)return "(?:"+literal+"|"+original+")";
    const safe=[];
    let previous;
    for(const current of groups){
      if(previous){
        const space=raw.slice(previous.index+previous[0].length,current.index);
        const number=/\d$/.test(previous[0])&&/^\d/.test(current[0]);
        if(!space) safe.push("");
        else if(number&&/^[.,]$/.test(space))safe.push(escapeRe(space));
        else if(number)safe.push("(?:[\\s;:()—–]|,(?=\\s))+");
        else safe.push("[\\s,;:.()—–]+");
      }
      safe.push(escapeRe(current[0]));
      previous=current;
    }
    const allow=mode==="any"||!/[0-9§$%]/.test(raw);
    return "(?:"+literal+"|"+safe.join("")+(allow?"|"+original:"")+")";
  }

  function phrasePattern(ws) {
    const src = formOfQuote(ws,"strict");
    const boundary="(?<!\\w)(?:"+src+")(?!\\w)";
    const re = new RegExp(boundary,"i");
    const literal=ws.typed.trim().replace(/\s+/g," ");
    return { term: ws.join(" "), quoted:true, original:literal, src, whole: re, prefix: re, variant: null, fragment: re, variantSrc: "", wordOnly: true };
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
      for (const s of data.bills[slug].sections) {
        map[s.anchor] = s.body.replace(/~~[\s\S]+?~~/g, "");
      }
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
      const body = norm([full || e.text, e.context].filter(Boolean).join("\n"));
      return { e, title, body, bill: (e.t !== "bill" && e.t !== "page" && (billName[e.slug] || e.bill)) || "", lower: (title + "\n" + body).toLowerCase().replace(/\s{2,}|[^\S ]/g," ") };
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

  function distantChange(a,b){
    if(a.length!==b.length || a.length<4 || a.length>7)return false;
    const keys=new Map();
    for(const [r,row] of ["qwertyuiop","asdfghjkl","zxcvbnm"].entries()){
      for(const [i,k]of [...row].entries())keys.set(k,[r,i*20+[0,5,14][r]]);
    }
    let changed=0,spread=false;
    for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
      const p=keys.get(a[i]),q=keys.get(b[i]);
      if(!p||!q)return false;
      spread ||= Math.abs(p[0]-q[0])>1||Math.abs(p[1]-q[1])>20;
      changed++;
    }
    return changed===1&&spread;
  }

  function damagedPair(raw){
    if(!/^[a-zA-Z ]{5,105}$/.test(raw))return false;
    const parts=raw.toLowerCase().split(/ +/);
    if(parts.length<2||parts.length>6)return false;
    vocab ||= buildVocab();
    for(let i=1;i<parts.length;i++){
      const x=parts[i-1],y=parts[i],joined=x+y;
      if(joined.length<5||joined.length>20)continue;
      if(vocab.has(x)&&vocab.has(y))continue;
      if(vocab.has(joined)&&(!STOP.has(x)||!vocab.has(y)))return true;
      if(x.length<2||y.length<2||STOP.has(x)||STOP.has(y))continue;
      for(let j=0;j<joined.length;j++){
        const left=joined.slice(0,j),right=joined.slice(j+1);
        for(const ch of "abcdefghijklmnopqrstuvwxyz")if(vocab.has(left+ch+right))return true;
      }
    }
    return false;
  }

  function keepWording(raw, terms, fix) {
    if(!fix)return null;
    let shortEdit=false,neighbor=false;
    if(/^[A-Za-z][a-z]*(?: [a-z]+){1,4}$/.test(raw)){
      const target=fix.text.split(" ");
      for(const [i,t]of terms.entries()){
        if(t===target[i]||t.length>5)continue;
        const swap=Array.from(t).some((c,j)=>j+1<t.length&&t.slice(0,j)+t[j+1]+c+t.slice(j+2)===target[i]);
        shortEdit=true;
        const b=target[i];
        neighbor=!!b&&t.length===b.length&&[...t].filter((ch,j)=>b[j]!==ch).length===1&&!distantChange(t,b);
        if(!swap)return null;
      }
    }
    if(!/^[a-zA-Z ]+$/.test(raw))return fix;
    if(/(?:^| )[a-z](?: |$)/.test(raw)&&raw.split(/ +/).some(t=>t.length===1&&t!=='a'&&t!=='i'))return null;
    raw=raw.toLowerCase();
    const words=raw.split(/ +/).filter(t=>!STOP.has(t));
    const corrected=fix.text.split(' ');
    if(corrected.some((t,i)=>distantChange(terms[i],t)))return null;
    if(words.length!==terms.length||words.length!==corrected.length||words.some((t,i)=>t!==terms[i]))return null;
    const tokens=raw.split(/ +/);
    for(let i=0;i<tokens.length-1;i++){
      const x=tokens[i],y=tokens[i+1];
      if(x.length+y.length<5||x.length+y.length>22)continue;
      if(x.length===1&&vocab.has(x+y)&&!vocab.has(y))return null;
      if(x.length<2||y.length<2||STOP.has(x)||STOP.has(y)||vocab.has(x)&&vocab.has(y))continue;
      const joined=x+y;
      if(vocab.has(joined))return null;
      for(let j=0;j<joined.length;j++){
        const left=joined.slice(0,j),right=joined.slice(j+1);
        for(const ch of 'abcdefghijklmnopqrstuvwxyz')if(vocab.has(left+ch+right))return null;
      }
    }
    let n=0;
    return {...fix,shortEdit,neighbor,text:raw.replace(/[a-z]+/g,t=>STOP.has(t)?t:corrected[n++])};
  }
  function suggest(terms, unknown) {
    if (!vocab) vocab = buildVocab();
    let changed = false;
    let confident = true;
    const fixed = terms.map((t, i) => {
      if (!unknown[i] || t.length < 4 || /[\d-]/.test(t) || vocab.has(t)) return t;
      if(window.SearchHybrid?.ordinary?.(t))return t;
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
      if (p.fieldHits) {
        const value=p.fieldHits[row.ordinal];
        if (value) {
          const title=value>>>2;
          mask |= p.bit;
          s+= (title===3?6:title===2?5:title===1?3:0) + (value&3);
          if (title>=2) inTitle++;
        }
        return;
      }
      let hit = 0;
      if (p.whole.test(row.title)) { hit += 6; inTitle += 1; }
      else if (p.variant && p.variant.test(row.title)) { hit += 5; inTitle += 1; }
      else if (p.fragment.test(row.title) || (!p.wordOnly && p.prefix.test(row.title))) hit += 3;
      const scan=p.quoted?(row.printed??=clean(row.body)):row.body;
      if (p.whole.test(scan)) hit += 3;
      else if (p.variant && p.variant.test(row.body)) hit += 2;
      else if (p.fragment.test(scan) || (!p.wordOnly && p.prefix.test(scan))) hit += 1;
      if(p.quoted&&hit&&(row.title.toLowerCase().includes(p.original)||scan.toLowerCase().includes(p.original)))hit+=12;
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
    if (!phrases.length && pats.length) {
      while(!wordStep()){}
      for (const p of pats) occurrence(p,pats.length>1);
    }
    if (pats.length > 1) for (const p of pats) if (!p.fieldHits && !p.wordOnly && corpus.some((row) => p.fragment.test(row.lower))) p.wordOnly = true;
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
    return Object.prototype.hasOwnProperty.call(extra, key) ? extra[key] : null;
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
      if(p.quoted)parts.push(p.whole.source);else parts.push(`\\b${p.src}${p.wordOnly ? "\\b" : ""}`);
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

function background(title){
  return /^§\s*\d[\w.\-]*\s+Findings\.?\s*$/i.test(title);
}
  function kind(entry) {
    if (entry.t === "bill") {
      const found = window.AGENDA.findBill(entry.page);
      const name = found ? { bill: "Bill", amendment: "Constitutional amendment", rules: "House and Senate rules" }[window.AGENDA.kindWord(found.bill)] : "Bill";
      return entry.slug ? name : `${name} · Platform, text not yet published`;
    }
    return { place: "Town place", card: "Proposal", section: "Section", page: "Article", bullet: "Policy point", note: "Why this? note" }[entry.t] || "";
  }

  let scope=params.get("within")||"";
  let compact=false;
  function listed(row){
    return row.e.t==="bill"?row.e.page:row.e.t==="section"?row.e.slug:"";
  }
  function selection(all){
    const groups=new Map(),esc=window.escapeHtml;
    for(const hit of all){
      const id=listed(hit.row);
      if(!id)continue;
      const title=groupOf(hit.row).name;
      const value=groups.get(id)||{title,n:0};
      if(hit.row.e.t==="bill")value.title=title;
      value.n++;
      groups.set(id,value);
    }
    if(!groups.has(scope))scope="";
    const removable=scope?'<button type="button" class="search-reset-bill" data-remove-bill aria-label="Remove bill filter for '+esc(groups.get(scope).title)+'">'+
      '<span>'+esc(groups.get(scope).title)+'</span> <span aria-hidden="true">×</span></button>':"";
    const labels=groups.size>1?
      '<select class="search-by-bill" aria-label="Filter these results by bill"><option value="">Filter results by bill</option>'+
        Array.from(groups,([key,value])=>'<option value="'+esc(key)+'"'+(scope===key?' selected':'')+'>'+
          esc(value.title)+' ('+value.n+')</option>').join("")+'</select>':"";
    return {removable,labels};
  }
  function shortCount(count){
    return count.replace(/^Showing (\d+ of \d+) results$/,
      '<span class="search-supplement">Showing </span>$1<span class="search-supplement"> results</span>');
  }
  function titleSwitch(total) {
    const toggle=total>1||compact?
      '<button type="button" class="search-compact" aria-pressed="'+compact+'">Titles only</button>':"";
    return toggle;
  }
  function viewMenu(total,bill) {
    return bill?'<div class="search-view-controls">'+bill+'</div>':"";
  }
  function leaveGroup() {
    if(scope)type="all";
    scope="";
    compact=false;
  }
  function useScope(mount,value){
    scope=value;
    type="all";

    run(lastQuery);
    const target=mount.querySelector(".search-by-bill")||mount.querySelector(".result");
    if(target)target.focus();
  }

  function setUrl(q) {
    try {
      const url = new URL(window.location);
      if (q) url.searchParams.set("q", q); else url.searchParams.delete("q");
      if (type !== "all") url.searchParams.set("type", type); else url.searchParams.delete("type");
      if (exact && q) url.searchParams.set("exact", "1"); else url.searchParams.delete("exact");
      if(wholeQuery&&q===wholeQuery)url.searchParams.set("whole","1");else url.searchParams.delete("whole");
      if(scope&&q)url.searchParams.set("within",scope);else url.searchParams.delete("within");
      if(expandedPassage&&q===expandedPassage&&!exact)url.searchParams.set("related","1");else url.searchParams.delete("related");
      history.replaceState(null, "", url);
    } catch (err) { }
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

  function abbreviate(excerpt,evidence) {
    if (excerpt.length<=520) return "";
    const index=evidence ? excerpt.toLowerCase().indexOf(clean(evidence).toLowerCase()) : -1;
    const at=Math.max(0,index);
    const cuts=[0];
    for (const m of excerpt.matchAll(/(?:[.;?!]\s+|\s+(?=\((?:[a-z]|[1-9]\d?)\)\s+))/g)) {
      if (m.index+1-cuts.at(-1)>=40) cuts.push(m.index+m[0].length);
    }
    if(cuts.at(-1)!==excerpt.length) cuts.push(excerpt.length);
    const i=cuts.findIndex(n=>n>at);
    let start=cuts[i-1],end=cuts[i];
    if (end-start>520) {
      start=Math.max(start,excerpt.lastIndexOf(" ",Math.max(0,at-160))+1);
      end=excerpt.lastIndexOf(" ",start+435);
      if (end<=start) end=Math.min(start+435,excerpt.length);
    }
    if (i>=2 && start===cuts[i-1] && end-cuts[i-2]<395) start=cuts[i-2];
    if (i+1<cuts.length && cuts[i+1]-start<=455) end=cuts[i+1];
    return (start?"…":"")+excerpt.slice(start,end).trim()+(end<excerpt.length?"…":"");
  }

  const conversational = new Set(("am are be been being but can could did do does doing dont from get gets got had has have having here how i if " +
    "into is it its just like me my need new now one only our out should still than that their them then there they this those to us use used uses using " +
    "was we were what when where which who why will with would you your").split(" "));
  function activePats(pats,raw) {
    if(exact||pats.length<=2||/[“”"§]/.test(raw))return pats;
    return pats.filter(p=>!conversational.has(p.term)).map(p=>({...p,wordOnly:true}));
  }
  function previewText(text,pats,literal) {
    const html=highlight(text,pats,literal);
    return html.replace(/ … /g,' <span class="excerpt-gap">…</span> ');
  }
  function around(body,shown) {
    if(body.length<=1520)return body;
    const spans=shown.split(" … ").map(t=>t.replace(/^…|…$/g,"").trim()).filter(Boolean);
    const parts=[];
    let cursor=0;
    for(const text of spans) {
      const start=body.indexOf(text,cursor);
      if(start<0)return body;
      cursor=start+text.length;
      const left=body.lastIndexOf(" ",Math.max(0,start-215))+1;
      const end=body.indexOf(" ",cursor+310);
      const right=end<0?body.length:end;
      if(parts.length&&left<=parts.at(-1)[1]+70)parts.at(-1)[1]=right;
      else parts.push([left,right]);
    }
    if(!parts.length)return body;
    return (parts[0][0]?"…":"")+parts.map(([l,r])=>body.slice(l,r).trim()).join(" … ")+(parts.at(-1)[1]<body.length?"…":"");
  }
  function topicLinks(raw) {
    const terms=titleTerms(raw);
    if(!terms.length || terms.length>12 || /\d/.test(raw))return [];
    const key=terms.join(" ");
    const families=window.SITE_DATA?.agenda?.categories||[];
    const topics=window.TOWN_MAP_TOPICS||[];
    const candidates=[];
    for(const f of families) {
      if(titleTerms(f.title).join(" ")===key)candidates.push(["family",f.slug,f.title]);
    }
    for(const t of topics) {
      const name=titleTerms(t.name).join(" ");
      if(name===key || (key.length>=4&&t.name.includes(" & ")&&t.name.split(" & ").some(p=>titleTerms(p).join(" ")===key)))
        candidates.push(["topic",t.id,t.name]);
    }
    if(candidates.length!==1)return [];
    const [kind,id,name]=candidates[0];
    return [["bills.html?"+kind+"="+encodeURIComponent(id),"Browse bills in “"+name+"”"]];
  }
function extendSource(body,shown,mode){
  if(!shown.includes("…"))return "";
  const cite=/\b(?:subsection|section|paragraph|clause|subparagraph|subclause|part|item|division|subdivision|title|subchapter|subpart)s?\s*$/i;
  const longCite=/(?:§{1,2}\s*|\b(?:sections?|subsections?|paragraphs?|clauses?)\s+)[0-9A-Za-z.-]+(?:\([0-9A-Za-z-]+\))*\s*$/;
  const starts=/^\([a-zA-Z0-9-]+\)/;
  const item=/^\([a-z0-9]{1,3}\)\s+[a-z]/;
  const spans=[];
  let cursor=0,different=false;
  function periodBefore(pos){
    const start=Math.max(0,pos-750);
    const tail=body.slice(start,pos);
    let left=start===0?0:-1;
    for(const m of tail.matchAll(/[.?!]["”)]*\s+(?=[(A-Z“"])/g)){
      const at=start+m.index+m[0].length;
      if(!/(?:\b[A-Z]|\b(?:No|Sec|Pub|Stat))\.$/.test(body.slice(Math.max(0,at-12),at).trim()))left=at;
    }
    return left;
  }
  for(const piece of shown.split(" … ")){
    const words=piece.replace(/^…|…$/g,"").trim();
    if(!words)return "";
    const pos=body.indexOf(words,cursor);
    if(pos<0)return "";
    let start=pos,end=pos+words.length;
    cursor=end;
    const before=body.slice(Math.max(0,pos-115),pos);
    const reference=starts.test(words) && (cite.test(before)||longCite.test(before));
    const tail=body.slice(end,end+96).match(/^\s*(?:\([a-zA-Z0-9-]+\))+(?:[.,;])?/);
    if(tail && (cite.test(words)||longCite.test(words)))end+=tail[0].length;
    if(reference){
      const sentence=periodBefore(pos);
      if(sentence>=0 && pos-sentence<300)start=sentence;
      else {
        const lastWords=before.trimEnd().split(/\s+/).slice(-13).join(" ");
        const loc=body.lastIndexOf(lastWords,pos);
        const match=before.match(cite)||before.match(longCite);
        start=loc>=0?loc:pos-match[0].length;
      }
    }else if(mode!=="cite" && pos>0 && item.test(words)){
      const previous=body.slice(Math.max(0,pos-1550),pos);
      const opening=/[—–:]\s*$/;
      let head=opening.test(previous)?pos:-1;
      if(head<0 && mode!=="lead"){
        const m=Array.from(previous.matchAll(/[—–:]\s*(?=\([a-z0-9]{1,3}\)\s+[a-z])/g)).at(-1);
        if(m)head=pos-previous.length+m.index+m[0].length;
      }
      if(head>=0){
        const left=periodBefore(head);
        if(left>=0 && head-left<=340 && (mode==="full"||head-left<=185)){
          if(pos-left<265)start=left;
          else if(!spans.length && !/[.?!]\s+(?:\([a-z]\)\s+)?[A-Z]/.test(body.slice(head,pos))){
            spans.push([left,head]);different=true;
          }
        }
      }
    }
    if(start!==pos||end!==cursor)different=true;
    const last=spans.at(-1);
    if(last && start<=last[1]+1){
      last[0]=Math.min(last[0],start);
      last[1]=Math.max(last[1],end);
    }else spans.push([start,end]);
  }
  if(!different)return "";
  const text=(spans[0][0]>0?"…":"")+spans.map(([l,r])=>body.slice(l,r).trim()).join(" … ")+
    (spans.at(-1)[1]<body.length?"…":"");
  if((spans.length>2||text.length>670)&&mode!=="cite")return extendSource(body,shown,"cite");
  return text;
}

  function sourceUrl(e,q,concept,text){
    const url=href(e,q);
    if(!concept||e.t!=="bill"||!text||text.startsWith("…"))return url;
    const words=t=>String(t||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
    const shown=words(text)+" ";
    const items=window.AGENDA.findBill(e.page)?.bill?.promises||[];
    const match=items.filter(item=>{
      const line=words(item.how);
      return line.split(" ").length>=6&&shown.startsWith(line+" ");
    });
    if(match.length!==1)return url;
    const n=String(match[0].promise);
    return /^[1-9]\d?$/.test(n)&&items.filter(t=>String(t.promise)===n).length===1?url+"&line="+n:url;
  }
  function groupsHtml(rows, q, pats, literal, ranked = false) {
    const conceptGroupCount=n=>ranked?"":'<span class="search-group-count">'+n+" result"+(n===1?"":"s")+"</span>";
    const emphasis=activePats(pats,q);
    const groups = [];
    const byKey = {};
    for (const h of rows) {
      const g = groupOf(h.row);
      if (!byKey[g.key] || (ranked && groups.at(-1)?.key !== g.key)) {
        byKey[g.key] = { ...g, rows: [] };
        groups.push(byKey[g.key]);
      }
      byKey[g.key].rows.push(h);
    }
    return groups.map((g) => {
      const groupHref = g.href || (g.slug ? `law.html?bill=${g.slug}&from=search` : "");
      const title = groupHref ? `<a href="${window.escapeHtml(groupHref)}">${window.escapeHtml(g.name)}</a>` : window.escapeHtml(g.name);
      return `<section class="search-group"><h2 class="search-group-title">${title}${conceptGroupCount(g.rows.length)}</h2>` +
        g.rows.map(({ row, full, related, concept, weak, evidence, focus, paste }) => {
          const e = row.e;
          const body = clean(e.t === "page" ? row.body
            .replace(/^\s*#{1,6}\s+/gm, "")
            .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") : row.body);
          const offset = evidence ? body.toLowerCase().indexOf(clean(evidence).toLowerCase()) : -1;
          const start = Math.max(0, body.lastIndexOf(" ", Math.max(0, offset - 96)) + 1);
          const end = start + 400 >= body.length ? body.length : body.lastIndexOf(" ", start + 400);
          const excerpt = focus ? focus(body, clean(evidence || '')) : offset >= 0 ? (start ? "…" : "") + body.slice(start, end) +
            (end < body.length ? "…" : "") : snippet(body, related ? [] : pats, related || literal);
          const brief=focus && abbreviate(excerpt,evidence);
          const more=focus?.clauses?.(body,excerpt,brief||excerpt);
          const original=more||brief||excerpt;
          const added=paste?.excerpt||(e.t==="section"&&(concept||focus||pats.length>=3)&&!literal&&!subjectOf(q)?extendSource(body,original,"full"):"");
          const preview=added||more||brief;
          const tool=e.t==="section"&&e.slug==="childcare"&&e.anchor==="sec-1-3"?"<a class=\"search-example-link\" rel=\"noreferrer\" referrerpolicy=\"no-referrer\" href=\"law.html?bill=childcare#childcare-cost-example\">Try the child care cost calculator <span aria-hidden=\"true\">→</span></a>":"";
          return `<a class="result" data-result-type="${e.t}" href="${sourceUrl(e,q,concept,preview||excerpt)}">
            <div class="result-kind">${window.escapeHtml(((concept||paste)&&e.t==="section"&&background(clean(row.title))?"Background for this proposal":kind(e)) + (paste ? " · matching phrase" : related ? " · related subject" : concept ? (weak ? " · weak related result" : " · related result") : full ? "" : " · partial match"))}</div>
            <div class="result-title">${highlight(clean(row.title), emphasis, literal)}</div>
            <div class="result-text">${paste?.marked||previewText(preview || excerpt, emphasis, literal)}</div>
          </a>` + tool + (preview ? `<details class="search-disclosure"><summary>${more||added ? 'See the surrounding text' : 'Read the full passage'}</summary>
            <p>${previewText(more||added?around(body,preview):excerpt,emphasis,literal)}</p></details>` : "");
        }).join("") + `</section>`;
    }).join("");
  }

  function directAction(raw) {
    if (exact || !raw.trim() || raw.length>126 || /[§"“”]/.test(raw)) return "";
    const key=norm(raw).toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
    const roles=/\b(?:senators?|representatives?|congress(?:man|woman|person|people|men|women)?|members? of congress|reps?)\b/;
    const asking=/\b(?:contact|phone|e ?mail|call|write to|reach|get in touch with|send (?:a )?(?:letter|message) to|address for|look up|find|who (?:is|are))\b/;
    const contact=roles.test(key)&&asking.test(key)&&
        (/\b(?:my|our|zip(?: code)?|contact|e ?mail|write to|get in touch with)\b/.test(key) ||
          /^(?:how (?:can|do|would) (?:i|we) )?(?:call|find|reach|look up|address for|phone)\b/.test(key));
    const officials=/^(?:who represents (?:me|us)(?: in congress)?|find my (?:district|lawmakers?))$/.test(key);
    const links=[];
    if(contact||officials){
      const house=/\b(?:representatives?|congress(?:man|woman|person|people|men|women)|reps?)\b/.test(key);
      const senate=/\bsenators?\b/.test(key);
      if(!house||senate)links.push(["https://www.senate.gov/senators/senators-contact.htm","Contact your senators on Senate.gov"]);
      if(!senate||house)links.push(["https://www.house.gov/representatives/find-your-representative","Find your representative on House.gov"]);
    } else if(/^(?:how (?:do|can) i |where (?:are|can i find) )?(?:list |browse |see |find |all )*(?:the )?(?:100 )?bills$/.test(key)){
      links.push(["bills.html","Browse all bills by topic"]);
    } else if(/^(?:(?:about |who (?:wrote|created|started|made) |who is behind )(?:this|the|these)(?: project| website| bills| site)?|about the author)$/.test(key)){
      links.push(["about.html","About the project and its author"]);
    }
    if(!links.length)links.push(...topicLinks(raw));
    if(!links.length)return "";
    const actions=links.map(([href,label])=>'<a href="'+href+'" rel="noreferrer noopener" referrerpolicy="no-referrer">'+window.escapeHtml(label)+' <span aria-hidden="true">'+(href.startsWith('https:')?'↗':'→')+'</span></a>');
    return '<nav class="search-direct" aria-label="Suggested destinations">'+actions.join("")+'</nav>';
  }

  const codeName="(U\\.?\\s*S\\.?\\s*C\\.?|C\\.?\\s*F\\.?\\s*R\\.?)";
  const codeSep="\\s*(?:(?:§{1,2}|sect(?:ion)?\\.?|sec\\.?)\\s*)?";
  const codeQuery=new RegExp("^\\s*(\\d{1,3})\\s*"+codeName+codeSep+
    "(\\d+[a-z]*(?:[.\\-]\\d+[a-z]*)*(?:\\([a-z0-9]+\\))*)\\.?\\s*$","i");
  function citation(raw) {
    const m=raw.match(codeQuery);
    if(!m)return null;
    const book=m[2][0].toLowerCase()==="u"?"U\\.?\\s*S\\.?\\s*C\\.?":"C\\.?\\s*F\\.?\\s*R\\.?";
    const source="\\b"+m[1]+"\\s*"+book+codeSep+escapeRe(m[3])+"(?![a-z0-9]|[.\\-]\\d)";
    return new RegExp(source,"i");
  }
  function cited(cite) {
    const rows=[];
    for(const row of corpus) {
      const text=clean(row.body);
      const m=cite.exec(text)||cite.exec(clean(row.title));
      if(m)rows.push({row,full:true,evidence:m[0]});
    }
    const priority=t=>t==="section"?0:t==="bill"?1:2;
    return rows.sort((a,b)=>priority(a.row.e.t)-priority(b.row.e.t));
  }

  let wholeQuery=params.get("whole")==="1"?(params.get("q")||"").trim():"";
  function wholeView(raw,q,rows,cq,eligible){
    const clear=()=>{if(wholeQuery){wholeQuery="";setUrl(raw);}return {rows,html:""};};
    if(!eligible||!rows.length||cq.pats.length!==1||!/^[a-z]{4,30}$/i.test(q))return clear();
    const p=cq.pats[0];
    if(!p.whole||!p.term||p.term!==q.toLowerCase()||rows.slice(0,10).every(h=>p.whole.test(h.row.lower)))return clear();
    const keep=rows.filter(h=>p.whole.test(h.row.lower));
    if(!keep.length)return clear();
    const on=wholeQuery===raw,link=new URL(location.href);
    if(on)link.searchParams.delete("whole");else link.searchParams.set("whole","1");
    const msg=on?"Include other word forms":"Match only “"+q+"”";
    const html='<p class="search-concept-status"><a data-whole href="'+window.escapeHtml(link.search)+'">'+window.escapeHtml(msg)+'</a></p>';
    return {rows:on?keep:rows,html};
  }

  function titleTerms(raw) {
    return window.splitCompounds(words(raw.toLowerCase())).filter(t=>!STOP.has(t)&&t.length>=2);
  }
  function prioritizeTitle(raw,cq,list,mode) {
    if(mode==="surface"||cq.literal||cq.citeRe||!list.length)return;
    const terms=titleTerms(raw);
    if(terms.length<2||terms.length>3||terms.some(t=>/\d/.test(t)))return;
    const required=new Set(terms), eligible=[];
    for (const row of corpus) {
      if(row.e.t!=="bill")continue;
      const head=titleTerms(row.title);
      const matched=new Set(head.filter(t=>required.has(t)));
      if(!matched.size||![...matched].some(t=>t.length>=4))continue;
      const exact=matched.size===head.length;
      if(!exact && (mode!=="headword"||matched.size<2||matched.size/head.length<.5))continue;
      const onPage=new Set(titleTerms(row.body));
      const extra=terms.filter(t=>!matched.has(t)&&onPage.has(t));
      const other=cq.pats.filter(p=>!matched.has(p.term)&&p.variant?.test(row.body));
      if(mode==="clarify"&&!extra.length&&!other.length) continue;
      const weight=matched.size*2+extra.length+.7*other.length+Number(exact);
      eligible.push({key:row.e.page,weight});
    }
    if(mode==="phrasescore") {
      const lead=list[0].score||1;
      const quality=new Map(eligible.map(r=>[r.key,r.weight]));
      for(const hit of list.slice(0,42)){
        const row=byHybridKey.get(hit.key);
        if(!row)continue;
        const n=cq.pats.filter(p=>p.whole.test(row.lower)).length;
        const m=cq.pats.filter(p=>p.whole.test(row.title)).length;
        const phrase=cq.phraseRe?.test(row.lower);
        hit.score+=lead*(n*.21+m*.16+(phrase?.25:0)+(quality.get(hit.key)||0)*.13);
      }
      list.sort((a,b)=>b.score-a.score);
      return;
    }
    eligible.sort((a,b)=>b.weight-a.weight);
    if(!eligible.length||eligible[1]?.weight===eligible[0].weight)return;
    const key=eligible[0].key;
    const i=list.findIndex(r=>r.key===key);
    if(i===0)return;
    const item=i>0?list.splice(i,1)[0]:{key,supported:false};
    item.score=list[0].score+1;
    list.unshift(item);
  }

  function pastedWords(q,cq,mode) {
    if(exact||cq.citeRe||subjectOf(q)||/["“”]/.test(q)||q.trim().split(/\s+/).length<6)return [];
    const text=norm(q).toLowerCase().trim().replace(/\s+/g," ");
    if(text.length<24||!/[a-z]{3}/.test(text))return [];
    const terms=window.splitCompounds(words(text));
    if(terms.length<5)return [];
    terms.typed=text;
    const literal=new RegExp("(?<!\\w)"+escapeRe(text).replace(/\s+/g,"\\s+")+"(?!\\w)","i");
    const phrase=mode!=="literal"&&phrasePattern(terms).whole;
    const keys=mode==="narrowed"?cq.pats.filter(p=>p.fieldHits&&p.found&&p.term.length>3&&
      /^[a-z]+$/.test(p.term)&&text.split(/\W+/).includes(p.term)).sort((u,v)=>v.term.length-u.term.length).slice(0,2):[];
    const direct=[],close=[];
    for(const row of corpus){
      if(row.e.t!=="section"||keys.some(p=>!(p.fieldHits[row.ordinal]&3)))continue;
      if(cq.keys?.some(k=>!row.lower.includes(k)))continue;
      const source=(row.printed??=clean(row.body));
      const match=source.match(literal);
      const span=match||phrase&&source.match(phrase);
      if(!span)continue;
      const begin=span.index,end=begin+span[0].length;
      const left=begin<78?0:Math.max(0,source.lastIndexOf(" ",begin-72)+1);
      const stop=source.indexOf(" ",end+90);
      const right=stop<0?source.length:stop;
      const excerpt=(left?"…":"")+source.slice(left,right).trim()+(right<source.length?"…":"");
      const start=excerpt.indexOf(span[0]);
      if(start<0)continue;
      const escaped=window.escapeHtml;
      const marked=escaped(excerpt.slice(0,start))+"<mark>"+escaped(span[0])+"</mark>"+escaped(excerpt.slice(start+span[0].length));
      (match?direct:close).push({row,full:true,paste:{excerpt,marked}});
    }
    return direct.concat(close);
  }

  function simpleSearch(raw){
    return /^["“”][^"“”]+["“”]$/.test(raw)||!!citation(raw)||/^(?:§+|sec(?:tion|\.)?)\s*\d+[a-z]?(?:-\d+[a-z]*)*\.?$/i.test(raw);
  }
  let expandedPassage=params.get("related")==="1"?window.clipQuery(params.get("q")):"";
  let lastPassage=null;
  function earlyPassages(raw){
    if(exact||expandedPassage===raw||/["“”]/.test(raw)||raw.length<24||
        raw.split(/\s+/).length<6||directAction(raw)||subjectOf(raw)||citation(raw))return [];
    if(lastPassage?.raw===raw)return lastPassage.rows;
    const strings=[...new Set(norm(raw).toLowerCase().match(/[a-z]{4,}/g))];
    const keys=strings.sort((a,b)=>b.length-a.length).slice(0,2);
    let rows=pastedWords(raw,{pats:[],keys},"first");
    if(rows.length&&conceptEngine()?.exactName(raw)?.length)rows=[];
    lastPassage={raw,rows};
    return rows;
  }

  function run(raw, keepShown, jumpType) {
    const mount = document.getElementById("search-results");
    let q = window.clipQuery(raw).trim();
    if(!q||lastQuery&&q!==lastQuery)leaveGroup();
    if(q!==expandedPassage)expandedPassage="";
    if(q!==wholeQuery)wholeQuery="";
    if(!q)lastPassage=null;
    if(mount.hasAttribute('aria-busy')){
      mount.removeAttribute('aria-busy');
      document.getElementById('search-pending').textContent='';
    }
    mount.dataset.compact=String(compact);
    lastQuery = q;
    mount.dataset.searchState = "direct";
    if (!keepShown) shown = PAGE;
    if (!corpus) {
      corpus = buildCorpus();
      types = new Set(corpus.map((row) => row.e.t));
      if (!types.has(type)) type = "all";
    }
    setUrl(q);
    const rapid=earlyPassages(q);
    const soon=rapid.length>0;
    let cq = compile(soon?'"'+q+'"':q);
    if (!cq.pats.length && !cq.literal) {
      const prompt=q ? '<p role="status" class="search-empty">Enter a word, a bill title, or a section number.</p>' : "";
      mount.innerHTML = prompt;
      return;
    }
    const direction=directAction(q);
    const code=citation(q);
    const passages=soon?rapid:code||direction?[]:pastedWords(q,cq,"narrowed");
    let { full, partial } = soon ? {full:[],partial:[]} : code ? {full:cited(code),partial:[]} : find(cq);
    if(code){ cq.pats=[{src:code.source,wordOnly:false}]; cq.literal=""; }
    let related = relatedBills(q, full.concat(partial));
    let suggestion = "",possibleWord="";
    let nearby=null;
    const brief=/^[A-Za-z][a-z]*(?: [a-z]+){1,4}$/.test(q);
    const typed = q;
    if (!code && !passages.length && cq.required && !related.length) {
      const reqPats = cq.pats.slice(0, cq.required.length);
      const unknown = reqPats.map((p) => !p.wordOnly && (p.fieldHits ? !p.found && !p.starts : !corpus.some((row) => p.prefix.test(row.lower) || p.fragment.test(row.lower))));
      const fix = unknown.some(Boolean) ? keepWording(q,cq.required,suggest(cq.required, unknown)) : null;
      const fixCq = fix && fix.text !== cq.required.join(" ") ? compile(fix.text) : null;
      const fixed = fixCq ? find(fixCq) : null;
      const covered=!!(fixed&&fixed.full.length);
      const shortcut=covered&&fix.shortEdit&&!!subjectOf(fix.text);
      const literalEdit=covered&&fix.shortEdit&&contiguous(fixCq,fixed.full);
      const directPhrase=covered&&brief&&fixCq.pats.length>=2&&contiguous(fixCq,fixed.full);
      const edits=covered&&brief?typed.toLowerCase().split(" ").flatMap((x,i)=>{
        const y=fix.text.split(" ")[i];
        if(x===y||!y)return [];
        const swap=Array.from(x).some((c,j)=>j+1<x.length&&x.slice(0,j)+x[j+1]+c+x.slice(j+2)===y);
        return [{x,y,swap}];
      }):[];
      const supplied=covered&&brief&&fixCq.pats.every(p=>p.found);
      const swapOnly=edits.length>0&&edits.every(e=>e.swap);
      const warranted=shortcut||directPhrase;
      const exactWords=directPhrase&&fixed.full.some(h=>new RegExp("\\b"+fix.text.split(" ").map(escapeRe).join("[-.\\s]+")+"\\b","i").test(h.row.lower));
      const showChange=!brief||exactWords&&swapOnly||shortcut;
      if(!showChange&&supplied&&fix.confident&&fixed.full.length>full.length)possibleWord=fix.text;
      if(!showChange&&brief&&covered&&fix.confident&&!full.length&&!exact){
        if(directPhrase){
          const forms=fixCq.pats.map(p=>"(?:(?:"+p.src+")"+(p.variantSrc?"|(?:"+p.variantSrc+")":"")+")");
          const expr=new RegExp("\\b"+forms.join("[-.\\s]+")+"\\b","i");
          nearby=fixed.full.find(h=>expr.test(h.row.lower))?.row;
        }
      }

      if (covered&&showChange) {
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
    const useRanking = !soon && !simpleSearch(q) && !code && !exact && (!suggestion || q !== typed) && !subjectOf(q);
    const engine = useRanking ? conceptEngine() : null;
    let rankingFailed = useRanking && !engine;
    const namedKeys = engine && !/["“”]/.test(q) ? engine.exactName(q) : [];
    if (namedKeys.length) {
      const namedRows = namedKeys.map(k => byHybridKey.get(k)).filter(Boolean);
      const namedSet = new Set(namedRows);
      full = namedRows.map(row => ({ row, full: true })).concat(full.filter(h => !namedSet.has(h.row)));
      partial = partial.filter(h => !namedSet.has(h.row));
    } else if (engine && !/[§]|\b(?:U\.S\.C\.|C\.F\.R\.)/i.test(q) && !cq.citeRe && !/["“”]/.test(q) &&
        !/\b(?:sec(?:tion)?\.?)\s*\d/i.test(q) &&
        !full.some(h => h.row.e.t === "bill" && h.billTitleHits >= cq.pats.length) &&
        !(cq.pats.length <= 1 && (full.length || partial.length) && !missingWords(cq).length) &&
        !(cq.pats.length === 2 && full.length >= PARTIAL_BELOW && contiguous(cq,full)) &&
        (!isPrefix(cq)||(full.length<4&&damagedPair(q)))) {
      try {
        const directCount = full.length;
        const rank = engine.rank(q);
        prioritizeTitle(q,cq,rank,"exacthead");
        if(possibleWord&&rank.length>=5){
          const guess=engine.rank(possibleWord)[0];
          if(guess?.supported){
            const i=rank.findIndex(a=>a.key===guess.key);
            if(i<0||i>=5){if(i>=5)rank.splice(i,1);rank.splice(4,0,guess);}
          }
        }
        if(nearby){
          const key=window.SearchHybrid.keyOf(nearby.e,nearby.ordinal);
          const i=rank.findIndex(x=>x.key===key);
          if(byHybridKey.get(key)===nearby&&(i<0||i>=5)){
            const h=i<0?{key,supported:true}:rank.splice(i,1)[0];
            rank.splice(4,0,h);
          }
        }
        const keepPartial = cq.pats.length === 2 && partial.length > 0;
        const concept = conceptHits(rank, full, keepPartial);
        full = concept.rows;
        conceptFirstCount = keepPartial ? null : concept.firstCount;
        const ranked = new Set(full.map(h => h.row));
        partial = keepPartial ? partial.filter(h => !ranked.has(h.row)) : [];
        related = [];
        mount.dataset.searchState = "ready";
        const support=rank.overlap?.();
        const scarce=support?.n>=2 && support.max<=1;
        const short=!directCount && cq.pats.length>=2 && cq.pats.length<=5 && !/[?!]/.test(q);
        const msg=passages.length?"Matching phrases appear first.":direction?"Related results from this site.":
          scarce?"Few matching words. Check the full passage.":
          short?"No single result matched all your words. Showing related passages.":
          "Related results. Check the source for limits and exceptions.";
        conceptNotice = `<p class="search-concept-status" role="status">${msg} <a href="search.html?q=${encodeURIComponent(typed)}&amp;exact=1" data-exact="${window.escapeHtml(typed)}">Match my words</a></p>`;
      } catch (error) {
        rankingFailed = true;
        console.warn("Concept search unavailable; using word search.", error);
      }
    }
    if (rankingFailed) {
      mount.dataset.searchState = "unavailable";
      conceptNotice = '<p class="search-concept-status" role="status">Related results are unavailable. Showing word matches.</p>';
    }
    const formChoice=wholeView(typed,q,full,cq,!code&&!exact&&!conceptNotice&&!subjectOf(q)&&!related.length&&!partial.length&&
      namedKeys.every(key=>{const r=byHybridKey.get(key);return r&&cq.pats[0]?.whole?.test(r.title.toLowerCase());}));
    full=formChoice.rows;
    const missing = !code && (partial.length || conceptNotice) ? missingWords(cq) : [];
    const missingNotice = missing.length ? ` No word match for ${missing.map(w => "“" + window.escapeHtml(w) + "”").join(", ")}.` : "";
    const back = exact ? `<p class="search-concept-status">Word matches only. <a href="search.html?q=${encodeURIComponent(typed)}" data-example="${window.escapeHtml(typed)}">Include related results</a></p>` : "";
    if(passages.length&&!namedKeys.length){
      const found=new Set(passages.map(item=>item.row));
      const rest=h=>!found.has(h.row);
      full=passages.concat(full.filter(rest));partial=partial.filter(rest);related=related.filter(rest);
      if(soon){
        const target=new URL(location.href);target.searchParams.set("related","1");
        conceptNotice='<p class="search-concept-status" role="status">Matching phrases. <a href="'+window.escapeHtml(target.search)+'" data-include-matches>Show related results too</a></p>';
      }
    }
    const before=scope;
    const choices=selection([...full,...partial,...related]);
    if(before!==scope)setUrl(typed);
    if(scope){
      const keepBill=h=>listed(h.row)===scope;
      full=full.filter(keepBill);partial=partial.filter(keepBill);related=related.filter(keepBill);
    }
    const hits = full.concat(partial, related);
    if (!hits.length) {
      mount.innerHTML = direction + back + conceptNotice + `<p class="search-empty">${(code ? "No matching citation in the published text for “" : "Nothing matched “") + window.escapeHtml(typed) + "”."}</p>${suggestion}` +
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
    const fullKeys = new Set(fullPage.filter(h => !h.concept).map(h => groupOf(h.row).key));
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
    mount.innerHTML = `${direction}${suggestion}${back}${conceptNotice}${choices.removable}${formChoice.html}<div class="search-controls">
      ${titleSwitch(total)}
      <p class="search-count" role="status">${shortCount(count)}</p>
      <div id="search-options" class="search-options">${filters(counts)}${jumps(counts)}${viewMenu(total,choices.labels)}</div></div>` +
      (conceptFirstCount !== null ? groupsHtml(fullPage.slice(0,10), q, cq.pats, cq.literal, true) + groupsHtml(fullPage.slice(10).concat(joined, relatedFull), q, cq.pats, cq.literal) : groupsHtml(fullPage.concat(joined, relatedFull), q, cq.pats, cq.literal)) + partialHtml +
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
    let timer = null;
    const status=document.createElement("div");
    status.id="search-pending";
    status.setAttribute("role","status");
    mount.before(status);
    let preparing=false,prepared=false;
    function startWarmup(){
      if(preparing||prepared)return;
      preparing=true;
      function request(){
        if(document.hidden){
          document.addEventListener("visibilitychange",request,{once:true});
        }else if(window.scheduler && typeof window.scheduler.postTask==="function"){
          window.scheduler.postTask(chunk,{priority:"background"}).catch(()=>setTimeout(chunk,0));
        }else setTimeout(chunk,0);
      }
      function chunk(){
        if(document.hidden){request();return;}
        const until=performance.now()+8;
        try{
          do {
            if(wordStep() && sourceStep() && (!hybrid || hybrid.step())){
              prepared=true;preparing=false;return;
            }
          }while(performance.now()<until);
        }catch(error){
          preparing=false;prepared=true;
          console.warn("Early search preparation stopped.",error);
          return;
        }
        request();
      }
      request();
    }

    form.addEventListener("submit", (e) => {
      clearTimeout(timer);
      e.preventDefault();
      if (window.clipQuery(box.value).trim() !== lastQuery) exact = false;
      run(box.value);
    });
    box.addEventListener("input", (e) => {
      if (e.isComposing) {
        clearTimeout(timer);status.textContent='';mount.removeAttribute('aria-busy');return;
      }

      clearTimeout(timer);
      exact = false;
      const v = box.value.trim();
      if (!v) { type = "all"; run(""); return; }
      const transfer=e.inputType==="insertFromPaste"||e.inputType==="insertFromDrop"||e.data?.length>12;
      const test=transfer&&v.length>=24&&v.split(/\s+/).length>=6;
      const simple=simpleSearch(v)||!!subjectOf(v);
      if(!simple&&!test)startWarmup();
      const show=()=>{
        if(simple||test&&earlyPassages(v).length){run(box.value);return;}
        if(test)startWarmup();
        if(preparing&&!document.hidden){
          if(!mount.hasAttribute('aria-busy')){
            mount.setAttribute('aria-busy','true');
            status.textContent='Searching…';
          }
          timer=setTimeout(show,16);return;
        }
        run(box.value);
      };
      timer=setTimeout(show,transfer||simple?35:150);
    });
    mount.addEventListener("change",e=>{
      if(e.target.matches(".search-by-bill"))useScope(mount,e.target.value);
    });
    mount.addEventListener("click", (e) => {
      if(e.target.closest("[data-remove-bill]")){useScope(mount,"");return;}
      const switcher=e.target.closest(".search-compact");
      if(switcher){
        compact=!compact;mount.dataset.compact=String(compact);
        switcher.setAttribute("aria-pressed",String(compact));return;
      }
      clearTimeout(timer);
      if(e.target.closest("[data-whole]")){
        if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;
        e.preventDefault();wholeQuery=wholeQuery?"":lastQuery;run(lastQuery);
        mount.querySelector("[data-whole]")?.focus({preventScroll:true});return;
      }
      if(e.target.closest("[data-include-matches]")){
        e.preventDefault();expandedPassage=lastQuery;run(lastQuery);
        const heading=mount.querySelector(".search-count");
        if(heading){heading.setAttribute("tabindex","-1");heading.focus({preventScroll:true});}
        return;
      }
      const ex = e.target.closest("[data-example]");
      if (ex) { e.preventDefault(); exact = false; box.value = ex.dataset.example; run(box.value); box.focus(); return; }
      const asTyped = e.target.closest("[data-exact]");
      if (asTyped) { e.preventDefault(); exact = true; box.value = asTyped.dataset.exact; run(box.value); box.focus(); return; }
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
      if (more) {
        const seen=new Set([...mount.querySelectorAll(".result")].map(a=>a.href));
        shown = Number(more.dataset.nextPage); run(lastQuery,true);
        const firstNew=[...mount.querySelectorAll(".result")].find(a=>!seen.has(a.href));
        if (firstNew) firstNew.focus();
      }
    });
    box.focus({preventScroll:true});
  });
})();
