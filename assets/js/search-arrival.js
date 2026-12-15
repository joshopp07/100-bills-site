(() => {
  "use strict";
  const url=new URL(location.href),params=url.searchParams;
  if(params.get("from")!=="search"||url.hash||params.has("tab")||
      performance.getEntriesByType?.("navigation")[0]?.type==="back_forward")return;
  const sec=params.get("sec")||"",line=params.get("line")||"";
  const section=/^[a-z0-9][a-z0-9-]*$/.test(sec)&&params.get("open")==="1"&&!params.has("why");
  const overview=!sec&&/^[1-9]\d?$/.test(line);
  if(!section&&!overview)return;
  const root=document.documentElement,old=root.style.scrollBehavior;
  const input=["keydown","wheel","touchstart","pointerdown","pagehide"];
  let done=false,found=false;
  const finish=()=>{
    if(done)return;
    done=true;observer.disconnect();clearTimeout(timer);
    for(const name of input)window.removeEventListener(name,finish,true);
    if(root.style.scrollBehavior==="auto")root.style.scrollBehavior=old;
  };
  function position(){
    if(found||done)return;
    const target=section?document.getElementById(sec):
      document.getElementById("law-line")?.querySelector(".promise-mark-"+line)?.closest("li");
    if(!target||!target.getClientRects().length||section&&!target.matches("#panel-text .statute-section.is-highlighted"))return;
    found=true;observer.disconnect();
    function place(){
      if(done||!target.isConnected||!target.getClientRects().length)return;
      const header=document.querySelector(".site-header")?.getBoundingClientRect().bottom||0;
      const top=Math.max(0,Math.round(scrollY+target.getBoundingClientRect().top-Math.max(0,header)-16));
      window.scrollTo({top,behavior:"instant"});
    }
    place();
    Promise.resolve(document.fonts?.ready).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(done)return;
      place();
      if(document.activeElement===document.body){
        const focus=section?(target.querySelector("[data-section]")||target):target;
        if(!focus.matches("button,a,input,[tabindex]"))focus.setAttribute("tabindex","-1");
        focus.focus({preventScroll:true});
      }
      finish();
    })));
  }
  const observer=new MutationObserver(position);
  const timer=setTimeout(finish,4500);
  for(const name of input)window.addEventListener(name,finish,{passive:true,capture:true});
  root.style.scrollBehavior="auto";
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["class","open","hidden"]});
  position();
})();
