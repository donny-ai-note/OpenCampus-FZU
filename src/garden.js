// The shore is a stylized outline, not a surveyed water boundary. Build the
// water, retaining walls and walkable edges from one polygon.
function gardenWater(T,scene,reflect){
  const points=lakeEdge.map(([r,f])=>avenue(f,r))
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
  const geometry=new T.ShapeGeometry(shape)
  geometry.rotateX(-Math.PI/2)
  const level=.067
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
        vec3 deep=mix(vec3(.075,.40,.414),vec3(.124,.295,.378),warm);
        vec3 sky=mix(vec3(.63,.855,.92),vec3(.996,.722,.516),warm);
        float fresnel=pow(1.-max(0.,eye.y),3.);
        vec3 reflection=sky;
        #ifdef MIRROR
          vec4 clip=projection*vec4(point,1.);
          vec2 uv=clip.xy/clip.w*.5+.5;
          uv+=vec2(.0017*ripple,.0037*ripple);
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
  const sandstone=0xe4ceb1, trim=0xffefd0, bronze=0x765038, slate=0x40575d
  const gold=0xffbf48, green=0x145348, curb=0xa29a83
  const water=gardenWater(T,scene,quality)
  for(let i=0;i<lakeEdge.length;i++){
    const [r,f]=lakeEdge[i],[u,v]=lakeEdge[(i+1)%lakeEdge.length]
    const a=avenue(f,r),b=avenue(v,u)
    if(f===v && r*u<0){
      for(const s of [-1,1]){
        const edge=avenue(f,s*bridgeHalf),end=avenue(f,s*11)
        ground.wall(edge,end,.18)
        lane(edge,end,.48,curb,.28,.18)
      }
      continue
    }
    ground.wall(a,b,.23)
    if(i!==0)lane(a,b,.55,curb,.276,.22)
    if(i<17||i>25)continue
    const count=Math.ceil(Math.hypot(r-u,f-v)/6.9)
    for(let j=0;j<count;j++){
      const p=between(a,b,j/count)
      tree(p,.93+random()*.78,j%9===3)
      for(let k=0;k<3;k++){
        shape(rock,offset(p,axis,random()*4-2,random()*3-1),.34,2.7,
          .75+random(),1.8,random()>.62?0x998878:0x6c7970,random()*5)
      }
    }
  }

  // From the shoreline onto the bridge: one continuous level profile for
  // slabs, lanterns, parapets and the first-person camera.
  wall(0,.073,348.25,25,.146,11.5,0xdbc7a4)
  wall(-14.8,.074,345.3,7.44,.146,5.12,0xdbc7a4)
  const segments=32,step=(bridgeEnd-bridgeStart)/segments
  const along=axis+Math.PI/2
  for(let i=0;i<segments;i++){
    const a=bridgeStart+i*step, b=a+step
    const c=(a+b)*.5,h1=bridgeLevel(a),h2=bridgeLevel(b)
    const h=(h1+h2)*.5,angle=Math.atan2(h2-h1,step)
    const len=Math.hypot(h2-h1,step)
    function beam(x,dy,thickness,width,color){
      box(avenue(c,x),h+dy,len+.035,thickness,width,color,along,angle)
    }
    beam(0,-.227,.452,bridgeHalf*2,0xe1ceb1)
    for(const s of [-1,1]){
      const x=s*bridgeHalf
      beam(x,-.355,.42,.72,0xab957e)
      beam(x,-.078,.154,.93,trim)
      beam(x,.193,.34,.44,sandstone)
      beam(x,.932,.134,.35,trim)
      beam(x,.791,.087,.24,bronze)
      beam(4.65*s,.011,.025,.17,curb)
      for(const t of [.22,.5,.78]){
        const f=a+step*t
        wall(x,bridgeLevel(f)+.552,f,.153,.55,.154,trim)
      }
    }
    if(i>0)wall(0,h1+.008,a,12.3,.028,.032,curb)
  }
  for(const s of [-1,1]){
    const x=bridgeHalf*s
    ground.box(avenue((bridgeStart+bridgeEnd)/2,x),axis,.46,bridgeEnd-bridgeStart+.45)
    for(let i=0;i<=segments;i+=2){
      const f=bridgeStart+step*i, y=bridgeLevel(f)
      wall(x,y+.602,f,.52,1.318,.52,trim)
      wall(x,y+1.207,f,.661,.186,.66,sandstone)
      if(i%8===0){
        wall(x,y+1.412,f,.67,.148,.67,slate)
        wall(x,y+1.743,f,.532,.587,.53,0xffde94)
        for(const u of [-1,1])for(const v of [-1,1])wall(x+u*.27,y+1.746,
          f+v*.27,.058,.61,.061,bronze)
        for(let j=0;j<3;j++)wall(x,y+2.07+j*.1,f,.95-j*.217,.126,.95-j*.217,slate)
        post(avenue(f,x),y+2.402,.14,.25,.14,gold)
      }
    }
    for(const f of [365.5,395.5])wall(x*.96,.59,f,1.14,1.33,2.37,curb)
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
  wall(0,.064,435,84,.158,56,0xd8c4a8)
  for(let r=-40;r<=40;r+=4)wall(r,.146,435,.061,.016,55.95,curb)
  for(let j=0;j<19;j++)wall(0,.146,408+j*3,84,.016,.053,curb)
  for(const s of [-1,1]){
    wall(s*10,.143,435,.6,.04,55.98,0xbd9672)
    wall(s*11,.143,435,.208,.04,55.98,trim)
    for(const f of [413,431,449]){
      const p=avenue(f,s*25)
      ground.box(p,axis,20,8)
      wall(s*25,.323,f,20,.49,8,0xb9a487)
      wall(s*25,.595,f,20.25,.19,8.23,trim)
      wall(s*25,.698,f,19.56,.17,7.58,0x729e4a)
      for(let i=0;i<14;i++){
        const r=(16+i*1.38)*s
        round(avenue(f-2.4,r),.906,1.85,.822,2.35,i%3?0x66893c:0x97ac47)
        for(let k=0;k<3;k++)shape(rock,avenue(f-3+random(),r+random()-.5),1.21,
          .46,.24,.49,i%2?0xe26961:0xf79656)
      }
      for(const r of [20,30])palm(f,r*s,9.5+random()*2.8)
      bench(avenue(f+5,s*20),axis+Math.PI)
      lamp(avenue(f+3,(f===431?8.3:13)*s),axis,s)
    }
  }
  function palm(f,r,h){
    const base=avenue(f,r)
    post(base,h*.5,.47,h,.47,0x846345)
    for(let j=0;j<11;j++){
      post(base,h-.33*j,.509-.004*j,.081,.509-.004*j,0xac8756)
      const angle=j*2.397+f
      const length=3.4+j%3*.49
      const color=[0x408348,0x39704d,0x67983f,0x7fa939][j%4]
      const top=h+1.07-(j%4)*.28
      const tip=top-1.63+(j%3)*.25
      for(let n=0;n<4;n++){
        const t=(n+.5)/4
        const height=mix(h-.22,tip,t)+Math.sin(Math.PI*t)*1.36
        const tilt=Math.atan2(tip-h+.22+4.27*Math.cos(Math.PI*t),length)
        const p=offset(base,angle,t*length,0)
        shape(rock,p,height,length*.46,.285,.56+.53*Math.sin(Math.PI*t),color,angle,tilt)
      }
    }
    for(let j=0;j<5;j++)round(offset(base,axis,random()-.5,random()-.5),h-.46,.63,.75,.49,0x947538)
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
      tree(avenue(f,r),1.1+random()*.98,i%11===5)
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
      post(p,.3*size,.079,.58*size,.081,0x728838,axis,.26-random()*.52)
      if(i%3===0)round(p,.66*size,.105,.324,.12,0xb58842)
    }
  }
  for(const [f,r] of [[340,-7.7],[408,-41],[340,36],[288,47],[266,71],[394,51],[348,148]]){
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
