// Use world metres so mortar, age marks and damp stone keep their scale across instances.
function lakeStone(material,map,sky){
  material.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:map}
    // The GLB shares one material for blue windows and warm masonry.
    if(sky){
      shader.uniforms.clouds={value:sky}
      shader.fragmentShader='uniform sampler2D clouds;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 v=normalize(vViewPosition);
        vec3 r=inverseTransformDirection(reflect(-v,normal),viewMatrix);
        vec2 uv=vec2(.444+atan(r.x,r.z)*.159155,asin(clamp(r.y,0.,1.))*.63662);
        vec3 daylight=pow(texture2D(clouds,uv).rgb,vec3(2.2));
        #ifdef PHONG
          float rim=pow(1.-clamp(dot(v,normal),0.,1.),4.);
          outgoingLight+=mix(vec3(.04,.073,.066),daylight,smoothstep(-.18,.28,r.y))*(.047+.24*rim);
        #else
          float pane=smoothstep(.012,.074,diffuseColor.b-diffuseColor.r);
          outgoingLight+=daylight*vec3(.12,.16,.18)*pane*smoothstep(-.1,.10,r.y);
        #endif
        #include <opaque_fragment>
      `)
    }
    shader.vertexShader='varying vec3 surfaceAt;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 p=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      surfaceAt=(modelMatrix*p).xyz;
    `)
    shader.fragmentShader='varying vec3 surfaceAt;uniform sampler2D grain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 n=abs(normalize(cross(dFdx(surfaceAt),dFdy(surfaceAt))));
      vec2 st=n.y>.65?surfaceAt.xz:vec2(n.x>n.z?surfaceAt.z:surfaceAt.x,surfaceAt.y);
      float fine=texture2D(grain,st*.55).g-.45;
      float coarse=texture2D(grain,st*.073).g-.45;
      float stain=texture2D(grain,st*vec2(.32,.044)).g-.45;
      diffuseColor.rgb*=clamp(1.+1.5*fine+1.32*coarse+1.42*stain,.46,1.32);
      float wet=1.-smoothstep(-1.31,-.73,surfaceAt.y+stain*1.55);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.32,.39,.21),wet);
      diffuseColor.rgb*=.69+.31*smoothstep(-.42,1.52,surfaceAt.y);
    `)
  }
  return material
}

// A tree is instanced as tapered limbs and leaf sprays. Normals follow each
// cluster rather than the flat twig cards so the crown catches light as a volume.
function lakesideTrees(T,shape,texture){
  const foliage=new T.MeshLambertMaterial({
    map:texture,side:T.DoubleSide,alphaTest:.27,vertexColors:true,
  })
  foliage.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  const limb=new T.CylinderGeometry(.22,.5,1,7)
  const rnd=sceneryRandom(173)
  function treeShape(){
    const pos=[],uv=[],normals=[],rgb=[],indices=[],wood=[]
    const point=(az,r,h)=>new T.Vector3(r*Math.cos(az),h,-r*Math.sin(az))
    function branch(from,to,r){
      const d=to.clone().sub(from)
      wood.push([from.clone().lerp(to,.5),d.length(),r,Math.atan2(-d.z,d.x),-Math.acos(d.y/d.length())])
    }
    const trunk=point(rnd()*6.28,.24,2.1+rnd()*.84)
    branch(new T.Vector3(0,-.1,0),trunk,.52)
    for(let j=0;j<10;j++){
      const a=j*2.4+rnd()*.47,edge=j<6
      const fork=point(a,edge?1.56:.68,3.2+rnd()*1.2)
      branch(trunk,fork,.21+rnd()*.103)
      for(let k=-1;k<=1;k++){
        const angle=a+k*.33
        const center=point(angle,(edge?2.68:1.18)+rnd()*.95,(edge?5.04:6.97)+rnd()*1.64)
        branch(fork,center,.082+rnd()*.071)
        for(let i=0;i<43;i++){
          const dir=point(rnd()*6.283,1,rnd()*2.8-1.3).normalize()
          const rad=Math.cbrt(rnd())*1.67
          const p=center.clone().addScaledVector(dir,rad)
          const normal=dir.clone().add(new T.Vector3(0,.84,0)).normalize()
          const len=1.09+rnd()*.88,spin=rnd()*6.283
          const right=point(spin,len*.35,0)
          const up=point(spin+Math.PI/2,1,rnd()*2.5-.8).setLength(len*.5)
          const light=(.49+rnd()*.94)*(.56+.23*(p.y-3)+.32*dir.y)
          const base=pos.length/3
          for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
            const corner=p.clone().addScaledVector(right,x).addScaledVector(up,y)
            pos.push(...corner)
            uv.push((x+1)*.5,(y+1)*.5)
            normals.push(...normal)
            rgb.push(light*1.3,light*1.52,light*1.41)
          }
          indices.push(base,base+1,base+2,base,base+2,base+3)
        }
      }
    }
    const crown=new T.BufferGeometry()
    for(const [key,arr] of [['position',pos],['uv',uv],['normal',normals],['color',rgb]]){
      crown.setAttribute(key,new T.Float32BufferAttribute(arr,key==='uv'?2:3))
    }
    crown.setIndex(indices)
    return {wood,crown}
  }
  const shapes=[treeShape(),treeShape(),treeShape()]
  function tree(p,height){
    const {wood,crown}=shapes[Math.floor(rnd()*shapes.length)]
    const a=rnd()*6.283, size=height*(.86+rnd()*.26)
    const color=[0xffedb9,0xb6d2da,0xd4dbcc,0xfffdd5][Math.floor(rnd()*4)]
    shape(crown,p,0,size,size,size,color,a,0,foliage)
    for(const [m,h,r,yaw,tilt] of wood){
      shape(limb,offset(p,a,m.x*size,-m.z*size),m.y*size,r*size,h*size,r*size,
        0x72624e,a+yaw,tilt)
    }
  }
  function shrub(p,r,a,rose){
    const {crown}=shapes[rose?0:1]
    shape(crown,p,-.64*r,.245*r,.18*r,.22*r,rose?0xff8152:0xcbde83,a,0,foliage)
  }
  return {tree,shrub}
}

// Cupped leaves, including split and raised pads.
function lotusBeds(T,parts){
  const {shape,round,plants}=parts
  const random=sceneryRandom(229)
  const top=plants?new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:0x3e4433,shininess:26}):undefined
  const stem=new T.CylinderGeometry(.5,.72,1,5)
  function pad(split){
    const vertices=[],colors=[],indices=[],sides=36
    for(let i=0;i<=sides;i++){
      const a=i/sides*(2*Math.PI-split)
      const lip=.023*Math.cos(a*6)+.012*Math.sin(3*a+2)+.007*Math.sin(a*10)
      const span=1+.043*Math.sin(a*3)+.022*Math.cos(a*9)
      for(const r of [0,.42,.84,1]){
        const d=.5*span*r
        vertices.push(d*Math.cos(a),r*r*(.082+lip)+.011*Math.sin(a*3)*r+.008*(i%2)*r,d*Math.sin(a))
        const color=(.58+.38*r+.12*Math.cos(a*2)+.13*(i%2))*(r===1?1.18:1)
        colors.push(color,color,color)
        if(i>0&&r>0){
          const n=vertices.length/3-1
          indices.push(n-5,n-1,n,n-5,n,n-4)
        }
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }
  const pads=plants?[pad(.34),pad(.02),pad(.63)]:[new T.CircleGeometry(.5,14).rotateX(-Math.PI/2)]
  const petal=new T.SphereGeometry(.5,7,5)
  const tint=[0x426548,0x638653,0x77935d,0x3c6550,0x859d5f,0x536c45]
  function stalk(p,h,yaw,lean){
    shape(stem,offset(p,yaw,h*.5*Math.tan(lean),0),lakeLevel+h*.5,.014,
      h/Math.cos(lean),.014,0x8a834f,yaw,lean)
  }
  function flower(p,height){
    stalk(p,height,height*19,.17)
    for(let i=0;i<12;i++){
      const a=i*2.399,k=i/12
      shape(petal,offset(p,a,.054-k*.032,0),lakeLevel+height+.037,.047,.157,.059,
        i<6?0xe687a1:0xffcbd1,a,-1.27+k*1.05)
    }
    round(p,lakeLevel+height+.09,.072,.055,.072,0xf5c35e)
  }
  // Uneven pockets, leaving the channel below the two decks clear.
  const beds=[[-22,406,7,11,189],[21,404,6.5,12,168],
      [-16,414,4,3,76],[16,415,4,3,54],[-6.4,402,1.8,3.8,32],
      [-5.7,396,2.6,2.4,51],[-3.8,394.3,2.1,1.28,23],[5.7,400,2.2,2.8,41],
      [4.1,402.5,1.3,1.2,12],[7,396.6,1.25,1.2,10]]
  for(let i=0;i<30;i++)beds.push([-31-2*Math.sin(i*3.7),166+i*5.84,2.6,1.7,13])
  for(const [x,z,w,d,n] of beds){
    for(let i=0;i<n;i++){
      const a=random()*Math.PI*2,r=Math.sqrt(random())
      const f=z+Math.sin(a)*d*r, u=x+Math.cos(a)*w*r
      if(Math.abs(u)>7&&Math.abs(u)<14.5)continue
      const p=avenue(f,7+u),diameter=.24+random()*.44
      const h=.012+(plants&&random()<.34?.125+random()*.73:random()*.018)
      const tilt=(random()-.5)*(h>.12?.91:.13)
      shape(pads[i%pads.length],p,lakeLevel+h,diameter,diameter,diameter*.93,tint[i%6],a,tilt,top)
      if(h>.12)stalk(p,h,a,tilt*.77)
      if(plants&&i%41===4)flower(offset(p,a,.21,.11),h+.31)
    }
  }
}

// The shore is a stylized outline, not a surveyed water boundary. Build the
// water, retaining walls and walkable edges from one polygon.
const lakeLevel=-1.39
function gardenWater(T,scene,reflect){
  const points=lakeEdge.map(([r,f])=>avenue(f,r))
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
  const geometry=new T.ShapeGeometry(shape)
  geometry.rotateX(-Math.PI/2)
  const level=lakeLevel
  const virtual=new T.PerspectiveCamera()
  virtual.zoom=.88
  const projection=new T.Matrix4()
  const plane=new T.Plane(),clip=new T.Vector4(),far=new T.Vector4()
  const target=reflect?new T.WebGLRenderTarget(1024,640,{depthBuffer:true}):null
  const material=new T.ShaderMaterial({
    lights:reflect,
    defines:reflect?{MIRROR:1}:{},
    uniforms:{
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      projection:{value:projection}, reflected:{value:target?.texture||null},
    },
    vertexShader:`
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 point;
      void main(){
        vec4 worldPosition=modelMatrix*vec4(position,1.);
        vec3 transformedNormal=normalMatrix*normal;
        #include <shadowmap_vertex>
        point=worldPosition.xyz;
        gl_Position=projectionMatrix*viewMatrix*worldPosition;
      }`,
    fragmentShader:`
      #include <common>
      #include <packing>
      #include <shadowmap_pars_fragment>
      uniform bool receiveShadow;
      #include <shadowmask_pars_fragment>
      varying vec3 point;
      #ifdef MIRROR
        uniform sampler2D reflected;
        uniform mat4 projection;
      #endif
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float swell(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y)-.5;
      }
      void main(){
        vec3 delta=cameraPosition-point;
        vec3 eye=normalize(delta);
        vec2 p=point.xz;
        vec2 t=vec2(dot(p,vec2(-.299,-.954)),dot(p,vec2(-.954,.299)));
        float a=swell(t*vec2(1.34,6.8));
        float b=swell(t*vec2(3.3,19.6)+a);
        float c=swell(t*vec2(5.4,39.2)-b);
        float band=1.-smoothstep(8.,43.,length(delta));
        vec2 slope=vec2(a*.36+b,b*.65+a+c*.6*band);
        vec3 deep=vec3(.023,.052,.035)*(.96+.25*a+.24*b);
        float fresnel=pow(1.-clamp(eye.y+.018*slope.y,0.,1.),4.);
        #ifdef MIRROR
          vec4 clip=projection*vec4(point,1.);
          vec2 uv=clip.xy/clip.w*.5+.5;
          uv+=slope*vec2(.003,.011)*(.46+.78*band);
          vec3 reflection=texture2D(reflected,clamp(uv,.001,.999)).rgb;
        #else
          vec3 reflection=vec3(.32,.5,.61)*(.92+.15*a+.18*b);
        #endif
        vec3 water=mix(deep,reflection*vec3(.96,.98,.94),.216+.71*fresnel);
        gl_FragColor=vec4(water*mix(.57,1.,getShadowMask()),1.);
        #include <colorspace_fragment>
      }`,
  })
  const surface=new T.Mesh(geometry,material)
  surface.receiveShadow=reflect
  surface.position.y=level
  surface.name='Garden lake'
  scene.add(surface)
  const look=new T.Vector3(), lastLook=new T.Vector3()
  const frustum=new T.Frustum(), view=new T.Matrix4()
  const bounds=new T.Box3().setFromObject(surface)
  let valid=false
  function frame(renderer,camera){
    if(!target||!renderer.setRenderTarget||bounds.distanceToPoint(camera.position)>144)return
    camera.updateMatrixWorld()
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(!frustum.setFromProjectionMatrix(view).intersectsBox(bounds))return
    // The extra field around the mirror covers small turns and ripple offsets.
    camera.getWorldDirection(look)
    look.y=-look.y
    const p=camera.position
    if(valid && Math.hypot(virtual.position.x-p.x,virtual.position.z-p.z,
        virtual.position.y+p.y-2*level)<.24 && virtual.getWorldDirection(lastLook).dot(look)>.999 &&
        camera.aspect===virtual.aspect && Math.abs(camera.fov-virtual.fov)<.15)return
    valid=true
    virtual.position.set(p.x,2*level-p.y,p.z)
    virtual.up.set(0,-1,0)
    virtual.lookAt(look.add(virtual.position))
    if(camera.aspect<1)target.setSize(640,1024)
    else target.setSize(1024,640)
    virtual.aspect=camera.aspect
    virtual.fov=camera.fov
    virtual.near=camera.near
    virtual.far=camera.far
    virtual.updateProjectionMatrix()
    virtual.updateMatrixWorld()
    // Set the near plane to the water surface so submerged foundations cannot reflect.
    plane.setComponents(0,1,0,-level).applyMatrix4(virtual.matrixWorldInverse)
    clip.set(...plane.normal,plane.constant)
    far.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(virtual.projectionMatrixInverse)
    clip.multiplyScalar(2/clip.dot(far))
    const matrix=virtual.projectionMatrix.elements
    matrix[2]=clip.x;matrix[6]=clip.y;matrix[10]=clip.z+1;matrix[14]=clip.w
    virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert()
    projection.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse)
    const saved=renderer.getRenderTarget()

    surface.visible=false
    try{
      renderer.setRenderTarget(target)
      renderer.render(scene,virtual)
    }finally{
      renderer.setRenderTarget(saved)
      surface.visible=true
    }
  }
  return {frame,invalidate(){valid=false},dispose(){target?.dispose()}}
}

function campusGarden(T,scene,ground,parts,quality,maps){
  const {box,facade,post,round,tree,shrub,lamp,bench,lane,shape,rock,random,plants}=parts
  const write=lettering(T,scene)
  const stoneFinish=maps?lakeStone(new T.MeshLambertMaterial(),maps.stone):undefined
  const paint=maps?lakeStone(new T.MeshPhongMaterial({specular:0x626d7a,shininess:55}),maps.stone,maps.sky):undefined
  const wall=facade(avenue(0),axis,stoneFinish)
  const girder=facade(avenue(0),axis,paint)
  const trim=0xffefd0, bronze=0x765038, slate=0x40575d
  const green=0x145348, curb=0xa29a83
  const water=gardenWater(T,scene,quality)
  const foliage=sceneryRandom(79)
  for(let i=0;i<lakeEdge.length;i++){
    const [r,f]=lakeEdge[i],[u,v]=lakeEdge[(i+1)%lakeEdge.length]
    const a=avenue(f,r),b=avenue(v,u)
    const length=Math.hypot(r-u,f-v)
    if(f===bridgeEnd&&v===bridgeEnd){
      // The far balustrade sits on a cantilever, above a recessed bank.
      wall(0,-.79,421.7,84,1.78,.72,0x464136)
      wall(0,-.145,420.55,84,.43,3.12,0xaea592)
      wall(0,.061,419,84,.094,.18,0xd7cec2)
      wall(0,-.321,419,84,.064,.14,0x6d6355)
      for(let k=-19;k<=19;k++){
        const x=7+k*2.2
        wall(x,-.116,418.978,.017,.34,.03,0x675f58)
        if(k%2||bridgeCenters.some(c=>Math.abs(c-x)<3.7))continue
        const p=avenue(420.12,x)
        post(p,-.97,.66,1.52,.66,0x5c5649)
        post(p,-.47,.86,.27,.86,0x756e60)
        wall(x,-.472,420.19,.32,.27,2.34,0x5f5a4d)
      }
    }else box(between(a,b,.5),-.71,.38,1.67,length+.19,0x8e887b,angleTo(a,b),0,stoneFinish)
    if(f===v && (f===bridgeStart||f===bridgeEnd)){
      let left=Math.min(r,u)
      function rail(right){
        const l=avenue(f,left),h=avenue(f,right)
        ground.wall(l,h,.22,1.2)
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
    ground.wall(a,b,.23,.36)
    if(i!==0)lane(a,b,.55,curb,.276,.22)
    if(r> -60||u> -60)continue
    const count=Math.ceil(length/6.9)
    for(let j=0;j<count;j++){
      const p=between(a,b,j/count)
      grove(p,.93+random()*.68)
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
  const steel=0x3e6585,stone=0xc3bcb1
  const span=bridgeEnd-bridgeStart,mid=bridgeStart+span/2
  const crown=bridgeLevel(mid),end=bridgeLevel(bridgeStart)
  // A parabolic steel rib runs both higher and farther out than the deck.
  function rib(half,[x,h],[topX,topH],radius){
    const path=new T.QuadraticBezierCurve3(new T.Vector3(x,h,-half),
      new T.Vector3(2*topX-x,2*topH-h,0),new T.Vector3(x,h,half))
    return new T.TubeGeometry(path,64,radius,20)
  }
  const arch=rib(12.5,[2.5,crown+.75-4],[4.9,crown+.75],.217)
  const chord=rib(9.3,[3.55,bridgeLevel(mid+9.3)-.61],[3.55,crown-.61],.18)
  const handrail=rib(span/2,[bridgeRail,end+1.07],[bridgeRail,crown+1.07],.048)
  // Steel sleeves at the springings, and welds along the arch tubes.
  const sleeve=new T.CylinderGeometry(.5,.5,1,24)
  function joint(r,side,t,halfLength,diameter,color){
    const path=arch.parameters.path
    const u=path.getPoint((t-halfLength)/25+.5),v=path.getPoint((t+halfLength)/25+.5)
    const a=avenue(mid+u.z,r+u.x*side),b=avenue(mid+v.z,r+v.x*side)
    const len=u.distanceTo(v)
    shape(sleeve,between(a,b,.5),(u.y+v.y)*.5,diameter,len,diameter,color,
      Math.atan2(a[1]-b[1],b[0]-a[0]),-Math.acos((v.y-u.y)/len),paint)
  }
  const stairs=bridgeStairs,run=bridgeRun,step=run/stairs
  const inner=bridgeInner
  for(const r of bridgeCenters){
    for(const s of [-1,1]){
      const yaw=s>0?axis:axis+Math.PI
      for(const pipe of [arch,chord,handrail]){
        shape(pipe,avenue(mid,r),0,1,1,1,0x91a6bf,yaw,0,paint)
      }
      for(const t of [-9.55,-4.77,0,4.77,9.55]){
        joint(r,s,t,.021,.45,0x6a869e)
        joint(r,s,t+.017,.009,.453,0x93a9c2)
      }
      for(const end of [-1,1]){
        joint(r,s,end*11.96,.275,.493,0x536682)
        joint(r,s,end*11.926,.053,.659,0x7388a3)
        joint(r,s,end*12.22,.114,.62,0x35425a)
        joint(r,s,end*11.674,.021,.52,0x3e5871)
      }
      const x=r+s*bridgeRail
      ground.box(avenue(mid,x),axis,.1,span,1.12)
      for(let i=0;i<=216;i++){
        const f=bridgeStart+i*span/216,h=bridgeLevel(f)
        if(i%12)girder(x,h+.59,f,.027,.83,.033,steel)
        else {
          girder(x,h+.55,f,.065,1,.072,steel)
          wall(x,h+.08,f,.14,.052,.14,slate)
        }
      }
    }
    for(let i=-4;i<=4;i++){
      const d=i*9.3/4,f=mid+d
      const lower=chord.parameters.path.getPoint(.5+i/8)
      const upper=arch.parameters.path.getPoint(.5+d/25)
      girder(r,lower.y+.115,f,7.12,.25,.171,0x344759)
      girder(r,lower.y-.008,f,7.12,.035,.243,steel)
      if(Math.abs(i)===4){
        const drop=lower.y+.4
        for(const side of [-1,1]){
          const p=avenue(f+Math.sign(i)*1.49,r+side*2.54)
          box(p,lower.y-drop/2,Math.hypot(drop,3),.25,.23,0x515e70,
            axis+Math.PI/2,-Math.sign(i)*Math.atan2(drop,3),paint)
        }
        continue
      }
      for(const s of [-1,1]){
        const dx=upper.x-lower.x,dy=upper.y-lower.y
        const x=r+s*(lower.x+upper.x)/2,top=(upper.y+lower.y)/2
        const tilt=Math.atan2(dy,s*dx),len=Math.hypot(dx,dy)
        girder(x,top,f,len,.149,.135,0x365c7d,tilt)
        for(const k of [-1,1])girder(x,top,f+.077*k,len,.194,.021,0x7799b6,tilt)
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
      const strip=(x,h,w,t,color)=>box(avenue(c,r+x),(y+z)/2+h,len+.003,t,w,color,
        axis+Math.PI/2,tilt,color===steel?paint:stoneFinish)
      strip(0,-.19,2*bridgeHalf,.34,0x9b9690)
      for(const x of [-1.16,1.16])strip(x,-.41,.28,.11,0x625e5c)
      for(const s of [-1,1]){
        strip(s*2.44,-.017,.6,.034,0x9d9a93)
        strip(s*2.998,-.306,.028,.047,0x454f55)
        strip(s*2.996,-.052,.048,.064,0xd5d0c9)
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
      wall(r,-1.46,f+s*1.82,7.12,.51,4.96,0x6d5d51)
      wall(r,-1.14,f+s*1.36,6.53,.21,3.68,0x686055)
      wall(r,-.69,f+s*1.44,6.38,.94,2.41,0x867b6d)
      wall(r,-.16,f+s*1.66,6.49,.14,2.01,0x8b8276)
      wall(r,-.32,f+s*.25,6.44,.082,.086,0x65594b)
      for(let k=-2;k<=2;k++){
        const x=r+k*1.22
        wall(x,-.682,f+s*.224,.026,.96,.024,0x594e45)
        for(const y of [-.47,-.87])wall(x+.31,y,f+s*.226,.046,.046,.023,0x514d44)
      }
      for(const k of [-1,1]){
        const x=r+k*2.5
        wall(x,-.984,f,1.09,.24,1.04,0x534e44)
        girder(x,-.84,f,.85,.064,.75,0x38404a)
        for(const u of [-.32,.32]){
          for(const v of [-.28,.28])post(avenue(f+v,x+u),-.78,.069,.072,.069,0xa79e90)
        }
      }
    }
  }

  // The inclined stone dial is on the axis between the two bridge exits.
  const dial=avenue(437,7)
  const drum=new T.CylinderGeometry(.5,.5,1,64)
  ground.disk(dial,4.36)
  ground.box(avenue(432.44,7),axis,3.46,1.12,.3)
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

  lotusBeds(T,parts)

  function grove(p,size){
    ground.disk(p,.27*size)
    if(plants)return plants.tree(p,size)
    post(p,2.8*size,.53*size,5.6*size,.52*size,0x534739)
    for(let j=0;j<33;j++){
      const a=j*2.4,d=Math.sqrt(foliage())*3.8*size
      const q=offset(p,a,d,0),h=(5.3+foliage()*3.9)*size-.28*d
      const tint=[0x2d5032,0x3e602e,0x49632d,0x6e813d][j%4]
      if(j<6)post(offset(p,a,size,0),4.1*size,.24,4*size,.22,0x564733,a,-.58)
      shape(rock,q,h,2.67*size,1.85*size,2.34*size,tint,a,.35)
    }
  }
  // Library core follows OSM 938330356. One palette and one shared cube
  // replace hundreds of separate draws for the Blender facade components.
  for(const [x,y,f,w,h,d,tint,q=0,a=0] of libraryModel.blocks){
    shape(parts.libraryCube,avenue(470+f/100,x/100),y/100,w/100,h/100,d/100,
      libraryModel.palette[tint],axis+q*Math.PI/18000,a*Math.PI/18000)
  }
  lettering(T,ground.library)('福州大学图书馆',avenue(473.48),9.8,axis,1.14,1.02)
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
      ground.box(at(x+w/2,f),yaw,w,.425,.9)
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
      ground.box(p,axis,20,8,1.2)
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
  for(const [r,f,h] of [[-8,459,.91],[-13,455,1.07],[-3,461,.63],[18,455,.8],[26,464,1.2]]){
    grove(avenue(f,r),h)
  }
  for(let i=-4;i<=4;i++)grove(avenue(597+4*(i%2),7+i*6),1.34+random()*.48)
  // The bank on the left curves back to f=426 beyond the terrace.
  for(const side of [-1,1]){
    const bank=side<0?427:418
    for(let i=0;i<11;i++)grove(avenue(bank+i*1.4,side*(59+i*7)),.79+random()*.58)
  }
  for(const [r,f] of [[61,385],[55,378],[67,374],[63,362],[70,345],[74,368],[81,381],[92,384],[110,391]]){
    grove(avenue(f,r),1.08+random()*.52)
    shrub(avenue(f-2,r-1),1.51)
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
      const f=(side<0?427:417)+i*5.48+random()*4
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
    if(f>=340&&r<60){grove(p,1.09);continue}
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
