// Bake a single small stone texture at load time. Planar coordinates keep
// the mineral streaks continuous across the chiseled faces of the GLB.
function dressGranite(T,gate){
  if(!gate.children.length)return
  const w=512,h=256
  const pixels=new Uint8Array(w*h*4)
  let seed=7911
  function jitter(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const field=new Float32Array(w*h)
  for(let size=128;size>=2;size/=2){
    const stride=w/size+1
    const knots=Array.from({length:stride*(h/size+1)},()=>jitter()-.5)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=Math.floor(y/size)*stride+Math.floor(x/size)
      const u=x%size/size,v=y%size/size
      field[y*w+x]+=mix(mix(knots[i],knots[i+1],u),
        mix(knots[i+stride],knots[i+stride+1],u),v)
    }
  }
  for(let i=0;i<w*h;i++){
    const x=i%w,y=Math.floor(i/w)
    const vein=Math.sin(.046*x-.021*y+field[i]*.54+Math.sin(.023*y))
    const speck=jitter()
    const tone=clamp(155+field[i]*29+vein*11+55*(jitter()-.5)
      +(speck>.974?65:speck<.055?-62:0)+(vein>.986?17:0),35,250)
    pixels[4*i]=tone
    pixels[4*i+1]=tone*.98
    pixels[4*i+2]=tone*.91
    pixels[4*i+3]=255
  }
  const map=new T.DataTexture(pixels,w,h,T.RGBAFormat)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  gate.traverse(o=>{
    if(!o.isMesh||!o.material?.name?.startsWith('Granite'))return
    const pos=o.geometry.getAttribute('position')
    const uv=new Float32Array(pos.count*2)
    for(let j=0;j<pos.count;j++){
      uv[2*j]=.5+pos.getX(j)*.096+.016*pos.getZ(j)
      uv[2*j+1]=.083+pos.getY(j)*.225
    }
    o.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    o.material.map=map
    o.material.color.multiplyScalar(1.42)
    o.material.needsUpdate=true
  })
  return map
}

// One mesh per inscription, with reusable vector outlines and no font loader.
function lettering(T,scene) {
  const brass=new T.MeshLambertMaterial({color:0xffc74d,emissive:0x533000})
  const light=new T.MeshLambertMaterial({color:0xfff8d7,emissive:0x302816})
  const cache=new Map()
  return function write(word,p,y,yaw,size,spacing=1.1,gold=true){
    const key=word+'-'+spacing
    if(!cache.has(key)){
      const geo=new T.BufferGeometry(), verts=[],faces=[]
      for(let j=0;j<word.length;j++){
        const [shape,triangles]=campusLetters[word[j]]
        const base=verts.length/3
        for(let i=0;i<shape.length;i+=2){
          verts.push((j-(word.length-1)/2)*spacing+shape[i]/1024,shape[i+1]/1024,0)
        }
        for(const index of triangles)faces.push(base+index)
      }
      geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
      geo.setIndex(faces)
      geo.computeVertexNormals()
      cache.set(key,geo)
    }
    const sign=new T.Mesh(cache.get(key),gold?brass:light)
    sign.position.set(p[0],y,p[1])
    sign.rotation.y=yaw
    sign.scale.setScalar(size)
    scene.add(sign)
  }
}

function campusDetails(T,scene,route,parts) {
  const {facade,post,round,tree,shrub,lamp,bench,ground,random,tyre}=parts
  const write=lettering(T,scene)
  const pale=0xffedcf, tan=0xd6ae78, brick=0xaa5136, steel=0x29444b
  const roof=0x41555a, teal=0x105955, cream=0xfffaed, yellow=0xf8bf53
  const axisWall=facade(avenue(0),axis)
  // Dark granite wings, inlaid motto, access lanes and twin guardrooms.
  for(const s of [-1,1]){
    const center=s*11.36
    for(let row=0;row<3;row++){
      for(let n=0;n<5;n++){
        axisWall(s*(8.21+n*1.57),.49+.84*row,23.226,1.54,.81,.159,
          [0x39464c,0x435052,0x354449][(n+row)%3])
      }
    }
    axisWall(center,2.66,23.19,8.02,.12,.42,0x859598)
    axisWall(center,.164,23.05,8.12,.17,.64,0x242f32)
    write(s<0?'明德至诚':'博学远志',avenue(23.084,center),1.69,axis,1.12,1.41)
    ground.box(avenue(23.82,center),axis,8.22,1.58)
    const hut=facade(avenue(22,s*31),axis)
    for(const edge of [-1,1]){
      hut(edge*1.486,1.87,0,.157,2.81,3.81,brick)
      for(let j=-1;j<=1;j++)hut(edge*1.574,1.95,j*1.18,.135,1.8,.92,0x68a1a7)
      hut(edge*1.38,1.64,-2.19,.14,3.14,.14,brick)
    }
    hut(0,.683,-2.064,3,.69,.16,brick)
    hut(0,1.12,-2.03,3.2,.106,.29,pale)
    hut(0,3.39,0,4.65,.16,5.09,steel)
    hut(0,2.99,-2.525,2.16,.53,.15,teal)
    write('东门',avenue(19.376,s*31),2.99,axis,.49,1.21,false)
    for(let i=0;i<3;i++){
      const p=avenue(19+i*2.08,27.6*s)
      post(p,.59,.43,.98,.43,0xe7ae38)
      post(p,.744,.451,.168,.451,steel)
      post(p,.985,.457,.114,.457,cream)
      ground.disk(p,.237)
    }
    axisWall(s*26.9,.767,24,.72,1.39,.71,brick)
    axisWall(s*26.9,1.54,24,.78,.16,.78,steel)
    ground.box(avenue(24,s*26.9),axis,.85,.78)
    // The raised boom leaves a clear pedestrian lane.
    axisWall(s*26.16,3.22,24,.16,4.05,.16,cream,s*.365)
    for(let j=0;j<4;j++)axisWall(s*(26.755-j*.342),1.68+j*.903,23.996,.175,.31,.171,0xe34e31,s*.365)
    for(let i=0;i<22;i++)shrub(avenue(17.44+random()*.8,s*(.22+i*.36)),.78,i%3!==0)
  }
  // The forecourt has a city-facing side as well as the view along the axis.
  axisWall(0,.016,-25,620,.12,28,0x727c85)
  axisWall(0,.068,-39,615,.15,6.4,0xe6d6bd)
  axisWall(0,.21,-25,591,.39,2.9,0xc5c7b3)
  axisWall(0,.49,-25,591,.33,2.44,0x70954a)
  for(let i=-21;i<=21;i++){
    if(Math.abs(i)<16)for(const s of [-1,1]){
      axisWall(i*8,.092,-25+s*7.4,3.89,.02,.13,cream)
      axisWall(i*8,.095,-25+s*12.71,8,.02,.11,cream)
    }
    if(i%2===0){
      tree(avenue(-42,i*8),1.2+random()*.6,i%6===0)
      lamp(avenue(-37.6,i*8),axis+Math.PI/2)
    }
    if(Math.abs(i)<14){
      shrub(avenue(-25,i*8),1.23,i%3===2)
      shrub(avenue(-25,i*8+2.28),1.12,i%3!==1)
      shrub(avenue(-25,i*8+4.6),1.2,i%3===1)
    }
  }
  for(const s of [-1,1]){
    for(let j=0;j<9;j++)axisWall(s*(17+j*.8),.095,-17.8,.42,.022,10.7,cream)
    for(let j=0;j<7;j++){
      const x=s*(19+j*7.61)
      if(j>2)tree(avenue(-7.84,x),1.09+random()*.53,j%3===0)
      if(j%2===0)lamp(avenue(-9.3,x),axis+Math.PI)
    }
    for(let i=0;i<12;i++){
      tree(avenue(8+i*8.9,s*(49+random()*11)),1.13+random()*.74,i%3===1)
      tree(avenue(15+i*7.8,s*(66+random()*10)),.91+random()*.84)
    }
  }
  // A compact campus shuttle and two cars beyond the edge of the plaza.
  function vehicle(front,right,length,color,bus){
    const car=facade(avenue(front,right),axis+Math.PI)
    car(0,.818,0,length,.927,2.21,color)
    car(0,1.62,0,length-(bus ? .18 : 1.26),bus?1.61:.777,1.98,steel)
    car(0,bus?2.53:2.037,0,length-(bus ? .07 : 1.22),.126,2.134,cream)
    for(const s of [-1,1]){
      const x=s*(length*.5-.98)
      tyre(avenue(front+1.08,right-x),axis,.85,.29,0x242e32)
      tyre(avenue(front+1.24,right-x),axis,.512,.052,0xb7bec1)
      tyre(avenue(front+1.27,right-x),axis,.201,.045,steel)
      car(s*(length*.5-.35),.846,-1.111,.375,.26,.044,s<0?0xff5636:cream)
      car(s*(length*.5+.036),.493,0,.119,.236,2.265,steel)
    }
    if(bus){
      for(let i=-3;i<=3;i++)car(i*1.14,1.783,-1,.081,1.393,.071,pale)
      car(0,1.223,-1.11,length,.21,.075,yellow)
      car(0,.669,-1.11,length,.184,.079,teal)
      car(1.96,1.464,-1.16,1.12,1.968,.149,steel)
      for(const side of [-1,1])car(1.96+side*.267,1.779,-1.246,.454,1.16,.042,0x60838b)
      car(-2.07,2.671,0,2.57,.19,1.35,roof)
      car(-1.06,1.789,-1.094,1.921,.591,.049,teal)
      write('福州大学',avenue(front+1.134,right+1.06),1.793,axis+Math.PI,.401,1.065,false)
    }else{
      car(0,1.62,-.996,.087,.754,.09,color)
      for(const s of [-1,1])car(1.51*s,1.59,-.98,.138,.84,.107,color,-s*.25)
    }
  }
  vehicle(-30.4,3.5,8.38,0xe5e5cf,true)
  vehicle(-33.9,-8.01,4.64,brick,false)
  vehicle(-17.1,10.44,4.21,0x3e8593,false)
  for(let i=-10;i<=10;i++){
    const front=-83-random()*38
    const x=i*20+random()*4
    const h=17+Math.floor(random()*8)*3.2
    const tower=facade(avenue(front,x),axis+Math.PI)
    tower(0,h*.5,0,17,h,15,i%2?0xd4b996:0xb9c6c4)
    tower(0,h+.26,0,17.5,.53,15.4,roof)
    tower(-3,h+1.5,0,6,2.5,5,0xc6c2ae)
    for(let k=2.2;k<h-1.5;k+=3.12)tower(0,k,-7.53,14.57,1.9,.341,0x577888)
    for(let j=-2;j<=2;j++)tower(j*3.24,h*.499,-7.85,.64,h,.7,pale)
    tree(avenue(-63,x),1.82+random()*.62)
  }

  // Layered cornices and sun screens give depth from both oblique approaches.
  const entry=hallOrigin
  const face=hallYaw
  const hall=facade(entry,face)
  for(const s of [-1,1]){
    const x=s*6.49
    hall(x,2.7,-5.04,.49,3.34,.10,tan)
    hall(x,4.27,-4.60,1.14,.27,1.16,pale)
    hall(x,4.44,-4.60,1.29,.143,1.22,tan)
    hall(x,1.24,-4.60,1.14,.146,1.14,steel)
    for(let k=0;k<3;k++)hall(x+(k-1)*.16,2.8,-5.1,.043,2.69,.055,pale)
    for(let j=0;j<4;j++){
      const y=5.94+j*3.86
      const left=s*8.04
      hall(left,y,-.497,1.65,2.48,.45,brick)
      for(let k=0;k<7;k++)hall(left,y-.99+k*.33,-.791,1.49,.125,.24,tan)
      hall(left,y-1.29,-.46,2.22,.18,1.15,cream)
    }
    for(const x of [3.64,5.71]){
      for(let j=0;j<3;j++){
        const p=offset(entry,face,x*s,-5.02-j*1.19)
        const ht=1.42-.21*j
        post(p,ht*.5,.084,ht,.084,roof)
        ground.disk(p,.054)
      }
      for(let j=0;j<12;j++){
        hall(x*s,1.41-.038*j,-5.05-.22*j,.115,.15,.273,tan)
      }
    }
  }
  hall(0,19.67,-.83,15.68,.54,1.62,pale)
  hall(0,20.15,-.55,16.31,.44,2.18,roof)
  // A glazed upper bay over the main doors.
  hall(0,12.42,-.58,11.56,13.19,.31,steel)
  for(let i=-3;i<=3;i++){
    for(let level=0;level<4;level++){
      const y=7.77+level*3.24
      const tint=[0x497581,0x5e8591,0x709ba1,0x8fb2bb][level]
      hall(i*1.57,y,-.796,1.46,2.81,.196,tint)
      hall(i*1.57,y+.885,-.937,1.51,.074,.08,steel)
      hall(i*1.57,y-1.328,-1.002,1.57,.168,.39,steel)
    }
  }
  for(let j=-2;j<=2;j++)hall(j*2.79,12.51,-1.19,.236,13.18,.97,pale)
  for(let i=-2;i<=2;i++){
    hall(i*2.279,4.405,-3.4,1.158,.092,.6,steel)
    hall(i*2.279,4.344,-3.4,.96,.048,.416,0xffe3a4)
  }
  for(let j=-3;j<=3;j++) {
    hall(j*1.62-.48,1.933,-.878,.06,.86,.089,tan)
    hall(j*1.62,1.47,-.854,1.44,.034,.06,pale)
    hall(j*1.62,.846,-.841,1.43,.436,.06,0x28464c)
  }
  hall(0,5.32,-6.14,8.46,1.35,.22,steel)
  for(const s of [-1,1])hall(0,5.32+s*.608,-6.266,8.29,.043,.039,yellow)
  write('东区教学楼',offset(entry,face,0,-6.302),5.337,face,1.09,1.28)
  for(let j=-7;j<=7;j++)hall(j,4.864,-6.112,.081,.124,.065,tan)
  // Fingerposts provide ground-level orientation when leaving the itinerary.
  function guide(p,a,words){
    const parts=facade(p,a)
    ground.disk(p,.28)
    post(p,1.584,.165,3.16,.165,steel)
    post(p,.252,.379,.418,.379,tan)
    post(p,3.154,.241,.175,.241,yellow)
    words.forEach(([text,dir],i)=>{
      const y=2.692-i*.718
      parts(0,y,-.142,2.65,.656,.139,i?steel:teal)
      const label=offset(p,a,dir*-.165,-.224)
      write(text,label,y,a,.46,1.05,false)
      for(const side of [-1,1])parts(dir*1.08,y+side*.067,-.228,.199,.059,.054,yellow,-side*dir*.78)
    })
  }
  guide(avenue(21,16.4),axis,[['北环路',1],['图书馆',-1]])
  guide(route.side(135,5.86),route.bearing(135),[['教学楼',1],['图书馆',-1]])
  guide(route.side(373,5.94),route.bearing(373),[['教学楼',1],['东门',-1]])
  guide(route.side(246,-5.95),route.bearing(246),[['音乐厅',-1],['教学楼',1]])
  guide(avenue(346,7.6),axis,[['图书馆',-1],['音乐厅',1]])
  // A roofed campus directory seen from either end of the promenade.
  for(const [m,s] of [[102,1],[277,-1]]){
    const p=route.side(m,s*10.52),a=route.bearing(m)-s*Math.PI/2
    const board=facade(p,a)
    ground.box(p,a,5.32,.51)
    for(const x of [-2.55,2.55]){
      board(x,1.52,0,.195,3.04,.195,steel)
      board(x,.296,0,.41,.59,.41,tan)
    }
    board(0,2.91,0,5.85,.18,1.67,roof)
    board(0,2.78,0,5.58,.13,1.38,tan)
    board(0,1.72,0,4.92,1.89,.19,teal)
    board(0,1.57,-.12,4.62,1.31,.085,pale)
    write('旗山校区',offset(p,a,0,-.12),2.437,a,.32,1.42,false)
    board(-.9,1.58,-.17,2.56,1.11,.051,0x9db98c)
    board(-1.12,1.54,-.218,1.52,.41,.04,0x57a4ac)
    for(let j=0;j<4;j++)board(-1.78+.6*j,1.71,-.233,.098,.794,.04,cream,-.351)
    board(-.93,1.52,-.268,2.33,.077,.026,cream)
    board(-1.904,1.516,-.31,.147,.16,.05,brick)
    for(let i=0;i<5;i++){
      board(.63,1.98-i*.203,-.181,.102,.108,.071,i%2?teal:brick)
      board(1.37,1.98-i*.203,-.183,1.15-(i%3)*.13,.056,.036,roof)
    }
  }
  // A paved, railed lakeside path with a shaded viewing pavilion.
  axisWall(-16.42,.075,246,5.07,.146,194,0xccb796)
  axisWall(-18.86,.21,246,.284,.286,194,0xeee0c2)
  for(let i=0;i<48;i++){
    const f=151+4*i
    axisWall(-18.65,.726,f,.14,1.22,.16,steel)
    for(const y of [.51,1.19])axisWall(-18.65,y,f+2,.079,.074,4.07,y>1?tan:steel)
    if(i%6===0&&Math.abs(f-185)>8){
      bench(avenue(f,-14.1),axis+Math.PI/2)
      if(f<288)lamp(avenue(f+3,-15.05),axis+Math.PI/2)
    }
  }
  for(let i=0;i<30;i++){
    const f=166+i*5.84
    tree(avenue(f,-146),1.8+random()*.73,i%4===2)
    const q=avenue(f,-20.1-random()*8)
    for(let k=0;k<6;k++){
      const leaf=offset(q,axis,random()*2.81,random()*2.14)
      round(leaf,.116,.81,.051,.78,k%2?0x54865b:0x85ae5b)
      if(k===2)round(leaf,.237,.31,.233,.33,0xffb5ad)
    }
  }
  const arbor=facade(avenue(185,-13),axis)
  arbor(0,.1,0,7,.176,10.72,0xdac5a8)
  for(const s of [-1,1]){
    for(let j=-1;j<=1;j++){
      const p=avenue(185+4.6*j,-13+s*2.81)
      ground.disk(p,.235)
      post(p,1.76,.39,3.53,.39,brick)
      post(p,.36,.58,.63,.58,roof)
      post(p,3.25,.632,.194,.635,tan)
    }
    arbor(2.81*s,3.595,0,.32,.378,10.88,tan)
    for(let j=0;j<7;j++)arbor(s*(.28+j*.617),5.04-.162*j,
      0,.721,.197,9.52+j*.465,roof,-s*.267)
    arbor(4.132*s,4.044,0,.215,.325,12.59,steel)
  }
  for(const z of [-4.64,0,4.64])arbor(0,3.67,z,7.25,.333,.417,brick)
  arbor(0,5.199,0,.485,.296,10.4,tan)
}
