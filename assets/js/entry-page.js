(function () {
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  window.siteReady(() => {
    const mount = document.getElementById("entry-content");
    const page = ((window.SITE_DATA || {}).pages || {}).entry;
    if (!mount || !page) return;
    const data = window.TOWN_ENTRY_DATA || {};
    (data.examples || []).forEach(({ place, topic, card }, index) => {
      const article = mount.querySelector(`.entry-preview-row[data-example="${index + 1}"]`);
      if (!article || !place || !topic || !card) return;
      article.classList.add("entry-example");
      article.querySelector("h3 a").textContent = card.headline;
      const comparison = element("dl", "entry-comparison");
      if (card.today) {
        comparison.appendChild(element("dt", "", "Today"));
        comparison.appendChild(element("dd", "", card.today));
      }
      comparison.appendChild(element("dt", "", "If enacted"));
      comparison.appendChild(element("dd", "", card.after));
      comparison.id = `entry-comparison-${index + 1}`;
      comparison.hidden = index !== 0;
      const toggle = element("button", "entry-comparison-toggle");
      toggle.type = "button";
      toggle.setAttribute("aria-label", `Comparison for ${place.name}`);
      toggle.setAttribute("aria-controls", comparison.id);
      toggle.setAttribute("aria-expanded", String(!comparison.hidden));
      toggle.addEventListener("click", () => {
        comparison.hidden = !comparison.hidden;
        toggle.setAttribute("aria-expanded", String(!comparison.hidden));
      });
      article.append(toggle, comparison);
    });
    const continueLink = mount.querySelector(".entry-continue");
    try {
      const last = window.localStorage.getItem("town-last-topic-v1");
      if ((data.topics || []).some((topic) => topic.id === last)) {
        continueLink.href = `town.html?topic=${encodeURIComponent(last)}`;
        continueLink.parentElement.hidden = false;
      }
    } catch (_) { }

    const home = (window.SITE_DATA.pages || {}).home;
    const copy = element("div");
    if (home) {
      copy.innerHTML = window.renderMarkdownBlock(home.markdown);
      const headings = Array.from(copy.querySelectorAll("h2")).slice(0, 3);
      mount.querySelectorAll(".entry-promise-list a").forEach((link) => {
        const name = link.querySelector("strong").textContent;
        const heading = headings.find((h) => h.textContent.startsWith(`${name}:`));
        if (!heading) return;
        const subtitle = link.querySelector(".entry-promise-subtitle");
        const text = heading.textContent.slice(name.length + 1).trim();
        const firstPhrase = { Fairness: "Top hats pay up.", Integrity: "Government for the people," }[name];
        if (firstPhrase && text.startsWith(firstPhrase + " ")) {
          subtitle.append(
            element("span", "entry-promise-phrase", firstPhrase),
            document.createTextNode(" "),
            element("span", "entry-promise-phrase", text.slice(firstPhrase.length + 1))
          );
        } else {
          subtitle.textContent = text;
        }
      });
    }
    if (window.AGENDA && window.AGENDA.animatedSymbol) {
      mount.querySelectorAll(".entry-promise-list a[data-promise]").forEach((link) => {
        const still = link.querySelector("picture.promise-img");
        if (!still) return;
        still.insertAdjacentHTML("afterend", `<span class="promise-img">${window.AGENDA.animatedSymbol(Number(link.dataset.promise), 72)}</span>`);
        still.remove();
        link.classList.add("pa-trigger");
      });
      const list = mount.querySelector(".entry-promise-list");
      if (list && window.PromiseAnim) window.PromiseAnim.bind(list);
    }
    copy.innerHTML = window.renderMarkdownBlock(page.markdown);
    const dates = Array.from(copy.querySelectorAll("h3"));
    mount.querySelectorAll(".entry-timeline > div").forEach((item, index) => {
      const heading = dates[index];
      if (heading && heading.nextElementSibling?.tagName === "P") {
        item.appendChild(heading.nextElementSibling);
      }
    });
  });
})();
