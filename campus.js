const T = THREE
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(68, 1, 0.1, 180)
const renderer = new T.WebGLRenderer({antialias: true})
document.body.append(renderer.domElement)
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
}
window.onresize = resize
resize()
scene.background = new T.Color(0x92cff4)
scene.fog = new T.FogExp2(0xffefd6, 0.016)
scene.add(new T.HemisphereLight(0xfffaff, 0xc6d6ed, 1.8))
const sun = new T.DirectionalLight(0xffebbc, 2.3)
sun.position.set(-27, 32, -14)
sun.castShadow = true
Object.assign(sun.shadow.camera, {left:-40,right:40,bottom:-40,top:40,far:110})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias = 0.035
scene.add(sun)

const cube = new T.BoxGeometry()
const crown = new T.DodecahedronGeometry(0.5)
const materials = new Map()
function shape(x,y,z,w,h,d,color,geometry=cube) {
  if (!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color}))
  const mesh = new T.Mesh(geometry, materials.get(color))
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,d)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
shape(0,-0.12,0,180,0.2,180,0x8fb771)
shape(0,0,0,8,0.04,80,0xe4d5bd)
for(let z=-38;z<40;z+=2) shape(0,0.021,z,8,0.002,0.025,0xbcb19d)
for(const side of [-1,1]) {
  shape(side*4,0.06,0,0.2,0.14,80,0xfaf3dc)
  for(let z=-30;z<=30;z+=6) {
    const x=side*5.4
    shape(x,2,z,0.46,4,0.46,0x77563b)
    shape(x,5,z,6,5.5,6,0x548743,crown)
    shape(x-side*1.6,5.4,z+1,4,4,4,0x91b849,crown)
  }
  for(const z of [-18,9]) {
    shape(side*17,6,z,12,12,23,0xe7b891)
    for(let level=0;level<4;level++) {
      shape(side*17,level*3+3,z,13,0.3,24,0xfff5dc)
      for(let j=-10;j<=10;j+=2)
        shape(side*11,level*3+1.65,z+j,0.12,1.7,1.45,0x44677b)
    }
  }
}
shape(0,6,-36,30,12,8,0xf7ead0)
shape(0,5,-32,12,10,0.2,0x44677b)
for(let x=-12;x<=12;x+=3) shape(x,5,-30,0.6,10,0.6,0xfffbea)
shape(0,10,-31,31,0.6,5,0xfaf3dc)
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true

const keys=new Set()
let yaw, pitch, drag
function reset() {
  camera.position.set(0,1.65,19)
  yaw=0
  pitch=0.09
  keys.clear()
}
reset()
document.querySelector('#reset').onclick=reset
window.onkeydown=e=>keys.add(e.code)
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{keys.clear();drag=null}
const go=document.querySelector('#go')
go.onpointerdown=e=>{go.setPointerCapture(e.pointerId);keys.add('forward')}
go.onlostpointercapture=()=>keys.delete('forward')
const view=renderer.domElement
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);drag=e}
view.onlostpointercapture=()=>{drag=null}
const clamp=T.MathUtils.clamp
view.onpointermove=e=>{
  if(drag?.pointerId!==e.pointerId) return
  yaw-=(e.clientX-drag.clientX)*0.005
  pitch=clamp(pitch-(e.clientY-drag.clientY)*0.005,-1,1)
  drag=e
}
const clock=new T.Clock()
renderer.setAnimationLoop(()=>{
  const forward=Number(keys.has('KeyW')||keys.has('forward'))-keys.has('KeyS')
  const right=keys.has('KeyD')-keys.has('KeyA')
  const step=4*Math.min(clock.getDelta(),0.08)/Math.max(1,Math.hypot(forward,right))
  const p=camera.position
  p.x=clamp(p.x+step*(right*Math.cos(yaw)-forward*Math.sin(yaw)),-3.85,3.85)
  p.z=clamp(p.z-step*(forward*Math.cos(yaw)+right*Math.sin(yaw)),-28,32)
  camera.rotation.set(pitch,yaw,0,'YXZ')
  renderer.render(scene,camera)
})
