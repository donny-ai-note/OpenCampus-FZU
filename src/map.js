function drawCampusMap(base){
  function line(points,stroke,width,fill='none',dash='none'){
    const p=document.createElementNS(base.namespaceURI,'polyline')
    for(const [k,v] of Object.entries({points:points.join(' '),stroke,fill,'stroke-width':width,'stroke-dasharray':dash,'stroke-linecap':'round','stroke-linejoin':'round'}))p.setAttribute(k,v)
    base.append(p)
    return p
  }
  for(const r of east.roads)if(![837820378,837821911].includes(r.id))line(r.points,'#fffdf1',11)
  line(lakeEdge.map(([r,f])=>avenue(f,r)),'#83bebd',2,'#97d2cf')
  line([avenue(155,-17),avenue(345,-17),avenue(345,0)],'#f3e4bd',5)
  line([avenue(308,115),avenue(354,174)],'#fff9e3',5)
  line([avenue(292,81),avenue(294,39)],'#fff9e3',5)
  for(let f=54;f<335;f+=13){
    for(const s of [-1,1]){
      const p=avenue(f,17*s)
      if(s<0&&f>144)continue
      line([p,[p[0]+.1,p[1]]],'#68a277',6)
    }
  }
  line([avenue(24),avenue(348)],'#fff9da',27)
  line([avenue(34),avenue(336)],'#99bf73',11)
  line([avenue(348),avenue(370,7)],'#fff6df',29)
  line([avenue(353,7),avenue(bridgeStart,7)],'#fff6df',42).setAttribute('stroke-linecap','butt')
  line([avenue(bridgeEnd),avenue(463)],'#fff6df',84).setAttribute('stroke-linecap','butt')
  for(const r of bridgeCenters){
    const deck=[avenue(bridgeStart,r),avenue(bridgeEnd,r)]
    line(deck,'#607c8d',bridgeHalf*2+2)
    line(deck,'#fff8dd',bridgeHalf*2)
  }
  line([avenue(437,7),avenue(437.1,7)],'#b49060',8.8)
  line([avenue(198,54),avenue(271,110),avenue(321,99)],'#fff9e3',6)
  const hall=avenue(322,99)
  line([[-30,0],[30,0],[30,34],[-30,34],[-30,0]].map(([x,z])=>offset(hall,axis+.21,x,z)),'#899e97',2,'#b2bfaf')
  east.buildings.forEach(b=>line(b.points,'#98a79c',1.5,b.id===938330347?'#d7996a':'#b6c7b8'))
  line(east.route.slice(0,-1),'#1c7769',7)
  line(east.route.slice(-2),'#1c7769',6,'none','3 7')
}
