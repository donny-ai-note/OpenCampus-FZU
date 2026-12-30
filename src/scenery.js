// Keep cosmetic detail independent of the stream that places walkable obstacles.
function sceneryRandom(seed){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
}

// Static geometry is batched into spatial cells, one draw per primitive per
// visible cell. The web and interest card builds construct exactly the same park.
function scenery(T,scene,east,route,shadows,maps) {
  const ground=campusGround()
  const cube=new T.BoxGeometry()
  const libraryCube=new T.BoxGeometry()
  ground.library=new T.Group()
  scene.add(ground.library)
  const leaves=new T.IcosahedronGeometry(.5,1)
  const rock=new T.DodecahedronGeometry(.5,0)
  const trunk=new T.CylinderGeometry(.39,.54,1,7)
  const wheel=new T.TorusGeometry(.331,.025,5,18)
  const hub=new T.CylinderGeometry(.5,.5,1,16).rotateX(Math.PI/2)
  const surface=new T.MeshLambertMaterial()
  const dummy=new T.Object3D()
  const groups=new Map()
  const random=sceneryRandom(831)
  const pick=arr=>arr[Math.floor(random()*arr.length)]
  function shape(geo, p, y, w,h,d, color, yaw=0, tilt=0, material=surface) {
    const key=[geo.id,material.id,Math.floor(p[0]/110),Math.floor(p[1]/110)].join('_')
    if(!groups.has(key))groups.set(key,{geo,material,items:[]})
    dummy.position.set(p[0],y,p[1])
    dummy.scale.set(w,h,d)
    dummy.rotation.set(0,yaw,tilt,'YXZ')
    dummy.updateMatrix()
    groups.get(key).items.push([dummy.matrix.clone(),new T.Color(color)])
  }
  const box=(...args)=>shape(cube,...args)
  const round=(...args)=>shape(leaves,...args)
  const post=(...args)=>shape(trunk,...args)
  const tyre=(p,a,r,d,color)=>shape(hub,p,.51,r,r,d,color,a)
  // Block in a local facade coordinate system. Positive depth goes into the building.
  function facade(p,yaw,material) {
    return (x,y,z,w,h,d,col,tilt=0)=>box(offset(p,yaw,x,z),y,w,h,d,col,yaw,tilt,material)
  }
  const limestone=0xffe8bd, ivory=0xfff5dc, terra=0xb7553a
  const stone=0x60737b, ink=0x304554, glass=0x467182
  const pavement=0xd8d3bd, asphalt=0x898f94
  const paint=0xfff5d3, gold=0xffc450
  const lawn=0x99c05c
  // Treat the lawn as a background plane. Its depth must never obscure
  // the thin road markings on mobile depth buffers.
  const grass=new T.Mesh(new T.PlaneGeometry(2250,2250),
    new T.MeshLambertMaterial({color:lawn,depthWrite:false}))
  grass.rotation.x=-Math.PI/2
  grass.position.set(520,0,-215)
  grass.renderOrder=-1
  grass.receiveShadow=!!shadows
  scene.add(grass)
  function lane(a,b,width,color,top,overlap=.3) {
    const len=Math.hypot(a[0]-b[0],a[1]-b[1])
    box(between(a,b,.5),top-.045,width,.09,len+overlap,color,angleTo(a,b))
  }
  for(const r of east.roads){
    // The axial paving below already covers these two paths. Drawing
    // them to their raw endpoints would put pavement across the inlet.
    if(r.id===837820378||r.id===837821911)continue
    for(let i=1;i<r.points.length;i++){
      const a=r.points[i-1], b=r.points[i]
      const walk=[269466813,269466999].includes(r.id)
      lane(a,b,walk?5:15.5,pavement,.038,1.9)
      if(!walk)lane(a,b,10,asphalt,.062,1)
    }
  }
  // A broad pedestrian approach between the last road and the steps.
  lane(east.route[east.route.length-2],[433,-339],11,pavement,.075)
  function crossing(m) {
    for(let i=-6;i<=6;i++)box(route.side(m,i*.73),.077,.41,.022,3.4,paint,route.bearing(m))
  }
  crossing(139)
  crossing(380)
  crossing(409)
  for(const [start,end] of [[32,134],[168,375],[414,431]]){
    for(let m=start;m<end-1;m+=6.2) {
      const a=route.bearing(m)
      box(route.at(m),.078,.145,.016,2.85,paint,a)
    }
    for(let m=start;m<=end-2;m+=2){
      for(const s of [-1,1]){
        lane(route.side(m,4.5*s),route.side(m+2,4.5*s),.105,paint,.082,.035)
        lane(route.side(m,5.13*s),route.side(m+2,5.13*s),.23,0xece3cd,.165,.015)
      }
    }
  }
  // Low-cost contact shading for phones without a shadow map.
  function shade(p,w,d,y=.095) {
    if(!shadows)round(p,y,w,.022,d,0x63795a,axis)
  }
  const plants=maps&&lakesideTrees(T,shape,maps.leaves)
  const [bx,bz]=avenue(388,7)
  const lakeside=p=>plants&&Math.hypot(p[0]-bx,p[1]-bz)<172
  function tree(p, size=1, flowering=false) {
    ground.disk(p,.28*size)
    const yaw=random()*6.28
    const ht=(6.45+random()*1.7)*size
    const bark=pick([0x765438,0x66503e,0x78523d])
    const greens=flowering?[0xc85160,0xe27178,0xff9992,0xfaaf98]:
        pick([[0x25664b,0x37804d,0x64a849,0x9ac550],
              [0x245744,0x357346,0x64a156,0x81b55d],
              [0x246853,0x41874e,0x76b644,0xafd45e]])
    const radius=(2.7+.83*random())*size
    const tips=Array.from({length:5},random)
    if(lakeside(p))return plants.tree(p,size)
    shade(p,4.9*size,4.5*size)
    post(p,ht*.32,.53*size,ht*.64,.53*size,bark,yaw)
    post(p,.61,.56*size,1.19,.56*size,0xe8e0c5,yaw)
    for(const s of [-1,1]) {
      post(offset(p,yaw,s*.76*size,0),ht*.49,.29*size,ht*.39,.3*size,bark,yaw,-s*.57)
    }
    round(p,ht*.79,radius*1.87,radius*1.04,radius*1.92,greens[0],yaw)
    for(let j=0;j<5;j++){
      const a=yaw+j*1.2566
      const q=offset(p,a,0,radius*.61)
      const h=tips[j]
      round(q,ht*(.78+h*.21),radius*(1.1+h*.26),radius*(.84+h*.33),
            radius*1.13,greens[1+Math.floor(h*1.95)],a,h*.6-.3)
    }
    round(offset(p,yaw,.26,.37),ht*1.068,radius*1.58,radius*.94,radius*1.69,greens[2],yaw,.18)
    round(offset(p,yaw,-.69,-.35),ht*1.15,radius*1.07,radius*.66,radius*1.15,greens[3],yaw,-.12)
  }
  function shrub(p,r,rose=false) {
    const tint=rose?pick([0xb84250,0xe06766,0xe98765]):pick([0x4e893d,0x88ac36,0xa6bf3a,0x6b9e35])
    const a=random()*6
    if(lakeside(p))plants.shrub(p,r,a,rose)
    else round(p,r*.39,r*1.9,r*1.1,r*1.65,tint,a)
  }
  function lamp(p,yaw,s=1) {
    ground.disk(p,.15)
    const block=facade(p,yaw)
    post(p,3.8,.149,7.6,.149,stone)
    post(p,.58,.28,1.15,.28,ink)
    block(-s*.79,7.66,0,1.72,.093,.14,stone,-s*.23)
    block(-s*1.74,7.83,0,.98,.13,.39,ink)
    block(-s*1.74,7.758,0,.88,.055,.36,ivory)
    block(s*.56,4.72,0,1,.06,.1,ink)
    block(s*.54,3.86,0,.84,1.64,.055,terra)
    block(s*.54,4.3,-.038,.52,.12,.04,gold)
    for(const k of [-1,0,1])block(s*.54+k*.16,3.7,-.038,.072,.63-k*.1,.04,limestone)
  }
  function bench(p,yaw) {
    ground.box(p,yaw,2.35,.67,1.1)
    const block=facade(p,yaw)
    for(const x of [-.86,.86]){
      block(x,.3,0,.16,.5,.63,ink)
      block(x,.73,.27,.12,.74,.12,ink)
    }
    for(const v of [-1,0,1]){
      block(0,.54,.2*v,2.35,.1,.166,0xb36a39)
      block(0,.92+.17*v,.235,2.35,.14,.093,0xca8247)
    }
  }
  for(let m=37;m<428;m+=8.35) {
    if([151,394].some(turnAt=>Math.abs(m-turnAt)<15))continue
    const yaw=route.bearing(m)
    const j=Math.round((m-37)/8.35)
    for(const s of [-1,1]){
      tree(route.side(m,s*7.13),.88+random()*.24)
      tree(route.side(m+3.1,s*13.2),.87+random()*.4,j%5===3)
      const opening=(s===1&&Math.abs(m-102)<5)||(s===-1&&[194,277,340].some(x=>Math.abs(m-x)<5))
      if(opening){
        box(route.side(m,s*9),.016,4.4,.081,7.1,pavement,yaw)
      }else{
        box(route.side(m,8.38*s),.36,1.23,.66,8.44,0x53843e,yaw)
        ground.box(route.side(m,8.38*s),yaw,1.24,8.46,1.05)
        for(let i=0;i<4;i++)shrub(route.side(m-3+i*2,s*8.37),.85,j%5===1)
      }
      if(j%3===0)lamp(route.side(m+3.6,5.66*s),yaw,s)
      if(j%4===1)bench(route.side(m+3.7,s*6.9),yaw+s*Math.PI/2)
    }
  }
  // The main east-west promenade, bands of planting, trees and water.
  const axial=facade(avenue(0),axis)
  axial(0,.005,185,37,.108,336,pavement)
  for(let f=38;f<=326;f+=24){
    ground.box(avenue(f),axis,14,21.5,.6)
    axial(0,.197,f,14,.3,21.5,0xf8ecd3)
    for(let j=0;j<3;j++)axial(0,.405,f-6.95+j*6.95,13.46,.29,6.85,
      [0x90bc2e,0xa84648,0xf2b638][(j+Math.floor(f/24))%3])
    for(const s of [-1,1]){
      axial(s*10,.091,f,2,.09,23.1,0xb9ce77)
      if(s>0||f<135)tree(avenue(f,s*15),.82+random()*.18)
      if(s>0||f<135)tree(avenue(f+12,s*15),.84+random()*.19)
      if(s>0 && f>170)tree(avenue(f+8,s*32),1.28)
    }
  }
  for(let i=0;i<64;i++){
    const a=i*.33
    tree([527+Math.cos(a)*365,-140+Math.sin(a)*315],1.1+random()*.65)
  }

  // East entrance forecourt. Set the granite and the surrounding walls
  // independently so the scene is still usable while the model is loading.
  axial(0,.023,8,82,.13,38,0xd9d6cc)
  ground.box(avenue(16),axis,18,6.55)
  ground.box(avenue(24),axis,29,1.56)
  ground.box(avenue(22),axis,16.2,2.6)
  for(let j=-38;j<=38;j+=2)axial(j,.093,8,.027,.01,38,0xacaeab)
  for(let j=-10;j<27;j+=1.5)axial(0,.092,j,82,.009,.022,0x979c9c)
  for(const s of [-1,1]){
    if(s<0)for(let i=0;i<3;i++)axial(0,.101,8.8+i*.35,62,.01,.12,0x75878c)
    for(let i=0;i<9;i++){
      axial(s*(1+i*1.57),1.4,24,1.54,2.7,1.34,i%2?0x39464b:0x303e45)
      axial(s*(1+i*1.57),2.77,24,1.55,.08,1.45,0x657477)
    }
    if(s<0)for(let j=0;j<6;j++)axial(0,.225+j*.404,21+j*.352,16.2-j*.72,.436,.45,0x273235)
    for(let i=0;i<3;i++)shape(rock,avenue(15.2+random(),s*(5.3+i*.74)),.57,1.8,1.35-.18*i,1.4,0x82745b,random()*4)
    for(let j=0;j<8;j++) {
      const p=avenue(6.6,s*(.82+j*1.59))
      ground.disk(p,.18,.56)
      post(p,.36,.34,.54,.34,0x53626b)
      post(p,.535,.352,.077,.352,0xe8c168)
    }
    for(let i=0;i<8;i++)tree(avenue(8+i*4.5,s*(35+random()*6)),1.1,i%3===1)
    lamp(avenue(16,s*33),axis,s)
    const hut=facade(avenue(22,s*31),axis)
    ground.box(avenue(22,s*31),axis,3.09,4.2)
    hut(0,1.58,0,2.9,3,3.6,ink)
    hut(0,1.92,-.14,3.03,1.7,3.79,glass)
    hut(0,3.18,0,4.55,.28,5,terra)
    for(let i=-1;i<=1;i++)hut(i*1.46,1.92,-2.05,.13,1.75,.14,limestone)
  }
  axial(0,.198,16,17.75,.29,6.32,0x988f81)
  axial(0,.438,16,17.23,.35,6.04,0x658731)
  for(let i=-17;i<=17;i++){
    shrub(avenue(13.39,i*.484),.732)
    shrub(avenue(13.98,i*.48),.685,Math.abs(i)>9)
    if(Math.abs(i)>11)shrub(avenue(17.3,i*.481),1.02)
    for(let j=0;j<3;j++)shape(rock,avenue(13.1+random()*.31,i*.49+random()*.32),.56+random()*.23,.19,.16,.21,pick([0xffc731,0xffed94,0xff8160]))
  }

  for(const {points,id} of east.buildings) {
    for(let i=1;i<points.length;i++)ground.wall(points[i-1],points[i],1.1)
    const detailed=id===938330347
    const high=id===938330355
    const h=high?28:id===938330346?10:id===938330356?24:20
    const outline=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
    const geometry=new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false})
    geometry.rotateX(-Math.PI/2)
    const building=new T.Mesh(geometry,new T.MeshLambertMaterial({color:high?0xeecc99:0xf8deb3}))
    building.castShadow=building.receiveShadow=!!shadows
    if(id===938330356){
      ground.library.add(building)
      continue
    }
    scene.add(building)
    for(let i=1;i<points.length;i++){
      const a=points[i-1], b=points[i]
      const yaw=Math.atan2(a[1]-b[1],b[0]-a[0])
      const len=Math.hypot(b[0]-a[0],b[1]-a[1])
      const front=facade(between(a,b,.5),yaw)
      front(0,h-.41,0,len+.42,.86,1.05,ivory)
      front(0,h+.095,0,len+.51,.18,1.12,stone)
      if(len<7)continue
      front(0,.63,0,len,1.26,.64,stone)
      const floors=Math.floor(h/4)
      if(!detailed){
        for(let k=0;k<floors;k++)front(0,2.36+4*k,0,len-3.86,2.4,.48,glass)
        const bays=Math.floor(len/4)
        for(let k=1;k<bays;k++)front(len*(k/bays-.5),h*.48,0,.82,h*.96,.9,limestone)
        continue
      }
      const bays=Math.max(2,Math.round(len/3.62))
      const step=len/bays
      for(let k=0;k<floors;k++){
        const y=2.34+k*3.86
        front(0,y+1.35,0,len,.28,1.16,ivory)
        front(0,y+1.12,0,len,.19,.7,0x95654b)
        for(let j=0;j<bays;j++){
          if(i===5 && k===0 && Math.abs(j+.5-bays/2)<1.75)continue
          const x=(j+.5)*step-len/2
          front(x,y,.0,step-.57,2.38,.24,ink)
          front(x,y,-.135,step-.83,2.11,.075,pick([0x578898,0x407284,0x56818d,0x7ca2a8]))
          front(x,y,-.202,.09,2.12,.077,ivory)
          front(x,y+.57,-.205,step-.8,.096,.08,ivory)
          front(x,y-1.19,-.14,step-.25,.16,.66,ivory)
        }
      }
      for(let j=0;j<=bays;j++)front(-len*.5+j*step,h*.49,0,.46,h*.98,.85,j%3?limestone:terra)
    }
  }
  // Recessed entrance, projecting canopy, stairs and masonry screens.
  const entry=hallOrigin, face=hallYaw
  ground.box(offset(entry,face,0,-.48),face,13,.98)
  const hall=facade(entry,face)
  hall(0,.046,-13,18,.092,28,pavement)
  for(let i=-5;i<=5;i++)hall(i*1.65,.098,-13,.021,.009,26,0xb5ae9a)
  for(let i=0;i<12;i++)hall(0,.098,-9-i*1.39,18,.009,.022,0xb5ae9a)
  hall(0,2.32,-.29,12.65,4.64,.83,ink)
  for(let j=-3;j<=3;j++){
    hall(j*1.62,2.26,-.75,1.47,3.72,.15,j%2?0x376171:0x56808a)
    hall(j*1.62+.6,1.94,-.855,.06,.85,.08,limestone)
    hall(j*1.62,3.3,-.86,1.45,.079,.07,ink)
  }
  for(let i=0;i<5;i++)hall(0,.12+i*.108,-3.83+i*.31,15-i*.37,.19,7.54-i*.61,0xe5d6bc)
  for(const s of [-1,1]){
    for(const z of [-.77,-4.6]){
      ground.box(offset(entry,face,s*6.49,z),face,1.08,1.08)
      hall(s*6.49,2.62,z,.84,4.11,.84,ivory)
      hall(s*6.49,.96,z,1.06,.93,1.06,stone)
    }
    hall(s*6.54,11.9,-.48,1.02,15.69,1.15,terra)
    hall(s*6.54,12.29,-1.089,.17,13.59,.099,limestone)
    for(let j=0;j<4;j++){
      const p=offset(entry,face,s*(10.2+j*3.45),-6.15)
      if(s<0||j<3)tree(p,.87+j*.06,j<2)
      for(let k=-1;k<=1;k++)shrub(offset(p,face,k,-2),1.03,k===0)
    }
    lamp(offset(entry,face,s*9.1,-10.8),face,s)
  }
  hall(0,4.72,-2.73,15.76,.51,6.7,ivory)
  hall(0,5.3,-3.03,15.25,.9,5.87,terra)
  hall(0,5.87,-3.03,15.55,.25,6.24,ink)
  hall(0,5.32,-6.04,6.83,1.07,.17,ink)
  // The bicycle stands and planting beside the teaching area are illustrative.
  function bicycle(p,a,c) {
    const frame=facade(p,a)
    for(const i of [-1,1]){
      shape(wheel,offset(p,a,i*.527,0),.421,1,1,1,ink,a)
      frame(.261*i,.417,0,.53,.042,.043,c)
      frame(.116*i,.63,0,.473,.052,.052,c,i*1.082)
    }
    frame(.017,.809,0,.513,.044,.044,c)
    frame(.353,.719,0,.78,.046,.046,ink,-1.11)
    frame(.218,1.043,0,.06,.058,.394,ink)
    frame(-.266,.86,0,.085,.244,.063,ink)
    frame(-.296,.975,0,.279,.092,.199,ink)
    frame(-.39,.611,0,.448,.036,.038,c,.98)
  }
  for(const s of [-1,1]){
    const patio=facade(offset(entry,face,s*13,-13.5),face)
    ground.box(offset(entry,face,s*13,-13.5),face,8.1,2.3)
    patio(0,.011,0,8,.134,3.42,0xc6bfab)
    patio(0,.482,0,7.7,.063,.062,stone)
    for(let i=0;i<7;i++){
      patio(i-3,.347,0,.06,.584,.08,stone)
      bicycle(offset(entry,face,s*(10.4+i),-13.42+random()*.35),face+1.04+random()*.16,
        pick([0xffc83d,0x349b9f,0xb24e39,0x4a5960]))
    }
    for(let j=0;j<12;j++){
      const p=offset(entry,face,s*(12+j*4.22),-21-random()*6)
      if(s<0||j>=6)tree(p,.87+.39*random(),j%4===2)
    }
  }
  // Give corners a border of planting, leaving the road intersections clear.
  for(const [m,s,r] of [[123,1,19],[149,1,21],[171,-1,19],[358,-1,17],[391,1,20],[412,-1,17]]){
    const p=route.side(m,r)
    for(let k=-2;k<=2;k++){
      const q=offset(p,route.bearing(m),s*(3+random()*3),k*4)
      tree(q,.77+random()*.43,k===1)
      for(let j=0;j<4;j++)shrub(offset(q,axis,random()*4-2,random()*4-2),1.35,j===3)
    }
  }
  campusDetails(T,scene,route,{facade,post,round,tree,shrub,lamp,bench,ground,random,tyre})
  ground.lake=campusGarden(T,scene,ground,{box,facade,post,round,tree,shrub,lamp,bench,lane,shape,rock,random,libraryCube,plants},!!shadows,maps)
  for(const {geo,material,items} of groups.values()) {
    const mesh=new T.InstancedMesh(geo,material,items.length)
    items.forEach(([mat,tint],i)=>{
      mesh.setMatrixAt(i,mat)
      mesh.setColorAt(i,tint)
    })
    mesh.castShadow=mesh.receiveShadow=!!shadows
    if(geo===libraryCube)ground.library.add(mesh)
    else scene.add(mesh)
  }
  groups.clear()
  return ground
}
