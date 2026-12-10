(function () {
  window.siteReady(() => {
    const page = ((window.SITE_DATA || {}).pages || {}).reading;
    const mount = document.getElementById("reading-content");
    if (!page || !mount) return;
    const source = document.createElement("div");
    source.innerHTML = window.renderMarkdownBlock(page.markdown);
    const intro = document.createElement("header");
    intro.className = "reading-intro page-mark-intro";
    const title = document.createElement("h1");
    title.textContent = page.title;
    intro.appendChild(title);
    while (source.firstElementChild && source.firstElementChild.tagName !== "H2") {
      intro.appendChild(source.firstElementChild);
    }
    const top = document.createElement("div");
    top.className = "reading-top page-mark-header";
    const mark = document.createElement("img");
    mark.className = "reading-mark page-mark";
    mark.src = "assets/img/mark-project2729-words-200.png";
    mark.srcset = "assets/img/mark-project2729-words-400.png 2x";
    mark.width = 200;
    mark.height = 200;
    mark.alt = "";
    top.append(intro, mark);
    mount.appendChild(top);
    const groups = document.createElement("div");
    groups.className = "reading-groups";
    let group = null;
    Array.from(source.children).forEach((node) => {
      if (node.tagName === "H2") {
        group = document.createElement("section");
        group.className = "reading-group";
        if (node.querySelector('a[href="page.html?p=reality"]')) group.classList.add("reading-conclusion");
        node.id = node.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        group.setAttribute("aria-labelledby", node.id);
        groups.appendChild(group);
      }
      if (group) group.appendChild(node);
    });
    mount.appendChild(groups);
    mount.appendChild(window.contextualFeedback("Email feedback on the project"));
  });
})();
