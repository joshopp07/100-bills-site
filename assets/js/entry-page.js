(function () {
  window.siteReady(() => {
    const mount = document.getElementById("entry-content");
    const page = ((window.SITE_DATA || {}).pages || {}).entry;
    if (!mount || !page) return;
    const copy = document.createElement("div");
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
