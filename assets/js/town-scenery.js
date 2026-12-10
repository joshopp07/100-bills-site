(function () {
  "use strict";

  var SCENE = {"roads":[{"width":40,"points":[[1500,1450],[3880,1450]]},{"width":32,"points":[[2050,960],[3760,960]]},{"width":28,"points":[[2640,960],[2640,1450]]},{"width":26,"points":[[2780,960],[2780,1450]]},{"width":34,"points":[[3040,550],[3040,2100]]},{"width":28,"points":[[3400,900],[3400,1450]]},{"width":26,"points":[[2240,690],[3750,690]]},{"width":28,"points":[[2260,690],[2260,1450]]},{"width":28,"points":[[2640,1250],[3760,1250]]},{"width":28,"points":[[2200,550],[3660,550]]},{"width":28,"points":[[1670,1450],[1670,2390]]},{"width":26,"points":[[1980,1450],[1980,2390]]},{"width":24,"points":[[2210,1450],[2210,2370]]},{"width":28,"points":[[1420,1530],[2500,1530]]},{"width":24,"points":[[1420,1730],[2460,1730]]},{"width":26,"points":[[1420,1990],[2520,1990]]},{"width":30,"points":[[1400,2330],[2900,2330]]},{"width":26,"points":[[2960,1450],[2960,2100]]},{"width":28,"points":[[3240,1450],[3240,2320]]},{"width":28,"points":[[3660,1450],[3660,2150]]},{"width":26,"points":[[2670,1670],[3790,1670]]},{"width":26,"points":[[2700,1920],[3790,1920]]},{"width":28,"points":[[3100,2120],[3770,2120]]},{"width":30,"points":[[3660,1800],[4380,1800]]},{"width":30,"points":[[3770,690],[3770,2120]]},{"width":36,"points":[[1100,2400],[3690,2400]]},{"width":32,"points":[[2240,2330],[2240,3200]]},{"width":34,"points":[[2660,2330],[2660,3200]]},{"width":30,"points":[[3050,2400],[3050,3190]]},{"width":30,"points":[[3370,2400],[3370,3150]]},{"width":28,"points":[[2240,2830],[3370,2830]]},{"width":18,"points":[[3370,2800],[3460,2800]]},{"width":26,"points":[[1670,2330],[1490,2440],[700,2440],[700,2580]]},{"width":30,"points":[[80,1000],[1450,1000],[1670,1450]]},{"width":26,"points":[[1490,130],[1490,1100]]},{"width":28,"points":[[0,1410],[1280,1410],[1670,1450]]},{"width":26,"points":[[1490,760],[2200,760],[2260,960]]},{"width":24,"points":[[750,1000],[750,2180],[1290,2180],[1400,2330]]},{"width":18,"points":[[2200,550],[2240,460],[2240,335],[2200,335]]},{"width":18,"points":[[2240,2930],[2180,2930]]},{"width":18,"points":[[1670,2400],[1670,2450]]},{"width":18,"points":[[750,1880],[640,1880]]},{"width":18,"points":[[1490,520],[1450,520]]},{"width":18,"points":[[1490,520],[1530,520]]},{"width":18,"points":[[700,2580],[670,2580]]},{"width":18,"points":[[700,2540],[850,2540],[850,2700]]},{"width":18,"points":[[1010,2440],[1010,2470]]},{"width":18,"points":[[2900,550],[2900,500]]},{"width":18,"points":[[3330,550],[3330,520]]},{"width":18,"points":[[1670,760],[1670,690],[1000,690],[1000,780],[840,780]]},{"width":28,"points":[[3370,2120],[3370,2400]]},{"width":24,"points":[[4380,1800],[4400,1800]],"island":true},{"width":18,"points":[[4400,1560],[4400,2200]],"island":true},{"width":10,"points":[[4400,1605],[4390,1605]],"island":true},{"width":10,"points":[[4400,1655],[4420,1655]],"island":true},{"width":10,"points":[[4400,1745],[4370,1745]],"island":true},{"width":10,"points":[[4400,2115],[4420,2115]],"island":true},{"width":10,"points":[[4380,1875],[4420,1875]],"island":true},{"width":10,"points":[[4380,1955],[4420,1955]],"island":true}],"river":[[1870,-50],[1810,400],[1790,650],[1950,1030],[2300,1440],[2610,1820],[2950,2150],[3480,2410],[4000,2540],[4030,2440],[3520,2310],[3050,2050],[2690,1740],[2400,1360],[2050,970],[1870,620],[1890,400],[1950,-50]],"land":[[0,0],[3820,0],[3880,400],[3810,700],[3900,1050],[3880,1450],[3970,1750],[3920,2100],[3938,2170],[3750,2170],[3725,2200],[3725,2360],[3770,2400],[3997,2400],[4010,2450],[3900,2700],[3980,3300],[0,3300]],"island":[[4380,1450],[4520,1510],[4560,1750],[4520,2120],[4380,2310],[4250,2230],[4210,2010],[4260,1760],[4280,1560]],"rail":[[[0,850],[1600,850],[2100,850],[3000,850],[3550,850],[3740,850],[3850,1000],[3850,2000],[3870,2150]],[[3850,2050],[3675,2160],[3660,2400],[3370,2430],[2660,2430],[2400,2510]]],"labels":[["Public lands",600,70],["Rural outskirts",1250,270],["University campus",3150,110],["Downtown",2750,620],["Westside neighborhoods",1920,1480],["Eastside neighborhoods",3350,1710],["Industry and waterfront",2850,3190],["Airport",760,3090],["Barrier island",4440,2380],["Coast",4500,500]],"harborWater":[[3938,2170],[3750,2170],[3725,2200],[3725,2360],[3770,2400],[3997,2400],[4025,2400],[3990,2150]],"borderRiver":[[0,1100],[130,1160],[240,1250],[290,1510],[210,1740],[70,2130],[65,2500],[70,2890],[60,3300],[130,3300],[140,2890],[135,2500],[140,2130],[280,1760],[360,1510],[310,1230],[170,1090],[0,1030]],"borderLine":[[0,1065],[150,1125],[275,1240],[325,1510],[245,1750],[105,2130],[100,2500],[105,2890],[95,3300]],"substations":[{"rect":[1435,550,1465,600],"owner":39},{"rect":[1515,550,1545,600],"owner":75}],"utilityCorridor":[[1470,250],[1470,715],[2180,715],[2210,750]]};
  function decorative(api, draw) {
    if(api.decorative)api.decorative(draw);else draw();
  }
  function owner(number) { return "place-" + String(number).padStart(2, "0"); }
  function inset(r, n) { return [r[0] + n, r[1] + n, r[2] - n, r[3] - n]; }
  function ellipse(cx, cy, rx, ry, count) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var a = Math.PI * 2 * i / count;
      out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return out;
  }
  function tree(api, x, y, size, id) {
    decorative(api,function() {
    api.poly([[x, y-size], [x-size*0.7,y+size*0.6], [x+size*0.7,y+size*0.6]], id, { fill:false });
    api.stroke([[x,y+size*0.4],[x,y+size]], 2);
      });
  }
  function roof(api, r, id) {
    decorative(api,function() {
    var x=(r[0]+r[2])/2, y=(r[1]+r[3])/2, w=r[2]-r[0], h=r[3]-r[1];
    var edge=Math.min(w,h)*0.13;
    api.box(inset(r, edge),id,{fill:false});
    if(w>h) {
      api.stroke([[r[0]+edge,y],[r[2]-edge,y]],2);
      api.stroke([[r[0]+edge,r[1]+edge],[r[0]+edge*2,y],[r[0]+edge,r[3]-edge]],2);
      api.stroke([[r[2]-edge,r[1]+edge],[r[2]-edge*2,y],[r[2]-edge,r[3]-edge]],2);
    } else {
      api.stroke([[x,r[1]+edge],[x,r[3]-edge]],2);
      api.stroke([[r[0]+edge,r[1]+edge],[x,r[1]+edge*2],[r[2]-edge,r[1]+edge]],2);
      api.stroke([[r[0]+edge,r[3]-edge],[x,r[3]-edge*2],[r[2]-edge,r[3]-edge]],2);
    }
      });
  }
  function columns(api, r, id) {
    var w=r[2]-r[0], h=r[3]-r[1], top=r[3]-h*0.23;
    api.box([r[0]+w*0.08,r[1]+h*0.08,r[2]-w*0.08,top-h*0.06],id,{fill:false});
    for(var i=0;i<6;i++) {
      var x=r[0]+w*(0.12+i*0.145);
      api.box([x,top,x+w*0.055,r[3]-h*0.06],id,{fill:false});
    }
    api.stroke([[r[0]+w*0.05,r[3]-h*0.03],[r[2]-w*0.05,r[3]-h*0.03]],2);
  }
  function bays(api, r, id, n) {
    var w=r[2]-r[0], h=r[3]-r[1];
    api.box([r[0]+w*0.08,r[1]+h*0.08,r[2]-w*0.08,r[3]-h*0.25],id,{fill:false});
    for(var i=0;i<n;i++) {
      var x=r[0]+w*(0.1+i*0.8/n), gap=w*0.8/n;
      api.box([x,r[3]-h*0.2,x+gap*0.72,r[3]-h*0.04],id,{fill:false});
      api.stroke([[x,r[3]-h*0.12],[x+gap*0.72,r[3]-h*0.12]],1.5);
    }
  }
  function vents(api,r,id,n) {
    decorative(api,function() {
    var w=r[2]-r[0],h=r[3]-r[1];
    for(var i=0;i<n;i++) {
      var cx=r[0]+w*(0.2+(i%3)*0.3),cy=r[1]+h*(0.3+Math.floor(i/3)*0.4);
      api.disk([cx,cy],Math.min(w,h)*0.085,id,{fill:false});
      api.stroke([[cx-Math.min(w,h)*0.055,cy],[cx+Math.min(w,h)*0.055,cy]],1.5);
    }
      });
  }
  function medical(api,r,id) {
    var cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2,s=Math.min(r[2]-r[0],r[3]-r[1])*0.17;
    api.poly([[cx-s*0.4,cy-s],[cx+s*0.4,cy-s],[cx+s*0.4,cy-s*0.4],[cx+s,cy-s*0.4],[cx+s,cy+s*0.4],[cx+s*0.4,cy+s*0.4],[cx+s*0.4,cy+s],[cx-s*0.4,cy+s],[cx-s*0.4,cy+s*0.4],[cx-s,cy+s*0.4],[cx-s,cy-s*0.4],[cx-s*0.4,cy-s*0.4]],id,{fill:false});
    api.box(inset(r,Math.min(r[2]-r[0],r[3]-r[1])*0.1),id,{fill:false});
  }
  function parking(api,r,n) {
    var w=r[2]-r[0],h=r[3]-r[1];
    for(var i=0;i<n;i++) {
      var x=r[0]+w*(0.07+i*0.86/n);
      api.stroke([[x,r[1]+h*0.72],[x,r[3]-h*0.05]],2);
    }
  }
  function industrial(api,r,id) {
    var w=r[2]-r[0],h=r[3]-r[1];
    api.box([r[0]+w*0.08,r[1]+h*0.12,r[0]+w*0.64,r[3]-h*0.12],id,{fill:false});
    for(var i=0;i<3;i++) {
      var y=r[1]+h*(0.25+i*0.22);
      api.stroke([[r[0]+w*0.08,y],[r[0]+w*0.64,y]],2);
      api.disk([r[0]+w*0.8,y],Math.min(w,h)*0.08,id,{fill:false});
    }
  }
  function housing(api,r,id,mobile) {
    var w=r[2]-r[0],h=r[3]-r[1],cols=mobile?3:2,rows=mobile?3:2;
    for(var y=0;y<rows;y++) for(var x=0;x<cols;x++) {
      var cell=[r[0]+w*(0.07+x*0.9/cols),r[1]+h*(0.07+y*0.9/rows),r[0]+w*(0.07+x*0.9/cols+0.72/cols),r[1]+h*(0.07+y*0.9/rows+0.65/rows)];
      api.box(cell,id,{fill:false});
      if(!mobile)roof(api,cell,id);
      else api.stroke([[cell[0]+3,cell[1]+3],[cell[2]-3,cell[1]+3]],1.5);
    }
  }
  function detail(api,p) {
    var r=p.rect,id=p.id,w=r[2]-r[0],h=r[3]-r[1],cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2;
    switch(p.kind) {
    case "hospital": case "clinic": case "pharmacy": medical(api,r,id); break;
    case "court": case "bank": case "library": columns(api,r,id); break;
    case "house": roof(api,r,id); break;
    case "room":
      api.box([r[0]+w*0.15,r[1]+h*0.15,r[2]-w*0.15,r[3]-h*0.15],id,{fill:false});
      api.stroke([[r[0]+w*0.15,r[1]+h*0.35],[r[2]-w*0.15,r[1]+h*0.35]],2); break;
    case "housing": case "mobilehomes": housing(api,r,id,p.kind==="mobilehomes"); break;
    case "apartments":
      for(var a=0;a<3;a++){var xx=r[0]+w*(0.08+a*0.31);api.box([xx,r[1]+h*0.12,xx+w*0.22,r[3]-h*0.12],id,{fill:false});for(var b=0;b<4;b++){var yy=r[1]+h*(0.2+b*0.18);api.stroke([[xx,yy],[xx+w*0.22,yy]],1.7);}}break;
    case "school": case "college": case "community":
      api.box(inset(r,Math.min(w,h)*0.1),id,{fill:false});
      api.box([r[0]+w*0.3,r[1]+h*0.25,r[2]-w*0.3,r[3]-h*0.25],id,{fill:false});
      for(var c=0;c<5;c++){var dx=r[0]+w*(0.13+c*0.15);api.stroke([[dx,r[1]+h*0.1],[dx,r[1]+h*0.25]],1.5);}break;
    case "stadium":
      api.poly(ellipse(cx,cy,w*0.43,h*0.42,28),id,{visitedColor:"#d7d4cc"});
      api.poly(ellipse(cx,cy,w*0.34,h*0.32,28),id,{visitedColor:"#adc18d"});
      api.box([cx-w*0.2,cy-h*0.24,cx+w*0.2,cy+h*0.24],id,{visitedColor:"#94b477"});
      api.stroke([[cx-w*0.2,cy],[cx+w*0.2,cy]],2);break;
    case "gym":
      api.box(inset(r,Math.min(w,h)*0.17),id,{fill:false});api.stroke([[cx,r[1]+h*0.17],[cx,r[3]-h*0.17]],2);api.disk([cx,cy],Math.min(w,h)*0.13,id,{fill:false});break;
    case "farm":
      api.box([r[0]+w*0.1,r[1]+h*0.15,r[0]+w*0.64,r[3]-h*0.15],id,{visitedColor:"#b99079"});
      roof(api,[r[0]+w*0.1,r[1]+h*0.15,r[0]+w*0.64,r[3]-h*0.15],id);
      api.disk([r[0]+w*0.8,r[1]+h*0.32],Math.min(w,h)*0.13,id,{visitedColor:"#d1d0c8"});api.disk([r[0]+w*0.8,r[1]+h*0.68],Math.min(w,h)*0.13,id,{visitedColor:"#d1d0c8"});break;
    case "forest":
      if(p.number===57)api.stroke([[165,185],[300,300]],3);
      for(var f=0;f<3;f++)for(var t=0;t<3;t++)tree(api,r[0]+w*(0.2+f*0.3),r[1]+h*(0.2+t*0.3),Math.min(w,h)*0.09,id);break;
    case "solar":
      for(var sy=0;sy<4;sy++)for(var sx=0;sx<6;sx++){var bx=r[0]+w*(0.05+sx*0.155),by=r[1]+h*(0.08+sy*0.22);api.box([bx,by,bx+w*0.12,by+h*0.15],id,{visitedColor:"#839ba7"});api.stroke([[bx+w*0.06,by],[bx+w*0.06,by+h*0.15]],1.5);}break;
    case "factory": case "power": case "refinery": industrial(api,r,id);break;
    case "datacenter": case "laboratory":
      for(var hall=0;hall<3;hall++){var hx=r[0]+w*(0.07+hall*0.31);api.box([hx,r[1]+h*0.12,hx+w*0.23,r[3]-h*0.12],id,{fill:false});for(var fan=0;fan<3;fan++)api.disk([hx+w*0.115,r[1]+h*(0.27+fan*0.23)],Math.min(w*0.04,h*0.06),id,{fill:false});}break;
    case "auto": case "workshop": case "fire": case "hangar": bays(api,r,id,p.kind==="hangar"?2:3);break;
    case "station":
      api.box([r[0]+w*0.05,r[1]+h*0.15,r[2]-w*0.05,r[3]-h*0.15],id,{fill:false});for(var s=0;s<6;s++){var px=r[0]+w*(0.1+s*0.15);api.stroke([[px,r[1]+h*0.15],[px,r[3]-h*0.15]],2);}break;
    case "airport":
      api.box([r[0]+w*0.08,r[1]+h*0.1,r[2]-w*0.08,r[3]-h*0.15],id,{fill:false});
      for(var gate=0;gate<5;gate++){var gx=r[0]+w*(0.13+gate*0.16);api.box([gx,r[3]-h*0.15,gx+w*0.07,r[3]-h*0.02],id,{fill:false});}break;
    case "tower":
      api.poly(ellipse(cx,cy,w*0.35,h*0.35,8),id,{fill:false});api.disk([cx,cy],Math.min(w,h)*0.13,id,{fill:false});break;
    case "harbor":
      harborWater(api);
      api.box([3690,2195,3710,2365],id,{visitedColor:"#d9d2bb"});
      for(var pier=0;pier<3;pier++) {
        var py=r[1]+h*(0.16+pier*0.28);
        api.box([r[0]+w*0.15,py,r[2]-w*0.08,py+h*0.1],id,{visitedColor:"#d9d2bb"});
        decorative(api,function() {
          for(var cleat=0;cleat<4;cleat++)api.disk([3750+cleat*34,py+4],1.8,id,{fill:false});
        });
      }
      break;
    case "border":
      for(var lane=0;lane<5;lane++){var ly=r[1]+h*(0.12+lane*0.17);api.stroke([[r[0]+w*0.05,ly],[r[2]-w*0.05,ly]],2);api.box([cx-w*0.05,ly-h*0.04,cx+w*0.05,ly+h*0.04],id,{fill:false});}break;
    case "water":
      api.disk([r[0]+w*0.3,cy],Math.min(w,h)*0.23,id,{fill:false});api.disk([r[0]+w*0.72,cy],Math.min(w,h)*0.23,id,{fill:false});
      api.stroke([[r[0]+w*0.3,r[1]+h*0.25],[r[0]+w*0.3,r[3]-h*0.25]],2);api.stroke([[r[0]+w*0.72,r[1]+h*0.25],[r[0]+w*0.72,r[3]-h*0.25]],2);break;
    case "oil":
      for(var pump=0;pump<3;pump++){var oy=r[1]+h*(0.2+pump*0.3);api.poly([[r[0]+w*0.15,oy+h*0.08],[r[0]+w*0.28,oy-h*0.08],[r[0]+w*0.4,oy+h*0.08]],id,{fill:false});api.stroke([[r[0]+w*0.1,oy-h*0.1],[r[0]+w*0.6,oy]],3);api.disk([r[0]+w*0.8,oy],Math.min(w,h)*0.06,id,{fill:false});}break;
    case "military": case "prison":
      api.box(inset(r,Math.min(w,h)*0.07),id,{fill:false});for(var row=0;row<3;row++){var ry=r[1]+h*(0.17+row*0.25);api.box([r[0]+w*0.15,ry,r[0]+w*0.65,ry+h*0.13],id,{fill:false});}api.box([r[0]+w*0.73,r[1]+h*0.2,r[2]-w*0.12,r[3]-h*0.2],id,{fill:false});break;
    case "street":
      for(var stripe=0;stripe<7;stripe++){var stx=r[0]+w*(0.06+stripe*0.13);api.box([stx,r[1]+h*0.15,stx+w*0.065,r[3]-h*0.15],id,{fill:false});}break;
    case "crossing":
      api.stroke([[r[0]+w*0.18,r[1]],[r[0]+w*0.18,r[3]]],3);api.stroke([[r[2]-w*0.18,r[1]],[r[2]-w*0.18,r[3]]],3);
      for(var a2=0;a2<3;a2++)tree(api,r[0]+w*(0.35+a2*0.15),r[1]+h*0.27,Math.min(w,h)*0.065,id);break;
    case "flags":
      for(var f=0;f<2;f++){
        var fx=r[0]+w*(0.14+f*0.46),fy=r[1]+h*0.16;
        api.stroke([[fx,r[3]-h*0.12],[fx,fy]],3);
        api.poly([[fx,fy],[fx+w*0.32,fy+h*0.05],[fx+w*0.32,fy+h*0.40],[fx,fy+h*0.35]],id,{fill:false});
      }break;
    case "plaza":
      api.stroke([[r[0],r[1]],[r[2],r[3]]],2);api.stroke([[r[2],r[1]],[r[0],r[3]]],2);api.disk([cx,cy],Math.min(w,h)*0.17,id,{fill:false});break;
    case "island":
      sceneIslandRoads(api);
      [[4320,1855,4370,1895],[4430,1855,4490,1895],[4320,1935,4370,1975],[4430,1935,4490,1975]].forEach(function(cottage) {
        api.box(cottage,id,{visitedColor:"#dfc9a5"});roof(api,cottage,id);
      });
      break;
    case "fairgrounds":
      api.poly(ellipse(cx,cy,w*0.38,h*0.34,24),id,{fill:false});api.box([r[0]+w*0.08,r[1]+h*0.08,r[0]+w*0.35,r[1]+h*0.3],id,{fill:false});break;
    case "taxi": parking(api,r,5);break;
    case "warehouse":
      api.box(inset(r,Math.min(w,h)*0.1),id,{fill:false});for(var dock=0;dock<5;dock++){var dy=r[1]+h*(0.15+dock*0.16);api.box([r[2]-w*0.16,dy,r[2]-w*0.04,dy+h*0.09],id,{fill:false});}break;
    case "dmv": bays(api,r,id,3);break;
    case "post":
      api.box([r[0]+w*0.15,r[1]+h*0.22,r[2]-w*0.15,r[3]-h*0.22],id,{fill:false});api.stroke([[r[0]+w*0.15,r[1]+h*0.22],[cx,cy],[r[2]-w*0.15,r[1]+h*0.22]],2);break;
    case "restaurant":
      api.box(inset(r,Math.min(w,h)*0.12),id,{fill:false});api.box([r[0]+w*0.12,r[1]+h*0.12,r[0]+w*0.36,r[3]-h*0.12],id,{fill:false});vents(api,[r[0]+w*0.4,r[1],r[2],r[3]],id,2);break;
    default: roof(api,r,id);vents(api,r,id,2);break;
    }
  }

  function inside(point, polygon) {
    var x=point[0],y=point[1],result=false;
    for(var i=0,j=polygon.length-1;i<polygon.length;j=i++) {
      var a=polygon[i],b=polygon[j];
      if(((a[1]>y)!==(b[1]>y)) && x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) result=!result;
    }
    return result;
  }
  function intersects(a,b,pad) {
    return a[0]<b[2]+pad && a[2]>b[0]-pad && a[1]<b[3]+pad && a[3]>b[1]-pad;
  }
  function segmentHitsRect(a,b,r,pad) {
    var box=[r[0]-pad,r[1]-pad,r[2]+pad,r[3]+pad], t0=0,t1=1;
    var dx=b[0]-a[0],dy=b[1]-a[1];
    var p=[-dx,dx,-dy,dy],q=[a[0]-box[0],box[2]-a[0],a[1]-box[1],box[3]-a[1]];
    for(var i=0;i<4;i++) {
      if(p[i]===0) { if(q[i]<0)return false; }
      else {
        var t=q[i]/p[i];
        if(p[i]<0) { if(t>t1)return false;if(t>t0)t0=t; }
        else { if(t<t0)return false;if(t<t1)t1=t; }
      }
    }
    return true;
  }
  function freeLot(r,data) {
    if(!inside([r[0],r[1]],SCENE.land)||!inside([r[2],r[3]],SCENE.land))return false;
    if(inside([r[0],r[1]],SCENE.river)||inside([r[2],r[3]],SCENE.river))return false;
    for(var p=0;p<data.places.length;p++) if(intersects(r,data.places[p].rect,20))return false;
    for(var v=0;v<SCENE.river.length;v++) if(segmentHitsRect(SCENE.river[v],SCENE.river[(v+1)%SCENE.river.length],r,14))return false;
    for(var road=0;road<SCENE.roads.length;road++) {
      var route=SCENE.roads[road];
      for(var s=1;s<route.points.length;s++)if(segmentHitsRect(route.points[s-1],route.points[s],r,route.width/2+14))return false;
    }
    for(var line=0;line<SCENE.rail.length;line++)for(var seg=1;seg<SCENE.rail[line].length;seg++)if(segmentHitsRect(SCENE.rail[line][seg-1],SCENE.rail[line][seg],r,20))return false;
    return true;
  }
  function field(api,r,id,vertical) {
    api.box(r,id,{visitedColor:"#e5dca4"});
    var size=vertical?r[2]-r[0]:r[3]-r[1];
    decorative(api,function() {
      for(var step=18;step<size-8;step+=22) {
        if(vertical)api.stroke([[r[0]+step,r[1]+8],[r[0]+step,r[3]-8]],1.4);
        else api.stroke([[r[0]+8,r[1]+step],[r[2]-8,r[1]+step]],1.4);
      }
    });
  }
  function grove(api,r,id,columns,rows) {
    api.box(r,id,{visitedColor:"#c9d7b2"});
    for(var y=0;y<rows;y++)for(var x=0;x<columns;x++) {
      tree(api,r[0]+(r[2]-r[0])*(x+0.5)/columns,r[1]+(r[3]-r[1])*(y+0.5)/rows,Math.min((r[2]-r[0])/columns,(r[3]-r[1])/rows)*0.28,id);
    }
  }
  function park(api,r,id) {
    api.box(r,id,{visitedColor:"#d5dfbb"});
    decorative(api,function() {
      api.stroke([[r[0]+8,r[1]+8],[r[2]-8,r[3]-8]],2);
      api.stroke([[r[2]-8,r[1]+8],[r[0]+8,r[3]-8]],2);
    });
    tree(api,r[0]+(r[2]-r[0])*0.2,r[1]+(r[3]-r[1])*0.3,15,id);
    tree(api,r[0]+(r[2]-r[0])*0.8,r[1]+(r[3]-r[1])*0.7,15,id);
  }
  function wave(api,x,y,size,contains) {
    var points=[];
    for(var step=0;step<=12;step++) {
      var t=step/12;
      points.push([x+(t-0.5)*size,y+Math.sin(t*Math.PI*4)*size*0.09]);
    }
    for(var i=1;i<points.length;i++) {
      var a=points[i-1],b=points[i];
      for(var part=0;part<=3;part++)if(!contains([a[0]+(b[0]-a[0])*part/3,a[1]+(b[1]-a[1])*part/3]))return;
    }
    api.stroke(points,1.4);
  }
  function riverWaves(api,polygon,spacing,size,offset) {
    var center=[];
    for(var i=0;i<polygon.length/2;i++) {
      var a=polygon[i],b=polygon[polygon.length-1-i];
      center.push([(a[0]+b[0])/2,(a[1]+b[1])/2]);
    }
    for(var seg=1;seg<center.length;seg++) {
      var from=center[seg-1],to=center[seg],dx=to[0]-from[0],dy=to[1]-from[1],length=Math.hypot(dx,dy);
      for(var dist=spacing*0.55;dist<length;dist+=spacing) {
        wave(api,from[0]+dx*dist/length+offset,from[1]+dy*dist/length,size,function(p){return inside(p,polygon);});
      }
    }
  }
  function waterSymbols(api) {
    for(var y=180;y<3300;y+=260)for(var x=3740;x<4800;x+=220) {
      wave(api,x,y,42,function(p){return !inside(p,SCENE.land)&&!inside(p,SCENE.island);});
    }
    riverWaves(api,SCENE.river,190,30,0);
    riverWaves(api,SCENE.borderRiver,250,20,-14);
    api.text([1880,180],"River","town-water-label");
  }
  function harborWater(api) {
    api.poly(SCENE.harborWater,owner(50),{visitedColor:"#d2e5ed",stroke:false});
    api.stroke([[3938,2170],[3750,2170],[3725,2200],[3725,2360],[3770,2400],[3997,2400]],2);
    [[3805,2248],[3830,2306],[3900,2362]].forEach(function(p){wave(api,p[0],p[1],30,function(point){return inside(point,SCENE.harborWater);});});
  }
  function sceneIslandRoads(api) {
    SCENE.roads.forEach(function(route){if(route.island)api.road(route.points,route.width);});
  }
  function crossingIntervals(a,b,polygon) {
    var dx=b[0]-a[0],dy=b[1]-a[1],cuts=[0,1];
    for(var i=0;i<polygon.length;i++) {
      var c=polygon[i],d=polygon[(i+1)%polygon.length],ex=d[0]-c[0],ey=d[1]-c[1],den=dx*ey-dy*ex;
      if(Math.abs(den)<0.000001)continue;
      var t=((c[0]-a[0])*ey-(c[1]-a[1])*ex)/den;
      var u=((c[0]-a[0])*dy-(c[1]-a[1])*dx)/den;
      if(t>0&&t<1&&u>=0&&u<=1)cuts.push(t);
    }
    cuts.sort(function(x,y){return x-y;});
    var spans=[];
    for(var j=1;j<cuts.length;j++) {
      if(cuts[j]-cuts[j-1]<0.000001)continue;
      var mid=(cuts[j]+cuts[j-1])/2;
      if(inside([a[0]+dx*mid,a[1]+dy*mid],polygon))spans.push([cuts[j-1],cuts[j]]);
    }
    return spans;
  }
  function bridge(api,a,b,width,id) {
    var dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    if(length<2)return;
    var nx=-dy/length,ny=dx/length,half=width/2+5;
    api.poly([[a[0]+nx*half,a[1]+ny*half],[b[0]+nx*half,b[1]+ny*half],[b[0]-nx*half,b[1]-ny*half],[a[0]-nx*half,a[1]-ny*half]],id,{fill:false});
    [a,b].forEach(function(end) {
      api.stroke([[end[0]+nx*(half+5),end[1]+ny*(half+5)],[end[0]-nx*(half+5),end[1]-ny*(half+5)]],3);
    });
  }
  function transportBridges(api) {
    function route(points,width) {
      for(var seg=1;seg<points.length;seg++) {
        var a=points[seg-1],b=points[seg],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
        [SCENE.river,SCENE.borderRiver].forEach(function(water,index) {
          crossingIntervals(a,b,water).forEach(function(span) {
            var start=Math.max(0,span[0]-14/length),end=Math.min(1,span[1]+14/length);
            bridge(api,[a[0]+dx*start,a[1]+dy*start],[a[0]+dx*end,a[1]+dy*end],width,index===1?owner(49):undefined);
          });
        });
      }
    }
    SCENE.roads.forEach(function(road){route(road.points,road.width);});
    SCENE.rail.forEach(function(rail){route(rail,18);});
    bridge(api,[3946,1800],[4268,1800],30,owner(56));
  }
  function utilityNetwork(api) {
    var corridor=SCENE.utilityCorridor;
    api.stroke(corridor,1.8);
    for(var seg=1;seg<corridor.length;seg++) {
      var a=corridor[seg-1],b=corridor[seg],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),nx=-dy/length,ny=dx/length;
      api.stroke([[a[0]+nx*5,a[1]+ny*5],[b[0]+nx*5,b[1]+ny*5]],1.2);
      decorative(api,function() {
        for(var dist=0;dist<length;dist+=90) {
          var x=a[0]+dx*dist/length,y=a[1]+dy*dist/length;
          api.stroke([[x+nx*8,y+ny*8],[x-nx*8,y-ny*8]],2);
        }
      });
    }
    api.stroke([[1470,575],[1465,575]],1.5);
    api.stroke([[1470,535],[1530,535],[1530,550]],1.5);
    SCENE.substations.forEach(function(site) {
      var r=site.rect,id=owner(site.owner),cx=(r[0]+r[2])/2;
      api.box(r,id,{visitedColor:"#deded0"});
      api.box(inset(r,3),id,{fill:false});
      [r[1]+15,r[1]+35].forEach(function(y){api.disk([cx,y],6,id,{fill:false});api.stroke([[cx-8,y],[cx+8,y]],1.5);});
    });
  }

  function draw(api,data) {
    api.box(data.bounds,owner(56),{visitedColor:"#dfecef",stroke:false});
    api.poly(SCENE.land,undefined,{completedColor:"#f2f0eb"});
    api.poly(SCENE.island,owner(56),{visitedColor:"#e8dfbf"});
    api.poly(SCENE.river,owner(55),{visitedColor:"#d2e5ed"});
    api.poly(SCENE.borderRiver,owner(49),{visitedColor:"#d2e5ed"});
    api.stroke(SCENE.borderLine,1.3,{dashArray:"6 5"});
    harborWater(api);
    waterSymbols(api);

    for(var row=0;row<4;row++)for(var col=0;col<4;col++) {
      var cell=[120+col*180,140+row*160,300+col*180,300+row*160];
      if((row+col)%2===0)grove(api,cell,owner(57),3,3);
      else field(api,cell,owner(53),true);
    }
    api.stroke([[165,185],[300,300],[480,460],[660,620],[795,735]],3);
    [[300,300],[480,460],[660,620]].forEach(function(corner){api.disk(corner,5,owner(57),{fill:false});});
    decorative(api,function() {
      for(var ridge=0;ridge<3;ridge++)api.stroke([[870+ridge*55,170],[930+ridge*55,100],[990+ridge*55,175]],2);
    });

    field(api,[900,1050,1020,1250],owner(53),true);
    field(api,[1060,810,1340,945],owner(53),false);
    field(api,[1010,150,1190,350],owner(53),true);
    field(api,[400,1100,650,1270],owner(53),false);
    field(api,[400,1530,650,1690],owner(53),true);
    field(api,[820,1530,1030,1730],owner(53),false);
    grove(api,[300,2030,630,2220],owner(57),7,2);
    grove(api,[850,1800,1050,2090],owner(57),3,4);

    api.poly([[2010,120],[2170,140],[2270,230],[2220,310],[2080,290],[1990,220]],owner(55),{visitedColor:"#d2e5ed"});
    api.stroke([[2010,120],[2050,150],[2110,160],[2150,200],[2210,220]],1.5);
    park(api,[2350,330,2600,480],owner(40));
    park(api,[1780,2020,1930,2200],owner(77));
    park(api,[2660,1980,2770,2080],owner(77));
    park(api,[3500,1280,3650,1300],owner(61));
    park(api,[3090,350,3140,480],owner(40));

    api.box([190,2780,1320,2880],owner(46),{visitedColor:"#dadcde"});
    api.box([370,2750,1150,2770],owner(46),{visitedColor:"#dedfe1"});
    api.box([350,2750,380,2830],owner(46),{visitedColor:"#dedfe1"});
    api.box([1110,2640,1150,2830],owner(46),{visitedColor:"#dedfe1"});
    for(var mark=0;mark<10;mark++)api.box([260+mark*100,2824,306+mark*100,2836],owner(46),{fill:false});
    for(var threshold=0;threshold<5;threshold++) {
      api.box([205,2790+threshold*17,239,2798+threshold*17],owner(46),{fill:false});
      api.box([1270,2790+threshold*17,1304,2798+threshold*17],owner(46),{fill:false});
    }
    api.stroke([[400,2920],[650,2950],[970,2930],[1230,2960]],2);

    SCENE.roads.forEach(function(route){api.road(route.points,route.width);});
    SCENE.rail.forEach(function(route){api.rail(route);});
    transportBridges(api);
    utilityNetwork(api);
    api.road([[3050,2495],[3100,2495]],18);
    api.road([[3050,2660],[3090,2660]],18);
    api.box([760,2650,830,2740],owner(46),{visitedColor:"#d9dddf"});
    decorative(api,function(){detail(api,{rect:[760,2650,830,2740],id:owner(46),kind:"tower"});});
    api.box([2512,2120,2528,2150],owner(80),{visitedColor:"#d9d6ce"});

    var streets=[[1530,1440,2460],[1730,1440,2460],[1990,1440,2460],[2330,1440,2500],[1670,2710,3750],[1920,2710,3750],[2120,3110,3750]];
    var reserved=[[1780,2020,1930,2200],[2660,1980,2770,2080]];
    streets.forEach(function(street){
      for(var side=-1;side<=1;side+=2)for(var x=street[1];x<street[2]-50;x+=78) {
        var cy=street[0]+side*62,r=[x,cy-19,x+48,cy+19],blocked=false;
        for(var k=0;k<reserved.length;k++)if(intersects(r,reserved[k],12))blocked=true;
        if(!blocked&&freeLot(r,data)){api.box(r,undefined,{completedColor:"#dfd8cc"});roof(api,r);}
      }
    });
    [[4320,1580,4380,1630],[4430,1630,4490,1680],[4300,1720,4360,1770],[4430,2090,4490,2140]].forEach(function(r){api.box(r,owner(56),{visitedColor:"#dfc9a5"});roof(api,r,owner(56));});
    api.stroke([[4270,2040],[4340,2070],[4390,2200]],2);

    SCENE.labels.forEach(function(label){api.text([label[1],label[2]],label[0],"town-region-label");});
  }

  window.TOWN_SCENERY={draw:draw,detail:detail};
})();
