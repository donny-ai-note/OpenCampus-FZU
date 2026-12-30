import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {gunzipSync} from 'node:zlib'

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
const env=vm.createContext({console,TextDecoder,TextEncoder,URL})
vm.runInContext('globalThis.self=globalThis',env)
for(const name of ['vendor/three.min.js','vendor/gltf-loader.min.js','models/east-gate.js',
  'models/inscriptions.js','data/east.js','src/route.js','src/navigation.js','src/sky.js',
  'src/landmarks.js','models/library.js','src/garden.js','src/scenery.js','src/walkers.js','src/student.js','src/tour.js']){
  vm.runInContext(read(name),env,{filename:name})
}
const {T,east,route,model,createCampus,sights}=vm.runInContext(
  '({T:THREE,east,route:campusRoute(east.route),model:eastGateGLB,createCampus,sights})',env)

test('waypoints, total length and interpolated positions stay aligned',()=>{
  assert.equal(Math.round(route.total),455)
  assert.equal(sights[sights.length-1].meter,Math.round(route.total))
  assert.equal(sights.length,4)
  route.distances.forEach((m,i)=>assert.deepEqual(route.at(m),east.route[i]))
  assert.equal(route.at(-10),east.route[0])
  assert.equal(route.at(999),east.route[east.route.length-1])
})

test('supplementary OSM buildings have closed outlines in campus metres',()=>{
  for(const [id,first] of [[938330342,[563.7,-408.5]],[938330344,[521.7,-367.7]],[1386307885,[536.1,91.3]]]){
    const {points}=east.buildings.find(b=>b.id===id)
    assert.deepEqual([...points[0]],first)
    assert.deepEqual(points.at(-1),points[0])
    assert.ok(points.length>=4&&points.flat().every(Number.isFinite))
  }
})

test('camera is continuous on landscape and portrait screens',()=>{
  for(const aspect of [16/9,1,375/812]){
    let prev
    for(let m=0;m<=455;m+=.25){
      const p=route.view(Math.min(m,route.total),aspect)
      assert.ok(Number.isFinite(p.pitch+p.height+p.yaw+p.fov+p.position[0]+p.position[1]))
      assert.ok(p.fov>=34 && p.fov<81)
      if(prev){
        assert.ok(Math.abs(p.yaw-prev.yaw)<.04,'yaw at '+m)
        assert.ok(Math.hypot(...p.position.map((n,i)=>n-prev.position[i]))<.6,'speed at '+m)
      }
      prev=p
    }
  }
})

test('offline data matches the Blender export and contains the four gold characters',async()=>{
  const bytes=Buffer.from(model,'base64')
  assert.deepEqual(bytes,readFileSync(new URL('../models/east-gate.glb',import.meta.url)))
  const input=vm.runInContext('new Uint8Array('+bytes.length+')',env)
  input.set(bytes)
  const asset=await new env.CampusLoaders.GLTFLoader().parseAsync(input.buffer,'')
  const label=asset.scene.getObjectByProperty('name','Inscription__Ma_Shan_Zheng')
  const gold=[]
  asset.scene.traverse(x=>{if(x.material?.name==='Warm gold')gold.push(x)})
  assert.equal(gold.length,1)
  assert.ok(gold[0].material.color.g<.8)
  const bounds=new T.Box3().setFromObject(label||gold[0])
  assert.ok(bounds.max.x-bounds.min.x>7)
})

function start(loadModel=async()=>new T.Group()){
  const out={}
  const renderer={
    render(scene,camera){out.scene=scene;out.camera=camera;out.frames=(out.frames||0)+1},
    setAnimationLoop(fn){out.draw=fn},dispose(){out.closed=true},
  }
  out.tour=createCampus(T,east,renderer,{width:375,height:445,loadModel,
    onView(camera,view,position){out.mapPosition=position},
    update(m,running,status){Object.assign(out,{m,running,status})}})
  return out
}
test('the camera avoids solid scenery, including entrance walls and tree trunks',()=>{
  const state=start()
  const matrix=new T.Matrix4(), local=new T.Vector3()
  const eyes=Array.from({length:911},(_,i)=>{
    const {height,position:[x,z]}=route.view(i/2,1)
    return new T.Vector3(x,height,z)
  })
  for(const mesh of state.scene.children){
    if(!mesh.isInstancedMesh||!mesh.frustumCulled)continue
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,matrix)
      const x=matrix.elements[12],z=matrix.elements[14]
      if(matrix.elements[13]<.4)continue
      matrix.invert()
      for(const [i,p] of eyes.entries()){
        if(Math.abs(p.x-x)>15||Math.abs(p.z-z)>15)continue
        local.copy(p).applyMatrix4(matrix)
        const limit=.51
        if(Math.abs(local.x)<limit && Math.abs(local.y)<limit && Math.abs(local.z)<limit){
          assert.fail('camera inside '+mesh.geometry.type+' at '+i/2+' m around '+[x,z])
        }
      }
    }
  }
  state.tour.dispose()
})

test('idle, pause, navigation, replay and platform cleanup',async()=>{
  const s=start()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(s.status,'ok')
  for(let i=1;i<=4;i++)s.draw(i)
  const frames=s.frames
  s.draw(20)
  assert.equal(s.frames,frames)
  s.tour.toggle()
  for(let i=0;i<480;i++)s.draw(1000+i*100)
  assert.equal(s.m,455)
  assert.equal(s.running,false)
  s.tour.toggle()
  assert.equal(s.m,0)
  s.draw(50000);s.draw(50100)
  assert.equal(s.m,1)
  s.tour.show(false)
  assert.equal(s.running,false)
  assert.equal(s.draw,null)
  s.tour.show(true)
  s.tour.skip(238)
  s.draw(55000)
  assert.equal(s.m,238)
  const before=s.camera.rotation.y
  s.tour.drag(58,0);s.draw(55100)
  assert.notEqual(s.camera.rotation.y,before)
  s.tour.center();s.draw(55200)
  assert.equal(s.camera.rotation.y,before)
  s.tour.move(-1);s.draw(60000);s.draw(60100)
  assert.ok(s.m<238)
  s.tour.dispose()
  assert.equal(s.closed,true)
  assert.equal(s.draw,null)
})

test('failed asset can be retried without resetting route progress',async()=>{
  let n=0
  const state=start(async()=>{if(!n++)throw Error('offline');return new T.Group()})
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(state.status,'error')
  state.tour.skip(90)
  state.tour.retry()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(state.status,'ok')
  assert.equal(state.m,90)
  state.tour.dispose()
})

const {avenue,axis,localPoint,touchController,hallOrigin,hallYaw}=vm.runInContext(
  '({avenue,axis,localPoint,touchController,hallOrigin,hallYaw})',env)

function sample(s,seconds){
  const count=Math.round(seconds*20)
  for(let i=0;i<=count;i++)s.draw(s.clock=(s.clock||100)+50)
  const {x,z}=s.camera.position
  return [x,z]
}

test('orbit, walk and switch cameras without moving the map independently of the student',()=>{
  const s=start(),w=s.tour
  w.visit('panorama')
  w.follow(true)
  sample(s,.2)
  const actor=s.scene.getObjectByName('Student')
  const [x,z]=avenue(388.35,7)
  assert.ok(actor.visible)
  assert.ok(Math.hypot(actor.position.x-x,actor.position.z-z)<.001)
  const eye=s.camera.position.clone()
  w.drag(160,0)
  sample(s,.25)
  assert.ok(eye.distanceTo(s.camera.position)>2)
  assert.ok(Math.hypot(s.mapPosition[0]-x,s.mapPosition[1]-z)<.001)
  w.center()
  sample(s,.5)
  assert.ok(eye.distanceTo(s.camera.position)<.001)
  w.visit('bridge')
  w.move(1)
  sample(s,6)
  w.move(0)
  sample(s,.4)
  const {x:a,y,z:b}=actor.position
  assert.ok(y>1,'walking uphill onto the bridge')
  assert.ok(Math.hypot(s.mapPosition[0]-a,s.mapPosition[1]-b)<.001)
  const frames=s.frames
  sample(s,.4)
  assert.equal(s.frames,frames,'no redraws after the final step')
  w.reverse()
  sample(s,.25)
  w.center()
  sample(s,.5)
  assert.ok(Math.abs(s.camera.rotation.y-actor.rotation.y)<.001)
  w.follow(false)
  const [u,v]=sample(s,.2)
  assert.equal(actor.visible,false)
  assert.ok(Math.hypot(u-a,v-b)<.001)
  w.follow(true)
  sample(s,.2)
  assert.equal(s.scene.getObjectByName('Student'),actor)
  assert.ok(actor.visible)
  w.dispose()
})

test('camera clears low rails, stops before walls and feet use the stair surface',()=>{
  const ground=env.campusGround()
  ground.box(avenue(80),axis,4,.2,1.1)
  const from=avenue(78),to=avenue(84)
  assert.equal(ground.cameraReach(from,to,1.65,2.4),1)
  assert.ok(ground.cameraReach(from,to,.7,.8)<.3)
  ground.box(avenue(82),axis,4,.2)
  const reach=ground.cameraReach(from,to,1.65,2.4)
  assert.ok(reach>.53&&reach<.6)
  const stair=avenue(389.05,-3.771)
  assert.ok(ground.height(stair,true)>ground.height(stair))
  assert.equal(ground.height(stair,true),ground.height(avenue(389.3,-3.771),true))
})

test('walking uses the camera heading, normalizes diagonals and keeps position after release',()=>{
  const s=start()
  const w=s.tour
  w.skip(90)
  const startPos=sample(s,.2)
  const yaw=s.camera.rotation.y
  w.move(0,1)
  const side=sample(s,1)
  const [right,front]=localPoint(side,startPos,yaw)
  assert.ok(right>4.55 && right<4.87)
  assert.ok(Math.abs(front)<.01)
  w.move(0)
  const idle=sample(s,1)
  assert.ok(Math.hypot(side[0]-idle[0],side[1]-idle[1])<.0001)
  w.skip(90)
  w.move(1,1)
  const diagonal=sample(s,1)
  assert.ok(Math.abs(Math.hypot(diagonal[0]-startPos[0],diagonal[1]-startPos[1])-right)<.01)
  w.skip(90)
  w.drag(Math.PI/2/.008,0)
  w.move(1,0)
  const turned=sample(s,1)
  assert.ok(Math.hypot(side[0]-turned[0],side[1]-turned[1])<.01)
  w.move(0)
  w.reverse()
  w.move(1,0)
  const back=sample(s,1)
  assert.ok(Math.hypot(startPos[0]-back[0],startPos[1]-back[1])<.3)
  w.dispose()
})

test('walk around the monument, stop at the flower bed and climb the hall steps',()=>{
  const s=start()
  const w=s.tour
  w.move(1,0,true)
  const front=sample(s,4)
  const [,f]=localPoint(front,avenue(0),axis)
  assert.ok(f>12 && f<13,'stop at the bed '+f)
  w.move(0,1)
  const offTrack=sample(s,4)
  assert.ok(localPoint(offTrack,avenue(0),axis)[0]>15)
  w.move(1,0)
  const through=sample(s,4)
  assert.ok(localPoint(through,avenue(0),axis)[1]>26)
  w.toggle()
  assert.equal(s.running,false)
  const returned=sample(s,.25)
  const target=route.view(route.nearest(through),1).position
  assert.ok(Math.hypot(returned[0]-target[0],returned[1]-target[1])<.01)
  w.skip(455)
  w.move(1,0,true)
  const stop=sample(s,6)
  const [,depth]=localPoint(stop,hallOrigin,hallYaw)
  assert.ok(depth< -1 && depth> -2,'stop at the front doors '+depth)
  assert.ok(s.camera.position.y>2.2)
  w.dispose()
})

test('solid edges slide, narrow barriers stop fast travel, no drift on the whole route',()=>{
  const ground=env.campusGround()
  ground.box(avenue(32,0),axis,20,.1)
  const p=ground.step(avenue(21),axis,6,40)
  const [x,z]=localPoint(p,avenue(0),axis)
  assert.ok(x>5.99 && z<32)
  const campus=env.scenery(T,new T.Scene(),east,route,false)
  for(let m=0;m<route.total;m+=.5){
    const pos=route.view(m,1).position
    const result=campus.step(pos,0,0,0)
    assert.ok(Math.hypot(pos[0]-result[0],pos[1]-result[1])<.0001,'spawn at '+m)
  }
  const lake=campus.step(avenue(203,-16),axis,-20,0)
  assert.ok(localPoint(lake,avenue(0),axis)[0]>=-19)
})

test('each finger retains its role, including release order and cancellation',()=>{
  const s=start(),w=s.tour
  const pad=touchController(w,()=>{})
  const tap=(identifier,x,y)=>({changedTouches:[{identifier,clientX:x,clientY:y}]})
  w.skip(90)
  pad.press(tap(1,80,180),{x:80,y:180,range:30})
  pad.steer(tap(1,80,145))
  const first=sample(s,.5),yaw=s.camera.rotation.y
  pad.startLook(tap(42,300,160))
  pad.pan(tap(42,365,120))
  pad.lift(tap(42,365,120))
  pad.endLook(tap(42,365,120))
  const end=sample(s,.5)
  assert.ok(Math.abs(yaw-s.camera.rotation.y)>.4)
  assert.ok(Math.hypot(first[0]-end[0],first[1]-end[1])>2)
  pad.lift(tap(1,80,145))
  const idle=sample(s,.8)
  assert.ok(Math.hypot(idle[0]-end[0],idle[1]-end[1])<1e-6)
  pad.press(tap(3,10,20))
  pad.steer(tap(3,10,75))
  pad.cancel()
  const stopped=sample(s,.8)
  assert.ok(Math.hypot(idle[0]-stopped[0],idle[1]-stopped[1])<1e-6)
  w.dispose()
})

test('all garden views enter the same collision map and return to the nearest route point',()=>{
  const state=start()
  const views=vm.runInContext('walks',env)
  const scene=new T.Scene()
  const ground=env.scenery(T,scene,east,route,true,{leaves:new T.Texture(),stone:new T.Texture()})
  assert.ok(scene.getObjectByName('Garden lake').receiveShadow)
  assert.equal(state.tour.visit('missing'),false)
  for(const v of views){
    assert.ok(state.tour.visit(v.id))
    const spawn=sample(state,.2)
    const expected=avenue(v.at[1],v.at[0])
    assert.ok(Math.hypot(spawn[0]-expected[0],spawn[1]-expected[1])<.001,v.id)
    const forward=ground.step(spawn,state.camera.rotation.y,0,1.6)
    const travel=Math.hypot(forward[0]-spawn[0],forward[1]-spawn[1])
    if(v.id==='panorama'){
      assert.ok(travel>.1&&travel<.25,'stop at the railing')
      const back=ground.step(spawn,state.camera.rotation.y,0,-1.6)
      assert.ok(Math.hypot(back[0]-spawn[0],back[1]-spawn[1])>1.58)
    }else assert.ok(travel>1.58,v.id)
    state.tour.move(1)
    const walked=sample(state,.5)
    const detailed=ground.step(spawn,state.camera.rotation.y,0,.5*4.6)
    assert.ok(Math.hypot(walked[0]-detailed[0],walked[1]-detailed[1])<.01,v.id)
    state.tour.toggle()
    const pos=sample(state,.1)
    const nearest=route.view(route.nearest(walked),1).position
    assert.ok(Math.hypot(pos[0]-nearest[0],pos[1]-nearest[1])<.01,v.id)
  }
  state.tour.dispose()
  ground.lake.dispose()
})

test('offline daylight includes the sky, cutout foliage and stone as WebP',()=>{
  const images=vm.runInContext(read('models/lakeside.js')+'\nlakeImages',env)
  for(const key of ['sky','leaves','stone']){
    assert.match(images[key],/^data:image\/webp;base64,/)
    const bytes=Buffer.from(images[key].split(',')[1],'base64')
    assert.equal(bytes.toString('ascii',0,4),'RIFF')
    assert.equal(bytes.toString('ascii',8,12),'WEBP')
    assert.equal(bytes.readUInt32LE(4)+8,bytes.length)
  }
})

test('lake reflections clip submerged geometry, reuse small turns and resize for portrait',()=>{
  const scene=new T.Scene(),lake=env.gardenWater(T,scene,true)
  const water=scene.getObjectByName('Garden lake'),level=water.position.y
  const camera=new T.PerspectiveCamera(56,16/9,.14,1080)
  const [x,z]=avenue(388.35,7),[a,b]=avenue(404,7)
  camera.position.set(x,1.796,z)
  camera.rotation.set(.045,axis,0,'YXZ')
  let count=0,target=null
  const renderer={
    getRenderTarget:()=>target,
    setRenderTarget(t){target=t},
    render(world,mirror){
      count++
      assert.equal(world,scene)
      assert.ok(!water.visible)
      assert.equal(target.width>target.height,camera.aspect>1)
      const depth=y=>new T.Vector3(a,y,b).project(mirror).z
      assert.ok(depth(level-.1)<-1&&depth(level+.1)>-1)
    },
  }
  lake.frame(renderer,camera)
  camera.rotation.y+=.015
  lake.frame(renderer,camera)
  assert.equal(count,1)
  camera.aspect=9/16
  camera.updateProjectionMatrix()
  lake.frame(renderer,camera)
  assert.equal(count,2)
  assert.ok(water.visible&&target===null)
  lake.dispose()
})

test('both bridge decks connect the lakeside to the plaza and block access to water',()=>{
  const scene=new T.Scene(),ground=env.scenery(T,scene,east,route,false)
  scene.updateMatrixWorld(true)
  function surface(f,r){
    const [x,z]=avenue(f,r)
    const ray=new T.Raycaster(new T.Vector3(x,5,z),new T.Vector3(0,-1,0))
    return ray.intersectObjects(scene.children)[0].point.y
  }
  const local=p=>localPoint(p,avenue(0),axis)
  const turn=ground.step(avenue(319,-17.55),axis,0,26)
  assert.ok(local(turn)[1]>344.9)
  const centers=vm.runInContext('bridgeCenters',env)
  assert.deepEqual([...centers].map(x=>+x.toFixed(3)),[-3.771,17.771])
  for(const x of centers){
    const approach=ground.step(turn,axis,17.55+x,0)
    const middle=ground.step(approach,axis,0,59)
    assert.ok(Math.abs(ground.height(middle)-2.196)<.001)
    assert.ok(Math.abs(surface(404,x)-ground.height(middle))<.01)
    assert.ok(surface(389.22,x)>surface(389.22,x+2.34)+.05,'first tread above ramp')
    for(const s of [-1,1]){
      assert.ok(Math.abs(surface(404,x+4.9*s)-3.16)<.02,'outer arch crown')
      const rail=ground.step(middle,axis,s*30,0)
      const dx=(local(rail)[0]-x)*s
      assert.ok(dx>2.45&&dx<2.47,'bridge rail at '+dx)
      const ramp=ground.step(avenue(388,x+s*2.34),axis,0,32)
      assert.ok(local(ramp)[1]>419.9)
    }
    const plaza=ground.step(middle,axis,0,36)
    assert.ok(local(plaza)[1]>439.9&&ground.height(plaza)<.2)
    for(let i=388;i<420;i+=.2){
      assert.ok(Math.abs(ground.height(avenue(i,x))-ground.height(avenue(i+.2,x)))<.055)
    }
  }
  assert.ok(local(ground.step(avenue(383,7),axis,0,20))[1]<389)
  const dialStop=local(ground.step(avenue(422,7),axis,0,16))[1]
  assert.ok(dialStop>431&&dialStop<432,'dial steps at '+dialStop)
})

test('library facade data contains finite, renderable blocks from the Blender export',()=>{
  const {palette,blocks}=vm.runInContext('libraryModel',env)
  assert.ok(blocks.length>500)
  for(const block of blocks){
    assert.ok([7,9].includes(block.length))
    assert.ok(block.every(Number.isInteger))
    assert.ok(block.slice(3,6).every(n=>n>0))
    assert.ok(Number.isInteger(palette[block[6]]))
  }
})

test('offline detailed library preserves the four building groups, metre scale and attribution',async()=>{
  const packed=vm.runInContext(read('models/library-detail.js')+'\nlibraryDetailGzip',env)
  const bytes=gunzipSync(Buffer.from(packed,'base64'))
  const input=vm.runInContext('new Uint8Array('+bytes.length+')',env)
  input.set(bytes)
  const asset=await new env.CampusLoaders.GLTFLoader().parseAsync(input.buffer,'')
  assert.match(asset.asset.copyright,/循弧入湖.*LILTJAYGOIN.*CC BY 4.0.*改编/)
  for(const key of ['L01','L02','L03','L04']){
    assert.ok(asset.scene.children.some(o=>o.isMesh&&o.name.startsWith(key)),key)
  }
  const bounds=new T.Box3().setFromObject(asset.scene)
  assert.ok(bounds.max.y>45&&bounds.max.y<55)
  assert.ok(bounds.max.z<2.64,'keep the nearest facade beyond the walking boundary')
})
