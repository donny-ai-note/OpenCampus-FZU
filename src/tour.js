// Host applications supply the scoped Three.js runtime, the renderer, and
// a model loader. No DOM globals, networking or platform APIs are used here.
function createCampus(T,east,renderer,{width,height,loadModel,loadLibrary,maps,update,onView,quality=false}) {
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(60,width/height,.14,1080)
  const route=campusRoute(east.route)
  const sky=campusSky(T,scene,maps)
  const shadows=quality && renderer.shadowMap
  if(shadows){
    shadows.enabled=true
    shadows.autoUpdate=false
    shadows.type=T.PCFSoftShadowMap
    sky.sun.castShadow=true
    const shadow=sky.sun.shadow
    shadow.mapSize.set(2048,2048)
    Object.assign(shadow.camera,{left:-67,right:67,top:67,bottom:-67,near:1,far:290})
    shadow.camera.updateProjectionMatrix()
    shadow.normalBias=.065
    shadow.bias=-.00027
  }
  const ground=scenery(T,scene,east,route,shadows,maps)
  let graniteMap
  const pose=walkers(T,scene,route,shadows)
  let student,following=false,reach=1
  const arm=new T.Vector3()
  let distance=0, yaw=0, pitch=0, running=false, closed=false, visible=true
  let last=0,previous='',pending=0,status='loading'
  let foot=null,forward=0,side=0,spin=0,fast=false
  let walked=0,gait=0,elapsed=0
  // Let the host canvas present a complete frame after jumps and model loads.
  function invalidate(){pending=3}
  const total=route.total
  function report(){
    const m=distance>=total?Math.round(total):Math.floor(distance)
    const bearing=foot?foot.yaw:route.view(distance,camera.aspect).yaw
    const direction=['北','东北','东','东南','南','西南','西','西北'][
      ((Math.round(-(bearing+yaw)*4/Math.PI)%8)+8)%8]
    const label=foot?foot.place:''
    const fields=[m,running,status,!!foot,Math.floor(walked),direction,label]
    const key=fields.join('/')
    if(previous!==key){previous=key;update(...fields)}
  }
  function notify(){
    report()
    invalidate()
  }
  function follow(enabled){
    following=enabled
    if(enabled&&!student)student=campusStudent(T,scene,ground,shadows)
    student?.reset()
    reach=1
    ground.lake.invalidate()
    invalidate()
  }
  function followStudent(view,dt){
    const [x,z]=view.position
    const floor=ground.height(view.position)
    camera.fov=clamp(view.fov,46,82)
    // Frame the walker above the controls, independent of the lens and screen.
    const scale=clamp(810/height,1,1.33)
    const halfFrame=3.04*scale
    const distance=halfFrame/Math.tan(camera.fov*Math.PI/360)
    const stacked=height>520&&width<=940
    const lift=stacked?clamp((1-2*238/height)*halfFrame-1.55,-.8,.16):.28
    const tilt=Math.min(.25,1.45*Math.atan2(.28-lift,distance))*(1-smooth(.05,.3,pitch))
    const up=Math.min(.19,Math.atan2(1.1+lift,distance))
    camera.rotation.x=clamp(view.pitch*.2+pitch-.1-tilt,-1.12,up)
    arm.set(Math.min(.76,camera.aspect*(stacked ? .84 : .43)),lift,distance).applyQuaternion(camera.quaternion)
    const pivot=floor+1.55
    const limit=ground.cameraReach(view.position,[x+arm.x,z+arm.z],pivot,pivot+arm.y)
    // Retract immediately, ease back out after passing a wall.
    reach=Math.min(limit,reach+dt*2.5)
    if(reach<limit)invalidate()
    camera.position.set(x,pivot,z).addScaledVector(arm,reach)
    if(student.pose(view.position,floor,camera.rotation.y,dt,reach*distance>.82))invalidate()
  }
  function locationName(p) {
    const [right,front]=localPoint(p,[806,-167],axis)
    if(front<34)return '东门广场'
    if(front>=bridgeEnd&&front<441&&Math.abs(right)<42)return '日晷广场'
    if(front>=441&&right<56)return '图书馆'
    if(front>=370&&front<bridgeEnd&&right>=-14&&right<=28)return '卧龙桥'
    if(right< -12&&front>130&&front<382)return '湖畔步道'
    if(front>=259&&front<375&&right>=66&&right<148)return '音乐厅'
    if(right<20)return '中央花园'
    if(right>225&&front>230)return '教学楼前'
    if(front<165&&right<51)return '林荫道'
    return '北环路沿线'
  }
  function startWalking(){
    if(foot)return
    const shot=route.view(distance,camera.aspect)
    foot={...shot,progress:distance,place:locationName(shot.position)}
    elapsed=walked=gait=0
    running=false
    last=0
  }
  function walk(dt){
    elapsed+=dt
    const from=foot.position
    const speed=following?(fast?4.6:1.8):(fast?7.8:4.6)
    const next=forward||side?ground.step(from,foot.yaw+yaw,side*speed*dt,forward*speed*dt):from
    const travel=Math.hypot(next[0]-from[0],next[1]-from[1])
    walked+=travel
    gait+=travel*.86
    foot.position=next
    foot.place=locationName(next)
    if(travel>.00001)distance=route.nearest(next)
    const blend=smooth(0,.42,elapsed)
    if(blend<1)invalidate()
    const height=1.65+ground.height(next)+.025*Math.sin(gait*2*Math.PI)
    let fov=clamp(86-(camera.aspect-.48)*16,59,85)
    if(foot.view==='panorama'){
      // Keep both arches in shot, then ease back into the walking lens.
      const wide=clamp(2*Math.atan(.92/camera.aspect)*180/Math.PI,54,96)
      fov=mix(wide,fov,smooth(0,5,walked))
    }
    return {
      position:next,yaw:foot.yaw,pitch:mix(foot.pitch,0,blend),
      height:mix(foot.height,height,blend),fov:mix(foot.fov,fov,blend),
    }
  }
  function disposeRoot(root){
    const geometries=new Set()
    const materials=new Set()
    root.traverse(o=>{
      if(o.isInstancedMesh)o.dispose()
      if(o.geometry)geometries.add(o.geometry)
      if(o.material)for(const m of [].concat(o.material))materials.add(m)
    })
    geometries.forEach(g=>g.dispose())
    materials.forEach(m=>m.dispose())
  }
  async function loadGate(){
    status='loading'
    notify()
    try{
      const gate=await loadModel()
      if(closed){disposeRoot(gate);return}
      const [x,z]=avenue(16)
      gate.position.set(x,.42,z)
      gate.rotation.y=axis
      graniteMap=dressGranite(T,gate)
      gate.traverse(o=>{
        if(o.isMesh)o.castShadow=true
        if(o.material?.name==='Warm gold'){
          o.material.emissive.set(0xe6950e)
          o.material.emissiveIntensity=.32
        }
      })
      scene.add(gate)
      if(shadows)shadows.needsUpdate=true
      status='ok'
    }catch{
      if(closed)return
      status='error'
    }
    notify()
  }
  const libraryOrigin=avenue(470)
  async function showLibrary(){
    const detail=await loadLibrary()
    if(!detail)return
    if(closed){disposeRoot(detail);return}
    detail.position.set(libraryOrigin[0],.045,libraryOrigin[1])
    detail.rotation.y=axis
    detail.traverse(o=>{
      if(!o.isMesh)return
      o.castShadow=o.receiveShadow=!!shadows
      if(maps){
        o.material.color.setRGB(1.14,1.22,1.26)
        lakeStone(o.material,maps.stone,maps.sky)
      }
    })
    ground.library.visible=false
    scene.add(detail)
    ground.lake.invalidate()
    if(shadows)shadows.needsUpdate=true
    invalidate()
  }
  function draw(time){
    if(!visible||closed)return
    if(!running&&!forward&&!side&&!spin&&!pending){last=0;return}
    const dt=last?clamp((time-last)/1000,0,.15):0
    last=time
    if(running){
      distance=Math.min(distance+dt*10,total)
      if(distance>=total){running=false;invalidate()}
    }
    yaw-=spin*dt*1.94
    const view=foot?walk(dt):route.view(distance,camera.aspect)
    if(quality&&loadLibrary&&Math.hypot(view.position[0]-libraryOrigin[0],view.position[1]-libraryOrigin[1])<220){
      showLibrary()
      loadLibrary=null
    }
    camera.position.set(view.position[0],view.height,view.position[1])
    camera.rotation.set(clamp(view.pitch+pitch,-1.35,1.35),view.yaw+yaw,0,'YXZ')
    camera.fov=view.fov
    if(following)followStudent(view,dt)
    camera.updateProjectionMatrix()
    pose(foot?foot.progress+walked:distance)
    sky.frame(camera,shadows)
    ground.lake.frame(renderer,camera)
    renderer.render(scene,camera)
    onView?.(camera,walked<2?foot?.view:undefined,view.position)
    report()
    pending=Math.max(0,pending-1)
  }
  function skip(m){
    distance=clamp(Number.isFinite(m)?m:0,0,total)
    running=false
    foot=null
    student?.reset()
    reach=1
    yaw=pitch=last=forward=side=spin=walked=0
    notify()
  }
  function visit(id){
    const view=walks.find(v=>v.id===id)
    if(!view)return false
    const position=avenue(view.at[1],view.at[0])
    const heading=angleTo(position,avenue(view.target[1],view.target[0]))
    skip(route.nearest(position))
    startWalking()
    Object.assign(foot,{position,yaw:heading,view:id,place:locationName(position)})
    pitch=view.pitch
    elapsed=1
    notify()
    return true
  }
  function pause(){
    forward=side=spin=last=0
    running=false
    notify()
  }
  function toggle(){
    if(foot){skip(distance);return}
    if(distance>=total)skip(0)
    forward=side=spin=last=0
    running=!running
    notify()
  }
  function show(on){
    visible=on
    if(!on)pause()
    else notify()
    renderer.setAnimationLoop(on?draw:null)
  }
  loadGate()
  draw(0)
  renderer.setAnimationLoop(draw)
  return {
    skip,visit,pause,toggle,show,follow,
    resize(w,h){
      renderer.setSize(w,h,false)
      width=w
      height=h
      camera.aspect=w/h
      invalidate()
    },
    frame(){invalidate();draw(last)},
    move(front,right=0,quick=false){
      const magnitude=Math.max(1,Math.hypot(front,right))
      forward=front/magnitude
      side=right/magnitude
      fast=quick
      if(forward||side)startWalking()
      invalidate()
    },
    rotate(direction){spin=direction;invalidate()},
    reverse(){
      yaw+=Math.PI
      pitch=foot?0:-route.view(distance,camera.aspect).pitch
      invalidate()
    },
    drag(dx,dy){
      yaw-=dx*(camera.aspect<1.1 ? .008 : .005)
      pitch=following?clamp(pitch-dy*.005,-1,.29):clamp(pitch-dy*.005,-1.35,1.35)
      invalidate()
    },
    center(){
      yaw=pitch=0
      if(foot?.view&&walked<.001){
        pitch=walks.find(v=>v.id===foot.view).pitch
        student?.reset()
      }else if(foot){
        yaw=(following?student.heading():route.view(distance,camera.aspect).yaw)-foot.yaw
      }
      invalidate()
    },
    retry(){if(status==='error')loadGate()},
    dispose(){
      if(closed)return
      closed=true
      renderer.setAnimationLoop(null)
      disposeRoot(scene)
      graniteMap?.dispose()
      ground.lake.dispose()
      if(maps)Object.values(maps).forEach(map=>map.dispose())
      if(shadows)sky.sun.shadow.dispose()
      renderer.dispose()
    },
  }
}
