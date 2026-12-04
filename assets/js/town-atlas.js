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
  try { const saved=JSON.parse(localStorage.getItem(key) || "[]"); if(Array.isArray(saved)) saved.forEach(id => { const current=data.retiredPlaces?.[id] || id; if (places.has(current)) seen.add(current); }); } catch (_) {}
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
  const highlightClasses=["destination-highlight","preview-match","preview-detail"];
  function clearHighlight(){
    if(!highlighted)return;
    highlighted.elements.forEach(e=>e.classList.remove(...highlightClasses));
    highlighted=null;
  }
  function highlightTarget(el){
    const control=el?.closest?.(".pin,.place-key,.footprint-hit,[data-label-place-id],.atlas-topic-button,[data-owner]");
    if(!control||!host.contains(control))return null;
    if(control.matches(".atlas-topic-button"))return {scope:control.closest(".atlas-overview-layout"),topic:control.dataset.topicId};
    const id=control.dataset.placeId||control.dataset.labelPlaceId||control.dataset.owner;
    if(!places.has(id))return null;
    const scope=control.closest(".sheet,.atlas-overview-layout");
    if(!scope||(scope.matches(".sheet")&&control.hasAttribute("data-owner")))return null;
    return {scope,id};
  }
  function sameHighlight(a,b){return !!a&&!!b&&a.scope===b.scope&&a.id===b.id&&a.topic===b.topic;}
  function setHighlight(target,source){
    if($("town-card-panel").open)target=null;
    if(sameHighlight(target,highlighted)){highlighted.source=source;return;}
    clearHighlight();
    if(!target)return;
    const {scope,id,topic}=target,elements=[];
    function mark(el,cls){if(el){el.classList.add(cls);elements.push(el);}}
    if(topic){
      const ids=new Set(topics.find(t=>t.id===topic).places);
      scope.querySelectorAll(".interactive-overview [data-owner]").forEach(e=>{
        if(ids.has(e.dataset.owner))mark(e,e.hasAttribute("data-place-id")?"preview-match":"preview-detail");
      });
    }else if(scope.matches(".atlas-overview-layout")){
      scope.querySelectorAll('.interactive-overview [data-owner="'+id+'"]').forEach(e=>mark(e,"destination-highlight"));
      mark(scope.querySelector('.atlas-topic-button[data-topic-id="'+membership.get(id).id+'"]'),"destination-highlight");
    }else{
      scope.querySelectorAll('[data-place-id="'+id+'"]').forEach(e=>mark(e,"destination-highlight"));
    }
    highlighted={...target,source,elements};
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
  const regionLetter = index => String.fromCharCode(65+index);
  function mapOverview(groups,mini) {
    const v=[data.bounds[0],data.bounds[1],data.bounds[2]-data.bounds[0],data.bounds[3]-data.bounds[1]];
    const map=drawing(active?active.places:[],v,true,!mini);map.classList.add("overview-map");
    if(mini)map.classList.add("mini-map");
    const half=240, clearance=half*2+55, anchors=groups.map(g=>{
      const r=bounds(g,30);return {r,x:(r[0]+r[2])/2,y:(r[1]+r[3])/2};
    });
    anchors.forEach(({r,x,y})=>{
      map.append(svg("rect",{x:r[0],y:r[1],width:r[2]-r[0],height:r[3]-r[1],rx:25,fill:"#146b681b",stroke:"#146b68","stroke-width":28,class:"locator-region-outline"}));
      map.append(svg("circle",{cx:x,cy:y,r:45,fill:"#183b42",stroke:"white","stroke-width":12,class:"locator-anchor"}));
    });
    const badges=[];
    anchors.forEach(({x,y},i)=>{
      const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
      const options=[[0,0],[0,-clearance],[clearance,0],[0,clearance],[-clearance,0],
        [clearance,-clearance],[-clearance,-clearance],[clearance,clearance],[-clearance,clearance]];
      const [bx,by]=options.map(([dx,dy])=>[clamp(x+dx,v[0]+half+25,v[0]+v[2]-half-25),clamp(y+dy,v[1]+half+25,v[1]+v[3]-half-25)])
        .find(([px,py])=>!badges.some(([qx,qy])=>Math.abs(px-qx)<clearance&&Math.abs(py-qy)<clearance)) || [x,y];
      badges.push([bx,by]);
      if(bx!==x||by!==y)map.append(svg("path",{d:`M${x} ${y}L${bx} ${by}`,stroke:"#183b42","stroke-width":35,fill:"none",class:"locator-leader"}));
    });
    badges.forEach(([x,y],i)=>{
      const letter=regionLetter(i),g=svg("g",{"data-locator-region":letter,class:"locator-badge"});
      g.append(svg("rect",{x:x-half,y:y-half,width:half*2,height:half*2,rx:52,fill:"#183b42",stroke:"white","stroke-width":32}));
      const t=svg("text",{x,y:y+122,"font-size":360,"font-weight":800,fill:"#fff","text-anchor":"middle"});t.textContent=letter;g.append(t);map.append(g);
    });
    return map;
  }
  let overviewCamera=null,overviewResize=null;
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
    const minus=button("−","Zoom out",()=>zoom(1/1.5));
    const plus=button("+","Zoom in",()=>zoom(1.5));
    const reset=button("Fit town","Reset map to fit",()=>set(1,left+width/2,top+height/2));
    const level=node("span","town-zoom-level","100%");
    const hint=node("p","town-zoom-hint");
    hint.append(node("span","town-hint-mouse","Click a building to explore. Use + or − to zoom, then drag to move."),
      node("span","town-hint-touch","Tap a building to explore. Pinch to zoom. Drag when zoomed in; otherwise swipe to scroll."));
    hint.id="town-zoom-hint";controls.append(level,hint);
    buttons.classList.add("town-zoom-overlay");
    const NAMES_AT=1.5*1.5,NAME_PX=12;
    const names=svg("g",{class:"overview-names","aria-hidden":"true"});
    const labels=[...places.values()].map(p=>{const [x,y]=center(p),t=svg("text",{x,y,"text-anchor":"middle","dominant-baseline":"middle",class:"overview-name","data-label-place-id":p.id});t.textContent=p.name;names.append(t);
      return {id:p.id,t,x,y,area:Math.abs((p.rect[2]-p.rect[0])*(p.rect[3]-p.rect[1]))};}).sort((a,b)=>b.area-a.area);
    map.append(names);
    const labelById=new Map(labels.map(l=>[l.id,l.t]));
    const targetPlace=el=>{
      const d=el.closest("[data-label-place-id],[data-owner]")?.dataset;
      return d?.labelPlaceId||d?.owner;
    };
    const hover=svg("g",{class:"overview-hover-name","pointer-events":"none","aria-hidden":"true",visibility:"hidden"});
    const hoverBox=svg("rect",{rx:5,fill:"var(--paper-raised)",stroke:"var(--line-control)","stroke-width":1});
    const hoverText=svg("text",{fill:"var(--ink)","font-family":"var(--sans)","font-size":14,"font-weight":650,"dominant-baseline":"middle"});
    hover.append(hoverBox,hoverText);map.append(hover);
    let hoverId=null,hoverWidth=0,hoverHeight=0;
    function hideName(){hoverId=null;hover.setAttribute("visibility","hidden");}
    function clearBuildingHighlight(){
      if(highlighted?.scope===map.closest(".atlas-overview-layout")&&highlighted.id)clearHighlight();
    }
    function showName(e){
      const id=targetPlace(e.target);
      if(e.pointerType==="touch"||!places.has(id)||$("town-card-panel").open||
        (map.classList.contains("show-names")&&!labelById.get(id).classList.contains("name-hidden"))){hideName();return;}
      const scale=map.getScreenCTM().a,v=map.viewBox.baseVal,p=world({x:e.clientX,y:e.clientY});
      if(hoverId!==id){
        const maxTextWidth=Math.max(1,v.width*scale-24),lines=[];let line="",textWidth=0;
        for(const word of places.get(id).name.split(" ")){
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
    let lastNameSize=0;
    function placeNames(size) {
      if(size===lastNameSize)return;
      lastNameSize=size;
      const boxes=[],overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
      for(const l of labels){
        l.t.classList.remove("name-hidden");
        l.t.setAttribute("x",l.x);l.t.setAttribute("y",l.y);
      }
      const measured=labels.map(l=>l.t.getBBox());
      for(const [i,l] of labels.entries()){
        const b=measured[i],pad=size*.2,footprint=places.get(l.id).rect;
        const box=[b.x-pad,b.y-pad,b.x+b.width+pad,b.y+b.height+pad];
        const conflicts=r=>boxes.some(q=>overlap(r,q))||data.places.some(p=>p.id!==l.id&&overlap(r,p.rect));
        let offset=[0,0];
        if(conflicts(box)){
          const candidates=[[0,footprint[3]-box[1]+pad],[0,footprint[1]-box[3]-pad],
            [footprint[2]-box[0]+pad,0],[footprint[0]-box[2]-pad,0]];
          offset=candidates.find(([dx,dy])=>Math.hypot(dx,dy)<=size*3&&
            !conflicts([box[0]+dx,box[1]+dy,box[2]+dx,box[3]+dy]));
        }
        l.t.classList.toggle("name-hidden",!offset);
        if(offset){
          const [dx,dy]=offset;l.t.setAttribute("x",l.x+dx);l.t.setAttribute("y",l.y+dy);
          boxes.push([box[0]+dx,box[1]+dy,box[2]+dx,box[3]+dy]);
        }
      }
    }
    let base=0;
    const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
    let z=1,cx=left+width/2,cy=top+height/2,max=1;
    const pointers=new Map();
    function set(scale,x,y) {
      hideName();clearBuildingHighlight();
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
      level.textContent=Math.round(z*100)+"%";
      map.classList.toggle("show-names",z>1.000001&&z>=Math.min(NAMES_AT,max)-0.000001);
      if(base){const size=NAME_PX/(base*z);map.style.setProperty("--overview-name-size",size+"px");if(map.classList.contains("show-names"))placeNames(size);}
    }
    function refresh() {
      if(!map.isConnected||!map.clientWidth)return;
      base=map.getScreenCTM().a/z;
      max=Math.max(1,topicScaleLimit(sheetWidth(host.clientWidth))/base);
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
      if(!e.ctrlKey&&!e.metaKey)return;
      e.preventDefault();
      const amount=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?map.clientHeight:1);
      zoom(Math.exp(clamp(-amount*.003,-2,2)),{x:e.clientX,y:e.clientY});
    },{passive:false});
    let tap=null,blankTaps=0;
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
      if(hit&&hit===t.place){blankTaps=0;visit(t.place,{overview:true});}
      else if(!hit&&!t.place)blankTaps++;
      else blankTaps=0;
    });
    map.addEventListener("pointercancel",e=>{if(e.pointerType!=="touch"){tap=null;blankTaps=0;}});
    map.addEventListener("pointerleave",()=>{hideName();clearBuildingHighlight();});
    for(const type of ["pointerup","pointercancel","lostpointercapture"])map.addEventListener(type,end);
    let touchMode=null,touchTap=null,touchBefore=[];
    const mapTouches=e=>[...e.touches].filter(t=>map.contains(t.target)).map(t=>({
      id:t.identifier,x:t.clientX,y:t.clientY,place:targetPlace(t.target)
    }));
    function clearTouch(){touchMode=null;touchTap=null;touchBefore=[];map.classList.remove("is-dragging");}
    function claimTouch(e){
      if(!e.cancelable){touchMode="page";touchTap=null;map.classList.remove("is-dragging");return false;}
      e.preventDefault();touchMode="map";map.classList.add("is-dragging");return true;
    }
    map.addEventListener("touchstart",e=>{
      const points=mapTouches(e);
      if(!touchMode){
        hideName();clearBuildingHighlight();blankTaps=0;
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
          touchMode="page";touchTap=null;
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
      if(hit&&hit===t.place){map.focus({preventScroll:true});visit(hit,{overview:true});}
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
      const step=64;
      const actions={"+":()=>zoom(1.5),"=":()=>zoom(1.5),"-":()=>zoom(1/1.5),Home:()=>set(1,left+width/2,top+height/2),
        ArrowLeft:()=>move(step,0),ArrowRight:()=>move(-step,0),ArrowUp:()=>move(0,step),ArrowDown:()=>move(0,-step)};
      if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();}
    });
    return {controls,buttons,refresh};
  }
  function visit(id, options={}) {
    const p=places.get(id); if(!p)return false;
    const dialog=$("town-card-panel"), first=!seen.has(id);
    const overview=!active&&(options.overview||(dialog.open&&document.body.dataset.townView==="map"));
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
  function keyButton(p,number) {
    const b=node("button","place-key");b.type="button";b.dataset.placeId=p.id;
    b.append(node("span","ordinal",number),icon(p.icon),node("span","",p.name),node("span","visited",seen.has(p.id)?"✓":""));
    b.setAttribute("aria-label",p.name+(seen.has(p.id)?", visited":""));
    b.addEventListener("click",()=>visit(p.id));return b;
  }
  const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  function sheet(items,width,index,numberById) {
    const f=frame(items,width),[x,y]=f.view;
    const section=node("article","sheet");section.dataset.region=items[0].region;section.dataset.locatorRegion=regionLetter(index);
    const head=node("header","sheet-head"),ht=node("div"),heading=node("h2","",items[0].region);
    heading.tabIndex=-1;heading.id="town-region-"+regionLetter(index);
    ht.append(heading,node("small","",items.length+" "+(items.length===1?"destination":"destinations")));
    head.append(node("span","sheet-no",regionLetter(index)),ht);section.append(head);
    const map=node("div","sheet-map");map.style.height=f.height+"px";
    map.setAttribute("aria-label",items[0].region+" map. Select a numbered building to read its proposals.");
    const picture=drawing(items.map(p=>p.id),f.view);
    map.append(picture);
    const project=(a,b)=>[(a-x)*f.scale,(b-y)*f.scale];
    const occupied=[],slots=[],anchors=items.map(p=>project(...center(p)));
    function markerSlot(cx,cy,i){
      const margin=23,within=(a,b)=>a>=margin&&a<=width-margin&&b>=margin&&b<=f.height-margin;
      const free=(a,b)=>within(a,b)&&!slots.some(([u,v])=>Math.abs(a-u)<46&&Math.abs(b-v)<46);
      if(free(cx,cy))return [cx,cy];
      let best=null,distance=Infinity;
      for(let b=margin;b<=f.height-margin;b+=4)for(let a=margin;a<=width-margin;a+=4){
        if(!free(a,b))continue;
        const obscures=anchors.slice(i+1).some(([u,v])=>Math.abs(a-u)<46&&Math.abs(b-v)<46);
        const d=(a-cx)**2+(b-cy)**2+(obscures?46**2:0);
        if(d<distance){best=[a,b];distance=d;}
      }
      return best||[cx,cy];
    }
    items.forEach((p,i)=>{
      const a=project(p.rect[0],p.rect[1]), b=project(p.rect[2],p.rect[3]);
      occupied.push({x:a[0]-3,y:a[1]-3,w:b[0]-a[0]+6,h:b[1]-a[1]+6});
      const [cx,cy]=anchors[i],[mx,my]=markerSlot(cx,cy,i);slots.push([mx,my]);
      occupied.push({x:mx-23,y:my-23,w:46,h:46});
      const hit=svg("polygon",{points:coordinates(boxPoints(p.rect)),class:"footprint-hit","data-place-id":p.id});
      hit.addEventListener("click",()=>{map.querySelector('.pin[data-place-id="'+p.id+'"]')?.focus({preventScroll:true});visit(p.id);});picture.append(hit);
      if(mx!==cx||my!==cy){
        const [ax,ay]=center(p);
        picture.append(svg("line",{x1:ax,y1:ay,x2:x+mx/f.scale,y2:y+my/f.scale,stroke:"var(--ink)","stroke-width":1.5,"vector-effect":"non-scaling-stroke","pointer-events":"none","data-marker-for":p.id}));
        picture.append(svg("circle",{cx:ax,cy:ay,r:2.5/f.scale,fill:"var(--ink)","pointer-events":"none"}));
      }
      const pin=node("button","pin");pin.type="button";pin.dataset.placeId=p.id;pin.title=p.name;pin.setAttribute("aria-label",p.name);pin.setAttribute("aria-pressed",String(seen.has(p.id)));
      pin.style.left=mx+"px";pin.style.top=my+"px";pin.append(node("span","pin-disc",numberById.get(p.id)));
      pin.dataset.number=numberById.get(p.id);pin.addEventListener("click",()=>visit(p.id));map.append(pin);
    });
    section.append(map);
    const legend=node("div","key");legend.setAttribute("role","group");legend.setAttribute("aria-label","Destinations in this map");
    section.append(node("h3","sheet-key-title","Destinations in this map"));
    items.forEach(p=>legend.append(keyButton(p,numberById.get(p.id))));section.append(legend);
    requestAnimationFrame(()=>{
      if(!map.isConnected)return;
      items.forEach(p=>{
        const el=node("span","map-name",p.name);el.setAttribute("aria-hidden","true");el.dataset.labelPlaceId=p.id;map.append(el);
        let press=null,dragged=false;
        el.addEventListener("pointerdown",e=>{press={x:e.clientX,y:e.clientY};dragged=false;});
        const moved=e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>6)dragged=true;};
        el.addEventListener("pointermove",moved);
        el.addEventListener("pointerup",e=>{moved(e);press=null;});
        el.addEventListener("pointerleave",()=>{if(press){dragged=true;press=null;}});
        el.addEventListener("pointercancel",()=>{dragged=true;press=null;});
        el.addEventListener("click",()=>{if(dragged)return;const pin=map.querySelector('.pin[data-place-id="'+p.id+'"]');pin.focus({preventScroll:true});pin.click();});
        const w=el.offsetWidth,h=el.offsetHeight,[cx,cy]=project(...center(p));
        const a=project(p.rect[0],p.rect[1]),b=project(p.rect[2],p.rect[3]);
        const opts=[{x:cx-w/2,y:b[1]+6},{x:cx-w/2,y:a[1]-h-6},{x:b[0]+6,y:cy-h/2},{x:a[0]-w-6,y:cy-h/2}];
        const pos=opts.map(c=>({...c,w,h})).find(c=>c.x>=4&&c.y>=4&&c.x+w<=width-4&&c.y+h<=f.height-4&&!occupied.some(r=>intersects(c,r)));
        if(pos){el.style.left=pos.x+"px";el.style.top=pos.y+"px";occupied.push(pos);}else el.remove();
      });
    });
    return section;
  }
  function updateProgress(){
    const summary=$("town-visited-summary");summary.hidden=!seen.size;summary.textContent=seen.size+" / "+places.size+" visited";
    completion.hidden=seen.size!==places.size||$("town-card-panel").dataset.celebrate==="pending";
    ["bills","amendments"].forEach(field=>{
      const ids=new Set();seen.forEach(id=>places.get(id)[field].forEach(v=>ids.add(v)));
      $(field==="bills"?"town-bill-count":"town-amendment-count").textContent=ids.size+" / "+data.totals[field];
    });
    $("town-place-count").textContent=seen.size+" / "+places.size;
    host.querySelectorAll(".pin,.place-key").forEach(b=>{const yes=seen.has(b.dataset.placeId),p=places.get(b.dataset.placeId);b.setAttribute("aria-label",p.name+(yes?", visited":""));if(b.classList.contains("pin"))b.setAttribute("aria-pressed",String(yes));else b.querySelector(".visited").textContent=yes?"✓":"";});
    document.querySelectorAll("#town-map .map-drawing [data-owner], .town-layout-heading .locator [data-owner]").forEach(e=>{
      const id=e.dataset.owner,yes=seen.has(id),selectedTopic=active?.places.includes(id);
      if(e.dataset.colorable)e.style.fill=yes?material(id):"#fff";
      e.classList.toggle("inactive",!yes&&!selectedTopic);
    });
    host.querySelectorAll(".atlas-topic-button").forEach(b=>{const t=topics.find(t=>t.id===b.dataset.topicId),count=t.places.filter(id=>seen.has(id)).length;b.querySelector("small").textContent=count===t.places.length?"✓ Explored":count?count+" / "+t.places.length+" visited":t.places.length+" places";b.classList.toggle("is-explored",count===t.places.length);});
    document.dispatchEvent(new CustomEvent("town:visits",{detail:{visited:[...seen]}}));
  }
  function choose(id, options={}) {
    active=topics.find(t=>t.id===id)||null;selected=null;overviewCamera=options.camera||null;
    if(active)try{localStorage.setItem("town-last-topic-v1",active.id);}catch(_){}
    if(!render())return false;
    status.textContent=active?active.name+". "+active.places.length+" places.":"Choose a building or topic to explore.";
    document.dispatchEvent(new CustomEvent("town:topic",{detail:{id:active?.id||null}}));
    if(options.focus!==false&&document.body.dataset.townView!=="list")host.querySelector(active?".pin":".atlas-topic-button")?.focus({preventScroll:true});
    return true;
  }
  function render(){
    if(mapFailed)return false;
    try{renderMap();return true;}catch(error){
      mapFailed=true;window.TOWN_EXPLORER=null;overviewResize?.disconnect();
      $("main").append($("town-map-key"));host.replaceChildren();document.querySelector(".town-layout-heading > .locator")?.remove();
      status.textContent="The map could not load. You can still explore the places in List view.";
      document.dispatchEvent(new CustomEvent("town:map-unavailable",{detail:{visited:[...seen],topic:active?.id||null}}));
      return false;
    }
  }
  function renderMap(){
    clearHighlight();
    overviewResize?.disconnect();
    $("main").append($("town-map-key"));
    host.replaceChildren();
    document.querySelector(".town-layout-heading > .locator")?.remove();
    $("town-view-title").textContent=active?active.name:"Explore the town";
    const listMode=document.body.dataset.townView==="list";
    $("town-view-hint").textContent=listMode?"Choose a topic, then a place.":active?active.places.length+" places. Choose a numbered building or its name beneath the map.":"Choose a building on the map or explore by topic.";
    $("town-map-key").hidden=!!active||document.body.dataset.townView==="list";
    if(!active){
      const overview=node("div","atlas-overview-layout"), map=mapOverview([],false), nav=node("nav","atlas-topics");
      const navigation=overviewNavigation(map);
      map.id="town-whole-drawing";
      const jump=node("button","atlas-map-jump","Jump to the map ↓");
      jump.type="button";jump.setAttribute("aria-controls",map.id);
      jump.addEventListener("click",()=>{
        map.focus({preventScroll:true});
        (innerWidth<=760?navigation.buttons:map).scrollIntoView({block:"start",behavior:"instant"});
      });
      nav.setAttribute("aria-label","Choose a topic");nav.append(jump);
      if(innerWidth<=760)overview.append(nav,navigation.buttons,map);
      else overview.append(map,navigation.buttons,nav);
      overview.append(navigation.controls,$("town-map-key"));host.append(overview);
      navigation.refresh();
      overviewResize=new ResizeObserver(navigation.refresh);overviewResize.observe(map);
      topics.forEach(t=>{const b=node("button","atlas-topic-button");b.type="button";b.dataset.topicId=t.id;b.append(icon(t.icon),node("span","",t.name),node("small","",t.places.length+" places"));b.addEventListener("click",event=>{if(!choose(t.id))return;if(event.detail===0)host.querySelector(".pin")?.scrollIntoView({block:"center",behavior:"instant"});else if(innerWidth<=760)document.querySelector(".town-layout-bar")?.scrollIntoView({block:"start",behavior:"instant"});});nav.append(b);

      });
    }else{
      const grid=node("div","panel-grid"), locator=node("figure","locator");host.append(grid);
      if(!listMode)document.querySelector(".town-layout-heading").append(locator);
      const width=sheetWidth(grid.clientWidth||host.clientWidth||innerWidth-24);
      const regions=topicRegions(active);
      const numberById=new Map(active.places.map((id,i)=>[id,i+1]));
      const sheets=regions.map((region,i)=>sheet(region,width,i,numberById));
      grid.append(...sheets);
      const adjacent=topics[(topics.indexOf(active)+1)%topics.length];
      const topicNav=node("nav","atlas-topic-navigation");
      topicNav.setAttribute("aria-label","Topic navigation");
      function onward(label,id,kind){
        const button=node("button","atlas-topic-navigation-button",label);button.type="button";button.dataset.topicNav=kind;
        button.addEventListener("click",()=>{
          if(!choose(id,{focus:false}))return;
          $("town-view-title").focus({preventScroll:true});
          document.querySelector(".town-layout-bar").scrollIntoView({block:"start",behavior:"instant"});
        });
        return button;
      }
      topicNav.append(onward("Whole town",null,"whole"),onward("Next topic: "+adjacent.name,adjacent.id,"next"));
      host.append(topicNav);
      const miniature=mapOverview(regions,true),jumps=node("div","locator-jumps");
      jumps.setAttribute("role","group");jumps.setAttribute("aria-label","Jump to a regional map");
      miniature.querySelectorAll(".locator-badge").forEach((badge,i)=>{
        const section=sheets[i],letter=regionLetter(i),heading=section.querySelector("h2");
        const jump=()=>{heading.focus({preventScroll:true});section.scrollIntoView({block:"start",behavior:"instant"});};
        badge.addEventListener("click",jump);
        const button=node("button","locator-jump",letter);button.type="button";button.dataset.regionJump=letter;
        button.setAttribute("aria-label","Region "+letter+": "+section.dataset.region);
        button.setAttribute("aria-controls",heading.id);
        button.title=section.dataset.region;
        button.addEventListener("click",jump);jumps.append(button);
      });
      locator.append(miniature,jumps,node("figcaption","","Choose a letter to jump to its region. Numbers mark destinations."));
    }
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
    const old=document.activeElement,id=old?.dataset.placeId,topic=old?.dataset.topicId,zoomControl=old?.closest(".town-zoom-buttons")?old.getAttribute("aria-label"):null,overviewFocused=old?.classList.contains("interactive-overview"),marker=old?.classList.contains("pin"),wasMap=host.contains(old);
    const regionJump=old?.dataset.regionJump,regionHeading=old?.matches(".sheet h2")?old.id:null,mapJump=old?.matches(".atlas-map-jump"),topicNav=old?.dataset.topicNav;
    if(!render())return;
    if(!$("town-card-panel").open&&document.body.dataset.townView!=="list"&&(regionJump||regionHeading)){
      const replacement=regionJump?document.querySelector('.locator-jump[data-region-jump="'+regionJump+'"]'):$(regionHeading);
      replacement?.focus({preventScroll:true});
    }else if(!$("town-card-panel").open&&document.body.dataset.townView!=="list"&&mapJump){
      const jump=host.querySelector(".atlas-map-jump");
      (jump?.getClientRects().length?jump:host.querySelector(".interactive-overview"))?.focus({preventScroll:true});
    }else if(!$("town-card-panel").open&&document.body.dataset.townView!=="list"&&topicNav){
      host.querySelector('[data-topic-nav="'+topicNav+'"]')?.focus({preventScroll:true});
    }else if(!$("town-card-panel").open&&document.body.dataset.townView!=="list"&&wasMap){
      const replacement=old?.isConnected?old:id?host.querySelector((marker?".pin":".place-key")+'[data-place-id="'+id+'"]'):topic?host.querySelector('.atlas-topic-button[data-topic-id="'+topic+'"]'):overviewFocused?host.querySelector(".interactive-overview"):zoomControl?Array.from(host.querySelectorAll(".town-zoom-button")).find(b=>b.getAttribute("aria-label")===zoomControl):null;
      replacement?.focus({preventScroll:true});
    }
  }
  $("town-fit").addEventListener("click",()=>{if(!mapFailed)choose(null);});
  $("town-reset").addEventListener("click",()=>{if(mapFailed)return;clearCelebration();seen.clear();selected=null;delete $("town-card-panel").dataset.celebrate;try{localStorage.removeItem(key);}catch(_){}updateProgress();status.textContent="Progress cleared. Choose a topic or place to explore.";});
  document.addEventListener("town:cards-close",event=>{
    if(mapFailed)return;
    const reader=$("town-card-panel");
    if(reader.dataset.celebrate==="pending"){delete reader.dataset.celebrate;event.detail.completed=true;celebrate();completion.focus({preventScroll:true});return;}
    if(document.body.dataset.townView==="list")return;
    if(!active){host.querySelector(".interactive-overview")?.focus({preventScroll:true});return;}
    const target=origin?.isConnected&&origin.dataset.placeId===selected?origin:host.querySelector((origin?.classList.contains('place-key')?'.place-key':'.pin')+'[data-place-id="'+selected+'"]');
    target?.focus();
  });
  window.TOWN_EXPLORER={openPlace:visit,chooseTopic:choose,showAll:()=>choose(null,{focus:false}),fit,getState:()=>({topic:active?.id||null,place:selected,camera:overviewCamera,visited:[...seen]})};
  let resize,layoutWidth=innerWidth;
  window.addEventListener("resize",()=>{clearTimeout(resize);resize=setTimeout(()=>{if(innerWidth===layoutWidth)return;layoutWidth=innerWidth;fit();},150);});
  reduced.addEventListener("change",()=>{if(reduced.matches)clearCelebration();});
  if(document.fonts?.ready)document.fonts.ready.then(fit);
  new MutationObserver(fit).observe(document.documentElement,{attributes:true,attributeFilter:["data-text-size"]});
  render();
})();
