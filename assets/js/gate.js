
(function () {
  const callbacks = [];
  let ready = false;
  let unusable = false;
  let partFailed = false;
  const needed = [];

  window.siteNeeds = function (...parts) { needed.push(...parts); };

  window.siteReady = function (fn) {
    if (unusable) return;
    if (ready) run(fn);
    else callbacks.push(fn);
  };

  const LOAD_ERROR = "This page could not load. Reload, or try again later.";
  const LOAD_ERROR_HEADING = "Page unavailable";
  function showLoadError() {
    const main = document.getElementById("main");
    if (!main || document.getElementById("load-error")) return;
    main.insertAdjacentHTML("afterbegin", `<div class="wrap"><p class="load-error" id="load-error" role="alert">${LOAD_ERROR}</p></div>`);
    const heading = main.querySelector("h1");
    if (heading && ["", "Loading…"].includes(heading.textContent.trim())) heading.textContent = LOAD_ERROR_HEADING;
  }
  function run(fn) {
    try {
      fn();
    } catch (err) {
      showLoadError();
      if (window.reportError) window.reportError(err);
      else setTimeout(() => { throw err; }, 0);
    }
  }

  function fire() {
    ready = true;
    if (!(window.SITE_DATA || {}).agenda || partFailed) {
      unusable = true;
      callbacks.length = 0;
      showLoadError();
    }
    while (callbacks.length) run(callbacks.shift());
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.onload = resolve;
      el.onerror = () => reject(new Error(`could not load ${src}`));
      document.head.appendChild(el);
    });
  }

  function putSources(byPage) {
    for (const c of ((window.SITE_DATA.agenda || {}).categories || [])) {
      for (const b of c.bills) {
        if (Object.prototype.hasOwnProperty.call(byPage, b.page)) b.sources = byPage[b.page];
      }
    }
  }

  async function loadPart(entry) {
    await loadScript(`data/parts/${entry.f}.js?v=${entry.v}`);
    const part = (window.SITE_PARTS || {})[entry.f]?.plain;
    if (!part || typeof part !== "object") throw new Error('Missing site data for ' + entry.f);
    for (const [name, value] of Object.entries(part)) {
      if (name === "bills") Object.assign(window.SITE_DATA.bills, value);
      else if (name === "sources") putSources(value);
      else window.SITE_DATA[name] = value;
    }
  }

  async function start() {
    for (const store of ["sessionStorage", "localStorage"]) {
      try { window[store].removeItem("siteKey"); } catch (e) { }
    }
    const parts = (window.SITE_DATA || {}).parts || {};
    const listed = name => Object.prototype.hasOwnProperty.call(parts, name);
    try {
      if (needed.includes("search") && !listed("search")) throw new Error("Missing search data");
      await Promise.all(needed.filter(listed).map(name => loadPart(parts[name])));
    } catch (err) {
      partFailed = true;
      console.error(err);
    }
    fire();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
