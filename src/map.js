function drawCampusMap(base){
  function line(points,stroke,width,fill='none',dash='none'){
    const p=document.createElementNS(base.namespaceURI,'polyline')
    for(const [k,v] of Object.entries({points:points.join(' '),stroke,fill,'stroke-width':width,'stroke-dasharray':dash,'stroke-linecap':'round','stroke-linejoin':'round'}))p.setAttribute(k,v)
    base.append(p)
    return p
  }
  for(const r of east.roads)if(![837820378,837821911].includes(r.id))line(r.points,'#ffffff',11)
  line(lakeEdge.map(([r,f])=>avenue(f,r)),'#97adbd',2,'#aec6d8')
  line([avenue(155,-17),avenue(345,-17),avenue(345,0)],'#c3bbae',5)
  line([avenue(308,115),avenue(354,174)],'#fafafa',5)
  line([avenue(292,81),avenue(294,39)],'#fafafa',5)
  for(let f=54;f<335;f+=13){
    for(const s of [-1,1]){
      const p=avenue(f,17*s)
      if(s<0&&f>144)continue
      line([p,[p[0]+.1,p[1]]],'#a5aba1',6)
    }
  }
  line([avenue(24),avenue(348)],'#ffffff',27)
  line([avenue(34),avenue(336)],'#b5bfae',11)
  line([avenue(348),avenue(370,7)],'#fafafa',29)
  line([avenue(353,7),avenue(bridgeStart,7)],'#fafafa',42).setAttribute('stroke-linecap','butt')
  line([avenue(bridgeEnd),avenue(463)],'#fafafa',84).setAttribute('stroke-linecap','butt')
  for(const r of bridgeCenters){
    const deck=[avenue(bridgeStart,r),avenue(bridgeEnd,r)]
    line(deck,'#647886',bridgeHalf*2+2)
    line(deck,'#ffffff',bridgeHalf*2)
  }
  line([avenue(437,7),avenue(437.1,7)],'#a2937e',8.8)
  line([avenue(198,54),avenue(271,110),avenue(321,99)],'#fafafa',6)
  const hall=avenue(322,99)
  line([[-30,0],[30,0],[30,34],[-30,34],[-30,0]].map(([x,z])=>offset(hall,axis+.21,x,z)),'#888c91',2,'#bbbdc0')
  east.buildings.forEach(b=>line(b.points,'#90969b',1.5,b.id===938330347?'#cfb6a6':'#c1c4c5'))
  line(east.route.slice(0,-1),'#a03529',7)
  line(east.route.slice(-2),'#a03529',6,'none','3 7')
}
