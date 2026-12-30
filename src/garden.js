// The shore is a stylized outline, not a surveyed water boundary. Build the
// water, retaining walls and walkable edges from one polygon.
const lakeLevel=-.94
function gardenWater(T,scene,reflect){
  const points=lakeEdge.map(([r,f])=>avenue(f,r))
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
  const geometry=new T.ShapeGeometry(shape)
  geometry.rotateX(-Math.PI/2)
  const level=lakeLevel
  const virtual=new T.PerspectiveCamera()
  const projection=new T.Matrix4()
  const target=reflect?new T.WebGLRenderTarget(512,384,{depthBuffer:true}):null
  const material=new T.ShaderMaterial({
    defines:reflect?{MIRROR:1}:{},
    uniforms:{
      projection:{value:projection}, reflected:{value:target?.texture||null},
      warm:{value:0},
    },
    vertexShader:`
      varying vec3 point;
      void main(){
        point=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying vec3 point;
      uniform float warm;
      #ifdef MIRROR
        uniform sampler2D reflected;
        uniform mat4 projection;
      #endif
      void main(){
        vec3 delta=cameraPosition-point;
        float distanceToEye=length(delta);
        vec3 eye=delta/distanceToEye;
        vec2 p=point.xz;
        float wave=sin(dot(p,vec2(.81,2.13))+.87*sin(p.x*1.88))
                 +.57*sin(dot(p,vec2(1.4,4.1))+.83*cos(p.y*2.12));
        float fine=sin(p.y*12.+sin(p.x*4.)*1.21+p.x*1.62);
        wave+=fine*.38*(1.-smoothstep(5.,33.,distanceToEye));
        float ripple=wave*(1.-smoothstep(18.,127.,distanceToEye));
        vec3 deep=mix(vec3(.062,.25,.238),vec3(.124,.295,.378),warm);
        vec3 sky=mix(vec3(.63,.855,.92),vec3(.996,.722,.516),warm);
        float fresnel=pow(1.-max(0.,eye.y),3.);
        vec3 reflection=sky;
        #ifdef MIRROR
          vec4 clip=projection*vec4(point,1.);
          vec2 uv=clip.xy/clip.w*.5+.5;
          uv+=vec2(.0009*ripple,.0018*ripple);
          vec3 tint=texture2D(reflected,clamp(uv,.002,.998)).rgb;
          reflection=mix(sky,pow(max(vec3(.001),tint),vec3(.455)),.92);
        #else
          reflection*=.88+.09*sin(p.y*.146+p.x*.14)+.025*ripple;
        #endif
        vec3 water=mix(deep,reflection,.21+.51*fresnel);
        float glint=smoothstep(1.14,1.68,ripple)*(1.-smoothstep(8.,38.,distanceToEye));
        water+=vec3(.022,.042,.039)*ripple+glint*vec3(.38,.36,.28);
        gl_FragColor=vec4(water,1.);
      }`,
  })
  const surface=new T.Mesh(geometry,material)
  surface.position.y=level
  surface.name='Garden lake'
  scene.add(surface)
  const look=new T.Vector3(), lastLook=new T.Vector3()
  const frustum=new T.Frustum(), view=new T.Matrix4()
  const bounds=new T.Box3().setFromObject(surface)
  let lastLight
  function frame(renderer,camera,night){
    material.uniforms.warm.value=night?1:0
    if(!target||!renderer.setRenderTarget||bounds.distanceToPoint(camera.position)>144)return
    camera.updateMatrixWorld()
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(!frustum.setFromProjectionMatrix(view).intersectsBox(bounds))return
    // Reuse a projection while panning at sub-pixel angles. The custom
    // projection keeps reflections anchored to the scene between refreshes.
    camera.getWorldDirection(look)
    look.y=-look.y
    const p=camera.position
    if(lastLight===night && Math.hypot(virtual.position.x-p.x,virtual.position.z-p.z,
        virtual.position.y+p.y-2*level)<.24 && virtual.getWorldDirection(lastLook).dot(look)>.9997 &&
        camera.aspect===virtual.aspect && Math.abs(camera.fov-virtual.fov)<.15)return
    lastLight=night
    virtual.position.set(p.x,2*level-p.y,p.z)
    virtual.up.set(0,-1,0)
    virtual.lookAt(look.add(virtual.position))
    virtual.aspect=camera.aspect
    virtual.fov=camera.fov
    virtual.near=camera.near
    virtual.far=camera.far
    virtual.updateProjectionMatrix()
    virtual.updateMatrixWorld()
    projection.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse)
    const saved=renderer.getRenderTarget()
    const previous=renderer.shadowMap.needsUpdate
    surface.visible=false
    try{
      renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(target)
      renderer.render(scene,virtual)
    }finally{
      renderer.setRenderTarget(saved)
      renderer.shadowMap.needsUpdate=previous
      surface.visible=true
    }
  }
  return {frame,dispose(){target?.dispose()}}
}

function campusGarden(T,scene,ground,parts,quality){
  const {box,facade,post,round,tree,shrub,lamp,bench,lane,shape,rock,random}=parts
  const write=lettering(T,scene)
  const wall=facade(avenue(0),axis)
  const trim=0xffefd0, bronze=0x765038, slate=0x40575d
  const green=0x145348, curb=0xa29a83
  const water=gardenWater(T,scene,quality)
  for(let i=0;i<lakeEdge.length;i++){
    const [r,f]=lakeEdge[i],[u,v]=lakeEdge[(i+1)%lakeEdge.length]
    const a=avenue(f,r),b=avenue(v,u)
    const length=Math.hypot(r-u,f-v)
    box(between(a,b,.5),-.45,.38,1.18,length+.19,0x8e887b,angleTo(a,b))
    if(f===v && (f===bridgeStart||f===bridgeEnd)){
      let left=Math.min(r,u)
      function rail(right){
        const l=avenue(f,left),h=avenue(f,right)
        ground.wall(l,h,.22)
        const span=right-left,n=Math.ceil(span/2.1)
        const mid=(left+right)/2
        wall(mid,.19,f,span,.19,.37,0x97938b)
        wall(mid,.97,f,span,.12,.22,0xbebcb6)
        for(let i=0;i<=n;i++){
          const x=left+i*span/n
          wall(x,.72,f,.19,1.15,.2,0xbbb8b0)
          wall(x,1.29,f,.24,.06,.26,0xd3cec4)
          if(i===n)continue
          const m=x+span/n/2
          wall(m,.61,f,span/n,.4,.12,0xb9b6b0)
          wall(m,.61,f,span/n-.41,.24,.14,0x928f8a)
          wall(m,.61,f,span/n-.46,.19,.15,0xc6c4bd)
        }
      }
      for(const x of bridgeCenters){
        rail(x-bridgeHalf)
        left=x+bridgeHalf
      }
      rail(Math.max(r,u))
      continue
    }
    ground.wall(a,b,.23)
    if(i!==0)lane(a,b,.55,curb,.276,.22)
    if(r> -60||u> -60)continue
    const count=Math.ceil(length/6.9)
    for(let j=0;j<count;j++){
      const p=between(a,b,j/count)
      tree(p,.93+random()*.78,j%9===3)
      for(let k=0;k<3;k++){
        shape(rock,offset(p,axis,random()*4-2,random()*3-1),.34,2.7,
          .75+random(),1.8,random()>.62?0x998878:0x6c7970,random()*5)
      }
    }
  }

  // Paved approach, then two independent spans over open water.
  wall(0,.073,347.75,37,.146,10.5,0xc1bcb2)
  wall(7,.066,371,42,.132,36,0x797875)
  const tiles=[0xb5b2aa,0xbebbb2,0xaaa9a5,0xb3b0a9,0xbdb9ae]
  for(let i=0;i<28;i++)for(let j=0;j<24;j++){
    const x=i*1.5-13.25
    const border=i===8||i===10||i===17||i===19||j===22
    wall(x,.138,353.75+j*1.5,1.48,.016,1.48,border?0x797e82:tiles[(i*13+j*17+i*j)%5])
  }
  const steel=0x55708b,stone=0xc3bcb1
  const span=bridgeEnd-bridgeStart,mid=bridgeStart+span/2
  const crown=bridgeLevel(mid),end=bridgeLevel(bridgeStart)
  // A parabolic steel rib runs both higher and farther out than the deck.
  function rib(half,[x,h],[topX,topH],radius){
    const path=new T.QuadraticBezierCurve3(new T.Vector3(x,h,-half),
      new T.Vector3(2*topX-x,2*topH-h,0),new T.Vector3(x,h,half))
    return new T.TubeGeometry(path,48,radius,12)
  }
  const arch=rib(12.5,[2.5,crown+.75-4],[4.9,crown+.75],.217)
  const chord=rib(9.3,[3.55,bridgeLevel(mid+9.3)-.61],[3.55,crown-.61],.18)
  const handrail=rib(span/2,[bridgeRail,end+1.07],[bridgeRail,crown+1.07],.048)
  const stairs=11,run=4.94,step=run/stairs
  const inner=2.14
  for(const r of bridgeCenters){
    for(const s of [-1,1]){
      const yaw=s>0?axis:axis+Math.PI
      for(const pipe of [arch,chord,handrail]){
        shape(pipe,avenue(mid,r),0,1,1,1,0x8ba5c0,yaw)
      }
      const x=r+s*bridgeRail
      ground.box(avenue(mid,x),axis,.1,span)
      for(let i=0;i<=216;i++){
        const f=bridgeStart+i*span/216,h=bridgeLevel(f)
        if(i%12)wall(x,h+.59,f,.027,.83,.033,steel)
        else {
          wall(x,h+.55,f,.065,1,.072,steel)
          wall(x,h+.08,f,.14,.052,.14,slate)
        }
      }
    }
    for(let i=-4;i<=4;i++){
      const d=i*9.3/4,f=mid+d
      const lower=chord.parameters.path.getPoint(.5+i/8)
      const upper=arch.parameters.path.getPoint(.5+d/25)
      wall(r,lower.y+.12,f,7.12,.29,.2,steel)
      if(Math.abs(i)===4)continue
      for(const s of [-1,1]){
        const dx=upper.x-lower.x,dy=upper.y-lower.y
        wall(r+s*(lower.x+upper.x)/2,(upper.y+lower.y)/2,f,
          Math.hypot(dx,dy),.165,.18,steel,Math.atan2(dy,s*dx))
      }
    }
    // Eleven shallow treads at either end leave both pushing strips smooth.
    const panels=32,segments=stairs*2+panels
    function join(i){
      if(i<stairs)return bridgeStart+i*step
      if(i>stairs+panels)return bridgeEnd-(segments-i)*step
      return bridgeStart+run+(i-stairs)*(span-2*run)/panels
    }
    for(let i=0;i<segments;i++){
      const a=join(i),b=join(i+1),c=(a+b)/2
      const y=bridgeLevel(a),z=bridgeLevel(b)
      const len=Math.hypot(b-a,z-y),tilt=Math.atan2(z-y,b-a)
      const strip=(x,h,w,t,color)=>box(avenue(c,r+x),(y+z)/2+h,len+.003,t,w,color,axis+Math.PI/2,tilt)
      strip(0,-.19,2*bridgeHalf,.34,0x858485)
      for(const s of [-1,1]){
        strip(s*2.44,-.017,.6,.034,0x9d9a93)
        strip(s*bridgeRail,.013,.26,.088,stone)
        strip(s*bridgeRail,.185,.043,.044,steel)
        strip(s*bridgeRail,.989,.043,.036,steel)
      }
      if(i<stairs||i>=stairs+panels){
        const top=Math.max(y,z)
        wall(r,top-.09,c,2*inner,.18,step,0xb7b3ac)
        wall(r,top+.002,c-Math.sign(z-y)*.18,2*inner,.006,.034,0x757674)
      }else{
        strip(0,-.022,2*inner,.044,tiles[i%tiles.length])
        wall(r,y,a,2*inner,.009,.014,0x767470)
        for(let j=-1;j<=1;j++){
          strip((j+.5*(i%2))*1.07,.002,.012,.005,0x85837f)
        }
      }
    }
    for(const s of [-1,1]){
      const f=mid+s*12.5
      wall(r,-.68,f+s*.95,6.42,1.05,3.24,0x727782)
      wall(r,-.2,f+s*.9,6.5,.14,3.09,0x939395)
      wall(r,.07,f+s*.53,6.23,.45,2.2,0x8c8984)
      wall(r,.36,f,6.1,.15,1.44,0xb4b1a9)
    }
  }

  // The inclined stone dial is on the axis between the two bridge exits.
  const dial=avenue(437,7)
  const drum=new T.CylinderGeometry(.5,.5,1,64)
  ground.disk(dial,4.36)
  ground.box(avenue(432.44,7),axis,3.46,1.12)
  shape(drum,dial,.20,8.72,.12,8.72,0x918b84)
  shape(drum,dial,.31,8.24,.10,8.24,0xbeb7ae)
  for(let i=0;i<3;i++)wall(7,.17+i*.035,432.24+i*.25,3.46,.07+i*.07,.72,0xb1aaa2)

  // Shear the upper rings and inscriptions together, leaving the plinth level.
  const slope=.222
  const profile=[
    [3.62,.34],[3.62,1.23],[3.70,1.24],[3.70,1.41],[3.68,1.43],
    [3.55,1.43],[3.52,1.35],[2.87,1.35],[2.85,1.49],[2.71,1.49],
    [2.69,1.42],[2.09,1.42],[2.05,1.45],[.39,1.45],[.36,1.52],[0,1.52],
  ]
  const face=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),96)
  const pos=face.attributes.position
  for(let i=0;i<pos.count;i++){
    if(pos.getY(i)>1)pos.setY(i,pos.getY(i)-slope*pos.getZ(i))
  }
  face.computeVertexNormals()
  shape(face,dial,0,1,1,1,0xb9b1a6,axis)

  const marks=[],indices=[]
  function inlay(degrees,rise,radius,size,char){
    const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    const [xy,tri]=char?campusLetters[char]:[[-12,0,12,0,12,1024,-12,1024],[0,1,2,0,2,3]]
    const base=marks.length/3
    for(let i=0;i<xy.length;i+=2){
      const u=xy[i]*size/1024,v=xy[i+1]*size/1024-radius
      const front=u*s+v*c
      marks.push(u*c-v*s,1.35+rise+front*slope,-front)
    }
    for(const k of tri)indices.push(base+k)
  }
  const hourAngles=[-106,-121,-150,-196,-234,-261,-278,-314,-348,-397,-425,-439]
  for(const [i,ch] of [...'子丑寅卯辰巳午未申酉戌亥'].entries()){
    const a=hourAngles[i],mid=(a+(hourAngles[i+1]??hourAngles[0]-360))/2
    inlay(a,.085,2.38,.46,ch)
    inlay(mid,.11,2.04,1.64)
    inlay(mid,.085,2.69,.60)
    inlay(i*30+9,.009,3.52,.65)
    inlay(i*30+9,.09,3.69,.15)
  }
  for(const [i,ch] of [...'福州1958大学'].entries()){
    inlay([-25,-13,-5,-1.7,1.7,5,13,25][i],.012,3.21,i>=2&&i<6?.34:.6,ch)
  }
  const engravings=new T.BufferGeometry()
  engravings.setAttribute('position',new T.Float32BufferAttribute(marks,3))
  engravings.setIndex(indices)
  engravings.computeVertexNormals()
  shape(engravings,dial,0,1,1,1,0x584f46,axis)
  // The copper gnomon points north, independently of the avenue's bearing.
  shape(drum,dial,1.55,.33,.13,.33,bronze)
  shape(new T.CylinderGeometry(.043,.08,1,16),offset(dial,0,0,1.31),2.19,
    1,Math.hypot(2.62,1.32),1,0x795234,Math.PI/2,-Math.atan2(2.62,1.32))

  // Lily pads collect along the sheltered banks, clear of the bridge decks.
  for(const side of [-1,1]){
    for(let i=0;i<180;i++){
      const x=7+side*(16+random()*15),f=391+random()*26
      const size=.21+random()*.48
      shape(drum,avenue(f,x),lakeLevel+.017+random()*.035,size,.016,size*.92,
        [0x385832,0x547338,0x708946,0x647932][i%4],i,.13*random())
      if(i%19===0)round(avenue(f,x),lakeLevel+.113,.18,.19,.18,0xffc5c7)
    }
  }

  // Reuse a spray of small leaf triangles to break up the canopy silhouette.
  const spray=new T.BufferGeometry(),vertices=[]
  for(let i=0;i<140;i++){
    const a=random()*Math.PI*2,r=Math.sqrt(random())
    const x=r*Math.cos(a),y=random()-.45*r,z=r*Math.sin(a)
    vertices.push(x,y,z,x+.21,y+random()*.33,z+.1,x-.1,y-.06,z+.29)
  }
  spray.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  spray.computeVertexNormals()
  function grove(p,size){
    ground.disk(p,.27*size)
    post(p,2.8*size,.53*size,5.6*size,.52*size,0x534739)
    for(let j=0;j<33;j++){
      const a=j*2.4,d=Math.sqrt(random())*3.8*size
      const q=offset(p,a,d,0),h=(5.3+random()*3.9)*size-.28*d
      const tint=[0x2d5032,0x3e602e,0x49632d,0x6e813d][j%4]
      if(j<6)post(offset(p,a,size,0),4.1*size,.24,4*size,.22,0x564733,a,-.58)
      shape(rock,q,h,2.67*size,1.85*size,2.34*size,tint,a,.35)
      if(quality)shape(spray,q,h,1.63*size,1.62*size,1.63*size,tint,a,(j%5)*.53)
    }
  }
  // Library core follows OSM 938330356. One palette and one shared cube
  // replace hundreds of separate draws for the Blender facade components.
  for(const [x,y,f,w,h,d,tint,q=0,a=0] of libraryModel.blocks){
    box(avenue(470+f/100,x/100),y/100,w/100,h/100,d/100,
      libraryModel.palette[tint],axis+q*Math.PI/18000,a*Math.PI/18000)
  }
  ground.box(avenue(468,-2.2),axis,9.1,9.1)
  ground.box(avenue(474,24),axis,33,15.3)
  write('福州大学图书馆',avenue(465.149,24),11.345,axis,1.28,1.195)
  // Four curved beds leave a clear path between the dial and each bridge.
  wall(0,.063,441,84,.15,44,0xb2afa6)
  wall(6,.054,474,32,.14,22,0x979489)
  for(let i=0;i<6;i++)wall(6,.129,464+i*1.65,19,.015,.065,slate)
  const apron=new T.Shape()
  apron.moveTo(0,0)
  apron.lineTo(1,0)
  apron.lineTo(1,1)
  const paving=new T.ShapeGeometry(apron).rotateX(-Math.PI/2)
  const pavingTones=[0xa29e97,0xc2bdb3,0xbab6ac,0x9a9893]
  for(let quadrant=0;quadrant<4;quadrant++){
    const yaw=axis+quadrant*Math.PI/2
    const at=(x,f)=>offset(dial,yaw,x,f)
    const slab=facade(dial,yaw)
    for(let i=0;i<12;i++)for(let j=0;j<12;j++){
      const tone=(i+j)%2
      const a=.35+i*1.46,b=.35+j*1.46
      shape(paving,at(a,b),.148,1.445,1,1.445,pavingTones[tone],yaw)
      shape(paving,at(a+1.445,b+1.445),.148,1.445,1,1.445,pavingTones[tone+2],yaw+Math.PI)
    }
    slab(.0,.145,9,.69,.012,18,0x807e78)
    slab(.0,.154,9,.12,.012,18,0xd0c8ba)
    for(let j=0;j<16;j++){
      const f=2.45+j*.423
      const x=Math.max(2.25,Math.sqrt(Math.max(0,7.85**2-f*f)))
      const w=9.1-x
      ground.box(at(x+w/2,f),yaw,w,.425)
      slab(x+w/2,.242,f,w,.185,.425,0x877f74)
      slab(x+w/2,.39,f,w-.15,.23,.424,0x3b5729)
      for(let i=x+.17;i<9.1;i+=.32){
        const h=.63+random()*.17
        const color=i<x+.56||i>8.64||j===0||j===15?0x537232:
          i+f>13?0x902e42:0x94a639
        shape(rock,at(i,f),h-.12,.58,.48,.62,color,yaw,random()*.29)
      }
    }
  }
  for(const s of [-1,1]){
    for(const f of [431,453]){
      const p=avenue(f,s*30)
      ground.box(p,axis,20,8)
      wall(s*30,.323,f,20,.49,8,0xb9a487)
      wall(s*30,.595,f,20.25,.19,8.23,trim)
      wall(s*30,.698,f,19.56,.17,7.58,0x729e4a)
      for(let i=0;i<14;i++){
        const r=(21+i*1.38)*s
        shape(rock,avenue(f-2.4,r),.906,1.85,.822,2.35,i%3?0x526331:0x737e36,axis,i*.06)
        for(let k=0;k<3;k++)shape(rock,avenue(f-3+random(),r+random()-.5),1.21,
          .46,.24,.49,i%2?0xe26961:0xf79656)
      }
      for(const r of [24,31,36])grove(avenue(f,r*s),.75+random()*.27)
      bench(avenue(f+5,s*23),axis+Math.PI)
      lamp(avenue(f+3,(f===431?15:19)*s),axis,s)
    }
  }
  // Break up the tree line around the two reading wings.
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      const r=side*(19+i*4.5),f=460+random()*5+i*2
      const p=avenue(f,r)
      grove(p,.79+random()*.45)
      shrub(avenue(f-3,r),1.5)
    }
  }
  // Small plantings along the walk split up the long beds. A coarse,
  // low-sided mesh keeps these accents cheap on the mobile renderer.
  for(let i=0;i<13;i++){
    const f=38+i*24
    for(let j=0;j<3;j++){
      const k=(i+3+j)%3
      const tone=[0x85ae38,0xc54549,0xeaa12c][k]
      const flower=[0xdeec98,0xff8482,0xffdb63][k]
      const c=f-6.95+j*6.95
      for(const side of [-1,1]){
        wall(side*6.69,.453,c,.215,.247,6.9,0x608240)
        for(let t=0;t<5;t++){
          const r=side*(5.78+random()*.45)
          const z=c+t*1.28-2.57
          shape(rock,avenue(z,r),.58,1.34,.64,1.81,tone,axis)
          for(let n=0;n<3;n++)shape(rock,avenue(z+random()-.5,r+random()-.5),
            .82+random()*.11,.39,.24,.38,flower,axis)
        }
      }
    }
  }

  // Break up the horizon between buildings without blocking either approach.
  for(const side of [-1,1]){
    for(let i=0;i<20;i++){
      const f=417+i*5.48+random()*4
      const r=side*(55+random()*25+(f-417)*.29)
      grove(avenue(f,r),1+random()*.66)
    }
    for(let i=0;i<6;i++){
      const r=side*(9.5+i*2.03)
      shrub(avenue(349.8,r),1.14,i%2===1)
      shrub(avenue(351.38,r),1.39)
    }
    for(let i=0;i<12;i++){
      const f=335.5+i*1.67
      wall(side*4.75,.149,f,.19,.022,1.64,bronze)
      wall(0,.148,f,9.29,.018,.038,curb)
    }
  }
  for(let i=0;i<49;i++){
    const f=152+i*3.94
    wall(-16.33,.15,f,4.4,.012,.034,0x9f8c77)
  }
  for(let j=0;j<27;j++){
    const f=169+j*6.5
    for(let i=0;i<11;i++){
      const p=avenue(f+2.9*random(),-19.35-random()*.79)
      const size=.54+random()*.64
      post(p,.3*size+lakeLevel/2,.079,.58*size-lakeLevel,.081,0x728838,axis,.26-random()*.52)
      if(i%3===0)round(p,.66*size,.105,.324,.12,0xb58842)
    }
  }
  for(const [f,r] of [[340,-7.7],[421,-41],[340,36],[288,47],[266,71],[394,51],[348,148]]){
    const p=avenue(f,r)
    ground.disk(p,.49)
    post(p,3.54,.86,7.06,.85,bronze)
    for(let j=0;j<11;j++){
      const angle=j*2.4
      const q=offset(p,angle,0,2.17+random())
      const top=6.13+random()*2.45
      round(q,top,4.71,2.97,5.6,j%3?0x6b993b:0x658738,angle)
      for(let k=0;k<5;k++){
        const stem=offset(q,angle,k*.63-1.26,.9+random())
        const length=2.9+random()*2.52
        shape(rock,stem,top-length*.39,.39+random()*.56,length,.51,
          k%2?0x8eaf4c:0x608a3b,angle,.1)
      }
    }
  }
  musicHall()
  return water

  function musicHall(){
    // The hall and its approach are indicative. Keep them off the road and
    // inside the garden rather than replacing an unrelated mapped building.
    const origin=avenue(322,99),face=axis+.21
    const hall=facade(origin,face)
    const at=(x,z)=>offset(origin,face,x,z)
    ground.box(at(0,17),face,60,34.6)
    hall(0,9.59,17,59.8,19.16,34,0xc2b4a3)
    hall(0,12.18,22,42,24.24,21,0x948677)
    hall(0,9.76,-.22,57,17.51,.69,slate)
    for(let x=-8;x<=8;x++){
      for(let i=0;i<4;i++){
        hall(x*3.24,2.51+i*4.27,-.69,3.09,4.03,.19,
          [0x476575,0x608188,0x779fa9,0x95b7bb][i])
      }
      hall(x*3.24,10.04,-1.198,.28,18.39,1.05,0x403d37)
    }
    for(let i=0;i<6;i++)hall(0,1.58+3.14*i,-1.38,55.69,.17,.28,0xa08769)
    for(const s of [-1,1]){
      hall(s*27.52,10,-1.77,3.66,20,4.62,0xeee2c5)
      for(let i=0;i<9;i++){
        const z=1.74+i*3.79
        hall(s*30.12,10,z,.57,17.6,3.19,0x54656b)
        hall(s*30.63,9.88,z,.74,18.32,.47,trim)
      }
    }
    // Open steel trusses cast a striped shadow across the glazed lobby.
    for(let i=-7;i<=7;i++){
      const x=i*4.53
      hall(x,20.92,13,.34,.41,44.7,slate)
      hall(x,22.85,13,.38,.38,44.72,trim)
      hall(x,21.9,-9.18,.235,2.24,.25,trim)
      if(i<7)hall(x+2.27,21.89,-9.16,4.86,.176,.273,trim,i%2?.395:-.395)
      if(i%2===0){
        hall(x,10.32,-6.23,.55,20.66,.6,slate)
        hall(x,10.32,-6.58,.21,20.66,.12,trim)
        ground.box(at(x,-6.23),face,.61,.87)
      }
    }
    for(let i=0;i<12;i++)hall(0,22.91,i*4-9,64.13,.318,.319,trim)
    hall(0,21,-9.14,64,.27,.43,slate)
    hall(0,5.22,-4.98,31,.74,8.37,0xb88c5b)
    hall(0,5.18,-9.27,11.49,2.33,.35,green)
    write('音乐厅',at(0,-9.486),5.23,face,1.68,1.5)
    hall(0,.046,-20,64,.116,40,0xd3c7ad)
    for(let j=-9;j<=9;j++)hall(j*3.37,.111,-20,.044,.018,40,curb)
    for(let j=0;j<17;j++)hall(0,.111,-j*2.4,63.9,.018,.033,curb)
    for(const s of [-1,1])for(let i=0;i<6;i++){
      const p=at(s*23,-10-i*5.3)
      tree(p,1.03+random()*.37,i%4===0)
      shrub(at(s*22,-11-i*5.3),1.15,i%3===0)
      if(i%2===1)bench(at(s*17,-10-i*5.3),face+s*Math.PI/2)
    }
    lane(avenue(198,54),at(0,-49),5.7,0xc8b69b,.071)
    lane(at(0,-49.5),at(0,-37),5.7,0xc8b69b,.071)
    lane(at(18,-17),avenue(354,174),5.4,0xc8b69b,.074)
    lane(at(-23,-29),avenue(294,39),4.24,0xcebc9e,.071)
    for(let i=0;i<8;i++){
      for(const s of [-1,1]){
        const p=between(avenue(198,54),at(0,-49),.16+i*.096)
        const q=offset(p,angleTo(avenue(198,54),at(0,-49)),s*6,0)
        tree(q,.84+random()*.53,i%3===2)
      }
    }
  }
}
