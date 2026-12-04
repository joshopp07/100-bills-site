(function () {
  var root = document.documentElement;
  var KEY = "theme";
  var PAPER = { light: "#fbfaf7", dark: "#111b2e" };
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { }
  if (saved === "light" || saved === "dark") root.dataset.theme = saved;

  function chosen() {
    var t = root.dataset.theme;
    return t === "light" || t === "dark" ? t : "";
  }
  function current() {
    return chosen() || (mq && mq.matches ? "dark" : "light");
  }
  function darkMedia() {
    var t = chosen();
    return t === "dark" ? "all" : t === "light" ? "not all" : "(prefers-color-scheme: dark)";
  }
  function sync() {
    var media = darkMedia();
    var sources = document.querySelectorAll("source[data-theme-dark]");
    for (var i = 0; i < sources.length; i++) {
      if (sources[i].getAttribute("media") !== media) sources[i].setAttribute("media", media);
    }
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var j = 0; j < metas.length; j++) {
      var m = metas[j];
      if (!m.dataset.content) m.dataset.content = m.getAttribute("content");
      m.setAttribute("content", chosen() ? PAPER[chosen()] : m.dataset.content);
    }
    document.dispatchEvent(new CustomEvent("site-themechange", { detail: { theme: current() } }));
  }
  function set(theme) {
    if (theme !== "light" && theme !== "dark") return;
    root.dataset.theme = theme;
    try { localStorage.setItem(KEY, theme); } catch (e) { }
    sync();
  }

  window.siteTheme = {
    current: current,
    darkMedia: darkMedia,
    set: set,
    toggle: function () { set(current() === "dark" ? "light" : "dark"); },
    sync: sync,
  };

  if (mq) {
    var onChange = function () { if (!chosen()) sync(); };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
  window.addEventListener("storage", function (e) {
    if (e.key === KEY && (e.newValue === "light" || e.newValue === "dark")) { root.dataset.theme = e.newValue; sync(); }
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync);
  else sync();
})();

(function () {
  var root = document.documentElement;
  var KEY = "textSize";
  var STEPS = ["-1", "0", "1", "2", "3"];
  var DEFAULT = 1;

  function index() {
    var i = STEPS.indexOf(root.dataset.textSize || "0");
    return i < 0 ? DEFAULT : i;
  }
  function apply(i) {
    if (i === DEFAULT) delete root.dataset.textSize;
    else root.dataset.textSize = STEPS[i];
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { }
  if (saved !== null && STEPS.indexOf(saved) >= 0) apply(STEPS.indexOf(saved));

  function set(i) {
    i = Math.max(0, Math.min(STEPS.length - 1, i));
    apply(i);
    try {
      if (i === DEFAULT) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, STEPS[i]);
    } catch (e) { }
    document.dispatchEvent(new CustomEvent("site-textsizechange", { detail: { step: i } }));
  }

  window.siteTextSize = {
    step: index,
    max: STEPS.length - 1,
    standard: DEFAULT,
    smaller: function () { set(index() - 1); },
    larger: function () { set(index() + 1); },
    reset: function () { set(DEFAULT); },
  };

  window.addEventListener("storage", function (e) {
    if (e.key !== KEY) return;
    var i = e.newValue === null ? DEFAULT : STEPS.indexOf(e.newValue);
    if (i >= 0) { apply(i); document.dispatchEvent(new CustomEvent("site-textsizechange", { detail: { step: i } })); }
  });
})();
