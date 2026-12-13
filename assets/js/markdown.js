
function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const CAPTION_RE = /^\*\*((?:&quot;|“)?\(?[0-9A-Za-z]{1,6}(?:-[0-9A-Za-z]+)?\)[^*]{0,90}?)\*\*(?=\s*\S)/;
const SECTION_CAPTION_RE = /^\*\*((?:&quot;|“)?(?:§|SEC\.|Sec\.)\s*[0-9][^*]{0,120}?)\*\*/;

function insideQuotation(line, i) {
  const before = line.slice(0, i);
  const straight = (before.match(/&quot;/g) || []).length;
  const open = (before.match(/“/g) || []).length;
  const close = (before.match(/”/g) || []).length;
  return straight % 2 === 1 || open > close;
}

function inlineMd(s, opts) {
  const mode = (opts && opts.bold) || "plain";
  let out = escapeHtml(s);
  out = out.replace(/\[([^\]]+)\]\((https?:[^)\s"'<>]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  out = out.replace(/\[([^\]]+)\]\(((?:index|page|law|topic|search|progress|methodology|promises|town|bills|read|about|three-promises)\.html(?:\?[A-Za-z0-9=&;_-]*)?(?:#[A-Za-z0-9_-]+)?)\)/g, '<a href="$2">$1</a>');
  out = out.replace(/\[([^\]]+)\]\(mailto:feedback@project27to29\.org\)/g, '<a href="mailto:feedback@project27to29.org">$1</a>');
  out = out.replace(/~~(.+?)~~/g, "<del>$1</del>");
  if (mode === "plain") {
    out = out.replace(/\*\*(.+?)\*\*/g, "$1");
  } else {
    out = out.replace(CAPTION_RE, "$1").replace(SECTION_CAPTION_RE, "$1").replace(BARE_CAPTION_RE, "$1");
    out = out.replace(/\*\*(.+?)\*\*/g, (m, inner, at, whole) =>
      (inner.trim() && (mode === "ins" || insideQuotation(whole, at))) ? `<ins>${inner}</ins>` : inner);
  }
  out = out.replace(/\*\*/g, "");
  out = out.replace(/(^|[^*])\*([^*]+?)\*([^*]|$)/g, "$1<em>$2</em>$3");
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/§\s*([0-9]+[A-Za-z]?-[0-9A-Za-z()]+)/g, "§&nbsp;$1");
  return out;
}

function stripMd(s) {
  return s
    .replace(/^\s*\|?\s*:?-{3,}[-|: ]*$/gm, " ")
    .replace(/^\s*-{3,}\s*$/gm, " ")
    .replace(/\*\*|\*|`|~~/g, "")
    .replace(/^>\s?/gm, "")
    .replace(/\s*\|\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function plainText(s) {
  return stripMd(s.replace(/~~[\s\S]+?~~/g, "").replace(/^\s*(?:>\s*)*(?:\d+[A-Za-z]?\.|[-*])\s+/gm, ""));
}

const BARE_CAPTION_RE = /^\*\*((?:&quot;|“)?\(?[0-9A-Za-z]{1,6}(?:-[0-9A-Za-z]+)?\)\s+[^*;,:—]{1,60}?[^*;,:—\s])\*\*$/;

const WHOLE_INSERT_RE = /\bby adding\b|\badding at the end\b|\bby inserting\b[^.]*\bthe following\b|\bfollowing new (?:section|subsection|paragraph|subparagraph|clause|title|part|chapter)\b|\bis added\b/i;
const INSTRUCTION_RE = /\bamend(?:s|ed)\b|\bto read as follows\b|\bby adding\b|\bby inserting\b|\bby striking\b/i;

const CURRENT_LAW_RE = /\b(?:as it now reads|now reads|currently reads|as it reads today|reads at present|as in force)\b/i;

function renderMarkdownBlock(raw, opts) {
  const o = opts || {};
  const lines = (raw || "").split("\n");
  const html = [];
  const usedIds = o.usedIds || new Set();
  let list = null;
  let quote = [];
  let para = [];
  let table = [];
  let lastPara = "";
  let lastInstruction = o.instruction || "";
  let prevBlank = true;
  let lastSub = "";

  function isSubsection(label) {
    const base = label.split("-")[0];
    const ok = !/^[ivx]+$/.test(base) || (base.length === 1 &&
      (lastSub === base || lastSub === String.fromCharCode(base.charCodeAt(0) - 1)));
    if (ok && base.length === 1) lastSub = base;
    return ok;
  }

  const lineMode = (line) => {
    if (o.bold) return o.bold;
    if (o.amend && line.includes("~~")) return "quoted";
    return "plain";
  };

  function flushPara() {
    if (!para.length) return;
    const text = para.join(" ");
    lastPara = text;
    if (INSTRUCTION_RE.test(text)) lastInstruction = text;
    let attrs = "";
    if (o.idPrefix && !o.quote) {
      const m = text.match(/^\*\*\(([a-z]{1,3}(?:-[0-9a-z]+)?)\)/);
      if (m && isSubsection(m[1])) {
        const id = `${o.idPrefix}-${m[1]}`;
        if (!usedIds.has(id)) {
          usedIds.add(id);
          attrs = ` id="${id}" class="subsec" data-sub="${m[1]}"`;
        }
      }
    }
    html.push(`<p${attrs}>${inlineMd(text, { bold: lineMode(text) })}</p>`);
    para = [];
  }
  function flushList() {
    if (!list) return;
    if (list.kind === "ol") {
      html.push(`<ol class="src-list">${list.items.map((li) => {
        const t = li.lines.join(" ");
        return `<li><span class="li-num">${escapeHtml(li.label)}.</span><div class="li-body">${inlineMd(t, { bold: lineMode(t) })}</div></li>`;
      }).join("")}</ol>`);
    } else {
      html.push(`<ul>${list.items.map((li) => { const t = li.lines.join(" "); return `<li>${inlineMd(t, { bold: lineMode(t) })}</li>`; }).join("")}</ul>`);
    }
    list = null;
  }
  function flushQuote() {
    if (!quote.length) return;
    const struck = quote.some((l) => l.includes("~~"));
    const wholeNew = WHOLE_INSERT_RE.test(lastInstruction) && !/to read as follows/i.test(lastInstruction);
    const bold = o.amend && !CURRENT_LAW_RE.test(lastPara) && (struck || !wholeNew) ? "ins" : (o.bold || "plain");
    html.push(`<blockquote>${renderMarkdownBlock(quote.join("\n"), { amend: o.amend, quote: true, bold, usedIds })}</blockquote>`);
    quote = [];
  }
  function flushTable() {
    if (!table.length) return;
    const cells = (r) => r.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
    const isRule = (r) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(r);
    let head = null;
    let rows = table;
    if (table.length > 1 && isRule(table[1])) { head = cells(table[0]); rows = table.slice(2); }
    rows = rows.filter((r) => !isRule(r));
    let grid = rows.map(cells);
    const reserved = (c) => /^\(Reserved\.\)$/.test(stripMd(c || ""));
    if (head && grid.length) {
      const keep = head.map((h, i) => !(reserved(h) && grid.every((r) => reserved(r[i]))));
      if (!keep.every(Boolean)) {
        head = head.filter((_, i) => keep[i]);
        grid = grid.map((r) => r.filter((_, i) => keep[i] !== false));
      }
    }
    const cell =(tag, c) => `<${tag}>${inlineMd(c, { bold: o.bold || "plain" })}</${tag}>`;
    const cols = stripMd((head || grid[0] || []).join(", "));
    const label = !cols ? "Table" : `Table: ${cols.length > 80 ? `${cols.slice(0, 80).replace(/\s+\S*$/, "")}…` : cols}`;
    html.push(`<div class="table-wrap" tabindex="0" role="region" aria-label="${escapeHtml(label)}"><table class="md-table">` +
      (head ? `<thead><tr>${head.map((c) => cell("th", c)).join("")}</tr></thead>` : "") +
      `<tbody>${grid.map((r) => `<tr>${r.map((c) => cell("td", c)).join("")}</tr>`).join("")}</tbody></table></div>`);
    table = [];
  }
  function flushAll() {
    flushPara();
    flushList();
    flushQuote();
    flushTable();
  }

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "") {
      flushPara();
      flushQuote();
      flushTable();
      prevBlank = true;
      continue;
    }
    if (trimmed.startsWith("|")) {
      flushPara(); flushList(); flushQuote();
      table.push(trimmed);
      prevBlank = false;
      continue;
    }
    flushTable();
    const h = trimmed.match(/^(#{2,6})\s+(.*)/);
    if (h) {
      flushAll();
      const level = Math.min(h[1].length, 6);
      html.push(`<h${level}>${inlineMd(h[2])}</h${level}>`);
      prevBlank = false;
      continue;
    }
    if (/^-{3,}$/.test(trimmed)) {
      flushAll();
      html.push("<hr>");
      prevBlank = false;
      continue;
    }
    if (trimmed.startsWith(">")) {
      flushPara();
      flushList();
      quote.push(trimmed.replace(/^>\s?/, ""));
      prevBlank = false;
      continue;
    }
    flushQuote();
    const numbered = trimmed.match(/^(\d+[A-Za-z]?)\.\s+(.*)/);
    if (numbered) {
      flushPara();
      if (list && list.kind !== "ol") flushList();
      if (!list) list = { kind: "ol", items: [] };
      list.items.push({ label: numbered[1], lines: [numbered[2]] });
      prevBlank = false;
      continue;
    }
    const bullet = trimmed.match(/^[-*]\s+(.*)/);
    if (bullet) {
      flushPara();
      if (list && list.kind !== "ul") flushList();
      if (!list) list = { kind: "ul", items: [] };
      list.items.push({ label: "", lines: [bullet[1]] });
      prevBlank = false;
      continue;
    }
    if (list && !prevBlank) {
      list.items[list.items.length - 1].lines.push(trimmed);
      continue;
    }
    flushList();
    para.push(trimmed);
    prevBlank = false;
  }
  flushAll();
  while (html.length && html[html.length - 1] === "<hr>") html.pop();
  return html.join("\n");
}

const COMPOUNDS = [["child", "care"], ["health", "care"], ["day", "care"], ["machine", "gun"]];

function splitCompounds(words) {
  return words.flatMap((w) => {
    const key = w.replace(/-/g, "").replace(/s$/, "");
    return COMPOUNDS.find(([a, b]) => a + b === key) || [w];
  });
}

function compoundJoined(a, b) {
  if (!a || !b) return "";
  const hit = COMPOUNDS.find(([x, y]) => x === a && y === b.replace(/s$/, ""));
  return hit ? hit[0] + hit[1] : "";
}

const MAX_QUERY = 1000;
function clipQuery(q) {
  const t = (q || "").slice(0, MAX_QUERY);
  return /[\uD800-\uDBFF]$/.test(t) ? t.slice(0, -1) : t;
}

window.MAX_QUERY = MAX_QUERY;
window.clipQuery = clipQuery;
window.splitCompounds = splitCompounds;
window.compoundJoined = compoundJoined;
window.compoundWords = COMPOUNDS.map(([a, b]) => a + b);
window.renderMarkdownBlock = renderMarkdownBlock;
window.inlineMd = inlineMd;
window.stripMd = stripMd;
window.plainText = plainText;
window.escapeHtml = escapeHtml;
