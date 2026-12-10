(function () {
  "use strict";
  function renderVision() {
    const mount = document.getElementById("home-vision");
    const home = ((window.SITE_DATA || {}).pages || {}).home;
    if (!mount || !home) return;
    mount.innerHTML = `<h1 class="hero-trade">${window.escapeHtml(home.title)}</h1>` +
      `<div class="hero-vision">${window.renderMarkdownBlock(home.markdown)}</div>`;
    mount.querySelectorAll('a[href^="law.html?"]').forEach((a) => {
      const href = a.getAttribute("href");
      if (/[?&]from=/.test(href)) return;
      a.setAttribute("href", /^law\.html\?bill=[^&#]+/.test(href)
        ? href.replace(/^(law\.html\?bill=[^&#]+)/, "$1&from=home")
        : href.replace(/^law\.html\?/, "law.html?from=home&"));
    });
    renderPromises(mount.querySelector(".hero-vision"));
    if (window.renderReadingConnections) window.renderReadingConnections("home", mount);
    if (window.PromiseAnim) window.PromiseAnim.bind(mount);
  }

  function discloseExamples(heading, nextHeading, id, label) {
    const example = heading.nextElementSibling;
    if (!example?.matches("p")) return;
    example.classList.add("promise-example");
    const remainder = [];
    for (let node = example.nextElementSibling; node && node !== nextHeading; node = node.nextElementSibling) remainder.push(node);
    if (!remainder.length) return;
    const details = document.createElement("details");
    details.id = id;
    details.className = "promise-examples";
    const summary = document.createElement("summary");
    summary.textContent = label;
    details.append(summary, ...remainder);
    example.after(details);
  }

  function renderPromises(article) {
    const heads = Array.from(article.querySelectorAll(":scope > h2"));
    const numbers = window.AGENDA.promises().map((p) => p.n);
    if (heads.length < 4 || !article.firstElementChild?.matches("p")) return;
    const index = document.createElement("ol");
    index.className = "promise-list";
    index.setAttribute("aria-label", "Three promises");
    heads.slice(0, 3).forEach((heading, i) => {
      const n = numbers[i];
      const [name, ...rest] = heading.textContent.split(":");
      heading.id = `promise-${n}`;
      heading.classList.add(`promise-text-${n}`);
      index.insertAdjacentHTML("beforeend", `<li><a class="pa-trigger" href="#${heading.id}"><span class="promise-list-art">${window.AGENDA.animatedSymbol(n, 72)}</span>` +
        `<span class="promise-list-text promise-text-${n}"><strong class="promise-label">${window.escapeHtml(name)}<span class="promise-list-slogan">:</span></strong><span class="promise-list-slogan">${window.escapeHtml(rest.join(":"))}</span></span></a></li>`);
      discloseExamples(heading, heads[i + 1], `${heading.id}-examples`, `More ${name.toLowerCase()} examples`);
    });
    article.firstElementChild.after(index);

    heads[3].classList.add("promise-head", "pa-trigger-all");
    heads[3].insertAdjacentHTML("afterbegin", `<span class="promise-head-art">${window.AGENDA.wheel([1, 2, 3], 56, true)}</span>`);
    discloseExamples(heads[3], heads[4], "crossover-examples", "More crossover examples");

    function revealFragment(includeHeading) {
      let id;
      try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { return; }
      const target = document.getElementById(id);
      if (!target || !article.contains(target)) return;
      const disclosure = target.closest("details.promise-examples") ||
        (includeHeading && /^promise-[123]$/.test(id) ? document.getElementById(`${id}-examples`) : null);
      if (disclosure) {
        disclosure.open = true;
        target.scrollIntoView({ block: "start" });
      }
    }
    let indexHash = null;
    index.addEventListener("click", event => {
      const link = event.target.closest("a[href^='#promise-']");
      if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && link.hash !== location.hash) {
        indexHash = link.hash;
      }
    });
    revealFragment(true);
    window.addEventListener("hashchange", () => {
      revealFragment(location.hash !== indexHash);
      indexHash = null;
    });

    let printState = null;
    window.addEventListener("beforeprint", () => {
      if (printState) return;
      printState = Array.from(article.querySelectorAll("details.promise-examples"), el => [el, el.open]);
      printState.forEach(([el]) => { el.open = true; });
    });
    window.addEventListener("afterprint", () => {
      if (!printState) return;
      printState.forEach(([el, open]) => { el.open = open; });
      printState = null;
    });
  }

  window.siteReady(renderVision);
})();
