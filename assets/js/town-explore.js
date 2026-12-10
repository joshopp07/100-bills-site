(function () {
  "use strict";
  var data=window.TOWN_MAP_DATA, cards=window.TOWN_CARDS, topics=window.TOWN_MAP_TOPICS;
  var list=document.getElementById("town-list-view");
  if(!data || !cards || !topics || !list)return;
  var api=window.TOWN_EXPLORER, key="town-layout-visited-v1", places=new Map(), membership=new Map();
  var groups=new Map(), buttons=new Map(), topic=null, view="map", restoring=false;
  var dialog=document.getElementById("town-card-panel");
  var exploration=document.getElementById("town-exploration");
  function dismissExploration(event){
    if(exploration.open&&!exploration.contains(event.target))exploration.open=false;
  }
  document.addEventListener("pointerdown",dismissExploration,{capture:true,passive:true});
  document.addEventListener("click",dismissExploration,{capture:true});
  exploration.addEventListener("keydown",function(event){
    if(event.key!=="Escape"||!exploration.open)return;
    event.preventDefault();
    exploration.open=false;
    exploration.querySelector("summary").focus();
  });
  exploration.addEventListener("focusout",function(event){
    var next=event.relatedTarget;
    if(exploration.open&&next&&!exploration.contains(next))exploration.open=false;
  });
  var originalFocus=null, originalScroll=0, background=null, opening=false;
  var historyClosing=false, dismissPending=false, completedClose=false;
  function snapshot(){
    var state=api&&api.getState(), focused=document.activeElement;
    return {topic:topic,view:view,mapTopic:state&&state.topic,camera:state&&state.camera,
      groups:[...groups].filter(function(pair){return pair[1].open;}).map(function(pair){return pair[0];}),
      scroll:window.scrollY,focus:focused.matches(".interactive-overview")?".interactive-overview":
        focused.dataset.labelPlaceId&&focused.matches(".topic-callout")?
          '.topic-callout[data-label-place-id="'+focused.dataset.labelPlaceId+'"]':
        focused.dataset.placeId&&focused.matches(".topic-overflow-place")?
          '.topic-overflow-place[data-place-id="'+focused.dataset.placeId+'"]':
        focused.dataset.placeId&&focused.matches(".town-list-place")?
          '.town-list-place[data-place-id="'+focused.dataset.placeId+'"]':null};
  }
  function restoreBackground(state,focus){
    if(!state)return;
    var previous=api&&api.getState();
    if(view!==state.view){topic=state.topic;setView(state.view,{initial:true});previous=api&&api.getState();}
    if(api&&(previous.topic!==state.mapTopic||(JSON.stringify(previous.camera)!==JSON.stringify(state.camera)))) {
      api.chooseTopic(state.mapTopic,{focus:false,camera:state.camera});
    }
    topic=state.topic;
    groups.forEach(function(group,id){group.open=state.groups.includes(id);});
    if(focus){
      var target=state.focus&&document.querySelector(state.focus);
      if(target)target.focus({preventScroll:true});
      window.scrollTo(0,state.scroll);
    }
  }
  function beforePlace(){
    if(restoring||opening)return;
    opening=true;
    background=snapshot();
    originalFocus=document.activeElement;originalScroll=window.scrollY;
  }
  document.addEventListener("town:before-place",beforePlace);
  data.places.forEach(function(p){places.set(p.id,p);});
  topics.forEach(function(t){t.places.forEach(function(id){membership.set(id,t);});});
  function readVisits(){
    try{return new Set((JSON.parse(localStorage.getItem(key)||"[]")).map(function(id){return window.TOWN_RETIRED_PLACES?.[id]||id;}).filter(function(id){return places.has(id);}));}
    catch(e){return new Set();}
  }
  var fallbackVisits=readVisits();
  function visited(){return api ? new Set(api.getState().visited) : fallbackVisits;}
  function stateURL(place,card,addressTopic=topic){
    var url=new URL(location.href);
    ["topic","place","card","view"].forEach(function(k){url.searchParams.delete(k);});
    if(addressTopic)url.searchParams.set("topic",addressTopic);
    if(view==="list")url.searchParams.set("view","list");
    if(place)url.searchParams.set("place",place);
    if(card)url.searchParams.set("card",card);
    return url;
  }
  function saveURL(place,card,addressTopic=topic){
    if(restoring||opening||(!place&&history.state?.townReader))return;
    try{
      var state={...history.state};
      delete state.townBackground;
      history.replaceState(state,"",stateURL(place,card,addressTopic).href);
    }catch(e){ }
  }
  function refresh(){
    var seen=visited();
    topics.forEach(function(t){
      var group=groups.get(t.id), count=t.places.filter(function(id){return seen.has(id);}).length;
      group.querySelector(".town-list-topic-progress").textContent=count===t.places.length ? "✓ Explored" : count ? count+" / "+t.places.length+" visited" : t.places.length+" places";
      t.places.forEach(function(id){var b=buttons.get(id), yes=seen.has(id);b.classList.toggle("is-visited",yes);b.setAttribute("aria-label",places.get(id).name+(yes ? ", visited" : ""));});
      document.querySelectorAll('.atlas-topic-button[data-topic-id="'+t.id+'"]').forEach(function(el){el.classList.toggle("is-explored",count===t.places.length);});
    });
    if(!api){
      document.getElementById("town-complete").hidden=seen.size!==data.places.length;
      ["bills","amendments"].forEach(function(field){
        var found=new Set();seen.forEach(function(id){places.get(id)[field].forEach(function(x){found.add(x);});});
        document.getElementById(field==="bills"?"town-bill-count":"town-amendment-count").textContent=found.size+" / "+data.totals[field];
      });
      document.getElementById("town-place-count").textContent=seen.size+" / "+data.places.length;
      var summary=document.getElementById("town-visited-summary");summary.hidden=!seen.size;summary.textContent=seen.size+" / "+data.places.length+" visited";
    }
  }
  function setView(next,options){
    options=options||{};view=next==="list"||!api?"list":"map";
    document.body.dataset.townView=view;list.hidden=view!=="list";
    document.getElementById("town-card-close").textContent=view==="list"?"Back to list":"Back to map";
    document.getElementById("town-view-map").setAttribute("aria-pressed",String(view==="map"));
    document.getElementById("town-view-list").setAttribute("aria-pressed",String(view==="list"));
    if(!api)document.getElementById("town-view-map").disabled=true;
    if(topic&&groups.has(topic))groups.get(topic).open=true;
    if(view==="map"&&api){
      if(topic)api.chooseTopic(topic,{focus:false});
      else api.showAll({initialCamera:options.initialCamera||!options.initial});
    }
    else {document.getElementById("town-view-title").textContent="Explore the town";document.getElementById("town-view-hint").textContent="Choose a topic, then a place.";if(api)api.fit();}
    if(!api)document.getElementById("town-status").textContent="The map could not load. You can still explore the places in List view.";
    document.getElementById("town-map-key").hidden=view==="list"||!!topic;
    if(!options.initial)saveURL();
  }
  function openPlace(id,options){
    options=options||{};var place=places.get(id);if(!place)return;
    if(!dialog.open){originalFocus=document.activeElement;originalScroll=window.scrollY;}
    if(api)api.openPlace(id,options);
    else{
      if(!dialog.open)beforePlace();
      topic=membership.get(id).id;
      fallbackVisits.add(id);
      var saved=true;try{localStorage.setItem(key,JSON.stringify(Array.from(fallbackVisits)));}catch(e){saved=false;}
      document.getElementById("town-status").textContent=place.name+". "+fallbackVisits.size+" of "+places.size+" places visited."+(saved?"":" Progress could not be saved in this browser.");
      document.dispatchEvent(new CustomEvent("town:place",{detail:{id:id,card:options.card||null,topic:topic}}));
      refresh();
    }
  }
  function dismiss(){
    if(!history.state?.townReader){dialog.close();return;}
    if(!dismissPending){dismissPending=true;history.back();}
  }
  window.TOWN_READING={openPlace:openPlace,getVisited:visited,setView:setView,dismiss:dismiss};
  var intro=document.createElement("p");intro.className="town-list-intro";
  intro.textContent="Choose a topic, then a place. Every proposal is available here, with the same sources as the map.";
  list.appendChild(intro);
  topics.forEach(function(t){
    var group=document.createElement("details"), summary=document.createElement("summary");
    group.className="town-list-topic";group.dataset.topicId=t.id;
    summary.innerHTML=(window.TOWN_ICONS[t.icon]||"")+"</svg>";
    var icon=summary.querySelector("svg");if(icon){icon.classList.add("atlas-icon");icon.setAttribute("aria-hidden","true");}
    var name=document.createElement("span"), progress=document.createElement("span");
    name.className="town-list-topic-label";name.textContent=t.name;progress.className="town-list-topic-progress";
    summary.append(name,progress);group.appendChild(summary);
    var rows=document.createElement("div");rows.className="town-list-places";
    t.places.forEach(function(id){
      var p=places.get(id), b=document.createElement("button"), label=document.createElement("span"), title=document.createElement("strong"), hint=document.createElement("small");
      b.type="button";b.className="town-list-place";b.dataset.placeId=id;
      b.innerHTML=(window.TOWN_ICONS[p.icon]||"")+"</svg>";
      var svg=b.querySelector("svg");if(svg){svg.classList.add("atlas-icon");svg.setAttribute("aria-hidden","true");}
      title.textContent=p.name;hint.textContent=(cards.places[id]||[])[0] ? cards.places[id][0].headline : "See this place’s proposals.";
      label.append(title,hint);b.appendChild(label);b.addEventListener("click",function(){openPlace(id);});
      rows.appendChild(b);buttons.set(id,b);
    });
    group.appendChild(rows);list.appendChild(group);groups.set(t.id,group);
    summary.addEventListener("click",function(){if(!group.open){topic=t.id;try{localStorage.setItem("town-last-topic-v1",topic);}catch(e){}saveURL();}});
  });
  document.getElementById("town-view-map").addEventListener("click",function(){
    setView("map");
  });
  document.getElementById("town-view-list").addEventListener("click",function(){setView("list");});
  document.getElementById("town-fit").addEventListener("click",function(){if(api)return;topic=null;groups.forEach(function(g){g.open=false;});saveURL();});
  document.addEventListener("town:topic",function(event){
    topic=event.detail.id;
    if(topic&&groups.has(topic))groups.get(topic).open=true;
    else groups.forEach(function(g){g.open=false;});
    saveURL();
  });
  document.addEventListener("town:visits",refresh);
  document.addEventListener("town:place",function(event){
    var placeTopic=membership.get(event.detail.id).id;
    topic=event.detail.overview?(api?.getState().topic||null):placeTopic;
    if(!restoring){
      var url=stateURL(event.detail.id,event.detail.card,placeTopic);
      try{
        if(opening){
          history.replaceState({...history.state,townBackground:background},"",location.href);
          history.pushState({...history.state,townReader:background,townBackground:null},"",url.href);
        }else{
          history.replaceState(history.state,"",url.href);
        }
      }catch(e){ }
    }
    opening=false;refresh();
  });
  document.addEventListener("town:cards-close",function(event){
    if(historyClosing){
      historyClosing=false;
      if(!event.detail.completed)restoreBackground(background,true);
      restoring=false;
      dismissPending=false;
      if(event.detail.completed)saveURL();
    }else if(history.state?.townReader){
      dismissPending=true;completedClose=!!event.detail.completed;
      history.back();
    }else {
      saveURL();
      if(!event.detail.completed&&view==="list"&&originalFocus&&originalFocus.isConnected){originalFocus.focus({preventScroll:true});window.scrollTo(0,originalScroll);}
    }
    if(!api&&visited().size===data.places.length)document.getElementById("town-complete").hidden=false;
  });
  document.getElementById("town-reset").addEventListener("click",function(){
    if(api)return;fallbackVisits.clear();try{localStorage.removeItem(key);}catch(e){}refresh();document.getElementById("town-complete").hidden=true;
  });
  function restore(event){
    restoring=true;
    var params=new URLSearchParams(location.search), address=params.get("place");
    var place=places.get(window.TOWN_RETIRED_PLACES?.[address]||address);
    if(place&&params.has("card")&&!cards.places[place.id]?.some(c=>c.id===params.get("card"))){
      const home=Object.keys(cards.places).find(id=>cards.places[id].some(c=>c.id===params.get("card")));
      if(home)place=places.get(home);
    }
    var entry=history.state, saved=entry?.townReader;
    if(place&&saved){
      background=event&&!dialog.open?snapshot():saved;
      var surface=background.view===saved.view&&background.mapTopic===saved.mapTopic?background:saved;
      restoreBackground(surface,false);
      openPlace(place.id,{card:params.get("card"),overview:saved.view==="map"&&!saved.mapTopic});
    }else if(!place&&(dialog.open||dismissPending||(event&&entry?.townBackground))){
      background=background||entry?.townBackground;
      if(dialog.open){
        historyClosing=true;
        dialog.close();
        return;
      }
      if(!completedClose)restoreBackground(background,true);
      var finished=completedClose;
      dismissPending=false;completedClose=false;restoring=false;
      if(finished)saveURL();
      return;
    }else{
      topic=place?membership.get(place.id).id:groups.has(params.get("topic"))?params.get("topic"):null;
      setView(params.get("view"),{initial:true,initialCamera:true});
      if(api&&view==="list"&&topic)api.chooseTopic(topic,{focus:false});
      if(topic)groups.get(topic).open=true;
      if(place)openPlace(place.id,{card:params.get("card")});
    }
    restoring=false;
    if(!saved)saveURL(place&&place.id,place&&params.get("card"));
  }
  document.addEventListener("town:map-unavailable",function(event){
    api=null;fallbackVisits=new Set(event.detail.visited);topic=event.detail.topic;
    setView("list");refresh();
  });
  window.addEventListener("popstate",restore);
  refresh();restore();
})();
