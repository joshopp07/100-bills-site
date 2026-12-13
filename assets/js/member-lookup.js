
(function () {
  const HOUSE_LOOKUP = "https://www.house.gov/representatives/find-your-representative";
  const SENATE_LIST = "https://www.senate.gov/senators/senators-contact.htm";
  const NO_SENATORS = { DC: "the District of Columbia", PR: "Puerto Rico", GU: "Guam", VI: "the U.S. Virgin Islands", AS: "American Samoa", MP: "the Northern Mariana Islands" };
  const METERS_PER_DEG = 111320;

  function enabled() {
    const m = window.CONGRESS_MEMBERS;
    return !!(m && m.congress && m.congress === m.linesCongress);
  }

  const loading = {};
  function loadScript(name, global) {
    if (window[global]) return Promise.resolve(window[global]);
    if (!loading[name]) {
      loading[name] = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = `assets/js/${name}`;
        s.onload = () => (window[global] ? resolve(window[global]) : reject(new Error(name)));
        s.onerror = () => { delete loading[name]; reject(new Error(name)); };
        document.head.appendChild(s);
      });
    }
    return loading[name];
  }


  let decoded = null;
  function districts(data) {
    if (decoded) return decoded;
    decoded = data.d.map(([key, bbox, rings]) => ({
      key, bbox,
      rings: rings.map((flat) => {
        const pts = new Array(flat.length);
        let x = 0, y = 0;
        for (let i = 0; i < flat.length; i += 2) {
          x += flat[i]; y += flat[i + 1];
          pts[i] = x; pts[i + 1] = y;
        }
        return pts;
      }),
    }));
    return decoded;
  }

  function test(d, px, py, kx) {
    let inside = false;
    let best = Infinity;
    for (const r of d.rings) {
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
        const ex = (xi - xj) * kx, ey = yi - yj;
        const wx = (px - xj) * kx, wy = py - yj;
        const len = ex * ex + ey * ey;
        const t = len ? Math.max(0, Math.min(1, (wx * ex + wy * ey) / len)) : 0;
        const dx = wx - t * ex, dy = wy - t * ey;
        const dist = dx * dx + dy * dy;
        if (dist < best) best = dist;
      }
    }
    return { inside, dist: Math.sqrt(best) };
  }

  function matchPoint(data, lat, lon, accuracyM) {
    const q = data.quant;
    const px = lon * q, py = lat * q;
    const kx = Math.cos((lat * Math.PI) / 180);
    const margin = (data.marginDeg + (accuracyM || 0) / METERS_PER_DEG) * q;
    const mx = margin / Math.max(kx, 0.01);
    const found = [];
    for (const d of districts(data)) {
      const [x0, y0, x1, y1] = d.bbox;
      if (px < x0 - mx || px > x1 + mx || py < y0 - margin || py > y1 + margin) continue;
      const r = test(d, px, py, kx);
      if (r.inside || r.dist <= margin) found.push({ key: d.key, inside: r.inside, dist: r.inside ? -r.dist : r.dist });
    }
    found.sort((a, b) => a.dist - b.dist);
    return found.map((f) => f.key);
  }


  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function link(href, text) {
    const a = el("a", null, text);
    a.href = href;
    a.rel = "noopener";
    a.target = "_blank";
    return a;
  }
  function districtLabel(key) {
    const [st, n] = key.split("-");
    return n === "0" ? `${st}, at large` : `${st}-${n}`;
  }

  function memberItem(role, m, extra) {
    const li = el("li");
    if (!m) {
      li.append(`${role}${extra ? ` (${extra})` : ""}: this seat is vacant.`);
      return li;
    }
    li.append(link(m.u, `${role} ${m.n}`));
    if (extra) li.append(` (${extra})`);
    if (m.c === false) li.append(" (opens the website; use its contact page)");
    return li;
  }

  function render(out, keys, how) {
    const M = window.CONGRESS_MEMBERS;
    out.replaceChildren();
    if (!keys.length) {
      out.append(el("p", null, how === "zip"
        ? "That ZIP code is not in this site's ZIP code list."
        : "No House district matches that location. Try your ZIP code."));
      const p = el("p"); p.append(link(HOUSE_LOOKUP, "Find your representative on house.gov")); out.append(p);
      return;
    }
    const states = [...new Set(keys.map((k) => k.split("-")[0]))];
    const list = el("ul", "urge-members");
    for (const st of states) {
      const sens = M.senate[st];
      if (sens) sens.forEach((m) => list.append(memberItem("Senator", m, states.length > 1 ? st : "")));
    }
    const single = keys.length === 1;
    keys.forEach((k) => {
      const m = M.house[k];
      const role = k.startsWith("DC-") || k.startsWith("PR-") || k.startsWith("GU-") || k.startsWith("VI-") || k.startsWith("AS-") || k.startsWith("MP-")
        ? (k.startsWith("PR-") ? "Resident Commissioner" : "Delegate")
        : "Representative";
      list.append(memberItem(role, m, single ? "" : districtLabel(k)));
    });
    const head = el("p", "urge-found", single ? "Your members of Congress:" : (how === "zip"
      ? "Your ZIP code covers parts of more than one House district. Your representative is one of those listed."
      : "Your location is close to a House district boundary. Your representative is one of those listed."));
    out.append(head, list);
    if (!single) {
      const p = el("p");
      p.append("To confirm which one, enter your address on ", link(HOUSE_LOOKUP, "house.gov"), ".");
      out.append(p);
    }
    states.filter((st) => NO_SENATORS[st]).forEach((st) => {
      out.append(el("p", null, `Residents of ${NO_SENATORS[st]} have no senators.`));
    });
    out.append(el("p", "urge-step", stepText));
  }

  function renderState(out, st) {
    const M = window.CONGRESS_MEMBERS;
    out.replaceChildren();
    const list = el("ul", "urge-members");
    (M.senate[st] || []).forEach((m) => list.append(memberItem("Senator", m, "")));
    const p = el("p");
    p.append("That ZIP code has no mapped area, so it cannot show your House district. Find your representative on ", link(HOUSE_LOOKUP, "house.gov"), ".");
    if (list.children.length) out.append(el("p", "urge-found", "Your senators:"), list);
    if (NO_SENATORS[st]) out.append(el("p", null, `Residents of ${NO_SENATORS[st]} have no senators.`));
    out.append(p,el("p", "urge-step", stepText));
  }


  const ONE_STEP = "Copy the message, then open each link and paste the message into that office's contact form.";
  const TWO_STEP = "Copy the senators' message for your senators and the representative's message for your representative, then open each link and paste the message into that office's contact form.";
  let stepText = ONE_STEP;


  function mount(box, opts) {
    if (!box || !enabled()) return false;
    box.replaceChildren();
    const controls = el("div", "urge-controls");
    const two = !!opts.senateMessage;
    stepText = two ? TWO_STEP : ONE_STEP;
    const copy = el("button", "urge-copy", two ? "Copy representative's message" : "Copy message");
    copy.type = "button";
    const copySenate = two ? el("button", "urge-copy urge-copy-senate", "Copy senators' message") : null;
    if (copySenate) copySenate.type = "button";
    const locate = el("button", "urge-locate", "Use my location");
    locate.type = "button";
    const form = el("form", "urge-zip-form");
    const label = el("label", null, "ZIP code");
    label.htmlFor = "urge-zip";
    const zip = el("input");
    Object.assign(zip, { id: "urge-zip", name: "zip", inputMode: "numeric", autocomplete: "postal-code", maxLength: 5, pattern: "[0-9]{5}", required: true });
    zip.setAttribute("size", "6");
    const go = el("button", null, "Find");
    go.type = "submit";
    form.append(label, zip, go);
    controls.append(...(copySenate ? [copySenate, copy] : [copy]), locate, form);
    const privacy = el("p", "urge-privacy", "Your location and ZIP code stay in your browser. This site does not send or store them.");
    const out = el("div", "urge-results");
    out.setAttribute("aria-live", "polite");
    box.append(controls, privacy, out);

    const DONE = "Message copied";
    for (const b of copySenate ? [copy, copySenate] : [copy]) { b.dataset.done = DONE; b.dataset.label = b.textContent; }
    copy.addEventListener("click", () => opts.copy(opts.message, copy, DONE));
    if (copySenate) copySenate.addEventListener("click", () => opts.copy(opts.senateMessage, copySenate, DONE));

    const status = (text) => { out.replaceChildren(el("p", null, text)); };
    locate.addEventListener("click", () => {
      if (!navigator.geolocation) { status("This browser cannot share its location. Use your ZIP code."); return; }
      status("Finding your location…");
      navigator.geolocation.getCurrentPosition((pos) => {
        status("Finding your district…");
        loadScript("congress-districts.js", "CONGRESS_DISTRICTS").then((data) => {
          const { latitude, longitude, accuracy } = pos.coords;
          const keys = matchPoint(data, latitude, longitude, Math.min(accuracy || 0, 20000));
          if (keys.length > 3) status("Your browser's location is not precise enough to pick a district. Use your ZIP code.");
          else render(out, keys, "location");
        }, () => status("The district map did not load. Use your ZIP code."));
      }, (err) => {
        status(err && err.code === 1
          ? "Location sharing is off for this site. Use your ZIP code."
          : "The browser could not find your location. Use your ZIP code.");
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    });
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const z = zip.value.trim();
      if (!/^\d{5}$/.test(z)) { status("Enter a five-digit ZIP code."); return; }
      status("Finding your district…");
      loadScript("congress-zips.js", "CONGRESS_ZIPS").then((data) => {
        const st = !data.z[z] && data.p && data.p[z.slice(0, 3)];
        if (st) renderState(out, st);
        else render(out, data.z[z] || [], "zip");
      }, () => status("The ZIP code list did not load. Try house.gov."));
    });
    return true;
  }

  window.MemberLookup = { enabled, mount, matchPoint, HOUSE_LOOKUP, SENATE_LIST };
})();
