(() => {
  "use strict";
  const data = window.TOWN_MAP_DATA, topics = window.TOWN_MAP_TOPICS, scene = window.TOWN_SCENERY;
  const host = document.getElementById("town-map"), status = document.getElementById("town-status");
  if (!data || !scene || !Array.isArray(topics) || !topics.length || !host) {
    if (status) status.textContent = "The map could not load. You can still explore the places in List view.";
    return;
  }
  const places = new Map(data.places.map(p => [p.id, p]));
  const buildings = new Map(data.places.map(p => {
    const points = scene.footprint(p);
    const [l,t,r,b] = p.rect;
    const area = points.reduce((sum,[x,y],i) => {
      const [u,v] = points[(i+1)%points.length];
      return sum + x*v-y*u;
    },0)/2;
    return [p.id, {points, coverage:Math.abs(area)/((r-l)*(b-t))}];
  }));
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

  function drawing(view) {
    const root=svg("svg",{viewBox:view.join(" "),class:"map-drawing","aria-hidden":"true"});
    const append=(tag,attrs)=>{const e=svg(tag,attrs);root.appendChild(e);return e;};
    const themes=CSS.supports("color","light-dark(white, black)");
    scene.draw(append,data,(light,dark)=>themes?`light-dark(${light},${dark})`:light);
    for(const [name,x,y] of scene.labels){
      const label=append("text",{x,y,"text-anchor":"middle",class:"atlas-geography-label","pointer-events":"none"});
      label.textContent=name;
    }
    for(const p of data.places){
      const id=p.id,visited=seen.has(id);
      const shape=append("polygon",{points:coordinates(buildings.get(id).points),
        fill:visited?material(id):"#fff",stroke:"#84978a","stroke-width":2.7,"stroke-linejoin":"round",
        "data-owner":id,"data-place-id":id,"data-colorable":"true"});
      if(!visited)shape.classList.add("inactive");
      scene.detail({
        landmark(d,transform,unit,fine){
          const path=append("path",{d,transform,fill:"none",stroke:"#84978a",
            "stroke-linecap":"round","stroke-linejoin":"round","vector-effect":"non-scaling-stroke",
            "data-owner":id,"data-unit":unit});
          if(fine)path.classList.add("fine-detail");
          if(!visited)path.classList.add("inactive");
        }
      },p);
    }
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
    const map=drawing(v);map.classList.add("overview-map");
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
  function mapHint(topic){
    if(innerWidth<=760){
      return topic ? "Tap to preview. Tap again for proposals." : "Tap a building or explore by topic";
    }
    return topic ? topic.places.length+" highlighted places. Checkmarks indicate visits." :
      "Choose a place to see what the proposed laws would change.";
  }
  matchMedia("(max-width:760px)").addEventListener("change",updateTopicUI);

  function topicFrame(topic, map, corner) {
    const items=topic.places.map(id=>places.get(id));
    const [x0,y0,x1,y1]=bounds(items,0);
    const dx=(x1-x0)*.1,dy=(y1-y0)*.1;
    const l=x0-dx,t=y0-dy,r=x1+dx,b=y1+dy;
    const [left,top,right,bottom]=data.bounds;
    const width=right-left,height=bottom-top;
    const box=map.getBoundingClientRect();
    const fx=corner.w?(corner.x-5)/box.width:1,fy=corner.h?1-(corner.h+5)/box.height:1;
    let z=Math.min(width/(r-l),height/(b-t));
    for(const {rect:[,y,x]} of items){
      z=Math.min(z,Math.max(width*fx/(x-l),height*fy/(b-y)));
    }
    const w=width/z,h=height/z;
    function origin(low,high,start,end,length) {
      const min=Math.max(low,Math.min(start,end-length));
      const max=Math.min(high,Math.max(start,end-length));
      const mid=(low+high)/2;
      return Math.max(low,Math.min(high,Math.max(min,Math.min(max,mid))));
    }
    let x=origin(r-w,l,left,right,w);
    const y=origin(b-h,t,top,bottom,h);
    let topLimit=y;
    for(const {rect:[,ay,ax]} of items){
      if(ay<y+h*(1-fy)&&ax>x+w*fx)x=Math.min(l,Math.max(x,ax-w*fx));
    }
    for(const {rect:[,ay,ax]} of items){
      if(ax>x+w*fx+.001)topLimit=Math.min(topLimit,ay-h*(1-fy));
    }
    return {z,cx:x+w/2,cy:Math.max(b-h,topLimit)+h/2,framed:true};
  }

  function pointOutPlace(id){
    host.querySelector(".reading-outline")?.remove();
    if(!id)return;
    const map=host.querySelector(".interactive-overview");
    const shape=map?.querySelector('polygon[data-place-id="'+id+'"]');
    if(!shape)return;
    const outline=svg("g",{class:"reading-outline","aria-hidden":"true","pointer-events":"none"});
    for(const width of [6,3]){
      outline.append(svg("polygon",{points:shape.getAttribute("points"),fill:"none",
        "stroke-width":width,"stroke-linejoin":"round","vector-effect":"non-scaling-stroke"}));
    }
    map.append(outline);
  }
  document.addEventListener("town:place",e=>pointOutPlace(e.detail.id));
  document.addEventListener("town:cards-close",()=>pointOutPlace(null));
  document.addEventListener("town:topic",()=>pointOutPlace(null));

  function topicOverlay(map) {
    let layer=null, entries=[], topic=null, lastWidth=0, phone=false, queued=false;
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
      if(Math.abs(width-lastWidth)>1||phone!==(innerWidth<=760)){build();lastWidth=width;}
      if(phone){
        for(const {shape,point:[x,y]} of entries)
          setFootprintTarget(shape,x>=v.x&&x<=v.x+v.width&&y>=v.y&&y<=v.y+v.height);
        return;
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
          if(anchors.some(p=>inside(p)&&overlaps(p.footprint,box)))return;
          const end={x:clamp(a.x,x-e.w/2,x+e.w/2),y:clamp(a.y,y-e.h/2,y+e.h/2)};
          const distance=Math.hypot(end.x-a.x,end.y-a.y);
          const depth=Math.min(x-e.w/2,y-e.h/2,width-x-e.w/2,height-y-e.h/2);
          const obscured=anchors.filter(p=>p!==a&&inside(p)&&hitsBox(a,end,p.footprint)).length;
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
      for(const [i,e] of entries.entries()){
        const best=selected.get(e);
        e.g.style.display=best?"":"none";e.line.style.display=best?"":"none";
        setFootprintTarget(e.shape,!best&&inside(anchors[i]));
        if(!best)continue;
        const x=v.x+best.x/scale,y=v.y+best.y/scale;
        e.g.setAttribute("transform",`translate(${x} ${y}) scale(${1/scale})`);
        for(const [k,val] of Object.entries({x1:e.point[0],y1:e.point[1],x2:v.x+best.end.x/scale,y2:v.y+best.end.y/scale}))e.line.setAttribute(k,val);
      }
    }
    function build(){
      layer?.remove();
      phone=innerWidth<=760;
      entries=topic.places.map(id=>({id,point:center(places.get(id)),
        shape:map.querySelector('polygon[data-place-id="'+id+'"]')}));
      if(phone)return;
      layer=svg("g",{class:"topic-callouts"});map.append(layer);
      const leaders=svg("g",{class:"topic-callout-leaders","aria-hidden":"true"});layer.append(leaders);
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
      for(const entry of entries){
        const {id}=entry;
        const p=places.get(id),line=svg("line",{class:"topic-callout-leader","data-leader-for":id,"vector-effect":"non-scaling-stroke"});leaders.append(line);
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
        Object.assign(entry,{g,line,w,h});
      }
      measure.remove();
    }
    function select(next){
      for(const e of entries)setFootprintTarget(e.shape,false);
      topic=next;layer?.remove();layer=null;entries=[];
      map.classList.toggle("topic-selected",!!topic);
      const ids=new Set(topic?.places||[]);
      map.querySelectorAll("[data-owner]").forEach(e=>e.classList.toggle("topic-highlight",ids.has(e.dataset.owner)));
      map.setAttribute("role",topic?"group":"img");
      if(topic){lastWidth=map.getBoundingClientRect().width;build();layout();}
    }
    function refresh(){if(!queued){queued=true;requestAnimationFrame(layout);}}
    return {select,refresh};
  }
  function buildingDetails(map) {
    const groups = new Map();
    for (const el of map.querySelectorAll("path[data-owner]")) {
      const id = el.dataset.owner;
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push({el, fine:el.classList.contains("fine-detail")});
    }
    let lastScale;
    return scale => {
      if (!scale || scale === lastScale || !map.isConnected || !map.clientWidth) return;
      if (!lastScale) {
        for (const paths of groups.values()) {
          for (const path of paths) path.length = path.el.getTotalLength();
        }
      }
      lastScale = scale;
      for (const [id, paths] of groups) {
        const [x1,y1,x2,y2] = places.get(id).rect;
        const w = Math.max(0, (x2-x1)*scale-1.25), h = Math.max(0, (y2-y1)*scale-1.25);
        const unit = Number(paths[0].el.dataset.unit)*scale;
        const weight = Math.max(1.05, Math.min(unit*1.45, 1.2+unit*.46));
        const reveal = Math.max(0, Math.min(1, (unit*24-15)/14));
        let area = 0;
        for (const path of paths) {
          path.width = path.fine ? weight*.8 : weight;
          path.alpha = path.fine ? reveal : 1;
          area += (path.length*unit+path.width)*path.width*path.alpha;
        }
        const opacity = area ? Math.min(1, .15*w*h*buildings.get(id).coverage/area) : 0;
        for (const {el,width,alpha} of paths) {
          el.style.strokeWidth = width.toFixed(2)+"px";
          el.setAttribute("stroke-opacity", (opacity*alpha).toFixed(3));
        }
      }
    };
  }

  const tour={paused:reduced.matches,topic:null,id:null};
  function zoomOverviewLabels(map,dismissTap) {
    const layer = svg("g", {class: "mobile-overview-labels", "aria-hidden": "true"});
    const leaders = svg("g", {class: "mobile-overview-leaders"});
    const halo = svg("path", {class:"tagline-halo","vector-effect":"non-scaling-stroke"});
    const ring = svg("polygon", {class:"tagline-ring","vector-effect":"non-scaling-stroke"});
    leaders.append(halo, ring);
    layer.append(leaders);
    map.append(layer);
    let animation, timer, frame, current;
    const panel=node("div","place-rotation");
    panel.setAttribute("role","group");
    panel.setAttribute("aria-label","Featured places");
    const icons={
      previous:"M19 12H5m6-6-6 6 6 6",
      next:"M5 12h14m-6-6 6 6-6 6",
      pause:"M9 6v12m6-12v12",
      play:"M8 5l11 7-11 7Z"
    };
    function control(action,label) {
      const button=node("button");
      button.type="button";
      button.dataset.rotation=action;
      button.title=label;
      button.setAttribute("aria-label",label);
      button.setAttribute("aria-controls","town-whole-drawing");
      const icon=svg("svg",{viewBox:"0 0 24 24","aria-hidden":"true"});
      icon.append(svg("path",{d:icons[action]||icons.pause}));
      button.append(icon);
      button.addEventListener("click",()=>{
        if(action==="toggle"){
          tour.paused=!tour.paused;
          updateToggle();
        }
        dismissTap();
        pointing=false;
        layout(action==="next"?1:action==="previous"?-1:0,true);
      });
      panel.append(button);
      return button;
    }
    const previous=control("previous","Previous place");
    const toggle=control("toggle","Pause rotation");
    const next=control("next","Next place");
    function updateToggle(){
      const action=tour.paused?"play":"pause";
      toggle.dataset.state=action;
      toggle.title=tour.paused?"Play rotation":"Pause rotation";
      toggle.setAttribute("aria-label",toggle.title);
      toggle.querySelector("path").setAttribute("d",icons[action]);
    }
    function corner(){
      const mapBox=map.getBoundingClientRect(),box=panel.getBoundingClientRect();
      if(panel.hidden)return {x:mapBox.width,y:0,w:0,h:0};
      return {x:box.left-mapBox.left-7,y:0,w:mapBox.right-box.left+7,h:box.bottom-mapBox.top+7};
    }
    updateToggle();

    let pointing = false, touching = false, deferred = false;
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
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
    function build(place, width) {
      const measure=svg("text",{class:"topic-callout-text",visibility:"hidden"});layer.append(measure);
      const font=parseFloat(getComputedStyle(measure).fontSize),lineHeight=Math.ceil(font*7/6);
      const phone=innerWidth<=760,badgeWidth=phone?16:0;
      const max=Math.min(phone?200:220,width*(phone?.64:.44))-badgeWidth;
      function wrap(str,limit=max){
        const lines=[];let line="";
        for(const word of str.split(/\s+/)){
          const trial=line?line+" "+word:word;measure.textContent=trial;
          if(line&&measure.getComputedTextLength()>limit){lines.push(line);line=word;}else line=trial;
        }
        if(line)lines.push(line);return lines;
      }
      function measureBox(g,lines){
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
        return {w,h,group};
      }
      const line = svg("line", {class:"topic-callout-leader", "data-leader-for":place.id, "vector-effect":"non-scaling-stroke"});
      leaders.append(line);
      const g = svg("g", {class:"mobile-map-callout", "data-label-place-id":place.id, "data-detail":"tagline"});
      layer.append(g);
      topicVisitState(g, place.id);
      const size = measureBox(g, [...wrap(place.name + ":"), ...wrap(place.tagline)]);
      measure.remove();
      function rewrap(limit){
        layer.append(measure);
        const alternate=measureBox(g,wrap(place.name+": "+place.tagline,limit));
        measure.remove();
        return alternate;
      }
      return {g, line, rewrap, ...size};
    }

    function clear() {
      clearTimeout(timer);
      if (animation) {
        animation.onfinish = null;
        animation.cancel();
        animation = null;
      }
      layer.style.display = "none";
      if (touching) { deferred = true; return; }
      if (current) {
        current.g.remove();
        current.line.remove();
        current = null;
      }
    }

    function layout(step=0,manual=false) {
      clear();
      if (!map.isConnected || panel.hidden || (pointing&&!tour.paused) || touching || document.hidden ||
          document.body.dataset.townView === "list" || $("town-card-panel").open ||
          map.classList.contains("tap-preview-active")) return;
      const scale=map.getScreenCTM()?.a;
      if(!scale||!Number.isFinite(scale)||!map.clientWidth)return;
      const v=map.viewBox.baseVal,width=v.width*scale,height=v.height*scale,block=corner();
      const anchors=Array.from(places.values(),place=>{
        const [x1,y1,x2,y2]=place.rect,[x,y]=center(place);
        return {
          place,x:(x-v.x)*scale,y:(y-v.y)*scale,
          inside:x1>=v.x && x2<=v.x+v.width && y1>=v.y && y2<=v.y+v.height,
          footprint:{x:(x1-v.x)*scale-3,y:(y1-v.y)*scale-3,w:(x2-x1)*scale+6,h:(y2-y1)*scale+6}
        };
      });
      const footprints=anchors.filter(a=>overlaps(a.footprint,{x:0,y:0,w:width,h:height}));
      const visible=footprints.filter(a=>a.inside&&!overlaps(a.footprint,block));
      const ids=active ? active.places : [...places.keys()];
      const inView=new Map(visible.map(a=>[a.place.id,a]));
      const fresh=ids.filter(id=>!seen.has(id));
      const pool=active && fresh.length ? fresh : ids;
      const eligible=pool.filter(id=>inView.has(id));
      const unvisited=eligible.filter(id=>!seen.has(id));
      const cycle=unvisited.length?unvisited:eligible;
      previous.disabled=next.disabled=cycle.length<2;
      toggle.disabled=!cycle.length;
      if(!cycle.length)return;
      if(tour.topic!==(active?.id||null)){
        tour.topic=active?.id||null;
        tour.id=null;
      }
      const index=cycle.indexOf(tour.id);
      const start=index<0?(active?0:Math.floor(Math.random()*cycle.length)):index+step;
      const direction=step<0?-1:1;
      for(let i=0;i<cycle.length;i++){
        const id=cycle[(start+i*direction+cycle.length)%cycle.length];
        const anchor=inView.get(id);
        layer.style.display="";
        current=build(anchor.place,width);
        if(!position(anchor,current,footprints,v,scale,block)){clear();continue;}
        tour.id=id;
        if(manual)status.textContent=anchor.place.name+". "+anchor.place.tagline+".";
        if(!tour.paused&&cycle.length>1)rotate(manual);
        return;
      }
    }

    function position(anchor, label, footprints, v, scale, block) {
      const width = v.width * scale, height = v.height * scale;
      const margin = innerWidth > 760 ? 18 : 12;
      const contains=(r,p)=>p.x>r.x&&p.x<r.x+r.w&&p.y>r.y&&p.y<r.y+r.h;
      const overlapArea=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*
        Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
      function placement(a,{w,h}){
        const xmin=margin+w/2,xmax=width-xmin,ymin=margin+h/2,ymax=height-ymin;
        if(xmin>xmax||ymin>ymax)return null;
        let best = null;
        const seen = new Set();
        function add(x,y){
          x=clamp(x,xmin,xmax);y=clamp(y,ymin,ymax);
          const key=Math.round(x)+","+Math.round(y);
          if(seen.has(key))return;seen.add(key);
          const box={x:x-w/2-3,y:y-h/2-3,w:w+6,h:h+6};
          if (contains(box, a) || overlaps(box,block)) return;
          const end={x:clamp(a.x,x-w/2,x+w/2),y:clamp(a.y,y-h/2,y+h/2)};
          if(hitsBox(a,end,block))return;
          const distance=Math.hypot(end.x-a.x,end.y-a.y);
          const depth=Math.min(x-w/2,y-h/2,width-x-w/2,height-y-h/2);
          const covered=footprints.reduce((n,p)=>n+overlapArea(p.footprint,box),0)/(box.w*box.h);
          const topicsCovered=active?footprints.reduce((n,p)=>{
            if(!active.places.includes(p.place.id))return n;
            const area=overlapArea(p.footprint,{x:x-w/2,y:y-h/2,w,h});
            return area>0?n+1+area/(p.footprint.w*p.footprint.h):n;
          },0):0;
          const obscured=footprints.filter(p=>p!==a&&hitsBox(a,end,p.footprint)&&!hitsBox(a,a,p.footprint)).length;
          const centers=footprints.filter(p=>contains(box,p)).length;
          const coversTarget = overlapArea(a.footprint,box) > 0;
          const cost = distance + .35*depth + 180*covered + 60*obscured + 100*centers +
            1500*topicsCovered + (coversTarget ? 20000 : 0);
          if (!best || cost < best.cost) best = {x, y, end, cost};
        }
        const step = Math.max(8, Math.min(width,height)/35);
        for (const x of [xmin,xmax]) {
          add(x,a.y);
          for (let y=ymin; y<=ymax; y+=step) add(x,y);
          add(x,ymax);
        }
        for (const y of [ymin,ymax]) {
          add(a.x,y);
          for (let x=xmin; x<=xmax; x+=step) add(x,y);
        }
        if(active&&(!best||best.cost>=1500)){
          for(const p of footprints){
            if(!active.places.includes(p.place.id))continue;
            const f=p.footprint;
            for(const x of [f.x-w/2-1,f.x+f.w+w/2+1]){
              add(x,a.y);
              for(let y=ymin;y<=ymax;y+=step)add(x,y);
            }
          }
        }
        return best;
      }
      let best=placement(anchor,label);
      if(active){
        for(const limit of [block.x-margin-32,width-2*margin-32,72]){
          if(best&&best.cost<1500)break;
          const option=label.rewrap(limit),candidate=placement(anchor,option);
          if(candidate&&(!best||candidate.cost<best.cost)){
            label.group.remove();
            label.group=option.group;
            best=candidate;
          }else option.group.remove();
        }
      }
      if (!best) return false;
      const {g, line} = label;
      g.setAttribute("transform", `translate(${v.x+best.x/scale} ${v.y+best.y/scale}) scale(${1/scale})`);
      const [x,y] = center(anchor.place);
      const [left,top,right,bottom] = anchor.place.rect;
      const pad = 2/scale;
      const outline = buildings.get(anchor.place.id).points.map(([u,v]) =>
        [u+(u-x)*2*pad/(right-left), v+(v-y)*2*pad/(bottom-top)]);
      ring.setAttribute("points", coordinates(outline));
      const dx = (best.end.x-anchor.x)/scale, dy = (best.end.y-anchor.y)/scale;
      let t = 0;
      for (const [i,[ax,ay]] of outline.entries()) {
        const [bx,by] = outline[(i+1)%outline.length];
        const ex=bx-ax, ey=by-ay, det=dx*ey-dy*ex;
        if (Math.abs(det)<1e-8) continue;
        const alongEdge=((ax-x)*dy-(ay-y)*dx)/det;
        if (alongEdge>=-1e-8 && alongEdge<=1+1e-8)
          t=Math.max(t, ((ax-x)*ey-(ay-y)*ex)/det);
      }
      const ends = {x1:x+dx*t, y1:y+dy*t, x2:x+dx, y2:y+dy};
      halo.setAttribute("d", `M${coordinates(outline)}Z M${ends.x1} ${ends.y1}L${ends.x2} ${ends.y2}`);
      for (const [key,value] of Object.entries(ends)) line.setAttribute(key,value);
      const bounds = map.getBoundingClientRect(), box = g.getBoundingClientRect();
      return box.width && box.height && box.left >= bounds.left+margin-2 &&
        box.right <= bounds.right-margin+2 && box.top >= bounds.top+margin-2 &&
        box.bottom <= bounds.bottom-margin+2;
    }

    function rotate(manual) {
      const hold=3000;
      if(reduced.matches){
        timer=setTimeout(()=>layout(1),hold);
        return;
      }
      const fade = 300, gap = 500;
      const duration = 2*fade + hold;
      animation = layer.animate([
        {opacity:manual?1:0}, {opacity:1, offset:fade/duration},
        {opacity:1, offset:1-fade/duration}, {opacity:0}
      ], {duration, fill:"forwards"});
      animation.onfinish = () => {
        clear();
        timer = setTimeout(()=>layout(1), gap);
      };
    }

    function refresh() {
      clear();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(()=>layout());
    }
    map.addEventListener("pointermove", event => {
      if (event.pointerType === "touch" || pointing) return;
      pointing = true;
      if(!tour.paused)clear();
    });
    map.addEventListener("pointerleave", event => {
      if (event.pointerType === "touch" || !pointing) return;
      pointing = false;
      refresh();
    });
    map.addEventListener("touchstart", () => {
      touching = true;
      animation?.pause();
    }, {passive:true});
    const resume = event => {
      if ([...event.touches].some(t => map.contains(t.target))) return;
      touching = false;
      if (deferred) {
        deferred = false;
        refresh();
      } else animation?.play();
    };
    map.addEventListener("touchend", resume);
    map.addEventListener("touchcancel", resume);
    return {refresh, clear, panel, corner, updateToggle};
  }
  function overviewNavigation(map) {
    const whole=map.getAttribute("viewBox").split(" ").map(Number);
    const [left,top,width,height]=whole;
    map.style.aspectRatio=width+" / "+height;
    map.removeAttribute("aria-hidden");
    map.setAttribute("role","img");
    map.setAttribute("aria-label","Whole-town map");
    map.setAttribute("aria-describedby","town-zoom-hint");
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
      const limit=z>=max-0.000001?", the maximum":z<=min+.000001?(min<1?", fitted to topic":", the whole town"):"";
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
        const target=clamp(number,Math.round(min*100),maximumZoomPercent);
        zoomEntryDirty=false;set(target/100,cx,cy);
        announceZoom(target===number?"":number<min*100?value+"% is below the "+Math.round(min*100)+"% minimum.":value+"% is above the "+maximumZoomPercent+"% maximum.");
      }else announceZoom((value?"“"+value+"”":"An empty entry")+" is not a zoom percentage; zoom is unchanged.");
      syncZoomEntry();zoomEntry.select();
    });
    const hint=node("p","town-zoom-hint");
    hint.append(node("span","town-hint-mouse","Click a building to explore. Scroll or use + and − to zoom, then drag."),
      node("span","town-hint-touch","Tap a building to preview. Tap again for proposals. Pinch to zoom, then drag."));
    hint.id="town-zoom-hint";controls.append(hint);buttons.prepend(level,zoomEntry);
    const zoomLabels=zoomOverviewLabels(map,clearTapPreview);
    const updateDetails=buildingDetails(map);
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
      zoomLabels.refresh();
      return true;
    }
    function showTapPreview(id){
      const place=places.get(id),scale=map.getScreenCTM().a,v=map.viewBox.baseVal;
      if(!place||!scale)return;
      zoomLabels.clear();
      tapPreviewId=id;preview.dataset.labelPlaceId=id;
      preview.setAttribute("aria-hidden","false");preview.setAttribute("tabindex","0");
      preview.setAttribute("aria-label",place.name+": "+place.tagline+". Open proposals.");
      clearHighlight();
      previewFootprint.setAttribute("points",coordinates(buildings.get(place.id).points));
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
      const block=zoomLabels.corner();
      if((x-v.x)*scale+w>block.x&&(y-v.y)*scale<block.h)y=v.y+block.h/scale;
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
    let z=1,cx=left+width/2,cy=top+height/2,max=1,min=1,framing=null;
    const pointers=new Map();
    function set(scale,x,y,framed=false) {
      hideName();clearTapPreview();clearBuildingHighlight();
      z=clamp(scale,min,max);
      const w=width/z,h=height/z;
      const extra=framing&&z!==1?framing:null;
      const farX=extra?Math.max(left+width,extra.cx+width/extra.z/2):left+width;
      const farY=extra?Math.max(top+height,extra.cy+height/extra.z/2):top+height;
      const nearX=extra?Math.min(left,extra.cx-width/extra.z/2):left;
      const nearY=extra?Math.min(top,extra.cy-height/extra.z/2):top;
      cx=framed?x:clamp(x,nearX+w/2,farX-w/2);
      cy=framed?y:clamp(y,nearY+h/2,farY-h/2);
      overviewCamera={z,cx,cy,...(framed?{framed:true}:{})};
      map.setAttribute("viewBox",[cx-w/2,cy-h/2,w,h].join(" "));
      map.classList.toggle("is-zoomed",!framed&&z>1.000001);
      map.classList.toggle("close-detail",z>=2.5);
      updateDetails(map.getScreenCTM()?.a);
      minus.setAttribute("aria-disabled",String(z<=min+.000001));
      plus.setAttribute("aria-disabled",String(z>=max-0.000001));
      level.textContent=Math.round(z/phoneDefaultZoom*100)+"%";
      if(!zoomEntryDirty||document.activeElement!==zoomEntry)syncZoomEntry();
      zoomLabels.refresh();
      overviewNavigationState?.overlay.refresh();
    }
    function refresh() {
      if(!map.isConnected||!map.clientWidth)return;
      const base=map.getScreenCTM().a/z;
      max=innerWidth>760?maximumZoomPercent/100:
        Math.min(phoneDefaultZoom*maximumZoomPercent/100,Math.max(phoneDefaultZoom,topicScaleLimit(sheetWidth(host.clientWidth))/base));
      zoomLabels.panel.hidden=!!active&&innerWidth>760;
      framing=active?topicFrame(active,map,zoomLabels.corner()):null;
      min=Math.min(1,framing?.z??1);
      zoomEntry.setAttribute("aria-label","Map zoom percentage, "+Math.round(min*100)+" to 1000");
      const camera=overviewCamera&&!overviewCamera.framed?overviewCamera:framing;
      set(camera?.z||1,camera?.cx??left+width/2,camera?.cy??top+height/2,camera?.framed);
    }
    function world(p) { return new DOMPoint(p.x,p.y).matrixTransform(map.getScreenCTM().inverse()); }
    function midpoint(a,b) {return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
    function zoom(factor,at) {
      const next=clamp(z*factor,min,max);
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
          const next=clamp(z*newDistance/oldDistance,min,max);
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
      if(touchMode!=="page"&&(map.classList.contains("is-zoomed")||points.length>1||touchMode==="map")){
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
          const next=clamp(z*newDistance/oldDistance,min,max);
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
    return {controls,buttons,refresh,zoomLabels};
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
    const summary=$("town-visited-summary");summary.hidden=!seen.size;summary.dataset.progress=seen.size+"/"+places.size;summary.textContent=seen.size+" / "+places.size+" visited";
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
    host.querySelectorAll(".topic-callout,.mobile-map-callout,.interactive-overview polygon[data-place-id][tabindex]").forEach(el=>topicVisitState(el,el.dataset.labelPlaceId||el.dataset.placeId));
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
    status.textContent=active?active.name+". "+active.places.length+" places.":"Whole town.";
    document.dispatchEvent(new CustomEvent("town:topic",{detail:{id:active?.id||null}}));
    if(options.focus!==false&&document.body.dataset.townView!=="list")host.querySelector(active?'.atlas-topic-button[data-topic-id="'+active.id+'"]':".atlas-topic-button")?.focus({preventScroll:true});
    return true;
  }
  function render(){
    if(mapFailed)return false;
    try{renderMap();return true;}catch(error){
      mapFailed=true;window.TOWN_EXPLORER=null;overviewResize?.disconnect();topicScrollResize?.disconnect();
      overviewNavigationState?.navigation.buttons.remove();
      $("main").append($("town-map-key"));host.replaceChildren();
      status.textContent="The map could not load. You can still explore the places in List view.";
      document.dispatchEvent(new CustomEvent("town:map-unavailable",{detail:{visited:[...seen],topic:active?.id||null}}));
      return false;
    }
  }
  function updateTopicUI(){
    const listMode=document.body.dataset.townView==="list";
    $("town-view-title").textContent=active?active.name:"Explore the town";
    $("town-view-hint").textContent=listMode?"Choose a topic, then a place.":mapHint(active);
    $("town-map-key").hidden=listMode;
    host.querySelectorAll(".atlas-topic-button").forEach(b=>{
      const selected=b.dataset.topicId===active?.id;b.setAttribute("aria-pressed",String(selected));b.classList.toggle("is-selected",selected);
    });
  }
  function renderMap(){
    clearHighlight();
    overviewResize?.disconnect();topicScrollResize?.disconnect();
    const topicScroll=host.querySelector(".atlas-topics")?.scrollTop||0;
    overviewNavigationState?.navigation.zoomLabels.clear();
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
    const navigation=overviewNavigation(map),overlay=topicOverlay(map);
    overviewNavigationState?.navigation.buttons.remove();
    $("town-exploration").after(navigation.buttons);
    overviewNavigationState={navigation,overlay,sizeTopicDirectory};
    map.id="town-whole-drawing";
    nav.setAttribute("aria-label","Choose a topic");
    overview.append(map,navigation.zoomLabels.panel,navigation.controls,topicTitle,directory,$("town-map-key"));host.append(overview);
    topics.forEach(t=>{
      const b=node("button","atlas-topic-button");b.type="button";b.dataset.topicId=t.id;
      b.append(icon(t.icon),node("span","",t.name),node("small","",t.places.length+" places"));
      b.addEventListener("click",()=>{if(!choose(active?.id===t.id?null:t.id,{focus:false}))return;
        if(innerWidth<=760&&active){
          map.focus({preventScroll:true});
          window.scrollTo({top:0,behavior:"instant"});
        }
      });nav.append(b);
    });
    nav.scrollTop=topicScroll;
    topicScrollResize=new ResizeObserver(sizeTopicDirectory);
    for(const element of [nav,rail,map,navigation.controls,$("site-header"),document.querySelector(".town-layout-bar")]){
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
    const rotation=old?.dataset.rotation;
    const topicNav=old?.dataset.topicNav;
    if(!render())return;
    if(rotation&&!overviewNavigationState.navigation.zoomLabels.panel.hidden){
      host.querySelector('[data-rotation="'+rotation+'"]')?.focus({preventScroll:true});
    }else if(!$("town-card-panel").open&&document.body.dataset.townView!=="list"&&topicNav){
      host.querySelector('[data-topic-nav="'+topicNav+'"]')?.focus({preventScroll:true});
    }else if(!$("town-card-panel").open&&document.body.dataset.townView!=="list"&&zoomControl){
      const group=overviewNavigationState.navigation.buttons;
      const match=Array.from(group.children).find(b=>b.getAttribute("aria-label")===zoomControl);
      (match?.getClientRects().length?match:group.querySelector("button")).focus({preventScroll:true});
    }else if(!$("town-card-panel").open&&document.body.dataset.townView!=="list"&&wasMap){
      const replacement=old?.isConnected?old:id?(host.querySelector('.topic-callout[data-label-place-id="'+id+'"]:not([style*="none"])')||host.querySelector('.interactive-overview polygon[data-place-id="'+id+'"][tabindex]')||host.querySelector(".interactive-overview")):topic?host.querySelector('.atlas-topic-button[data-topic-id="'+topic+'"]'):overviewFocused?host.querySelector(".interactive-overview"):null;
      replacement?.focus({preventScroll:true});
    }
  }
  $("town-fit").addEventListener("click",()=>{
    if(mapFailed)return;
    const phoneMap=innerWidth<=760&&document.body.dataset.townView!=="list";
    if(choose(null,{focus:!phoneMap})&&phoneMap){
      host.querySelector(".interactive-overview")?.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:"instant"});
    }
  });
  $("town-reset").addEventListener("click",()=>{if(mapFailed)return;clearCelebration();seen.clear();selected=null;delete $("town-card-panel").dataset.celebrate;try{localStorage.removeItem(key);}catch(_){}updateProgress();overviewNavigationState?.navigation.zoomLabels.refresh();status.textContent="Progress cleared. Choose a topic or place to explore.";});
  document.addEventListener("town:cards-close",event=>{
    if(mapFailed)return;
    const reader=$("town-card-panel");
    if(reader.dataset.celebrate==="pending"){delete reader.dataset.celebrate;event.detail.completed=true;celebrate();completion.focus({preventScroll:true});return;}
    if(document.body.dataset.townView==="list")return;
    overviewNavigationState?.navigation.zoomLabels.refresh();
    if(origin?.isConnected&&host.contains(origin)&&origin.getClientRects().length)origin.focus({preventScroll:true});
    else host.querySelector(".interactive-overview")?.focus({preventScroll:true});
  });
  window.TOWN_EXPLORER={openPlace:visit,chooseTopic:choose,showAll:(options={})=>choose(null,{focus:false,...options,camera:options.initialCamera&&innerWidth<=760?{z:phoneDefaultZoom}:options.camera??null}),fit,getState:()=>({topic:active?.id||null,place:selected,camera:overviewCamera,visited:[...seen]})};
  let resize,layoutWidth=innerWidth;
  window.addEventListener("resize",()=>{clearTimeout(resize);resize=setTimeout(()=>{if(innerWidth===layoutWidth){overviewNavigationState?.sizeTopicDirectory();return;}layoutWidth=innerWidth;fit();},150);});
  document.addEventListener("town:before-place", () => overviewNavigationState?.navigation.zoomLabels.clear());
  document.addEventListener("visibilitychange", () => overviewNavigationState?.navigation.zoomLabels.refresh());
  reduced.addEventListener("change", () => {
    if (reduced.matches) clearCelebration();
    tour.paused=reduced.matches;
    overviewNavigationState?.navigation.zoomLabels.updateToggle();
    overviewNavigationState?.navigation.zoomLabels.refresh();
  });
  if(document.fonts?.ready)document.fonts.ready.then(fit);
  new MutationObserver(fit).observe(document.documentElement,{attributes:true,attributeFilter:["data-text-size"]});
  render();
})();
