(function () {
  "use strict";
  var dialog = document.getElementById("town-card-panel");
  var data = window.TOWN_CARDS, mapData = window.TOWN_MAP_DATA;
  if (!dialog || !data || !mapData) return;
  var title = document.getElementById("town-card-title");
  var context = document.getElementById("town-card-context");
  var content = document.getElementById("town-card-content");
  var close = document.getElementById("town-card-close");
  var places = new Map(mapData.places.map(function (place) { return [place.id, place]; }));
  function paragraph(className, text) {
    var element = document.createElement("p");
    element.className = className; element.textContent = text;
    return element;
  }
  function safeURL(value) {
    try {
      var url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
    } catch (e) { return null; }
  }
  function sourceLinks(card, article) {
    var sources = [], seen = new Set();
    (card.todaySources || []).concat(card.precedentSources || []).forEach(function (source) {
      var url = safeURL(source.url);
      if (!url || seen.has(url)) return;
      seen.add(url); sources.push({url:url, label:source.title || new URL(url).hostname.replace(/^www\./, "")});
    });
    if (!sources.length) return;
    var details = document.createElement("details"), summary = document.createElement("summary");
    details.className = "town-card-sources"; summary.textContent = "Sources"; details.appendChild(summary);
    var list = document.createElement("ul");
    sources.forEach(function (source) {
      var item = document.createElement("li"), link = document.createElement("a");
      link.href = source.url; link.textContent = source.label; link.target = "_blank"; link.rel = "noopener noreferrer";
      item.appendChild(link); list.appendChild(item);
    });
    details.appendChild(list); article.appendChild(details);
  }
  function openNext(id){
    if(window.TOWN_READING)window.TOWN_READING.openPlace(id);
    else if(window.TOWN_EXPLORER)window.TOWN_EXPLORER.openPlace(id);
  }
  function proposalURL(place,topic,card){
    var url=new URL("town.html",location.href);
    url.searchParams.set("topic",topic.id);url.searchParams.set("place",place.id);
    if(document.body.dataset.townView==="list")url.searchParams.set("view","list");
    url.searchParams.set("card",card.id);
    return url.href;
  }
  var linkedTarget=null, selectedScroll, size;
  function readerSize(){return content.clientWidth+":"+content.clientHeight;}
  function alignLinked(){
    if(!linkedTarget||!linkedTarget.isConnected||!dialog.open)return;
    content.scrollTop+=linkedTarget.getBoundingClientRect().top-content.getBoundingClientRect().top;
    dialog.dataset.linkedScroll=String(content.scrollTop);
    selectedScroll=content.scrollTop;size=readerSize();
  }
  function trackLinked(){
    if(!linkedTarget||!dialog.open)return;
    if(size!==readerSize()){alignLinked();return;}
    if(Math.abs(content.scrollTop-selectedScroll)>=2)linkedTarget=null;
  }
  content.addEventListener("scroll",trackLinked,{passive:true});
  if(typeof ResizeObserver!=="undefined")new ResizeObserver(trackLinked).observe(content);
  function releaseLinked(event){
    if(event.target.closest(".town-policy-card"))linkedTarget=null;
  }
  content.addEventListener("focusin",releaseLinked);
  content.addEventListener("click",releaseLinked);
  function continuation(place){
    var info=(window.TOWN_CONNECTIONS||{})[place.id],seen=window.TOWN_READING?window.TOWN_READING.getVisited():new Set();
    var candidates=info&&info.next||[],next=candidates.find(function(n){return places.has(n.place)&&!seen.has(n.place);})||candidates.find(function(n){return places.has(n.place);});
    if(next){
      var section=document.createElement("section"),reason=paragraph("",next.reason),button=document.createElement("button");
      section.className="town-card-next";button.type="button";button.textContent="Explore "+places.get(next.place).name;
      button.addEventListener("click",function(){openNext(next.place);});section.append(reason,button);content.appendChild(section);
    }
    var reading=document.createElement("p"), overview=document.createElement("a");reading.className="town-card-reading";
    if(info&&info.reading&&info.reading.href!=="three-promises.html"){var link=document.createElement("a");link.href=info.reading.href;link.textContent=info.reading.label;reading.append(link,document.createElement("br"));}
    overview.href="three-promises.html";overview.textContent="How this fits the project: the three promises";reading.appendChild(overview);content.appendChild(reading);
  }
  document.addEventListener("town:place", function (event) {
    var place = places.get(event.detail.id), cards = data.places[event.detail.id];
    if (!place || !Array.isArray(cards) || !cards.length) return;
    var topic = window.TOWN_MAP_TOPICS.find(function (item) { return item.places.indexOf(place.id) !== -1; });
    title.textContent = place.name;
    var status = document.createElement("span");
    status.className = "town-card-model-status";
    status.textContent = "These are model proposals, not current law.";
    context.replaceChildren(document.createTextNode((topic ? topic.name + " · " : "") + cards.length + (cards.length === 1 ? " proposal" : " proposals")), status);
    content.replaceChildren();delete dialog.dataset.linkedScroll;linkedTarget=null;
    content.appendChild(paragraph("town-card-feedback-instructions","Corrections, evidence, and suggested changes are welcome."));
    cards.forEach(function (card) {
      var article = document.createElement("article"), heading = document.createElement("h3");
      article.className = "town-policy-card"; article.dataset.cardId = card.id;
      heading.textContent = card.headline; article.appendChild(heading);
      if (card.today) {
        var today = paragraph("town-card-today", ""), label = document.createElement("strong");
        label.textContent = "Today: "; today.append(label, document.createTextNode(card.today)); article.appendChild(today);
      }
      var after = paragraph("town-card-after", ""), label = document.createElement("span"), link = document.createElement("a");
      label.className = "town-card-bill";
      link.href = "law.html?bill=" + encodeURIComponent(card.page)+"&townPlace="+encodeURIComponent(place.id)+"&townTopic="+encodeURIComponent(topic.id)+"&townCard="+encodeURIComponent(card.id)+(document.body.dataset.townView==="list"?"&townView=list":"");
      link.target = "_blank"; link.rel = "noopener noreferrer";
      link.textContent = card.bill.replace(/^The /, "");link.setAttribute("aria-label",link.textContent+", opens in a new tab");link.title="Opens in a new tab";
      var condition = document.createElement("strong");
      condition.textContent = place.amendments.includes(card.page) ? "If ratified: " : (place.rules || []).includes(card.page) ? "If adopted: " : "If enacted: ";
      label.append(condition, link);
      after.append(label, document.createTextNode(card.after)); article.appendChild(after);
      if (card.precedent) article.appendChild(paragraph("town-card-precedent", card.precedent));
      if (card.note) article.appendChild(paragraph("town-card-note", card.note));
      sourceLinks(card, article);
      var feedback=window.contextualFeedback("Feedback on this proposal", "", {linkOnly:true});
      var email=feedback.querySelector("a");
      email.setAttribute("aria-label","Feedback on this proposal: "+card.headline);
      email.href+="?body="+encodeURIComponent(card.headline+"\r\n"+proposalURL(place,topic,card));
      article.appendChild(feedback);
      content.appendChild(article);
    });
    continuation(place);
    dialog.dataset.placeId = place.id;
    if (!dialog.open) dialog.showModal();
    content.scrollTop = 0; close.focus({preventScroll:true});
    if(event.detail.card){
      var target=Array.from(content.querySelectorAll(".town-policy-card")).find(function(el){return el.dataset.cardId===event.detail.card;});
      if(target){
        target.classList.add("is-linked-card");linkedTarget=target;
        size=readerSize();selectedScroll=content.scrollTop;
        requestAnimationFrame(function(){if(linkedTarget===target)alignLinked();});
      }
    }

  });
  function dismiss() {
    if(window.TOWN_READING?.dismiss)window.TOWN_READING.dismiss();
    else dialog.close();
  }
  close.addEventListener("click", dismiss);
  dialog.addEventListener("cancel", function(event) {
    event.preventDefault();
    dismiss();
  });
  dialog.addEventListener("click", function (event) {
    var r = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) dismiss();
  });
  dialog.addEventListener("close", function () {
    document.dispatchEvent(new CustomEvent("town:cards-close", {detail:{id:dialog.dataset.placeId}}));
  });
})();
