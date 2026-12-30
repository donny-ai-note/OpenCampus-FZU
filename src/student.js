// A joint hierarchy in metres, facing local -Z. Each joint batches all its
// cloth, seams and accessories into one vertex-coloured mesh.
function campusStudent(T,scene,ground,shadows){
  const root=new T.Group()
  root.name='Student'
  scene.add(root)
  const material=new T.MeshLambertMaterial({vertexColors:true})
  const skin=0xd99570, hair=0x201c1b, shirt=0xf5f1e7, hem=0xe1dcd2
  const denim=0x354256, cuff=0x465268, shoe=0xf8f5e9, ink=0x23242a
  const canvas=0x963e31, seam=0x652d26, leather=0xd89b5f

  function part(parent,x,y,z,build){
    const points=[],indices=[],colors=[]
    // Cross sections from bottom to top: height, radii, depth and lateral offsets.
    function shell(color,rows,power=1){
      const tint=new T.Color(color)
      const bend=v=>Math.sign(v)*Math.abs(v)**power
      const n=16
      for(const [k,[h,w,d=w,front=0,side=0]] of rows.entries()){
        const start=points.length/3
        for(let i=0;i<n;i++){
          const a=i*2*Math.PI/n
          points.push(side+w*bend(Math.cos(a)),h,front+d*bend(Math.sin(a)))
          colors.push(tint.r,tint.g,tint.b)
          if(k){
            const u=start+i,v=start+(i+1)%n
            indices.push(u-n,u,v,u-n,v,v-n)
          }
        }
        for(let i=1;i<n-1;i++){
          if(k===0)indices.push(start,start+i,start+i+1)
          if(k===rows.length-1)indices.push(start,start+i+1,start+i)
        }
      }
    }
    function oval(color,x,y,z,w,h,d){
      shell(color,[-1,-.8,-.45,0,.45,.8,1].map(t=>{
        const r=Math.sqrt(1-t*t)
        return [y+h*t,w*r,d*r,z,x]
      }))
    }
    build(shell,oval)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,material)
    mesh.castShadow=mesh.receiveShadow=!!shadows
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }
  const torso=part(root,0,0,0,(shell,oval)=>{
    oval(denim,0,.003,.01,.173,.12,.116)
    shell(shirt,[[-.065,.21,.158],[-.045,.214,.157],[.002,.211,.15],
      [.027,.211,.144],[.05,.192,.137],[.09,.202,.142],[.19,.19,.127],
      [.33,.205,.14,-.01],[.422,.214,.123,-.01],[.471,.185,.1,-.013],
      [.512,.092,.086,-.021]])
    shell(hem,[[-.066,.211,.159],[-.054,.214,.159]])
    shell(skin,[[.47,.077,.072,-.016],[.563,.061,.067,-.025],[.61,.071,.075,-.028]])
    shell(hem,[[.503,.098,.091,-.02],[.524,.087,.086,-.021]])
    // Canvas daypack. The straps run over both shoulders to the lower corners.
    for(const s of [-1,1]){
      shell(ink,[[.045,.015,.025,.12,s*.171],[.206,.026,.048,.067,s*.183],
        [.34,.036,.069,.028,s*.176],[.464,.035,.093,-.004,s*.142],
        [.493,.029,.067,.002,s*.133],[.499,.026,.025,.012,s*.123]])
      shell(0x383335,[[.367,.027,.024,.17,s*.106],[.465,.031,.048,.094,s*.134],
        [.491,.029,.04,.038,s*.134]])
      shell(ink,[[.055,.014,.036,.105,s*.17],[.131,.016,.024,-.054,s*.19],
        [.266,.026,.024,-.096,s*.145],[.368,.032,.023,-.11,s*.136],
        [.454,.035,.033,-.095,s*.133],[.493,.032,.033,-.051,s*.13]],.62)
    }
    shell(seam,[[.012,.145,.073,.183],[.044,.166,.099,.185],[.412,.145,.094,.174],
      [.452,.107,.074,.168],[.464,.066,.031,.16]],.55)
    shell(canvas,[[.043,.161,.101,.19],[.12,.174,.104,.187],[.326,.167,.098,.184],
      [.403,.147,.09,.18],[.442,.096,.069,.175],[.448,.067,.042,.173]],.58)
    shell(seam,[[.058,.14,.039,.292],[.188,.142,.036,.287],[.2,.12,.025,.286]],.45)
    shell(0xaf4c37,[[.068,.131,.04,.294],[.155,.139,.043,.296],[.178,.135,.037,.291]],.42)
    shell(leather,[[.273,.008,.006,.285],[.312,.042,.006,.286],[.35,.008,.006,.278]])
    for(const s of [-1,1])oval(seam,s*.009,.312,.292,.003,.013,.002)
    shell(leather,[[.118,.008,.005,.33,.097],[.182,.006,.004,.315,.096]])
    shell(0xa2b6bd,[[.104,.036,.035,.177,-.171],[.298,.035,.035,.18,-.171],
      [.321,.023,.023,.18,-.171]])
    shell(ink,[[.317,.025,.025,.18,-.171],[.342,.025,.025,.18,-.171]])
    shell(seam,[[.071,.048,.064,.182,-.156],[.225,.047,.061,.182,-.164]])
  })
  const head=part(torso,0,.548,-.026,(shell,oval)=>{
    shell(skin,[[.003,.031,.05,-.054],[.029,.067,.081,-.027],[.089,.087,.101,-.014],
      [.158,.089,.11,-.009],[.208,.073,.083],[.232,.035,.062]])
    for(const s of [-1,1]){
      oval(skin,s*.087,.095,-.009,.016,.031,.019)
      oval(hair,s*.036,.107,-.105,.012,.005,.005)
      oval(0x45322a,s*.036,.125,-.104,.022,.004,.006)
    }
    oval(skin,0,.085,-.111,.013,.022,.015)
    oval(0x99584c,0,.04,-.109,.02,.003,.003)
    shell(hair,[[.037,.063,.041,.046],[.074,.087,.073,.035],[.126,.099,.087,.026],
      [.172,.104,.115,-.004],[.211,.097,.116,-.014],[.246,.072,.089,-.019],
      [.261,.038,.05,-.016]])
    for(let i=0;i<19;i++){
      const a=i*2.4
      const x=.078*Math.cos(a),z=.088*Math.sin(a)
      const low=(z>0?.072:.149)+.017*Math.sin(a*5)
      shell(i%2?0x2c2524:0x251f1d,[[low,.004,.004,z,x-.017],
        [low+.05,.024,.028,z,x],[.224,.031,.041,z*.84-.01,x*.88],
        [.251+.014*Math.cos(a*3),.01,.016,z*.5-.017,x*.7+.01]])
    }
  })
  const shade=new T.CircleGeometry(1,20)
  const rgba=new Float32Array(shade.attributes.position.count*4)
  rgba[3]=.58
  shade.setAttribute('color',new T.BufferAttribute(rgba,4))
  const shadowMaterial=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false})
  const limbs=[-1,1].map(s=>{
    const upper=part(torso,s*.202,.416,-.005,shell=>{
      shell(skin,[[-.307,.045,.049,0,s*.043],[-.18,.057,.056,0,s*.032],[0,.051,.056]])
      shell(shirt,[[-.201,.083,.09,0,s*.039],[-.18,.08,.088,0,s*.035],
        [-.067,.083,.093,0,s*.023],[.009,.074,.081],[.044,.047,.067,0,-s*.02],
        [.054,.019,.035,0,-s*.035]])
      shell(hem,[[-.204,.084,.092,0,s*.04],[-.19,.082,.091,0,s*.038]])
    })
    const lower=part(upper,s*.043,-.297,0,(shell,oval)=>{
      shell(skin,[[-.254,.029,.036],[-.195,.034,.039],[-.083,.049,.055],[-.03,.045,.05],[.029,.042,.042]])
      oval(skin,0,-.311,-.008,.032,.089,.05)
      oval(skin,-s*.018,-.305,-.049,.018,.044,.019)
      if(s<0){
        shell(ink,[[-.245,.037,.043],[-.214,.038,.043]])
        oval(0x586069,-.034,-.229,0,.011,.026,.024)
      }
    })
    const thigh=part(root,s*.094,0,0,shell=>{
      shell(denim,[[-.462,.08,.087],[-.421,.081,.09],[-.362,.076,.092],
        [-.211,.089,.108,.009],[-.091,.093,.111,.012],[.04,.088,.097,.011]])
    })
    const shin=part(thigh,0,-.435,0,shell=>{
      shell(denim,[[-.399,.07,.075],[-.371,.068,.074,.008],[-.334,.074,.08,-.004],
        [-.288,.067,.073,.01],[-.138,.077,.086,.017],[-.06,.074,.083,.009],
        [-.021,.083,.099],[.041,.079,.088]])
      shell(cuff,[[-.403,.072,.077],[-.377,.073,.077]])
      shell(shoe,[[-.45,.042,.051],[-.37,.041,.05]])
    })
    const foot=part(shin,0,-.435,0,shell=>{
      shell(0xc4beb0,[[-.088,.058,.14,-.055],[-.062,.063,.145,-.055]],.62)
      shell(shoe,[[-.067,.063,.145,-.055],[-.028,.063,.14,-.055],
        [-.003,.056,.103,-.019],[.028,.05,.072,.002]],.64)
      shell(ink,[[-.036,.037,.018,.076],[.005,.034,.013,.077]])
    })
    const contact=new T.Mesh(shade,shadowMaterial)
    contact.rotation.x=-Math.PI/2
    root.add(contact)
    return {s,upper,lower,thigh,shin,foot,contact}
  })

  let last,phase=0,weight=0,facing=0,stance=.5
  function reset(){
    last=null
    root.visible=false
    phase=weight=0
    if(shadows)shadows.needsUpdate=true
  }
  function pose(p,floor,yaw,dt,show){
    const travel=last?Math.hypot(p[0]-last[0],p[1]-last[1]):0
    const moving=travel>.0001
    if(!last)facing=root.rotation.y=yaw
    if(moving)facing=angleTo(last,p)
    const before=root.rotation.y
    root.rotation.y=turn(before,facing,Math.min(1,dt*15))
    const settling=Math.abs(before-root.rotation.y)>.001
    if(shadows&&(!last||moving||weight||settling||show!==root.visible))shadows.needsUpdate=true
    last=p
    root.visible=show
    root.position.set(p[0],floor,p[1])
    // One planted foot travels 72 cm relative to the hips. At a run, the
    // contact interval shortens and both feet can be in the air.
    if(moving&&dt){
      const cycle=Math.max(1.44,travel/(dt*2.15))
      stance=.72/cycle
      phase=(phase+travel/cycle)%1
    }
    weight=clamp(weight+(moving?1:-1)*dt*7,0,1)
    const stride=Math.cos(phase*2*Math.PI)*weight
    const run=weight*(1-smooth(.29,.5,stance))
    const rest=1-weight
    let hip=.951-.063*stride*stride+.04*run
    for(const leg of limbs){
      const t=(phase+(leg.s<0?.5:0))%1
      const swing=Math.max(0,(t-stance)/(1-stance))
      const step=t<stance?1-2*t/stance:-Math.cos(swing*Math.PI)
      const lift=Math.sin(swing*Math.PI)*(.14+.23*run)*weight
      const front=.36*step*weight+.075*leg.s*rest
      const y=ground.height(offset(p,root.rotation.y,.094*leg.s,front),true)-floor
      leg.front=front
      leg.lift=lift
      leg.ankle=y+.088+lift
      leg.contact.position.set(.094*leg.s,y+.024,-front-.05)
      leg.contact.scale.set(.18,.28,1).multiplyScalar(Math.max(.1,1-lift*4))
      hip=Math.min(hip,leg.ankle+Math.sqrt(.87*.87-front*front))
    }
    torso.position.y=hip
    torso.rotation.set(-.033-.043*weight-.12*run,.08*rest-.12*stride,.023*stride+.018*rest)
    head.rotation.set(.035+.11*run,-.04*rest+.09*stride,-.02*stride)
    for(const {s,upper,lower,thigh,shin,foot,front,lift,ankle} of limbs){
      const step=s*stride
      upper.rotation.x=-.18-(.38+.3*run)*step-.19*run+.07*s*rest
      upper.rotation.z=s*(.04+.07*run)
      lower.rotation.x=.34+.21*weight+.69*run-.15*step
      lower.rotation.z=-.08*s
      const drop=hip-ankle
      const bend=Math.acos(clamp(Math.hypot(front,drop)/.87,0,1))
      thigh.position.y=hip
      thigh.rotation.x=Math.atan2(front,drop)+bend
      shin.rotation.x=-2*bend
      foot.rotation.x=2*bend-thigh.rotation.x-lift*1.5
      foot.rotation.y=-s*.095*rest
    }
    return settling||(!moving&&weight>0)
  }
  return {pose,reset,heading:()=>facing}
}
