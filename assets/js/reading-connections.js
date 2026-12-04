(function () {
  "use strict";
  function order() {
    const page=((window.SITE_DATA||{}).pages||{}).reading;
    if(!page)return [];
    const source=document.createElement("div");
    source.innerHTML=window.renderMarkdownBlock(page.markdown);
    return Array.from(source.querySelectorAll("li > a, h2 > a")).map(link=>{
      const url=new URL(link.getAttribute("href"),location.href);
      return {href:link.getAttribute("href"),label:link.textContent,
        slug:url.pathname.endsWith("/three-promises.html")?"home":url.searchParams.get("p")};
    });
  }
  window.renderReadingConnections=function(slug,mount){
    if(!mount)return;
    const links=order();if(!links.length)return;
    const index=links.findIndex(link=>link.slug===slug);
    const next=links[index+1];
    const existing=mount.querySelector(".reading-connections");if(existing)existing.remove();
    const nav=document.createElement("nav");nav.className="related-bills reading-connections";
    nav.setAttribute("aria-label","Continue reading");nav.dataset.essaySlug=slug;
    const heading=document.createElement("h2");heading.className="related-title";heading.textContent=next?"Next essay":"Explore the proposals";
    const list=document.createElement("ul");list.className="related-list";
    const item=document.createElement("li"),link=document.createElement("a");link.href=next?next.href:"bills.html";link.textContent=next?next.label:"100 bills in 100 days";
    item.appendChild(link);list.appendChild(item);
    const back=document.createElement("p"),hub=document.createElement("a");hub.href="read.html";hub.textContent="The theory of change";back.appendChild(hub);
    nav.append(heading,list,back);
    if(slug==="reality")nav.appendChild(window.contextualFeedback("Email feedback on the project"));
    mount.appendChild(nav);
  };
})();
