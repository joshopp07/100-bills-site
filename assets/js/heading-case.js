(function () {
  "use strict";
  const minor=new Set("a an the and but or nor for of in on to with at by from as".split(" "));
  const proper=new Set("Congress Senate House President Trump Cabinet Medicare Medicaid American Americans America Democratic Democrats Republican Republicans China January February March April May June July August September October November December Josh Oppenheimer Project".split(" "));
  const phrases=["Supreme Court","United States","Social Security","Indian Health Services","Veterans Affairs","European Union"];
  const selector="h1,h2,h3,h4,h5,h6,.hero-eyebrow,.promise-list-text,.reading-group li > a,.related-list a,.bills-family-links a,.result-title,.crumbs a";
  let agenda=null,models=new Set();
  const key=text=>text.replace(/[’‘]/g,"'").replace(/\s+/g," ").trim().toLowerCase();
  function refreshModels(){
    const source=(window.SITE_DATA||{}).agenda;
    if(source===agenda)return;
    agenda=source;models=new Set();
    ((source||{}).categories||[]).forEach(group=>group.bills.forEach(bill=>{
      [bill.name,bill.display_name].filter(Boolean).forEach(name=>models.add(key(name)));
    }));
  }
  function modelTitle(text){
    const matches=Array.from(text.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)?/g));
    return text.replace(/[A-Za-z]+(?:['’][A-Za-z]+)?/g,(word,offset)=>{
      const i=matches.findIndex(match=>match.index===offset);
      const compound=text[offset-1]==="-"||text[offset+word.length]==="-";
      return !compound&&i>0&&i<matches.length-1&&minor.has(word.toLowerCase())?word.toLowerCase():word;
    });
  }
  function sentenceCase(text){
    if(key(text)==="on ai: safety monitoring, regulation, and taxation")return "On AI: Safety monitoring, regulation, and taxation";
    const ranges=[];
    phrases.forEach(phrase=>{
      const expression=new RegExp("\\b"+phrase+"\\b","gi");let match;
      while((match=expression.exec(text)))ranges.push({start:match.index,end:match.index+phrase.length,text:phrase});
    });
    return text.replace(/[A-Za-z]+(?:['’][A-Za-z]+)?/g,(word,offset)=>{
      const range=ranges.find(item=>offset>=item.start&&offset<item.end);
      if(range)return range.text.slice(offset-range.start,offset-range.start+word.length);
      const base=word.replace(/['’]s$/i,"");
      if(proper.has(base)||(/^[A-Z]{2,}$/.test(base))||(/^[IVX]$/.test(base)))return word;
      const lower=word.toLowerCase();
      const prefix=text.slice(0,offset);
      const initial=!/[A-Za-z0-9]/.test(prefix)||/^\s*\d+[.)]\s+$/.test(prefix)||/[A-Za-z]{2}[.?!]["”’)]*\s+$/.test(prefix);
      return initial?lower[0].toUpperCase()+lower.slice(1):lower;
    });
  }
  function apply(element){
    if(element.closest("#panel-text,.statute-section,.static-toc,.town-policy-card,#town-card-title,svg"))return;
    if(element.closest('.result[data-result-type="section"],.result[data-result-type="note"],.result[data-result-type="bullet"]'))return;
    if(element.matches(".search-group-title")&&element.querySelector("a")){
      apply(element.querySelector("a"));return;
    }
    const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
    const nodes=[];let node;
    while((node=walker.nextNode()))if(!node.parentElement?.closest("svg"))nodes.push(node);
    const original=nodes.map(node=>node.data).join("");
    const model=element.matches(".bill-card-title,#law-title")||models.has(key(original));
    const next=model?modelTitle(original):sentenceCase(original);
    if(next===original||next.length!==original.length)return;
    let offset=0;
    for(const node of nodes){
      const value=next.slice(offset,offset+node.data.length);offset+=node.data.length;
      if(node.data!==value)node.data=value;
    }
  }
  function normalize(){
    if(!window.document?.body)return;
    refreshModels();
    document.querySelectorAll(selector).forEach(apply);
    document.querySelectorAll('a[href*="bills.html"],a[href*="read.html"]').forEach(link=>{
      const text=key(link.textContent);
      const label=text==="all bills"||text==="browse all bills"?"100 bills in 100 days":
        text==="read the reasoning"?"The theory of change":null;
      if(label&&link.textContent!==label)link.textContent=label;
    });
    const parts=document.title.split(/( \| | — )/);
    if(parts.length){parts[0]=document.body.dataset.page==="agenda"?modelTitle(parts[0]):sentenceCase(parts[0]);
      const title=parts.join("");if(title!==document.title)document.title=title;}

  }
  function start(){normalize();new MutationObserver(normalize).observe(document.body,{childList:true,characterData:true,subtree:true});}
  window.sentenceCaseHeading=sentenceCase;
  window.modelTitleHeading=modelTitle;
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
