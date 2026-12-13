(function () {
  "use strict";

  const SCENE = {
    roads: [
      {width:40,points:[[1620,1460],[3825,1460]]},
      {width:32,points:[[2140,890],[3770,890]]},
      {width:28,points:[[2595,890],[2595,1460]]},
      {width:26,points:[[2800,890],[2800,1260]]},
      {width:34,points:[[3105,550],[3105,890],[3060,890],[3060,1460]]},
      {width:28,points:[[3490,890],[3490,1460]]},
      {width:26,points:[[2140,650],[3770,650]]},
      {width:28,points:[[2140,650],[2140,1460]]},
      {width:28,points:[[2140,1260],[3825,1260]]},
      {width:28,points:[[2200,550],[3660,550]]},
      {width:28,points:[[1620,1460],[1620,2400]]},
      {width:26,points:[[2005,1460],[2005,2400]]},
      {width:24,points:[[2240,1530],[2240,2400]]},
      {width:28,points:[[1380,1530],[2460,1530],[2460,1460]]},
      {width:24,points:[[1380,1730],[2530,1730],[2530,1675],[2770,1675]]},
      {width:26,points:[[1380,1975],[2480,1975]]},
      {width:30,points:[[2810,2400],[2810,2310]]},
      {width:26,points:[[2985,1460],[2985,2110]]},
      {width:28,points:[[3205,1460],[3205,2110]]},
      {width:28,points:[[3655,1460],[3655,2150]]},
      {width:26,points:[[2770,1675],[3825,1675]]},
      {width:26,points:[[2985,1910],[3825,1910]]},
      {width:28,points:[[2985,2110],[3770,2110]]},
      {width:30,points:[[3655,1800],[4380,1800]]},
      {width:30,points:[[3770,650],[3770,890],[3825,940],[3825,2060],[3770,2110]]},
      {width:36,points:[[1400,2400],[3660,2400]]},
      {width:32,points:[[2240,2400],[2240,3200]]},
      {width:34,points:[[2660,2400],[2660,3200]]},
      {width:30,points:[[3050,2400],[3050,3190]]},
      {width:30,points:[[3370,2400],[3370,3150]]},
      {width:28,points:[[2240,2860],[3370,2860]]},
      {width:18,points:[[3370,2800],[3460,2800]]},
      {width:26,points:[[1620,2400],[1490,2440],[700,2440],[700,2580]]},
      {width:30,points:[[380,1070],[750,1070],[860,990],[1450,990],[1620,1460]]},
      {width:26,points:[[1490,-20],[1490,1100]]},
      {width:28,points:[[0,1410],[1280,1410],[1620,1460]]},
      {width:26,points:[[1490,760],[2140,760]]},
      {width:24,points:[[750,1070],[750,2180],[1290,2180],[1400,2400]]},
      {width:18,points:[[2200,550],[2240,460],[2240,335],[2200,335]]},
      {width:18,points:[[2240,2930],[2180,2930]]},
      {width:18,points:[[1670,2400],[1670,2450]]},
      {width:18,points:[[750,1880],[640,1880]]},
      {width:18,points:[[1490,520],[1450,520]]},
      {width:18,points:[[1490,520],[1530,520]]},
      {width:18,points:[[700,2580],[670,2580]]},
      {width:18,points:[[700,2540],[850,2540],[850,2700]]},
      {width:18,points:[[1010,2440],[1010,2470]]},
      {width:18,points:[[2900,550],[2900,500]]},
      {width:18,points:[[3330,550],[3330,520]]},
      {width:18,points:[[1670,760],[1670,690],[1000,690],[1000,780],[840,780]]},
      {width:28,points:[[3315,2290],[3315,2400]]},
      {width:24,points:[[4380,1800],[4400,1800]]},
      {width:18,points:[[4400,1560],[4400,2200]]},
      {width:10,points:[[4400,1605],[4390,1605]]},
      {width:10,points:[[4400,1655],[4420,1655]]},
      {width:10,points:[[4400,1745],[4370,1745]]},
      {width:10,points:[[4400,2115],[4420,2115]]},
      {width:10,points:[[4380,1875],[4420,1875]]},
      {width:10,points:[[4380,1955],[4420,1955]]},
      {width:24,points:[[1380,1424],[1380,2120],[1400,2400]]},
      {width:18,points:[[3050,2530],[3110,2530]]},
      {width:18,points:[[3050,2735],[3095,2735]]},
      {width:18,points:[[1420,990],[1420,1220],[1350,1220],[1350,1260]]}
    ],
    river: [[1870,-300],[1810,400],[1790,650],[1940,1030],[2040,1280],[2370,1450],[2580,1820],[2830,2070],[3010,2240],[3480,2440],[4000,2540],[4030,2490],[3520,2360],[3230,2300],[3060,2150],[2900,2010],[2670,1740],[2460,1380],[2110,1230],[2050,970],[1870,620],[1890,400],[1950,-300]],
    land: [[-250,-250],[3820,-250],[3880,400],[3810,700],[3900,1050],[3880,1450],[3970,1750],[3920,2100],[3938,2170],[3750,2170],[3725,2200],[3725,2360],[3770,2400],[3997,2400],[4010,2450],[3900,2700],[3980,3550],[-250,3550]],
    island: [[4380,1450],[4520,1510],[4590,1750],[4520,2120],[4380,2310],[4250,2230],[4210,2010],[4260,1760],[4280,1560]],
    rail: [[[0,850],[1600,850],[2100,850],[3000,850],[3550,850],[3740,850],[3850,1000],[3850,2000],[3870,2150]],[[3850,2050],[3675,2160],[3660,2400],[3370,2430],[2660,2430],[2400,2510]]],
    labels: [["Public lands",475,92],["Rural outskirts",1195,95],["University campus",3040,140],["Downtown",2780,616],["Westside neighborhoods",1890,1512],["Eastside neighborhoods",3230,1694],["Industry and waterfront",2900,3250],["Airport",764,3060],["Barrier island",4420,2420],["Coast",4430,526],["River",1870,129]],
    harborWater: [[3938,2170],[3750,2170],[3725,2200],[3725,2360],[3770,2400],[3997,2400],[4025,2400],[3990,2150]],
    borderRiver: [[-100,1100],[130,1160],[240,1250],[290,1510],[210,1740],[70,2130],[65,2500],[70,2890],[60,3500],[130,3500],[140,2890],[135,2500],[140,2130],[280,1760],[360,1510],[310,1230],[170,1090],[-100,1030]],
    borderLine: [[0,1065],[150,1125],[275,1240],[325,1510],[245,1750],[105,2130],[100,2500],[105,2890],[95,3300]],
    substations: [{"rect":[1435,550,1465,600],"owner":39},{"rect":[1515,550,1545,600],"owner":75}],
    utilityCorridor: [[1470,250],[1470,715],[2180,715],[2210,750]]
  };
  function ellipse(cx, cy, rx, ry, count) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var a = Math.PI * 2 * i / count;
      out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return out;
  }
  const circle = (x,y,r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
  const rect = (x,y,w,h,r=1.8) => {
    const corner = `a${r} ${r} 0 0 1 `;
    return `M${x+r} ${y}h${w-2*r}${corner}${r} ${r}v${h-2*r}${corner}-${r} ${r}h-${w-2*r}${corner}-${r} -${r}v-${h-2*r}${corner}${r} -${r}Z`;
  };
  const star = "M11.36 2.95Q12 1.6 12.64 2.95L15.1 8l5.6.8q1.47.21.41 1.25l-4.06 3.95.97 5.58q.25 1.47-1.07.78L12 17.75l-4.95 2.61q-1.32.69-1.07-.78l.97-5.58-4.06-3.95Q1.83 9.01 3.3 8.8L8.9 8Z";
  const landmarks = {
    1: [
      "M2 12h4.1q.8 0 1.05-.85L9.2 4q.35-1.2.65 0l4.18 16q.32 1.2.68 0l2.05-7.15Q17 12 17.9 12H22"
    ],
    2: [
      "M3 5v14m0-4h18v4M11 15v-5a1 1 0 0 1 1-1h4a5 5 0 0 1 5 5v1",
      circle(7,11,1.8)
    ],
    3: [
      "M12 21 3.9 12.5C-1 7 5.8.3 10.5 5L12 6.5 13.5 5C18.2.3 25 7 20.1 12.5ZM8.5 11.6l2.3 2.3 4.9-5"
    ],
    4: [
      "M2.5 10.5a8 8 0 0 1 8-8v8H21a9.4 9.4 0 0 1-18.5 0ZM3 10.5h8",
      circle(7,20,1.5)+circle(17,20,1.5)
    ],
    5: [
      "M10.5 3h3A1.5 1.5 0 0 1 15 4.5V9h4.5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5H15v4.5a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 19.5V15H4.5A1.5 1.5 0 0 1 3 13.5v-3A1.5 1.5 0 0 1 4.5 9H9V4.5A1.5 1.5 0 0 1 10.5 3Z"
    ],
    6: [
      "M12 4.2C7 1 2 4.3 3.9 10.4c.9 2.8 1.1 10.4 4 10.4 2.2 0 1.1-7.4 4.1-7.4s1.9 7.4 4.1 7.4c2.9 0 3.1-7.6 4-10.4C22 4.3 17 1 12 4.2Z",
      "M12 4.2q1.7 1.2 3.6 1.3"
    ],
    7: [
      "M3 3h7.5a4.5 4.5 0 0 1 0 9H5M5 3v14M3 17h4M10 12l9 10M19 13l-8 9"
    ],
    8: [
      "M5.2 3h2.1q1 0 1.35 1l1.2 3.8q.22.8-.35 1.42l-1.8 1.9a14 14 0 0 0 5.18 5.18l1.9-1.8q.62-.57 1.42-.35l3.8 1.2q1 .35 1 1.35v2.1q0 2.4-2.6 2.2A17.5 17.5 0 0 1 3 5.6Q2.8 3 5.2 3Z"
    ],
    9: [
      circle(12,15.5,5.8)+"M7.6 11.7 3.8 4Q3 2.5 4.8 2.5h14.4Q21 2.5 20.2 4l-3.8 7.7",
      "M9 2.5l3.8 7.2M12 13.5v4m-2-2h4"
    ],
    10: [
      "M12 2v7M8.5 5.5h7M2 12h4M4 12v9M2 21h4M9 12v9M14 12v9M9 16.5h5M22 12h-2.8a2.25 2.25 0 0 0 0 4.5h.6a2.25 2.25 0 0 1 0 4.5H17"
    ],
    11: [
      rect(6.5,2.5,11,4,1.2)+"M8 6.5v1q0 1.1-1.7 2Q5 10.3 5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7q0-1.7-1.3-2.5-1.7-.9-1.7-2v-1",
      "M12 12v5m-2.5-2.5h5"
    ],
    12: [
      "M2.5 12a9.5 8 0 0 1 19 0Q19 10 16.7 12q-2.35-2-4.7 0-2.35-2-4.7 0-2.3-2-4.8 0ZM12 12v6a3 3 0 0 1-6 0",
      "M12 2v2"
    ],
    13: [
      "M11 19a8.5 8.5 0 1 1 8-8M2 10.5h17M10.5 2C6 6 6 15 10.5 19M10.5 2q3.7 4 3.4 8M17.5 13v9M13 17.5h9"
    ],
    14: [
      "M2.5 11.5 10.7 4q1.3-1.15 2.6 0l8.2 7.5M5 9.3v9.2q0 2 2 2h10q2 0 2-2V9.3",
      "M10 20.5V15a2 2 0 0 1 4 0v5.5"
    ],
    15: [
      "M20.8 14A9 9 0 1 1 10 3.2 8.3 8.3 0 0 0 20.8 14Z",
      "M17 3.5V9m-2.75-2.75h5.5"
    ],
    16: [
      "M4.6 10a3.9 3.9 0 1 1 5.1-4.6q2.3-.6 4.6 0a3.9 3.9 0 1 1 5.1 4.6C22.4 16 18.3 21 12 21S1.6 16 4.6 10ZM8.5 11h.1m6.8 0h.1M11 14.6h2l-1 1Z",
      "M12 15.6q-1 2.2-2.7 1.2M12 15.6q1 2.2 2.7 1.2"
    ],
    17: [
      "M2 13 5 3l3 10M3 10h4M10.5 3v10h2a2.5 2.5 0 0 0 0-5h-2 2a2.5 2.5 0 0 0 0-5ZM22 4c-6-5-6 13 0 8M3 17h15l3 2-3 2H3Z",
      "M6 17v4M17 17v4"
    ],
    18: [
      "M4 3.5 7 13q.4 1.3 1.8 1.3H18V13a2.5 2.5 0 0 0-2.5-2.5H6.2M9 14.3l-2 5M15 14.3l2 5M3 17.7q9 5.6 18 0"
    ],
    19: [
      "M2 10.5 10.8 4q1.2-.85 2.4 0l8.8 6.5M12 20.5C1 14.2 8.6 7.6 12 12c3.4-4.4 11 2.2 0 8.5Z"
    ],
    20: [
      rect(4,2.5,11,19,2)+"M15 8h3a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2h-3",
      "M8 7h.2M11 7h.2M8 11h.2M11 11h.2M8 15h.2M11 15h.2M9.5 21.5v-3"
    ],
    21: [
      "M2 13 7 8q1-1 2 0l5 5M4 11v8a1 1 0 0 0 1 1h7v-9M10 9l4-4q1-1 2 0l6 6M20 9v10a1 1 0 0 1-1 1h-7",
      "M8 20v-4M16 12v2"
    ],
    22: [
      "M2 16V7l8-3 8 3v9h-6m-5 0H2M18 15l4 2M5 9h4v3H5ZM13 16V9h3v7"+circle(9.5,17,2.4)
    ],
    23: [rect(2.5,5,19,14,3)+"M3.5 7l7.1 5.6q1.4 1.1 2.8 0L20.5 7"],
    24: ["M12 2v20M17.5 6.5C15 3.5 6.8 4 6.8 8.2c0 4.9 10.7 2.5 10.7 7.6 0 4.3-8.4 4.9-11.2 1.6"],
    25: [rect(5,2.5,14,19,3)+"M8.5 7H15.5M9 12h.1M15 12h.1M9 16.5h.1M15 16.5h.1","M12 12h.1M12 16.5h.1"],
    26: [rect(2.5,4,19,12,2.5)+"M12 16v4m-4 0h8","M6.5 10l2.7-2.7"],
    27: [
      "M3 10h18l-2.1 8.3q-.4 1.7-2.4 1.7h-9q-2 0-2.4-1.7L3 10ZM6 10l4-6M18 10l-4-6",
      "M9.5 13.5l.4 3m4.6-3-.4 3"
    ],
    28: ["M3 3v5a3.5 3.5 0 0 0 7 0V3M6.5 3v18M19 21V3q-5 3-4.5 10H19"],
    29: ["M2.5 19h19M4 16a8 8 0 0 1 16 0ZM12 8V5M10 5h4","M8 13q1-1.5 2.5-1.7"],
    30: [
      "M3 17v-4l2.7-6.2Q6.4 5 8.3 5h7.4q1.9 0 2.6 1.8L21 13v4H3ZM4 11h16M5 17v2m14-2v2",
      "M6 14h2m8 0h2"
    ],
    31: [
      "M12 21v-6Q3 15 3 6q9 0 9 9ZM12 12q0-9 9-9 0 9-9 9Z"
    ],
    32: [
      "M2 11a10 3.5 0 1 0 20 0a10 3.5 0 1 0-20 0ZM2 11l2 7c2 3.7 14 3.7 16 0l2-7M5 8.5V2l4 1.5L5 5M16 7.8V2l4 1.5L16 5",
      "M7 14l1 6M12 14.5v6M17 14l-1 6M6 12.8q6-3.7 12 0"
    ],
    33: [
      "M12 21v-4C8 19 5 17 3 15l5-.5Q4 12 2.5 8q4 0 7 3Q9 6 12 2q3 4 2.5 9 3-3 7-3-1.5 4-5.5 6.5l5 .5q-4 4-9 2"
    ],
    34: [
      "M3 19 4 4.5Q4 3 5.5 3H7q1.2 0 1.25 1.5l.45 7.4L14 8.5q1-.6 1 .65v3L20 9q1-.65 1 .6V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",
      "M7 16.7h1.4m3.1 0h1.4m3.1 0h1.4"
    ],
    35: [
      "M3.5 8Q3.5 6.8 5 6l5.6-3q1.4-.7 2.8 0L19 6q1.5.8 1.5 2v8q0 1.2-1.5 2l-5.6 3q-1.4.7-2.8 0L5 18q-1.5-.8-1.5-2ZM4 7l8 4.5L20 7M12 11.5v9.8",
      "M8 4.5 16 9v3"
    ],
    36: [
      "M2 2h5M4.5 2v6M8 8l2-6 2 6M9 6h2M14 2l4 6M18 2l-4 6M21 2v6M4 19H2v-4h3l3-4h7l3 4 4 1v3h-2M8 19h8M5 15h13"+circle(6,19,2)+circle(18,19,2),
      "M12 11v4"
    ],
    37: [
      "M9.5 14.5l5-5M8 10l-3.5 3.5a4.24 4.24 0 0 0 6 6L14 16m2-2 3.5-3.5a4.24 4.24 0 0 0-6-6L10 8"
    ],
    38: [
      "M4 15V6q0-2 2-2h12q2 0 2 2v9ZM4 15l-2 3q-.8 2 2 2h16q2.8 0 2-2l-2-3",
      "M10 7.5l-2.5 2 2.5 2M14 7.5l2.5 2-2.5 2"
    ],
    39: [
      rect(5,5,14,14,3)+"M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3",
      rect(9,9,6,6,1.5)
    ],
    40: [
      "M2.8 8.2 11 4.6q1-.45 2 0l8.2 3.6q1.35.6 0 1.2L13 13q-1 .45-2 0L2.8 9.4q-1.35-.6 0-1.2ZM6 11l.6 5q5.4 4.6 10.8 0l.6-5",
      "M21.5 9v6.5l-.65 2"
    ],
    41: [
      "M4.1 12.4l8.3-8.3a5.3 5.3 0 0 1 7.5 7.5l-8.3 8.3a5.3 5.3 0 0 1-7.5-7.5ZM8.25 8.25l7.5 7.5"
    ],
    42: [
      "M2 20.5Q4.5 15 4 8h5q-.5 7 2 12.5ZM13 20.5Q15.5 15 15 8h5q-.5 7 2 12.5Z",
      "M6.5 5.5C4.5 4 8 3 7 2M17.5 5.5C15.5 4 19 3 18 2"
    ],
    43: [
      "M3 16 5 7q.3-1.5 2-1.5h10q1.7 0 2 1.5l2 9ZM12 16v4m-4 0h8M4.3 11h15.4",
      "M10 5.5 9 16m5-10.5L15 16"
    ],
    44: [
      "M4 21 8 3M20 21 16 3M12 4v3m0 4v2m0 4v3"
    ],
    45: [
      rect(5,2.5,14,15.5,4)+"M5 11h14M9 18l-3 3.5M15 18l3 3.5",
      "M9 14.5h.1m5.8 0h.1M12 5v6"
    ],
    46: [
      "M10.2 9V5Q10.3 2 12 2t1.8 3v4l7.2 4.2v2.1l-7.2-2v4.6l2.7 2v1.6L12 20.4l-4.5 1.1v-1.6l2.7-2v-4.6l-7.2 2v-2.1Z"
    ],
    48: [
      "M1.5 21V7L12 2l10.5 5v14M11 12V9q1-3 2 0v3l6 3v1.5l-6-1.3V19l2 1.7v1L12 21l-3 .7v-1l2-1.7v-3.8l-6 1.3V15Z"
    ],
    49: [
      "M2 16h20M4 16V6m16 0v10M4 7c4 7.5 12 7.5 16 0",
      "M8 11.2V16m8-4.8V16M3 20q2-1.4 4 0t4 0 4 0 4 0"
    ],
    50: [
      "M2.5 12h19l-2.1 4.5q-.5 1-2 1H6.8q-1.4 0-2.1-1ZM6 12V8h11v4M9 8V4h5v4",
      "M3 20.5q2.25-1.5 4.5 0t4.5 0 4.5 0 4.5 0"
    ],
    51: [
      "M2 13h20v2l-5 2h-2v2l2 2H7l2-2v-2Q4 17 2 13ZM4 5l3-2 4 6-3 2ZM9 6l7-4M15 10l2-3M18 11l3-1"
    ],
    52: [
      rect(2.5,7,19,13.5,3)+"M8 7V5q0-2 2-2h4q2 0 2 2v2M12 11v5.5m-2.75-2.75h5.5"
    ],
    53: [
      "M2 12l4-6 6-3 6 3 4 6M4 9v11.5h16V9M8 20.5V13h8v7.5",
      "M8 13l8 7.5m0-7.5-8 7.5M11 8h2"
    ],
    54: [
      "M2 21h20M4 21V12L2 8l2-4 3 1-1 6-2 1M7 7l14 5M9 21l3-12 4 12M20 12v6M10 17h5"+circle(20,19,1.7),
      "M10 17l4-4"
    ],
    55: [
      "M2.5 7q2.4-2.5 4.75 0T12 7t4.75 0t4.75 0M2.5 12q2.4-2.5 4.75 0T12 12t4.75 0t4.75 0M2.5 17q2.4-2.5 4.75 0T12 17t4.75 0t4.75 0"
    ],
    56: [
      "M3 11 12 4l9 7M6 9v6M18 9v6M2.5 18q2.4-2.5 4.75 0T12 18t4.75 0t4.75 0",
      "M10 14v-3h4v3"
    ],
    57: [
      "M12 2.5 5.5 11h3L3 18h18l-5.5-7h3ZM12 18v4"
    ],
    58: [
      "M12 11c-2.7 0-7.8 5.8-6 8.2 1.6 2.1 3.6.2 6 .2s4.4 1.9 6-.2C19.8 16.8 14.7 11 12 11Z"+
      circle(4,10,1.65)+circle(8.7,5.5,1.9)+circle(15.3,5.5,1.9)+circle(20,10,1.65)
    ],
    59: [
      "M4 18H2v-6h12V9h5l3 5v4h-2M8 18h8M14 12v6M3 12l12-7-1.5-3L2 8.5ZM6 7l1.5 2.5M10 4.5l1.5 2.5"+circle(6,18,2)+circle(18,18,2),
      "M14 14h8M16 9V7h2v2"
    ],
    60: [
      "M4 2h17v4h-6l-1 3h-4l-2 4H3l3-7-2-1ZM10 9l1-3h4M7 16c-6-3-6 9 0 5v-2H5M10 16v4a2 2 0 0 0 4 0v-4M17 22v-6l4 6v-6"
    ],
    61: [
      "M2.5 13h19c-2 6.2-17 6.2-19 0ZM12 13V5M6 8c0-4 6-4 6 2 0-6 6-6 6-2M12 17.5V21m-4 0h8"
    ],
    62: [
      "M7 12V4a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 17 4v8M5 12h14M3 15v4q0 2 2 2h14q2 0 2-2v-4",
      "M10 7.5l1.4 1.4L14.5 6"
    ],
    63: [
      "M8 5H6.5A2 2 0 0 0 4.5 7v12a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H16"+rect(8,2.5,8,5,2),
      "M8.5 12h7m-7 4.5h5"
    ],
    64: [rect(2,5,20,14,3)+circle(8.5,10.5,2)+"M5.5 15.5a3.6 3.6 0 0 1 6 0","M14.5 10H18m-3.5 4H17"],
    65: [
      "M3 20.5h18M4 12H20M5.5 12a6.5 6.5 0 0 1 13 0M12 5.5V2.3M6 12v8.5m12-8.5v8.5",
      "M10 15v5.5m4-5.5v5.5M12 2.5h3"
    ],
    66: [
      "M17.5 4C14 6.6 10 8 6 8a4 4 0 0 0 0 8c4 0 8 1.4 11.5 4ZM6 16l1.5 5",
      "M21 10q1 2 0 4M8 8v8"
    ],
    67: [
      "M2.5 9 12 3l9.5 6ZM5.5 12v6M12 12v6m6.5-6v6M3 21h18"
    ],
    68: [
      "M2.5 7q0-2.5 2.5-2.5h3.8q1.2 0 2 1l1.8 2H19q2.5 0 2.5 2.5v7q0 2.5-2.5 2.5H5q-2.5 0-2.5-2.5ZM3 11h18"
    ],
    69: [rect(4.5,10,15,11,2.5)+"M7.5 10V7a4.5 4.5 0 0 1 9 0v3","M12 14v3"],
    70: [
      "M3 5q5 .8 9-2.5Q16 5.8 21 5c-1 3.8-1 4.8-1 7q0 5-8 9.5Q4 17 4 12q0-2.2-1-7Z",
      circle(12,11.5,3.3)
    ],
    71: [
      "M12 3v18M8 21h8M4 6h16M6 6 2.5 14c1.1 3.8 5.9 3.8 7 0ZM18 6l-3.5 8c1.1 3.8 5.9 3.8 7 0Z",
      "M2.5 14h7m5 0h7"
    ],
    72: [
      circle(13.5,6.5,3.5)+"M3 13l3.5-1q1.4-.4 3 .3l3.4 1.4c2.1.8 1.1 3.7-1 3.1l-3-.8M14 16l5-2.4c2.2-1 3.5 1.7 1.7 3l-6 4q-1 .7-3 .3L3 18.5"
    ],
    73: [
      circle(7.5,7,3)+"M2 15q.4-4 5.5-4t5.5 4M2 16h20v4H2ZM18 8v5m-2 0h4M18 4v.5"
    ],
    74: [
      "M2 21h20M2 8l10-5 10 5ZM3 8V21M21 8V21M6.5 11v4.9a2.1 2.1 0 0 0 4.2 0V11M17.5 11H15a1.75 1.75 0 0 0 0 3.5h.75a1.75 1.75 0 0 1 0 3.5h-2.5"
    ],
    75: [rect(3,4,18,6.5,2)+rect(3,13.5,18,6.5,2),"M6.5 7.25h3m-3 9.5h3M17 7.25h.1M17 16.75h.1"],
    76: [
      "M9.5 3C5 3 2 5.5 2 9a5.8 5.8 0 0 0 2.1 4.5L3.5 17l4.1-2.1Q8.5 15 9.5 15C14 15 17 12.5 17 9S14 3 9.5 3ZM19.5 9q5 4.2.5 9l.5 3-4-2c-2.9.4-5.2-.2-6.6-1.6"
    ],
    77: [
      circle(12,12,10)+"M2 12h20M12 2v20M5.4 4.5c4.4 4.6 4.4 10.4 0 15M18.6 4.5c-4.4 4.6-4.4 10.4 0 15"
    ],
    78: [
      "M3 20V4q2-1.6 4 0t4 0v8q-2 1.6-4 0t-4 0",
      "M14 21V6q2-1.6 4 0t4 0v8q-2 1.6-4 0t-4 0"
    ],
    79: [star],
    80: [
      "M12 6Q8.5 3 2.5 4.5v14Q8 17 12 20q4-3 9.5-1.5v-14Q15.5 3 12 6ZM12 6v14",
      "M6 9q1.4-.2 3 .5M15 9.5q1.6-.7 3-.5"
    ],
    81: ["M13.5 2 4.7 13q-.8 1 .6 1h5.3l-1 8 9.6-11q.8-1-.5-1h-6.2Z"]
  };

  const block = [[0,0],[100,0],[100,100],[0,100]];
  const entrance = [[0,0],[100,0],[100,84],[76,84],[76,100],[24,100],[24,84],[0,84]];
  const wings = [[0,18],[19,18],[19,0],[81,0],[81,18],[100,18],[100,82],[81,82],[81,100],[19,100],[19,82],[0,82]];
  const annex = [[0,0],[78,0],[78,32],[100,32],[100,100],[0,100]];
  const hall = [[20,0],[80,0],[100,24],[100,100],[0,100],[0,24]];
  const octagon = [[22,0],[78,0],[100,25],[100,75],[78,100],[22,100],[0,75],[0,25]];
  const plans = {
    1:wings,
    14:[[0,0],[100,0],[100,90],[74,90],[74,100],[26,100],[26,90],[0,90]],
    17:[[0,0],[100,0],[100,30],[93,30],[93,70],[100,70],[100,100],[0,100],[0,70],[7,70],[7,30],[0,30]],
    20:annex,
    21:hall,
    22:[[0,0],[78,0],[100,28],[100,100],[0,100]],
    27:entrance,
    30:annex,
    31:hall,
    32:ellipse(50,50,50,50,64),
    34:[[0,0],[44,0],[44,17],[72,0],[72,17],[100,0],[100,100],[0,100]],
    37:entrance,
    38:wings,
    39:octagon,
    40:[[0,0],[100,0],[100,100],[73,100],[73,85],[27,85],[27,100],[0,100]],
    41:[[29,0],[100,0],[100,76],[71,76],[71,100],[0,100],[0,24],[29,24]],
    42:[[0,22],[18,22],[18,0],[82,0],[82,22],[100,22],[100,100],[0,100]],
    43:[[16,0],[100,0],[84,100],[0,100]],
    45:[[0,16],[28,16],[28,0],[72,0],[72,16],[100,16],[100,84],[72,84],[72,100],[28,100],[28,84],[0,84]],
    46:[[0,0],[100,0],[100,65],[74,65],[74,100],[26,100],[26,65],[0,65]],
    48:hall,
    49:[[0,26],[24,26],[24,0],[76,0],[76,26],[100,26],[100,74],[76,74],[76,100],[24,100],[24,74],[0,74]],
    50:[[0,0],[73,0],[73,24],[100,24],[100,100],[0,100]],
    51:[[0,0],[70,0],[70,12],[100,12],[100,76],[75,76],[75,100],[25,100],[25,76],[0,76]],
    53:[[0,0],[76,0],[100,34],[100,100],[0,100]],
    54:[[0,0],[77,0],[100,30],[100,100],[0,100]],
    55:ellipse(50,50,50,50,48),
    56:hall,
    57:[[0,0],[74,0],[100,35],[100,100],[22,100],[0,80]],
    60:hall,
    67:wings,
    68:annex,
    69:[[0,0],[20,0],[20,8],[80,8],[80,0],[100,0],[100,20],[92,20],[92,80],[100,80],[100,100],[80,100],[80,92],[62,92],[62,100],[38,100],[38,92],[20,92],[20,100],[0,100],[0,80],[8,80],[8,20],[0,20]],
    75:octagon,
    77:ellipse(50,50,50,50,48),
    79:[[50,0],[100,29],[89,100],[11,100],[0,29]],
    80:[[0,0],[18,0],[18,10],[82,10],[82,0],[100,0],[100,100],[82,100],[82,90],[18,90],[18,100],[0,100]],
    81:annex
  };
  function footprint(p) {
    const [l,t,r,b]=p.rect;
    return (plans[p.number] || block).map(([x,y])=>
      [Math.round(l*100+x*(r-l))/100,Math.round(t*100+y*(b-t))/100]);
  }

  function detail(api,p) {
    const [l,t,r,b]=p.rect;
    const unit=Math.min(r-l,b-t)/26;
    const scale=p.number===74 ? .96 : .93;
    const transform=`translate(${(l+r)/2} ${(t+b)/2}) scale(${unit}) translate(-12 -12)`;
    const paths=landmarks[p.number];
    if(!paths)throw new Error("Missing town drawing for "+p.id);
    paths.forEach((d,index)=>api.landmark(d,transform+` translate(12 12) scale(${scale}) translate(-12 -12)`,unit*scale,index>0 && p.number!==78));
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
  const point = ([x,y]) => Math.round(x)+","+Math.round(y);
  const trace = points => "M"+points.map(point).join(" ");
  const panel = ([x,y,r,b]) => `M${x} ${y}H${r}V${b}H${x}Z`;
  function bank(points, radius) {
    return points.map(([x,y],i)=>{
      const toward=([u,v])=>{
        const t=Math.min(.5,radius/Math.hypot(u-x,v-y));
        return point([x+(u-x)*t,y+(v-y)*t]);
      };
      const n=points.length;
      return (i?"L":"M")+toward(points[(i+n-1)%n])+"Q"+point([x,y])+" "+toward(points[(i+1)%n]);
    }).join("")+"Z";
  }

  function painter(append,c) {
    function patch(d,fill,extra={}) {
      append("path",{d,fill,class:"atlas-terrain","pointer-events":"none",...extra});
    }
    function line(d,stroke,width,extra={}) {
      append("path",{d,fill:"none",stroke,"stroke-width":width,"stroke-linecap":"round",
        "stroke-linejoin":"round",class:"atlas-scenery-line","pointer-events":"none",...extra});
    }
    function stroke(points,width) {
      line(trace(points),c("#959b87","#87968c"),width);
    }
    return {patch,line,stroke,c};
  }

  function shore({patch,line,c},bounds) {
    const coast=bank(SCENE.land,150), island=bank(SCENE.island,155);
    const sea=c("#85b9be","#173748"), shoal=c("#b5d8d5","#295469");
    const foam=c("#f4f7ec","#608988"), sand=c("#efdcb8","#68614b");
    patch(panel(bounds),sea);

    for(const [width,tint] of [
      [465,c("#90c1c4","#193f50")],[314,c("#9ccacb","#1e4758")],
      [190,shoal],[77,c("#d4e5dc","#3d6674")]
    ]){
      line(coast+island,foam,width+6,{opacity:.56});
      line(coast+island,tint,width);
    }
    line(coast+island,foam,32);
    line(coast+island,sand,23);
    patch(coast,c("#f1ebdf","#343f40"));
    patch(island,sand);
    patch("M4303 1592Q4390 1425 4489 1568Q4561 1744 4464 2096Q4391 2314 4259 2138Q4234 1976 4303 1592Z",
      c("#d0dabe","#435c50"));

    const grass=c("#dae4d1","#364e45"), park=c("#c2d8c2","#405e51");
    patch("M0 0H1900L1840 600L2110 1230Q2095 1352 1620 1460L1380 1520V2150L1410 2400L0 2490Z",grass);
    patch("M1890 0H3810L3830 437Q3730 548 3560 550H2200L1840 684Z",grass);
    patch("M120 2425H1390V3040Q1030 3230 120 3100Z",grass);
    patch("M1380 1530H2456L2635 2400H1400ZM2640 1460H3825V2110H2780Z",c("#e9e9da","#374944"));
    patch("M2240 2400H3840L3880 3300H2240Z",c("#e6e4dc","#363f44"));
    patch("M0 0H1170Q953 132 932 392T720 782Q298 800 0 1034Z"+
      "M0 1835Q361 2019 721 1940T1090 2180L890 2440H0Z",park);
    const river=bank(SCENE.river,154), border=bank(SCENE.borderRiver,142);
    const lake=bank([[2010,115],[2180,120],[2300,217],[2220,310],[2080,290],[1970,220]],64);
    const water=river+border+lake;
    line(water,park,95);
    line(water,c("#8eb19a","#537462"),54);
    line(water,park,47);
    line(water,foam,14);
    patch(water,shoal,{"data-inland-water":""});
    line(water,c("#78aeb0","#4f7b86"),3);
    patch("M3770 2470Q3950 2514 3990 2440Q4140 2510 3980 2640Q3990 2530 3770 2519Z",shoal);
    patch(trace(SCENE.harborWater)+"Z",shoal);
    line(trace(SCENE.harborWater.slice(0,6)),c("#998a74","#ad9e83"),8);
    line(trace(SCENE.borderLine),c("#629297","#a2c4c2"),4,{"stroke-dasharray":"22 20"});
  }

  function cultivation({patch,line,c}) {
    const wheat=c("#ead9b4","#5c5341"), flax=c("#e0d5b8","#5a5546");
    const sage=c("#c6d4ad","#465d49"), ink=c("#91a985","#6f906d");
    function plot(box,style) {
      const [l,t,r,b]=box;
      const orchard=style===2;
      patch(panel(box),[wheat,flax,sage][style],{"data-field":""});
      let rows="";
      if(orchard){
        for(let x=l+21;x<r-9;x+=35)for(let y=t+20;y<b-8;y+=32)rows+=circle(x,y,8);
        patch(rows,ink);
      } else {
        if(style===0)for(let x=l+14;x<r-8;x+=19)rows+='M'+x+' '+(t+6)+'V'+(b-6);
        else for(let y=t+14;y<b-8;y+=19)rows+='M'+(l+6)+' '+y+'H'+(r-6);
        line(rows,c("#cfb98e","#84775c"),3);
      }
    }
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const x=120+i*180,y=140+j*160;
      plot([x+2,y+2,x+178,y+158],(i+j)%2 ? j%2 : 2);
    }
    for(const box of [[860,143,1190,345],[865,367,1165,643],[1220,143,1440,337],
        [401,1100,660,1285],[808,1110,1007,1360],[395,1530,662,1710]])plot(box,0);
    for(const box of [[1050,1220,1280,1370],[800,1510,1020,1760],[1070,872,1340,953],
        [24,1538,161,1780],[1100,1800,1340,2035]])plot(box,1);
    for(const box of [[303,2033,682,2250],[793,1800,1043,2090]])plot(box,2);
    line("M165 185L300 300 480 460 660 620 795 735",c("#50785b","#c6ddbc"),4,{"stroke-dasharray":"10 10"});
    patch(circle(300,300,8)+circle(480,460,8)+circle(660,620,8),c("#50785b","#c6ddbc"));
  }

  function greens({patch,line,c}) {
    const grass=c("#b8d2b6","#415e4f"), walk=c("#faf5e7","#94a78d");
    const tones=["","",""];
    const tree=(x,y,r,i)=>{tones[i%3]+=circle(Math.round(x),Math.round(y),r);};
    function avenue(x,y,dx,dy,count,r=12){
      for(let i=0;i<count;i++)tree(x+i*dx,y+i*dy,r,i);
    }
    patch(panel([2614,909,2786,1242]),grass);
    for(const [x,y,w,h] of [[2354,214,305,253],[1778,2025,159,180]]){
      patch(rect(x,y,w,h,12),grass);
      const u=x+w/2,v=y+h/2;
      line('M'+u+' '+y+'v'+h+'M'+x+' '+v+'h'+w+circle(u,v,Math.round(w*.22)),walk,9);
      patch(circle(u,v,13),walk);
      avenue(x+20,y+20,0,(h-40)/5,6,10);
      avenue(x+w-20,y+20,0,(h-40)/5,6,10);
    }
    for(const row of [[2330,518,58,0,7],[3536,227,48,0,6],[1970,470,50,0,5],
      [3821,142,0,60,6],[2250,598,56,0,3],[3510,598,50,0,5],[2020,688,44,0,3],
      [1524,915,20,54,9],[2488,2482,52,0,3],[3530,2528,55,0,5],[1786,2824,0,56,4],
      [2915,2220,0,54,3],[2420,2925,0,55,4],[1850,1759,50,0,3],[1691,2050,0,54,5],
      [1958,2042,0,54,6],[1730,2280,55,0,5],[3752,1527,0,43,4],[4519,1710,0,48,6],
      [4295,1850,0,53,4],[2400,1078,55,0,3],[3281,942,0,52,6],
      [2569,935,0,56,3],[3526,1304,0,50,3],[2750,1721,0,52,2],[3443,1714,53,0,4]])avenue(...row);

    for(const [x,y,rx,ry,n] of [[153,944,191,44,38],[58,438,34,352,68],[1638,159,90,143,45],
        [1750,1089,67,133,35],[398,2329,157,41,28],[844,2265,69,55,9],
        [365,3013,164,48,33],[1352,3094,68,124,21],[1663,3070,56,51,10],[2416,74,138,38,20],
        [3688,392,64,79,21],[3755,3099,120,47,24],[4322,2150,27,48,7],[3695,760,40,47,6]]){
      for(let i=0;i<n;i++){
        const a=i*2.4, k=Math.sqrt(i/n);
        tree(x+rx*k*Math.cos(a),y+ry*k*Math.sin(a)+17*Math.sin(i*1.7),12+(i*13)%17,i);
      }
    }
    const fills=[c("#9ab99e","#446957"),c("#aac4a3","#4e705b"),c("#8bac93","#3b604e")];
    tones.forEach((d,i)=>patch(d,fills[i]));
  }

  function chart({patch,line,c}) {
    const marine=c("#43747a","#88adad"), paper=c("#fff9e9","#aecacd");
    const accent=c("#a96449","#cd8b6a");
    const north={transform:"translate(4430 287)"};
    line(circle(0,0,82),marine,3,north);
    for(let i=0;i<16;i++)line("M0-82v"+(i%2?6:12),marine,3,
      {transform:north.transform+" rotate("+(i*22.5)+")"});
    line("M-113 0H113M0-109V109",marine,3,north);
    patch("M0-98L-18 0H18Z",accent,north);
    patch("M0 98L-18 0H18Z",marine,north);
    patch(circle(0,0,10),paper,north);
    line("M-11-137v-30l22 30v-30",marine,6,north);
    let marks="";
    for(const [x,y] of [[4170,520],[4645,740],[4300,1150],[4670,1340],[4150,2710],[4630,3010]]){
      marks+='M'+(x-12)+' '+y+'h24m-12-12v24';
    }
    line(marks,paper,3,{opacity:.8});
    line("M3900 2200h125m-125 60h153m-153 60h125m-125 60h138",c("#99886a","#b39c77"),13);
    for(const [x,y,a] of [[4165,880,24],[4490,968,-36],[4430,2780,-32],[4210,3030,16]]){
      const pose={transform:'translate('+x+' '+y+') rotate('+a+') scale(.8)',opacity:.68};
      line("M-15 28Q-18 64-40 96M15 28Q18 64 40 96",paper,3,pose);
      patch("M0-49Q26-18 15 35H-15Q-26-18 0-49Z",paper,pose);
      line("M0-24v38",marine,7,pose);
    }
  }

  function trails({line,patch,c}){
    const path="M1510 951C1600 971 1580 1162 1726 1224S1984 1334 2050 1450"+
      "M1700 1212Q1890 1242 1842 1075L1749 872"+
      "M546 1080Q421 1130 364 1038C327 963 196 1056 8 988";
    line(path,c("#fff9eb","#788e7c"),11);
    line(path,c("#a7ad89","#364e45"),3,{"stroke-dasharray":"9 12"});
    for(let i=0;i<5;i++){
      const h=46*i;
      line("M185 "+(3140+h)+"C590 "+(3020+h)+" 658 "+(3205+h)+" 1060 "+(3145+h)+
        "S1490 "+(3030+h)+" 1720 "+(3300+h),c("#d1d2b8","#4b5b53"),3);
    }
    const jet={transform:"translate(676 2830) scale(.84)",opacity:.82};
    patch("M104 0Q98-11 74-11H31L-7-83H-18L-1-11H-68L-86-35H-94L-87 0"+
      "L-94 35H-86L-68 11H-1L-18 83H-7L31 11H74Q98 11 104 0Z",c("#fffef2","#e6ebe3"),
      {...jet,stroke:c("#526f70","#314b4b"),"stroke-width":3,"stroke-linejoin":"round"});
    line("M-80 0h26",c("#859f9c","#637d7e"),6,jet);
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
  function bridge(api,a,b,width) {
    var dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    if(length<2)return;
    var nx=-dy/length,ny=dx/length,half=width/2+5;
    const deck=[[a[0]+nx*half,a[1]+ny*half],[b[0]+nx*half,b[1]+ny*half],[b[0]-nx*half,b[1]-ny*half],[a[0]-nx*half,a[1]-ny*half]];
    api.line(trace(deck)+"Z",api.c("#999787","#a5b2aa"),3);
    [a,b].forEach(function(end) {
      api.stroke([[end[0]+nx*(half+5),end[1]+ny*(half+5)],[end[0]-nx*(half+5),end[1]-ny*(half+5)]],3);
    });
  }
  function transportBridges(api) {
    function route(points,width) {
      for(var seg=1;seg<points.length;seg++) {
        var a=points[seg-1],b=points[seg],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
        [SCENE.river,SCENE.borderRiver].forEach(function(water) {
          crossingIntervals(a,b,water).forEach(function(span) {
            var start=Math.max(0,span[0]-14/length),end=Math.min(1,span[1]+14/length);
            bridge(api,[a[0]+dx*start,a[1]+dy*start],[a[0]+dx*end,a[1]+dy*end],width);
          });
        });
      }
    }
    SCENE.roads.forEach(function(road){route(road.points,road.width);});
    SCENE.rail.forEach(function(rail){route(rail,18);});
    bridge(api,[3946,1800],[4268,1800],30);
  }
  function utilityNetwork(api) {
    var corridor=SCENE.utilityCorridor;
    api.stroke(corridor,1.8);
    for(var seg=1;seg<corridor.length;seg++) {
      var a=corridor[seg-1],b=corridor[seg],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),nx=-dy/length,ny=dx/length;
      api.stroke([[a[0]+nx*5,a[1]+ny*5],[b[0]+nx*5,b[1]+ny*5]],1.2);
      for(var dist=0;dist<length;dist+=90) {
        var x=a[0]+dx*dist/length,y=a[1]+dy*dist/length;
        api.stroke([[x+nx*8,y+ny*8],[x-nx*8,y-ny*8]],2);
      }
    }
    api.stroke([[1470,575],[1465,575]],1.5);
    api.stroke([[1470,535],[1530,535],[1530,550]],1.5);
    SCENE.substations.forEach(function(site) {
      const r=site.rect,cx=(r[0]+r[2])/2;
      api.patch(panel(r),api.c("#c4c9bc","#788681"));
      for(const y of [r[1]+15,r[1]+35]){
        api.line(circle(cx,y,6),api.c("#929988","#485651"),2);
      }
    });
  }

  function streets(api) {
    const {line,c}=api;
    const roads=SCENE.roads;
    for(const {points,width} of roads)line(trace(points),c("#d6d0c2","#2b3b3b"),width+6);
    for(const {points,width} of roads)line(trace(points),c("#fffef9","#687a76"),width);
    line("M2680 810v26m52 -26v26m52 -26v26M3090 550v-42H2740v-28M2240 425H2350M2660 425H2750"+
      "M1634 2130h146M1930 2130h62M1815 1690v28M2300 1810h-48M1660 1916h-26M3120 2096v-26",
      c("#d3cbb6","#69746b"),10);
    let walks="";
    for(const x of [2140,2595,2800,3060,3490]){
      for(const y of [890,1260]){
        for(let i=-9;i<=9;i+=6){
          walks+=`M${x+i} ${y+23}v10`;
          if(x>2140)walks+=`M${x-31} ${y+i}h11`;
          walks+=`M${x+20} ${y+i}h11`;
        }
      }
    }
    line(walks,c("#d3cbb8","#a0aca2"),3);
    for(const rail of SCENE.rail){
      line(trace(rail),c("#888e83","#a1b1a9"),11);
      line(trace(rail),c("#f8f4e9","#49514e"),6,{"stroke-dasharray":"13 12","stroke-linecap":"butt"});
    }
    transportBridges(api);
  }

  function airfield({patch,line,c}) {
    patch("M190 2780H1320V2880H190Z",c("#97aba7","#64797b"));
    patch("M350 2830V2750H1110V2640H1150V2830H1110V2770H380V2830Z",c("#b9c3b8","#536868"));
    line("M260 2830H1240",c("#fffdf2","#b9c6c7"),9,{"stroke-dasharray":"45 55"});
    let stripes="";
    for(let i=0;i<5;i++)stripes+=`M205 ${2795+17*i}h34M1270 ${2795+17*i}h34`;
    line(stripes,c("#fffdf2","#b9c6c7"),7);
    patch(panel([760,2650,830,2740]),c("#c7c9be","#5c696a"));
    patch(trace(ellipse(795,2695,25,32,8))+"Z",c("#929f9e","#8c9a9a"));
    patch(circle(795,2695,13),c("#e9e9dd","#526262"));
  }

  function draw(append,data,color) {
    const api=painter(append,color);
    shore(api,data.bounds);
    cultivation(api);
    airfield(api);
    trails(api);
    greens(api);
    streets(api);
    utilityNetwork(api);

    const {patch,c}=api;
    const stone=c("#d3c5b1","#787268");
    const lots=[[1780,2020,1930,2200],[2660,1980,2770,2080]];
    let roofs="";
    for(const [y,left,right] of [[1530,1440,2460],[1730,1440,2460],[1975,1440,2460],
        [2400,1440,2500],[1675,2710,3750],[1910,2710,3750],[2110,3110,3750]]){
      for(const side of [-1,1])for(let x=left;x<right-50;x+=78){
        const v=y+side*62,r=[x,v-18,x+48,v+18];
        if(!lots.some(lot=>intersects(r,lot,12))&&freeLot(r,data))roofs+=panel(r);
      }
    }
    for(const r of [[4320,1580,4380,1630],[4430,1630,4490,1680],[4300,1720,4360,1770],[4430,2090,4490,2140]])roofs+=panel(r);
    patch(roofs,stone);
    patch("M2540 2130h16v60h-16ZM1731 1940h23v22h-23Z",stone);
    chart(api);
    patch(panel(data.bounds),color("#fffaf2","#0c1d26"),{opacity:.18});
  }

  window.TOWN_SCENERY={draw,detail,footprint,labels:SCENE.labels};
})();
