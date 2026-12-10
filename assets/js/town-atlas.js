(() => {
  "use strict";
  const data = window.TOWN_MAP_DATA, topics = window.TOWN_MAP_TOPICS, scene = window.TOWN_SCENERY;
  const host = document.getElementById("town-map"), status = document.getElementById("town-status");
  if (!data || !scene || !Array.isArray(topics) || !topics.length || !host) {
    if (status) status.textContent = "The map could not load. You can still explore the places in List view.";
    return;
  }
  const places = new Map(data.places.map(p => [p.id, p]));
  const membership = new Map(topics.flatMap(t => t.places.map(id => [id, t])));
  const $ = id => document.getElementById(id);
  const ns = "http://www.w3.org/2000/svg";
  const key = "town-layout-visited-v1";
  const colors = {house:"#e2d2bd",room:"#e2d2bd",housing:"#e2d2bd",apartments:"#ded5c8",mobilehomes:"#ded5c8",hospital:"#e0e6e7",clinic:"#e0e6e7",pharmacy:"#e0e6e7",factory:"#d4dadd",warehouse:"#d4dadd",refinery:"#d4dadd",datacenter:"#d4dadd",laboratory:"#d4dadd",power:"#d4dadd",airport:"#d9dddf",tower:"#d9dddf",hangar:"#d9dddf",military:"#d9dddf",prison:"#d9dddf",forest:"#c7dcb5",crossing:"#c7dcb5",solar:"#d2dfbd",fairgrounds:"#d2dfbd",farm:"#dfd0af",oil:"#dfd0af",water:"#bedce8",harbor:"#d6bf9f",island:"#e8dfbf",stadium:"#d9dddf",street:"#dedfdb",plaza:"#dedfdb",taxi:"#dedfdb",border:"#dedfdb"};
  const material=id=>colors[places.get(id).kind]||"#e4e1da";
  const seen = new Set();
  try { const saved=JSON.parse(localStorage.getItem(key) || "[]"); if(Array.isArray(saved)) saved.forEach(id => { const current=window.TOWN_RETIRED_PLACES?.[id] || id; if (places.has(current)) seen.add(current); }); } catch (_) {}
  let active = null, selected = null, origin = null, mapFailed = false;
  const completion = $("town-complete"), confetti = $("town-confetti"), reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let completionTimer, confettiTimer;
  const visited = seen;
  const center = p => [(p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2];
  const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const svg = (tag, attrs = {}) => { const e = document.createElementNS(ns, tag); Object.entries(attrs).forEach(([k,v]) => e.setAttribute(k,v)); return e; };
  function icon(key) {
    const t = document.createElement("template");
    t.innerHTML = (window.TOWN_ICONS[key] || "") + "</svg>";
    const e = t.content.querySelector("svg");
    if (e) e.setAttribute("aria-hidden","true");
    return e || node("span");
  }
  const coordinates = points => points.map(p => p.join(",")).join(" ");
  const boxPoints = r => [[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]];
  let highlighted=null;
  const highlightClasses=["destination-highlight","preview-match"];
  function clearHighlight(){
    if(!highlighted)return;
    highlighted.elements.forEach(e=>e.classList.remove(...highlightClasses));
    highlighted.overview?.removeAttribute("data-destination-hover");
    highlighted=null;
  }
  function highlightTarget(el){
    const control=el?.closest?.("[data-label-place-id],.atlas-topic-button,[data-owner]");
    if(!control||!host.contains(control))return null;
    if(control.matches(".atlas-topic-button"))return {scope:control.closest(".atlas-overview-layout"),topic:control.dataset.topicId};
    const id=control.dataset.placeId||control.dataset.labelPlaceId||control.dataset.owner;
    if(!places.has(id))return null;
    const scope=control.closest(".atlas-overview-layout");
    if(!scope)return null;
    return {scope,id};
  }
  function sameHighlight(a,b){return !!a&&!!b&&a.scope===b.scope&&a.id===b.id&&a.topic===b.topic;}
  function setHighlight(target,source){
    if($("town-card-panel").open)target=null;
    if(sameHighlight(target,highlighted)&&highlighted.source===source)return;
    clearHighlight();
    if(!target)return;
    const {scope,id,topic}=target,elements=[];
    const overview=id&&scope.matches(".atlas-overview-layout")?scope.querySelector(".interactive-overview"):null;
    function mark(el,cls){if(el){el.classList.add(cls);elements.push(el);}}
    if(topic){
      const ids=new Set(topics.find(t=>t.id===topic).places);
      scope.querySelectorAll(".interactive-overview polygon[data-place-id]").forEach(e=>{
        if(ids.has(e.dataset.placeId))mark(e,"preview-match");
      });
    }else if(overview){
      overview.toggleAttribute("data-destination-hover",source==="pointer");
      overview.querySelectorAll('[data-owner="'+id+'"]').forEach(e=>mark(e,"destination-highlight"));
      mark(scope.querySelector('.atlas-topic-button[data-topic-id="'+membership.get(id).id+'"]'),"destination-highlight");
    }else{
      scope.querySelectorAll('[data-place-id="'+id+'"]').forEach(e=>mark(e,"destination-highlight"));
    }
    highlighted={...target,source,elements,overview};
  }
  host.addEventListener("pointerover",e=>{
    if(e.pointerType==="touch"||e.target.closest(".interactive-overview.is-dragging"))return;
    setHighlight(highlightTarget(e.target),"pointer");
  });
  host.addEventListener("pointerout",e=>{
    if(e.pointerType==="touch")return;
    const previous=highlightTarget(e.target),next=highlightTarget(e.relatedTarget);
    if(sameHighlight(previous,next))return;
    if(sameHighlight(previous,highlighted))setHighlight(next,"pointer");
  });
  host.addEventListener("focusin",e=>setHighlight(highlightTarget(e.target),"focus"));
  host.addEventListener("focusout",e=>{
    if(highlighted?.source==="focus"&&sameHighlight(highlightTarget(e.target),highlighted))clearHighlight();
  });

  function drawing(ids, view, overview = false, fullDetail = false) {
    const simple = overview && !fullDetail;
    const activeIds = new Set(ids), root = svg("svg",{viewBox:view.join(" "),class:"map-drawing", "aria-hidden":"true"});
    let details = false, owner = null, isTerrain = true, terrainCount = 0;
    const append = (tag,attrs) => { const e = svg(tag,attrs); root.appendChild(e); return e; };
    function polygon(points,id,opts = {}) {
      let fill = opts.fill === false ? "none" : "#fff";
      const terrain = isTerrain && fill !== "none";
      if (terrain) {
        const color = opts.visitedColor || opts.completedColor;
        if (terrainCount === 0) fill = "#dcebef";
        else if (terrainCount === 1) fill = "#f4f3e9";
        else if (color && (/^#d[2-f][e-f]/i.test(color) || ["#bedce8","#d2e5ed"].includes(color))) fill = color;
        else if (color) fill = "#e6e8d8";
        else fill = "#f0eee4";
        terrainCount++;
      } else if (owner && seen.has(owner) && fill !== "none") fill = material(owner);
      const e = append("polygon",{points:coordinates(points),fill,stroke:opts.stroke === false ? "none" : (owner && activeIds.has(owner) ? "#38665f" : "#84978a"),
        "stroke-width":details ? 1.7 : 2.7,"stroke-linejoin":"round"});
      if(terrain){e.classList.add("atlas-terrain");if(opts.visitedColor||opts.completedColor)e.dataset.tone=opts.visitedColor||opts.completedColor;}
      if(owner){e.dataset.owner=owner;if(fill!=="none")e.dataset.colorable="true";if(!activeIds.has(owner)&&!seen.has(owner))e.classList.add("inactive");}
      if (owner && activeIds.has(owner)) e.classList.add("active-detail");
      return e;
    }
    function stroke(points, units, opts = {}) {
      if (simple && details) return;
      const e = append("polyline",{points:coordinates(points),fill:"none",stroke:opts.color || (owner && activeIds.has(owner) ? "#426e63" : "#98a99e"),
        "stroke-width":Math.max(1.5,units),"stroke-linecap":"round","stroke-linejoin":"round"});
      if(isTerrain)e.classList.add("atlas-scenery-line");
      if (opts.dashArray) e.setAttribute("stroke-dasharray",opts.dashArray);
      if(owner){e.dataset.owner=owner;if(!activeIds.has(owner)&&!seen.has(owner))e.classList.add("inactive");}
      return e;
    }
    const api = {
      poly:polygon,box:(r,id,o) => polygon(boxPoints(r),id,o),stroke,
      decorative(fn) { if (simple) return; const old = details; details = true; fn(); details = old; },
      disk(p,r,id,o) { return polygon(Array.from({length:24},(_,i)=>[p[0]+r*Math.cos(i*Math.PI/12),p[1]+r*Math.sin(i*Math.PI/12)]),id,o); },
      road(points,units) { stroke(points,units,{color:"#b9c3b7"}); stroke(points,Math.max(1,units-6),{color:"#fffdf5"}); },
      rail(points) { stroke(points,9,{color:"#8b9b90"}); stroke(points,3,{color:"#eff2e9"}); },
      text(p,text) { if (!overview) return; const e=append("text",{x:p[0],y:p[1],"font-size":58,"font-weight":650,"text-anchor":"middle",fill:"#59736d",class:"atlas-geography-label"}); e.textContent=text; }
    };
    scene.draw(api,data); isTerrain = false;
    data.places.forEach(p => {
      owner = p.id;
      const shape=polygon(boxPoints(p.rect),p.id);
      shape.dataset.placeId=p.id;
      if(activeIds.has(p.id))shape.classList.add("physical");
      if(seen.has(p.id))shape.style.fill=material(p.id);
      if(!simple)scene.detail(api,p);
    });
    owner = null;
    return root;
  }
  function bounds(items,padding = 100) {
    return [Math.min(...items.map(p=>p.rect[0]))-padding,Math.min(...items.map(p=>p.rect[1]))-padding,
      Math.max(...items.map(p=>p.rect[2]))+padding,Math.max(...items.map(p=>p.rect[3]))+padding];
  }
  function frame(items,width) {
    const r=bounds(items,90), w=r[2]-r[0],h=r[3]-r[1];
    const height=Math.max(225,Math.min(390,Math.round(width*h/w)));
    const scale=Math.min(width/w,height/h),vw=width/scale,vh=height/scale;
    return {view:[(r[0]+r[2]-vw)/2,(r[1]+r[3]-vh)/2,vw,vh],height,scale};
  }
  function sheetWidth(gridWidth) {
    const columns=innerWidth>760?2:1;
    return Math.max(1,Math.floor((gridWidth-(columns-1)*16)/columns)-2);
  }
  function topicRegions(topic) {
    const regions=new Map();
    topic.places.forEach(id=>{
      const p=places.get(id);
      if(!regions.has(p.region))regions.set(p.region,[]);
      regions.get(p.region).push(p);
    });
    return [...regions.values()].sort((a,b)=>Math.min(...a.map(p=>center(p)[1]))-Math.min(...b.map(p=>center(p)[1])));
  }
  function topicScaleLimit(width) {
    return Math.max(...topics.flatMap(t=>topicRegions(t).map(r=>frame(r,width).scale)));
  }
  function mapOverview() {
    const v=[data.bounds[0],data.bounds[1],data.bounds[2]-data.bounds[0],data.bounds[3]-data.bounds[1]];
    const map=drawing([],v,true,true);map.classList.add("overview-map");
    return map;
  }
  const phoneDefaultZoom=2.5,maximumZoomPercent=1000;
  let overviewCamera=null,overviewResize=null,topicScrollResize=null,overviewNavigationState=null;
  function topicVisitState(control,id){
    const place=places.get(id),yes=seen.has(id);
    control.classList.toggle("is-visited",yes);
    control.setAttribute("aria-label",place.name+": "+place.tagline+". "+(yes?"Visited. ":"Not yet visited. ")+"Open proposals.");
  }
  function visitMarker(x){
    const badge=svg("g",{class:"topic-visit-marker",transform:`translate(${x} 0)`,"aria-hidden":"true","pointer-events":"none"});
    badge.append(svg("circle",{r:6.5}),svg("path",{d:"M-3 0l2 2 4-5",fill:"none","stroke-linecap":"round","stroke-linejoin":"round","stroke-width":1.6}));
    return badge;
  }
  function topicOverlay(map, key) {
    let layer=null, entries=[], topic=null, lastWidth=0, showOverflow=false, queued=false;
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
    function setFootprintTarget(shape,enabled){
      if(enabled===shape.hasAttribute("tabindex"))return;
      if(enabled){
        shape.setAttribute("tabindex","0");shape.setAttribute("role","button");
        topicVisitState(shape,shape.dataset.placeId);
      }else{
        for(const attr of ["tabindex","role","aria-label"])shape.removeAttribute(attr);
      }
    }
    function layout(){
      queued=false;
      if(!topic||!map.isConnected)return;
      const scale=map.getScreenCTM()?.a;
      if(!scale||!Number.isFinite(scale))return;
      const v=map.viewBox.baseVal, width=v.width*scale,height=v.height*scale;
      if(Math.abs(width-lastWidth)>1||showOverflow!==(innerWidth<=760)){build();lastWidth=width;}
      const reserved=[];
      const mapRect=map.getBoundingClientRect(),zoomRect=map.parentElement.querySelector(".town-zoom-overlay").getBoundingClientRect();
      if(zoomRect.top<mapRect.bottom&&zoomRect.bottom>mapRect.top){
        reserved.push({x:zoomRect.left-mapRect.left-4,y:zoomRect.top-mapRect.top-4,w:zoomRect.width+8,h:zoomRect.height+8});
      }
      const inside=a=>a.x>=0&&a.x<=width&&a.y>=0&&a.y<=height;
      const anchors=entries.map(e=>{
        const [x1,y1,x2,y2]=places.get(e.id).rect;
        return {x:(e.point[0]-v.x)*scale,y:(e.point[1]-v.y)*scale,
          footprint:{x:(x1-v.x)*scale-3,y:(y1-v.y)*scale-3,w:(x2-x1)*scale+6,h:(y2-y1)*scale+6}};
      });
      const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
      function crosses(a,b,c,d){
        return turn(a,b,c)*turn(a,b,d)<-0.01&&turn(c,d,a)*turn(c,d,b)<-0.01;
      }
      function hitsBox(a,b,r){
        let lo=0,hi=1;
        for(const [origin,delta,min,max] of [[a.x,b.x-a.x,r.x,r.x+r.w],[a.y,b.y-a.y,r.y,r.y+r.h]]){
          if(Math.abs(delta)<1e-7){if(origin<min||origin>max)return false;continue;}
          const u=(min-origin)/delta,z=(max-origin)/delta;
          lo=Math.max(lo,Math.min(u,z));hi=Math.min(hi,Math.max(u,z));
          if(lo>hi)return false;
        }
        return true;
      }
      const options=entries.map((e,i)=>{
        const a=anchors[i],xmin=7+e.w/2,xmax=width-xmin,ymin=7+e.h/2,ymax=height-ymin;
        const choices=[],seenPositions=new Set();
        if(!inside(a)||xmin>xmax||ymin>ymax)return {e,a,choices};
        function candidate(x,y,side){
          x=clamp(x,xmin,xmax);y=clamp(y,ymin,ymax);
          const key=Math.round(x)+","+Math.round(y);
          if(seenPositions.has(key))return;seenPositions.add(key);
          const box={x:x-e.w/2-3,y:y-e.h/2-3,w:e.w+6,h:e.h+6};
          if(reserved.some(r=>overlaps(r,box))||anchors.some(p=>inside(p)&&overlaps(p.footprint,box)))return;
          const end={x:clamp(a.x,x-e.w/2,x+e.w/2),y:clamp(a.y,y-e.h/2,y+e.h/2)};
          const distance=Math.hypot(end.x-a.x,end.y-a.y);
          const depth=Math.min(x-e.w/2,y-e.h/2,width-x-e.w/2,height-y-e.h/2);
          const obscured=anchors.filter(p=>p!==a&&inside(p)&&hitsBox(a,end,p.footprint)).length;
          if(reserved.some(r=>hitsBox(a,end,r)))return;
          choices.push({x,y,box,end,side,cost:distance+2.35*depth+obscured*90});
        }
        const step=width<480?9:Math.max(12,width/48);
        for(const inset of [0,26,55]){
          const l=xmin+inset,r=xmax-inset,t=ymin+inset,b=ymax-inset;
          if(l<=r)for(let y=ymin;y<=ymax;y+=step){candidate(l,y,"left");candidate(r,y,"right");}
          if(t<=b)for(let x=xmin;x<=xmax;x+=step){candidate(x,t,"top");candidate(x,b,"bottom");}
          if(l<=r){candidate(l,a.y,"left");candidate(r,a.y,"right");}
          if(t<=b){candidate(a.x,t,"top");candidate(a.x,b,"bottom");}
        }
        candidate(a.x,a.y-e.h/2-12,"near");candidate(a.x,a.y+e.h/2+12,"near");
        candidate(a.x-e.w/2-12,a.y,"near");candidate(a.x+e.w/2+12,a.y,"near");
        choices.sort((u,z)=>u.cost-z.cost);
        const bounded=["left","right","top","bottom","near"].flatMap(side=>choices.filter(c=>c.side===side).slice(0,width>=900?44:22));
        return {e,a,choices:bounded.sort((u,z)=>u.cost-z.cost)};
      }).sort((a,b)=>a.choices.length-b.choices.length||b.e.w*b.e.h-a.e.w*a.e.h);
      function compatible(item,c,state){
        return state.every(({a,c:old})=>!overlaps(old.box,c.box)&&
          !crosses(item.a,c.end,a,old.end)&&!hitsBox(item.a,c.end,old.box)&&!hitsBox(a,old.end,c.box));
      }
      let beam=[{items:[],cost:0}];
      for(const item of options){
        const next=[];
        for(const state of beam){
          next.push(state);
          for(const c of item.choices)if(compatible(item,c,state.items)){
            next.push({items:[...state.items,{...item,c}],cost:state.cost+c.cost});
          }
        }
        next.sort((u,z)=>z.items.length-u.items.length||u.cost-z.cost);
        beam=next.slice(0,width>=900?88:44);
      }
      const selected=new Map(beam[0].items.map(item=>[item.e,item.c]));
      let missing=0;
      for(const [i,e] of entries.entries()){
        const best=selected.get(e);
        e.g.style.display=best?"":"none";e.line.style.display=best?"":"none";
        if(e.fallback)e.fallback.hidden=!!best;
        setFootprintTarget(e.shape,!showOverflow&&!best&&inside(anchors[i]));
        if(!best){missing++;continue;}
        const x=v.x+best.x/scale,y=v.y+best.y/scale;
        e.g.setAttribute("transform",`translate(${x} ${y}) scale(${1/scale})`);
        for(const [k,val] of Object.entries({x1:e.point[0],y1:e.point[1],x2:v.x+best.end.x/scale,y2:v.y+best.end.y/scale}))e.line.setAttribute(k,val);
      }
      key.hidden=!showOverflow||!missing;
    }
    function build(){
      layer?.remove();key.replaceChildren();entries=[];
      layer=svg("g",{class:"topic-callouts"});map.append(layer);
      const leaders=svg("g",{class:"topic-callout-leaders","aria-hidden":"true"});layer.append(leaders);
      showOverflow=innerWidth<=760;
      if(showOverflow)key.append(node("p","topic-overflow-heading","More places in this topic — select one below or adjust the map."));
      const width=map.getBoundingClientRect().width,max=width<480?Math.min(126,width*.44):Math.min(160,width*.30);
      const measure=svg("text",{class:"topic-callout-text",visibility:"hidden"});layer.append(measure);
      function wrap(str){
        const lines=[];let line="";
        for(const word of str.split(/\s+/)){
          const trial=line?line+" "+word:word;measure.textContent=trial;
          if(line&&measure.getComputedTextLength()>max){lines.push(line);line=word;}else line=trial;
        }
        if(line)lines.push(line);return lines;
      }
      for(const id of topic.places){
        const p=places.get(id), point=center(p),line=svg("line",{class:"topic-callout-leader","data-leader-for":id,"vector-effect":"non-scaling-stroke"});leaders.append(line);
        const g=svg("g",{class:"topic-callout","data-label-place-id":id,tabindex:"0",role:"button"});
        topicVisitState(g,id);
        const rect=svg("rect",{class:"topic-callout-box",rx:4});g.append(rect);layer.append(g);
        const lines=[...wrap(p.name+":"),...wrap(p.tagline)];
        let w=0;const text=lines.map((str,i)=>{
          const t=svg("text",{class:"topic-callout-text","text-anchor":"middle","dominant-baseline":"middle",x:8,y:0});t.textContent=str;g.append(t);w=Math.max(w,t.getComputedTextLength());return t;
        });
        w=Math.ceil(w+28);const h=lines.length*14+8;
        for(const [k,v] of Object.entries({x:-w/2,y:-h/2,width:w,height:h}))rect.setAttribute(k,v);
        text.forEach((t,i)=>t.setAttribute("y",-h/2+11+i*14));
        g.append(visitMarker(-w/2+12));
        g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();visit(id,{overview:true});}});
        const fallback=showOverflow?node("button","topic-overflow-place",p.name+": "+p.tagline):null;
        if(fallback){
          fallback.type="button";fallback.dataset.placeId=id;topicVisitState(fallback,id);
          fallback.addEventListener("click",()=>visit(id,{overview:true}));key.append(fallback);
        }
        const shape=map.querySelector('polygon[data-place-id="'+id+'"]');
        entries.push({id,g,line,w,h,point,fallback,shape});
      }
      measure.remove();
    }
    function select(next){
      for(const e of entries)setFootprintTarget(e.shape,false);
      topic=next;layer?.remove();layer=null;entries=[];key.replaceChildren();key.hidden=true;
      map.classList.toggle("topic-selected",!!topic);
      const ids=new Set(topic?.places||[]);
      map.querySelectorAll("[data-owner]").forEach(e=>e.classList.toggle("topic-highlight",ids.has(e.dataset.owner)));
      map.setAttribute("role",topic?"group":"img");
      if(topic){lastWidth=map.getBoundingClientRect().width;build();layout();}
    }
    function refresh(){if(!queued){queued=true;requestAnimationFrame(layout);}}
    return {select,refresh};
  }
  function zoomOverviewLabels(map) {
    const layer=svg("g",{class:"mobile-overview-labels","aria-hidden":"true"});
    const leaders=svg("g",{class:"mobile-overview-leaders"});
    layer.append(leaders);map.append(layer);
    layer.style.display="none";
    let entries=[],queued=false,enabled=false,taglines=false,measuredWidth=0;
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
    const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
    const crosses=(a,b,c,d)=>turn(a,b,c)*turn(a,b,d)<-.01&&turn(c,d,a)*turn(c,d,b)<-.01;
    function hitsBox(a,b,r){
      let lo=0,hi=1;
      for(const [origin,delta,min,max] of [[a.x,b.x-a.x,r.x,r.x+r.w],[a.y,b.y-a.y,r.y,r.y+r.h]]){
        if(Math.abs(delta)<1e-7){if(origin<min||origin>max)return false;continue;}
        const u=(min-origin)/delta,z=(max-origin)/delta;
        lo=Math.max(lo,Math.min(u,z));hi=Math.min(hi,Math.max(u,z));
        if(lo>hi)return false;
      }
      return true;
    }
    function build(width){
      layer.replaceChildren(leaders);leaders.replaceChildren();entries=[];
      const measure=svg("text",{class:"topic-callout-text",visibility:"hidden"});layer.append(measure);
      const font=parseFloat(getComputedStyle(measure).fontSize),lineHeight=Math.ceil(font*7/6);
      const phone=innerWidth<=760,badgeWidth=phone?16:0;
      const max=Math.min(phone?160:220,width*(phone?.44:.34))-badgeWidth;
      function wrap(str){
        const lines=[];let line="";
        for(const word of str.split(/\s+/)){
          const trial=line?line+" "+word:word;measure.textContent=trial;
          if(line&&measure.getComputedTextLength()>max){lines.push(line);line=word;}else line=trial;
        }
        if(line)lines.push(line);return lines;
      }
      function variant(g,lines){
        const group=svg("g"),rect=svg("rect",{class:"topic-callout-box",rx:4});group.append(rect);g.append(group);
        let halfWidth=0,halfHeight=lines.length*lineHeight/2;
        lines.forEach((str,i)=>{
          const t=svg("text",{class:"topic-callout-text","text-anchor":"middle","dominant-baseline":"middle",x:0,y:(i-(lines.length-1)/2)*lineHeight});
          t.textContent=str;group.append(t);
          const b=t.getBBox();
          halfWidth=Math.max(halfWidth,t.getComputedTextLength()/2,Math.abs(b.x),Math.abs(b.x+b.width));
          halfHeight=Math.max(halfHeight,Math.abs(b.y),Math.abs(b.y+b.height));
        });
        const w=Math.ceil(2*halfWidth+12+badgeWidth),h=Math.ceil(2*halfHeight+8);
        for(const [k,v] of Object.entries({x:-w/2,y:-h/2,width:w,height:h}))rect.setAttribute(k,v);
        if(phone){
          group.querySelectorAll("text").forEach(t=>t.setAttribute("x",badgeWidth/2));
          group.append(visitMarker(-w/2+12));
        }
        return {group,w,h};
      }
      for(const p of places.values()){
        const line=svg("line",{class:"topic-callout-leader","data-leader-for":p.id,"vector-effect":"non-scaling-stroke"});leaders.append(line);
        const g=svg("g",{class:"mobile-map-callout","data-label-place-id":p.id});layer.append(g);
        if(phone)topicVisitState(g,p.id);
        entries.push({p,g,line,name:variant(g,wrap(p.name)),full:variant(g,[...wrap(p.name+":"),...wrap(p.tagline)])});
      }
      measure.remove();measuredWidth=width;
    }
    function layout(){
      queued=false;
      if(!map.isConnected||!enabled||active){layer.style.display="none";return;}
      const scale=map.getScreenCTM()?.a;
      if(!scale||!Number.isFinite(scale))return;
      const v=map.viewBox.baseVal,width=v.width*scale,height=v.height*scale;
      layer.style.display="";
      if(!entries.length||Math.abs(width-measuredWidth)>1)build(width);
      const anchors=entries.map(e=>{
        const [x1,y1,x2,y2]=e.p.rect,[x,y]=center(e.p);
        return {e,x:(x-v.x)*scale,y:(y-v.y)*scale,footprint:{x:(x1-v.x)*scale-3,y:(y1-v.y)*scale-3,w:(x2-x1)*scale+6,h:(y2-y1)*scale+6}};
      });
      const viewport={x:0,y:0,w:width,h:height};
      const footprints=anchors.filter(a=>overlaps(a.footprint,viewport));
      const visible=footprints.filter(a=>a.x>=0&&a.x<=width&&a.y>=0&&a.y<=height);
      const desktop=innerWidth>760,limit=desktop?6:5,margin=desktop?18:12;
      visible.sort((a,b)=>Math.hypot((a.x-width/2)/width,(a.y-height/2)/height)-
        Math.hypot((b.x-width/2)/width,(b.y-height/2)/height));
      const selectedAnchors=visible.slice(0,limit);
      const contains=(r,p)=>p.x>r.x&&p.x<r.x+r.w&&p.y>r.y&&p.y<r.y+r.h;
      const overlapArea=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*
        Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
      function candidates(a,variant){
        const {w,h}=variant,xmin=margin+w/2,xmax=width-xmin,ymin=margin+h/2,ymax=height-ymin;
        if(xmin>xmax||ymin>ymax)return [];
        const choices=[],seen=new Set();
        function add(x,y,side){
          x=clamp(x,xmin,xmax);y=clamp(y,ymin,ymax);
          const key=Math.round(x)+","+Math.round(y);
          if(seen.has(key))return;seen.add(key);
          const box={x:x-w/2-3,y:y-h/2-3,w:w+6,h:h+6};
          if(contains(box,a)||selectedAnchors.some(p=>contains(box,p)))return;
          const end={x:clamp(a.x,x-w/2,x+w/2),y:clamp(a.y,y-h/2,y+h/2)};
          const distance=Math.hypot(end.x-a.x,end.y-a.y);
          const depth=Math.min(x-w/2,y-h/2,width-x-w/2,height-y-h/2);
          const covered=footprints.reduce((n,p)=>n+overlapArea(p.footprint,box),0)/(box.w*box.h);
          const obscured=footprints.filter(p=>p!==a&&hitsBox(a,end,p.footprint)&&!hitsBox(a,a,p.footprint)).length;
          const centers=visible.filter(p=>contains(box,p)).length;
          choices.push({x,y,box,end,side,variant,cost:.4*distance+3*depth+180*covered+12*obscured+100*centers+
            (taglines&&variant===a.e.name?150:0)});
        }
        const step=Math.max(8,Math.min(width,height)/35);
        for(const inset of [0,14,28]){
          const l=xmin+inset,r=xmax-inset,t=ymin+inset,b=ymax-inset;
          if(l<=r){
            for(let y=ymin;y<=ymax;y+=step){add(l,y,"left");add(r,y,"right");}
            add(l,a.y,"left");add(r,a.y,"right");add(l,ymax,"left");add(r,ymax,"right");
          }
          if(t<=b){
            for(let x=xmin;x<=xmax;x+=step){add(x,t,"top");add(x,b,"bottom");}
            add(a.x,t,"top");add(a.x,b,"bottom");add(xmax,t,"top");add(xmax,b,"bottom");
          }
        }
        choices.sort((a,b)=>a.cost-b.cost);
        return ["left","right","top","bottom"].flatMap(side=>choices.filter(c=>c.side===side).slice(0,8));
      }
      const options=visible.slice(0,limit+3).map((a,rank)=>({a,rank,
        choices:(desktop?[a.e.full]:taglines?[a.e.full,a.e.name]:[a.e.name]).flatMap(variant=>candidates(a,variant))}));
      const compatible=(a,c,items)=>items.every(({a:p,c:q})=>
        !overlaps(c.box,q.box)&&!contains(c.box,p)&&!contains(q.box,a)&&
        !crosses(a,c.end,p,q.end)&&!hitsBox(a,c.end,q.box)&&!hitsBox(p,q.end,c.box));
      let beam=[{items:[],cost:0}];
      for(const {a,rank,choices} of options){
        const next=[];
        for(const state of beam){
          next.push(state);
          if(state.items.length===limit)continue;
          for(const c of choices)if(compatible(a,c,state.items)){
            next.push({items:[...state.items,{a,c}],cost:state.cost+rank*10000+c.cost});
          }
        }
        next.sort((a,b)=>b.items.length-a.items.length||a.cost-b.cost);
        beam=next.slice(0,44);
      }
      const chosen=new Map(beam[0].items.map(({a,c})=>[a.e,c]));
      for(const e of entries){
        const best=chosen.get(e);
        e.g.style.display=best?"":"none";e.line.style.display=best?"":"none";
        if(!best)continue;
        e.name.group.style.display=best.variant===e.name?"":"none";
        e.full.group.style.display=best.variant===e.full?"":"none";
        e.g.dataset.detail=best.variant===e.full?"tagline":"name";
        e.g.setAttribute("transform",`translate(${v.x+best.x/scale} ${v.y+best.y/scale}) scale(${1/scale})`);
        const [x,y]=center(e.p);
        for(const [k,val] of Object.entries({x1:x,y1:y,x2:v.x+best.end.x/scale,y2:v.y+best.end.y/scale}))e.line.setAttribute(k,val);
      }
      const mr=map.getBoundingClientRect();
      for(const e of entries){
        if(!chosen.has(e))continue;
        const r=e.g.getBoundingClientRect();
        if(!r.width||!r.height||r.left<mr.left+margin-2||r.right>mr.right-margin+2||
          r.top<mr.top+margin-2||r.bottom>mr.bottom-margin+2){
          e.g.style.display="none";e.line.style.display="none";
        }
      }
    }
    return {refresh(z,max){
      enabled=innerWidth>760||(z>1.000001&&z>=Math.min(1.5,max)-.000001);
      taglines=innerWidth>760||z>=Math.min(2.25,max)-.000001;
      layer.style.display="none";
      if(!queued){queued=true;requestAnimationFrame(layout);}
    }};
  }
  function overviewNavigation(map) {
    const whole=map.getAttribute("viewBox").split(" ").map(Number);
    const [left,top,width,height]=whole;
    map.style.aspectRatio=width+" / "+height;
    map.removeAttribute("aria-hidden");
    map.setAttribute("role","img");
    map.setAttribute("aria-label","Whole-town map");
    map.setAttribute("aria-describedby","town-zoom-hint town-mouse-help town-keyboard-help");
    map.setAttribute("tabindex","0");
    map.classList.add("interactive-overview");
    const controls=node("div","town-zoom-controls");
    const buttons=node("div","town-zoom-buttons");
    buttons.setAttribute("role","group");buttons.setAttribute("aria-label","Map zoom");
    function button(text,label,action) {
      const b=node("button","town-zoom-button",text);
      b.type="button";b.setAttribute("aria-label",label);b.addEventListener("click",action);
      buttons.append(b);return b;
    }
    const minus=button("−","Zoom out",()=>{zoom(1/1.5);announceZoom();});
    const plus=button("+","Zoom in",()=>{zoom(1.5);announceZoom();});
    const reset=button("Fit town","Reset map to fit",()=>{set(1,left+width/2,top+height/2);announceZoom();});
    const level=node("span","town-zoom-level","100%");
    const zoomEntry=node("input","town-zoom-entry");
    zoomEntry.type="text";zoomEntry.inputMode="decimal";zoomEntry.autocomplete="off";zoomEntry.spellcheck=false;
    zoomEntry.setAttribute("aria-label","Map zoom percentage, 100 to 1000");
    zoomEntry.title="Type a zoom percentage and press Enter";zoomEntry.value="100%";
    let zoomEntryDirty=false;
    function syncZoomEntry(){zoomEntry.value=Math.round(z*100)+"%";zoomEntryDirty=false;}
    function announceZoom(note=""){
      if(!status)return;
      const shown=zoomEntry.getClientRects().length?Math.round(z*100):Math.round(z/phoneDefaultZoom*100);
      const limit=z>=max-0.000001?", the maximum":z<=1.000001?", the whole town":"";
      let text=(note?note+" ":"")+"Map zoom "+shown+"%"+limit+".";
      if(status.textContent===text)text+="\u00a0";
      status.textContent=text;
    }
    zoomEntry.addEventListener("focus",()=>zoomEntry.select());
    zoomEntry.addEventListener("pointerdown",e=>{
      if(e.button===0&&document.activeElement!==zoomEntry){
        e.preventDefault();zoomEntry.focus({preventScroll:true});zoomEntry.select();
      }
    });
    zoomEntry.addEventListener("input",()=>{zoomEntryDirty=true;});
    zoomEntry.addEventListener("blur",syncZoomEntry);
    zoomEntry.addEventListener("keydown",e=>{
      if(e.key==="Escape"){e.preventDefault();syncZoomEntry();zoomEntry.select();}
      if(e.key!=="Enter")return;
      e.preventDefault();
      const value=zoomEntry.value.trim().replace(/%$/,"").trim();
      const number=Number(value);
      if(value&&Number.isFinite(number)&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)){
        const target=clamp(number,100,maximumZoomPercent);
        zoomEntryDirty=false;set(target/100,cx,cy);
        announceZoom(target===number?"":number<100?value+"% is below the 100% minimum.":value+"% is above the "+maximumZoomPercent+"% maximum.");
      }else announceZoom((value?"“"+value+"”":"An empty entry")+" is not a zoom percentage; zoom is unchanged.");
      syncZoomEntry();zoomEntry.select();
    });
    const hint=node("p","town-zoom-hint");
    hint.append(node("span","town-hint-mouse","Click a building to explore. Use + or − to zoom, then drag to move."),
      node("span","town-hint-touch","Tap a building to preview. Tap again to open. Pinch to zoom; drag when zoomed in."));
    hint.id="town-zoom-hint";controls.append(hint);buttons.prepend(level,zoomEntry);
    buttons.classList.add("town-zoom-overlay");
    const zoomLabels=zoomOverviewLabels(map);
    const targetPlace=el=>{
      const d=el.closest("[data-label-place-id],[data-owner]")?.dataset;
      return d?.labelPlaceId||d?.owner;
    };
    const hover=svg("g",{class:"overview-hover-name","pointer-events":"none","aria-hidden":"true",visibility:"hidden"});
    const hoverBox=svg("rect",{rx:5,fill:"var(--paper-raised)",stroke:"var(--line-control)","stroke-width":1});
    const hoverText=svg("text",{fill:"var(--ink)","font-family":"var(--sans)","font-size":14,"font-weight":650,"dominant-baseline":"middle"});
    hover.append(hoverBox,hoverText);map.append(hover);
    const previewFootprint=svg("polygon",{class:"tap-preview-footprint","pointer-events":"none","aria-hidden":"true"});
    const preview=svg("g",{class:"mobile-tap-preview",role:"button",tabindex:"-1","aria-hidden":"true"});
    const previewBox=svg("rect",{rx:6,fill:"var(--paper-raised)",stroke:"var(--line-control)","stroke-width":1.5});
    const previewText=svg("text",{class:"mobile-tap-preview-text","dominant-baseline":"middle"});
    preview.append(previewBox,previewText);map.append(previewFootprint,preview);
    let tapPreviewId=null;
    function clearTapPreview(){
      if(!tapPreviewId)return false;
      tapPreviewId=null;map.classList.remove("tap-preview-active");
      delete preview.dataset.labelPlaceId;preview.setAttribute("aria-hidden","true");preview.setAttribute("tabindex","-1");
      map.setAttribute("role",active?"group":"img");
      previewFootprint.removeAttribute("points");
      delete previewFootprint.dataset.previewFor;
      return true;
    }
    function showTapPreview(id){
      const place=places.get(id),scale=map.getScreenCTM().a,v=map.viewBox.baseVal;
      if(!place||!scale)return;
      tapPreviewId=id;preview.dataset.labelPlaceId=id;
      preview.setAttribute("aria-hidden","false");preview.setAttribute("tabindex","0");
      preview.setAttribute("aria-label",place.name+": "+place.tagline+". Open proposals.");
      clearHighlight();
      previewFootprint.setAttribute("points",coordinates(boxPoints(place.rect)));
      previewFootprint.dataset.previewFor=id;
      map.setAttribute("role","group");map.classList.add("tap-preview-active");map.append(previewFootprint,preview);
      const maxTextWidth=Math.max(1,v.width*scale-28),lines=[];let line="",textWidth=0;
      for(const word of (place.name+": "+place.tagline).split(" ")){
        const trial=line?line+" "+word:word;previewText.textContent=trial;
        if(line&&previewText.getComputedTextLength()>maxTextWidth){lines.push(line);line=word;}else line=trial;
      }
      lines.push(line);previewText.replaceChildren();
      const lineHeight=parseFloat(getComputedStyle(previewText).fontSize)*1.3,h=Math.max(44,lines.length*lineHeight+12);
      lines.forEach((str,i)=>{const part=svg("tspan",{x:8,y:(h-lines.length*lineHeight)/2+lineHeight*(i+.5)});part.textContent=str;previewText.append(part);textWidth=Math.max(textWidth,part.getComputedTextLength());});
      const w=textWidth+16,inset=4/scale,[ax,ay]=center(place);
      let x=clamp(ax-w/(2*scale),v.x+inset,v.x+v.width-w/scale-inset),y=ay-(h+10)/scale;
      if(y<v.y+inset)y=ay+10/scale;
      y=clamp(y,v.y+inset,v.y+v.height-h/scale-inset);
      previewBox.setAttribute("width",w);previewBox.setAttribute("height",h);
      preview.setAttribute("transform",`translate(${x} ${y}) scale(${1/scale})`);

    }
    function openTapPreview(){
      const id=tapPreviewId;
      if(!id)return;
      clearTapPreview();map.focus({preventScroll:true});visit(id,{overview:true});
    }
    preview.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();openTapPreview();}});
    let hoverId=null,hoverWidth=0,hoverHeight=0;
    function hideName(){hoverId=null;hover.setAttribute("visibility","hidden");}
    function clearBuildingHighlight(){
      if(highlighted?.scope===map.closest(".atlas-overview-layout")&&highlighted.id)clearHighlight();
    }
    function showName(e){
      const id=targetPlace(e.target);
      const hideTopicHover=map.classList.contains("topic-selected")&&!map.querySelector('polygon[data-place-id="'+id+'"][tabindex]');
      if(e.pointerType==="touch"||tapPreviewId||!places.has(id)||$("town-card-panel").open||
        hideTopicHover||e.target.closest(".mobile-map-callout[data-detail=tagline]")){hideName();return;}
      const scale=map.getScreenCTM().a,v=map.viewBox.baseVal,p=world({x:e.clientX,y:e.clientY});
      if(hoverId!==id){
        const maxTextWidth=Math.max(1,v.width*scale-24),lines=[];let line="",textWidth=0;
        const place=places.get(id);
        for(const word of (place.name+": "+place.tagline).split(" ")){
          const candidate=line?line+" "+word:word;hoverText.textContent=candidate;
          if(line&&hoverText.getComputedTextLength()>maxTextWidth){lines.push(line);line=word;}else line=candidate;
        }
        lines.push(line);hoverText.replaceChildren();
        lines.forEach((s,i)=>{const part=svg("tspan",{x:8,y:15+i*18});part.textContent=s;hoverText.append(part);textWidth=Math.max(textWidth,part.getComputedTextLength());});
        hoverWidth=textWidth+16;hoverHeight=lines.length*18+12;hoverId=id;
        hoverBox.setAttribute("width",hoverWidth);hoverBox.setAttribute("height",hoverHeight);
      }
      const w=hoverWidth,h=hoverHeight,inset=4/scale;
      let x=p.x+12/scale,y=p.y-(h+10)/scale;
      if(x+w/scale>v.x+v.width-inset)x=p.x-(w+12)/scale;
      if(y<v.y+inset)y=p.y+12/scale;
      x=clamp(x,v.x+inset,v.x+v.width-w/scale-inset);y=clamp(y,v.y+inset,v.y+v.height-h/scale-inset);
      hover.setAttribute("transform",`translate(${x} ${y}) scale(${1/scale})`);
      hover.setAttribute("visibility","visible");
    }
    const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
    let z=1,cx=left+width/2,cy=top+height/2,max=1;
    const pointers=new Map();
    function set(scale,x,y) {
      hideName();clearTapPreview();clearBuildingHighlight();
      z=clamp(scale,1,max);
      const w=width/z,h=height/z;
      cx=clamp(x,left+w/2,left+width-w/2);cy=clamp(y,top+h/2,top+height-h/2);
      overviewCamera={z,cx,cy};
      map.setAttribute("viewBox",z===1?whole.join(" "):[cx-w/2,cy-h/2,w,h].join(" "));
      map.classList.toggle("is-zoomed",z>1.000001);
      map.classList.toggle("close-detail",z>=2.5);
      minus.setAttribute("aria-disabled",String(z<=1.000001));
      reset.setAttribute("aria-disabled",String(z<=1.000001));
      plus.setAttribute("aria-disabled",String(z>=max-0.000001));
      level.textContent=Math.round(z/phoneDefaultZoom*100)+"%";
      if(!zoomEntryDirty||document.activeElement!==zoomEntry)syncZoomEntry();
      zoomLabels.refresh(z,max);
      overviewNavigationState?.overlay.refresh();
    }
    function refresh() {
      if(!map.isConnected||!map.clientWidth)return;
      const base=map.getScreenCTM().a/z;
      max=innerWidth>760?maximumZoomPercent/100:
        Math.min(phoneDefaultZoom*maximumZoomPercent/100,Math.max(phoneDefaultZoom,topicScaleLimit(sheetWidth(host.clientWidth))/base));
      const camera=overviewCamera;
      set(camera?.z||1,camera?.cx??left+width/2,camera?.cy??top+height/2);
    }
    function world(p) { return new DOMPoint(p.x,p.y).matrixTransform(map.getScreenCTM().inverse()); }
    function midpoint(a,b) {return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
    function zoom(factor,at) {
      const next=clamp(z*factor,1,max);
      const a=at?world(at):{x:cx,y:cy};
      set(next,a.x+(cx-a.x)*z/next,a.y+(cy-a.y)*z/next);
    }
    function move(dx,dy) {
      const scale=map.getScreenCTM().a;
      set(z,cx-dx/scale,cy-dy/scale);
    }
    map.addEventListener("wheel",e=>{
      hideName();clearBuildingHighlight();
      if(innerWidth<=760&&!e.ctrlKey&&!e.metaKey)return;
      e.preventDefault();
      const amount=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?map.clientHeight:1);
      zoom(Math.exp(clamp(-amount*.003,-2,2)),{x:e.clientX,y:e.clientY});
    },{passive:false});
    let tap=null,blankTaps=0;
    function clearTopicFromBlank(){
      if(!active)return false;
      blankTaps=0;
      choose(null,{focus:false});
      return true;
    }
    const buildingAt=(x,y)=>{const hit=document.elementsFromPoint(x,y).find(n=>map.contains(n)&&places.has(targetPlace(n)));return hit?targetPlace(hit):undefined;};
    map.addEventListener("pointerdown",e=>{
      if(e.pointerType==="touch"||(e.pointerType==="mouse"&&e.button!==0))return;
      hideName();clearBuildingHighlight();
      tap=pointers.size?null:{id:e.pointerId,x:e.clientX,y:e.clientY,place:targetPlace(e.target)};
      if(!tap||tap.place)blankTaps=0;
      if(pointers.size>=2)return;
      map.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      map.classList.add("is-dragging");
      map.focus({preventScroll:true});
    });
    map.addEventListener("pointermove",e=>{
      if(e.pointerType==="touch")return;
      const before=pointers.get(e.pointerId);
      if(!before){if(!pointers.size){if(e.pointerType!=="touch")setHighlight(highlightTarget(e.target),"pointer");showName(e);}return;}
      const after={x:e.clientX,y:e.clientY};
      if(pointers.size===1){
        if(tap){
          if(Math.hypot(after.x-tap.x,after.y-tap.y)<=6)return;
          move(after.x-tap.x,after.y-tap.y);tap=null;blankTaps=0;
        }else move(after.x-before.x,after.y-before.y);
      }
      else {
        const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];
        const oldDistance=Math.hypot(before.x-other.x,before.y-other.y);
        const newDistance=Math.hypot(after.x-other.x,after.y-other.y);
        if(oldDistance>0&&newDistance>0){
          const a=world(midpoint(before,other)),b=world(midpoint(after,other));
          const next=clamp(z*newDistance/oldDistance,1,max);
          set(next,a.x+(cx-b.x)*z/next,a.y+(cy-b.y)*z/next);
        }
      }
      pointers.set(e.pointerId,after);
    });
    function end(e) {
      if(e.pointerType==="touch")return;
      if(tap?.id===e.pointerId){tap=null;blankTaps=0;}
      pointers.delete(e.pointerId);
      if(!pointers.size)map.classList.remove("is-dragging");
    }
    map.addEventListener("pointerup",e=>{
      if(e.pointerType==="touch")return;
      const t=tap;tap=null;
      if(!t||t.id!==e.pointerId||Math.hypot(e.clientX-t.x,e.clientY-t.y)>6){blankTaps=0;return;}
      const hit=buildingAt(e.clientX,e.clientY);
      if(hit&&hit===t.place){blankTaps=0;clearTapPreview();visit(t.place,{overview:true});}
      else if(!hit&&!t.place){if(!clearTapPreview()&&!clearTopicFromBlank())blankTaps++;}
      else blankTaps=0;
    });
    map.addEventListener("pointercancel",e=>{if(e.pointerType!=="touch"){tap=null;blankTaps=0;}});
    map.addEventListener("pointerleave",()=>{hideName();clearBuildingHighlight();});
    for(const type of ["pointerup","pointercancel","lostpointercapture"])map.addEventListener(type,end);
    let touchMode=null,touchTap=null,touchBefore=[];
    const mapTouches=e=>[...e.touches].filter(t=>map.contains(t.target)).map(t=>({
      id:t.identifier,x:t.clientX,y:t.clientY,place:buildingAt(t.clientX,t.clientY)
    }));
    function clearTouch(){touchMode=null;touchTap=null;touchBefore=[];map.classList.remove("is-dragging");}
    function claimTouch(e){
      if(!e.cancelable){touchMode="page";touchTap=null;map.classList.remove("is-dragging");return false;}
      e.preventDefault();touchMode="map";map.classList.add("is-dragging");return true;
    }
    map.addEventListener("touchstart",e=>{
      const points=mapTouches(e);
      if(!touchMode){
        hideName();if(!tapPreviewId)clearBuildingHighlight();blankTaps=0;
        touchTap=points.length===1?points[0]:null;
        touchMode="pending";
      }else touchTap=null;
      if(touchMode!=="page"&&(z>1.000001||points.length>1||touchMode==="map")){
        if(claimTouch(e))map.focus({preventScroll:true});
      }
      touchBefore=points;
    },{passive:false});
    map.addEventListener("touchmove",e=>{
      const points=mapTouches(e);
      if(!touchMode||touchMode==="page")return;
      if(touchMode==="pending"){
        if(!e.cancelable||(touchTap&&points.length===1&&Math.hypot(points[0].x-touchTap.x,points[0].y-touchTap.y)>6)){
          touchMode="page";touchTap=null;clearTapPreview();
        }
        return;
      }
      if(!claimTouch(e))return;
      const previous=points.map(p=>touchBefore.find(q=>q.id===p.id));
      if(points.length===1&&previous[0]){
        const p=points[0],q=touchTap||previous[0];
        if(!touchTap||Math.hypot(p.x-q.x,p.y-q.y)>6){move(p.x-q.x,p.y-q.y);touchTap=null;}
        else return;
      }else if(points.length===2&&previous.every(Boolean)){
        const [a,b]=previous,[c,d]=points;
        const oldDistance=Math.hypot(a.x-b.x,a.y-b.y),newDistance=Math.hypot(c.x-d.x,c.y-d.y);
        if(oldDistance>0&&newDistance>0){
          const oldCenter=world(midpoint(a,b)),newCenter=world(midpoint(c,d));
          const next=clamp(z*newDistance/oldDistance,1,max);
          set(next,oldCenter.x+(cx-newCenter.x)*z/next,oldCenter.y+(cy-newCenter.y)*z/next);
        }
      }
      touchBefore=points;
    },{passive:false});
    map.addEventListener("touchend",e=>{
      const points=mapTouches(e),t=touchTap;
      if(points.length){touchTap=null;touchBefore=points;return;}
      const mode=touchMode;clearTouch();
      const ended=t&&[...e.changedTouches].find(p=>p.identifier===t.id);
      if(mode==="page"||!ended||!e.cancelable)return;
      e.preventDefault();
      if(Math.hypot(ended.clientX-t.x,ended.clientY-t.y)>6)return;
      const hit=buildingAt(ended.clientX,ended.clientY);
      if(hit&&hit===t.place){
        map.focus({preventScroll:true});
        if(hit===tapPreviewId)openTapPreview();else showTapPreview(hit);
      }else if(!hit&&!t.place){
        if(!clearTapPreview()&&active){map.focus({preventScroll:true});clearTopicFromBlank();}
      }
    },{passive:false});
    map.addEventListener("touchcancel",e=>{
      clearTouch();
      if(mapTouches(e).length)touchMode="page";
    });
    map.addEventListener("dblclick",e=>{
      if(e.button!==0||blankTaps<2||buildingAt(e.clientX,e.clientY))return;
      blankTaps=0;e.preventDefault();zoom(1.5,{x:e.clientX,y:e.clientY});
    });
    map.addEventListener("keydown",e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      if((e.key==="Enter"||e.key===" ")&&e.target.matches("polygon[data-place-id][tabindex]")){
        e.preventDefault();visit(e.target.dataset.placeId,{overview:true});return;
      }
      const step=64;
      const actions={"+":()=>zoom(1.5),"=":()=>zoom(1.5),"-":()=>zoom(1/1.5),Home:()=>set(1,left+width/2,top+height/2),
        ArrowLeft:()=>move(step,0),ArrowRight:()=>move(-step,0),ArrowUp:()=>move(0,step),ArrowDown:()=>move(0,-step)};
      if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();if(!e.key.startsWith("Arrow"))announceZoom();}
    });
    return {controls,buttons,refresh};
  }
  function visit(id, options={}) {
    const p=places.get(id); if(!p)return false;
    const dialog=$("town-card-panel"), first=!seen.has(id);
    const overview=document.body.dataset.townView!=="list"&&(options.overview||dialog.open||!!host.querySelector(".interactive-overview"));
    if(!dialog.open){
      origin=document.activeElement;
      document.dispatchEvent(new Event("town:before-place"));
    }
    if(!overview&&active!==membership.get(id)&&!choose(membership.get(id).id,{focus:false})){
      window.TOWN_READING?.openPlace(id,options);return false;
    }
    clearHighlight();
    selected=id;seen.add(id);
    let saved=true;
    try{localStorage.setItem(key,JSON.stringify([...seen]));}catch(_){saved=false;}
    updateProgress();
    status.textContent=p.name+". "+seen.size+" of "+places.size+" places visited."+(saved?"":" Progress could not be saved in this browser.");
    if(first&&seen.size===places.size){dialog.dataset.celebrate="pending";completion.hidden=true;}
    document.dispatchEvent(new CustomEvent("town:place",{detail:{id,card:options.card||null,topic:membership.get(id).id,overview:!!overview}}));
    return true;
  }
  function updateProgress(){
    const summary=$("town-visited-summary");summary.hidden=!seen.size;summary.textContent=seen.size+" / "+places.size+" visited";
    completion.hidden=seen.size!==places.size||$("town-card-panel").dataset.celebrate==="pending";
    ["bills","amendments"].forEach(field=>{
      const ids=new Set();seen.forEach(id=>places.get(id)[field].forEach(v=>ids.add(v)));
      $(field==="bills"?"town-bill-count":"town-amendment-count").textContent=ids.size+" / "+data.totals[field];
    });
    $("town-place-count").textContent=seen.size+" / "+places.size;
    host.querySelectorAll(".map-drawing [data-owner]").forEach(e=>{
      const id=e.dataset.owner,yes=seen.has(id),selectedTopic=active?.places.includes(id);
      if(e.dataset.colorable)e.style.fill=yes?material(id):"#fff";
      e.classList.toggle("inactive",!yes&&!selectedTopic);
      e.classList.toggle("is-visited",yes);
    });
    host.querySelectorAll(".topic-callout,.mobile-map-callout,.topic-overflow-place,.interactive-overview polygon[data-place-id][tabindex]").forEach(el=>topicVisitState(el,el.dataset.labelPlaceId||el.dataset.placeId));
    host.querySelectorAll(".atlas-topic-button").forEach(b=>{const t=topics.find(t=>t.id===b.dataset.topicId),count=t.places.filter(id=>seen.has(id)).length;b.querySelector("small").textContent=count===t.places.length?"✓ Explored":count?count+" / "+t.places.length+" visited":t.places.length+" places";b.classList.toggle("is-explored",count===t.places.length);});
    document.dispatchEvent(new CustomEvent("town:visits",{detail:{visited:[...seen]}}));
  }
  function choose(id, options={}) {
    active=topics.find(t=>t.id===id)||null;selected=null;overviewCamera=options.camera||null;
    if(active)try{localStorage.setItem("town-last-topic-v1",active.id);}catch(_){}
    if(!overviewNavigationState||!host.querySelector(".interactive-overview")){if(!render())return false;}
    else {
      overviewNavigationState.navigation.refresh();
      overviewNavigationState.overlay.select(active);
      updateTopicUI();
      updateProgress();
    }
    status.textContent=active?active.name+". "+active.places.length+" places.":"Choose a building or topic to explore.";
    document.dispatchEvent(new CustomEvent("town:topic",{detail:{id:active?.id||null}}));
    if(options.focus!==false&&document.body.dataset.townView!=="list")host.querySelector(active?'.atlas-topic-button[data-topic-id="'+active.id+'"]':".atlas-topic-button")?.focus({preventScroll:true});
    return true;
  }
  function render(){
    if(mapFailed)return false;
    try{renderMap();return true;}catch(error){
      mapFailed=true;window.TOWN_EXPLORER=null;overviewResize?.disconnect();topicScrollResize?.disconnect();
      $("main").append($("town-map-key"));host.replaceChildren();
      status.textContent="The map could not load. You can still explore the places in List view.";
      document.dispatchEvent(new CustomEvent("town:map-unavailable",{detail:{visited:[...seen],topic:active?.id||null}}));
      return false;
    }
  }
  function updateTopicUI(){
    const listMode=document.body.dataset.townView==="list";
    $("town-view-title").textContent=active?active.name:"Explore the town";
    $("town-view-hint").textContent=listMode?"Choose a topic, then a place.":active?active.places.length+" highlighted places. Checkmarks indicate visits.":"Tap a building or explore by topic";
    $("town-map-key").hidden=listMode;
    host.querySelectorAll(".atlas-topic-button").forEach(b=>{
      const selected=b.dataset.topicId===active?.id;b.setAttribute("aria-pressed",String(selected));b.classList.toggle("is-selected",selected);
    });
  }
  function renderMap(){
    clearHighlight();
    overviewResize?.disconnect();topicScrollResize?.disconnect();
    const topicScroll=host.querySelector(".atlas-topics")?.scrollTop||0;
    $("main").append($("town-map-key"));
    host.replaceChildren();
    const overview=node("div","atlas-overview-layout"), map=mapOverview(), nav=node("nav","atlas-topics");
    const topicTitle=node("h2","atlas-topics-title","Topics");
    const directory=node("div","atlas-topic-directory"),rail=node("div","atlas-topic-scroll-rail"),thumb=node("span","atlas-topic-scroll-thumb");
    rail.setAttribute("aria-hidden","true");rail.append(thumb);directory.append(nav,rail);
    function syncTopicScroll(){
      const track=rail.clientHeight,max=nav.scrollHeight-nav.clientHeight;
      const size=max>0?Math.min(track,Math.max(18,track*nav.clientHeight/nav.scrollHeight)):track;
      thumb.style.height=size+"px";
      thumb.style.transform="translateY("+(max>0?Math.max(0,Math.min(1,nav.scrollTop/max))*(track-size):0)+"px)";
    }
    nav.addEventListener("scroll",syncTopicScroll,{passive:true});
    let thumbDrag;
    rail.addEventListener("pointerdown",e=>{
      if(e.button!==0||!e.isPrimary||nav.scrollHeight<=nav.clientHeight)return;
      e.preventDefault();
      const handle=thumb.getBoundingClientRect();
      const grabOffset=e.target===thumb?e.clientY-handle.top:handle.height/2;
      const scrollFromRail=event=>{
        const track=rail.getBoundingClientRect(),travel=track.height-thumb.getBoundingClientRect().height;
        if(travel>0)nav.scrollTop=(event.clientY-track.top-grabOffset)/travel*(nav.scrollHeight-nav.clientHeight);
      };
      thumbDrag?.abort();
      const drag=new AbortController(),options={signal:drag.signal};
      thumbDrag=drag;
      scrollFromRail(e);
      window.addEventListener("pointermove",event=>{
        if(event.pointerId!==e.pointerId)return;
        if(!rail.isConnected||!event.buttons){drag.abort();return;}
        scrollFromRail(event);
      },options);
      const stop=event=>{if(event.pointerId===e.pointerId)drag.abort();};
      window.addEventListener("pointerup",stop,options);
      window.addEventListener("pointercancel",stop,options);
      window.addEventListener("blur",()=>drag.abort(),options);
    });
    rail.addEventListener("wheel",e=>{
      e.preventDefault();
      const unit=e.deltaMode===1?16:e.deltaMode===2?nav.clientHeight:1;
      nav.scrollTop+=e.deltaY*unit;
    },{passive:false});
    function sizeTopicDirectory(){
      if(innerWidth<=760&&directory.clientWidth&&nav.children.length>=4){
        const first=nav.children[0].getBoundingClientRect(),fourth=nav.children[3].getBoundingClientRect();
        const rows=Math.ceil(Math.max(nav.children[2].getBoundingClientRect().bottom,fourth.bottom)-first.top);
        const room=innerHeight-directory.getBoundingClientRect().top-scrollY-6;
        const limit=Math.max(rows,Math.min(256,innerHeight*.38,room));
        if(nav.style.maxHeight!==limit+"px")nav.style.maxHeight=limit+"px";
      }else nav.style.removeProperty("max-height");
      syncTopicScroll();
    }
    const overflow=node("div","topic-overflow-key");overflow.hidden=true;
    const navigation=overviewNavigation(map),overlay=topicOverlay(map,overflow);
    overviewNavigationState={navigation,overlay,sizeTopicDirectory};
    map.id="town-whole-drawing";
    nav.setAttribute("aria-label","Choose a topic");
    overview.append(navigation.buttons,map,navigation.controls,overflow,topicTitle,directory,$("town-map-key"));host.append(overview);
    topics.forEach(t=>{
      const b=node("button","atlas-topic-button");b.type="button";b.dataset.topicId=t.id;
      b.append(icon(t.icon),node("span","",t.name),node("small","",t.places.length+" places"));
      b.addEventListener("click",()=>{if(!choose(active?.id===t.id?null:t.id,{focus:false}))return;
        if(innerWidth<=760&&active){
          map.focus({preventScroll:true});
          navigation.buttons.scrollIntoView({block:"start",behavior:"instant"});
        }
      });nav.append(b);
    });
    nav.scrollTop=topicScroll;
    topicScrollResize=new ResizeObserver(sizeTopicDirectory);
    for(const element of [nav,rail,map,navigation.controls,overflow,$("site-header"),document.querySelector(".town-layout-bar")]){
      if(element)topicScrollResize.observe(element);
    }
    for(const button of nav.children)topicScrollResize.observe(button);
    sizeTopicDirectory();
    navigation.refresh();
    overviewResize=new ResizeObserver(()=>{navigation.refresh();overlay.refresh();});overviewResize.observe(map);
    overlay.select(active);
    updateTopicUI();
    updateProgress();
  }
  function clearCelebration() {
    clearTimeout(completionTimer); clearTimeout(confettiTimer);
    confetti.replaceChildren();
  }
  function celebrate() {
    if (visited.size !== data.places.length) return;
    var reader = document.getElementById("town-card-panel");
    if (reader && reader.open) { reader.dataset.celebrate = "pending"; return; }
    choose(null,{focus:false});
    completion.hidden=false;
    completion.scrollIntoView({block:"center",behavior:"instant"});
    if (reduced.matches) return;
    var size=host.getBoundingClientRect(), inks=["#8bb4c7","#a7c88b","#d7bf86","#c6a889","#b4bec3"];
    for (var i=0;i<32;i++) {
      var piece=document.createElement("span"), angle=Math.PI*i/31, reach=0.6+(i%5)*0.08;
      piece.className="atlas-confetti-piece";
      piece.style.backgroundColor=inks[i%inks.length];
      piece.style.setProperty("--confetti-x",Math.cos(angle)*size.width*0.44*reach+"px");
      piece.style.setProperty("--confetti-y",(-70-Math.sin(angle)*size.height*0.65*reach)+"px");
      piece.style.setProperty("--confetti-spin",(180+i*43)+"deg");
      piece.style.animationDelay=(i%4)*45+"ms";
      confetti.appendChild(piece);
    }
    confettiTimer=setTimeout(function () { confetti.replaceChildren(); },1900);
  }
  function fit(){
    const old=document.activeElement,id=old?.dataset.placeId||old?.dataset.labelPlaceId,topic=old?.dataset.topicId,zoomControl=old?.closest(".town-zoom-buttons")?old.getAttribute("aria-label"):null,overviewFocused=old?.classList.contains("interactive-overview"),wasMap=host.contains(old);
    const topicNav=old?.dataset.topicNav;
    if(!render())return;
    if(!$("town-card-panel").open&&document.body.dataset.townView!=="list"&&topicNav){
      host.querySelector('[data-topic-nav="'+topicNav+'"]')?.focus({preventScroll:true});
    }else if(!$("town-card-panel").open&&document.body.dataset.townView!=="list"&&wasMap){
      const replacement=old?.isConnected?old:id?(host.querySelector('.topic-callout[data-label-place-id="'+id+'"]:not([style*="none"])')||host.querySelector('.topic-overflow-place[data-place-id="'+id+'"]:not([hidden]),.interactive-overview polygon[data-place-id="'+id+'"][tabindex]')||host.querySelector(".interactive-overview")):topic?host.querySelector('.atlas-topic-button[data-topic-id="'+topic+'"]'):overviewFocused?host.querySelector(".interactive-overview"):zoomControl?Array.from(host.querySelectorAll(".town-zoom-button,.town-zoom-entry")).find(b=>b.getAttribute("aria-label")===zoomControl):null;
      replacement?.focus({preventScroll:true});
    }
  }
  $("town-fit").addEventListener("click",()=>{
    if(mapFailed)return;
    const phoneMap=innerWidth<=760&&document.body.dataset.townView!=="list";
    if(choose(null,{focus:!phoneMap})&&phoneMap){
      host.querySelector(".interactive-overview")?.focus({preventScroll:true});
      overviewNavigationState.navigation.buttons.scrollIntoView({block:"start",behavior:"instant"});
    }
  });
  $("town-reset").addEventListener("click",()=>{if(mapFailed)return;clearCelebration();seen.clear();selected=null;delete $("town-card-panel").dataset.celebrate;try{localStorage.removeItem(key);}catch(_){}updateProgress();status.textContent="Progress cleared. Choose a topic or place to explore.";});
  document.addEventListener("town:cards-close",event=>{
    if(mapFailed)return;
    const reader=$("town-card-panel");
    if(reader.dataset.celebrate==="pending"){delete reader.dataset.celebrate;event.detail.completed=true;celebrate();completion.focus({preventScroll:true});return;}
    if(document.body.dataset.townView==="list")return;
    if(origin?.isConnected&&host.contains(origin)&&origin.getClientRects().length)origin.focus({preventScroll:true});
    else host.querySelector(".interactive-overview")?.focus({preventScroll:true});
  });
  window.TOWN_EXPLORER={openPlace:visit,chooseTopic:choose,showAll:(options={})=>choose(null,{focus:false,...options,camera:options.initialCamera&&innerWidth<=760?{z:phoneDefaultZoom}:options.camera??null}),fit,getState:()=>({topic:active?.id||null,place:selected,camera:overviewCamera,visited:[...seen]})};
  let resize,layoutWidth=innerWidth;
  window.addEventListener("resize",()=>{clearTimeout(resize);resize=setTimeout(()=>{if(innerWidth===layoutWidth){overviewNavigationState?.sizeTopicDirectory();return;}layoutWidth=innerWidth;fit();},150);});
  reduced.addEventListener("change",()=>{if(reduced.matches)clearCelebration();});
  if(document.fonts?.ready)document.fonts.ready.then(fit);
  new MutationObserver(fit).observe(document.documentElement,{attributes:true,attributeFilter:["data-text-size"]});
  render();
})();
