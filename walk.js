const T=THREE, $=s=>document.querySelector(s)
const scene=new T.Scene(), camera=new T.PerspectiveCamera(72,1,.12,750)
const renderer=new T.WebGLRenderer({antialias:true})
const canvas=renderer.domElement
document.body.append(canvas)
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
function resize(){
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
window.onresize=resize
resize()
scene.background=new T.Color(0x99d5ed)
scene.fog=new T.FogExp2(0xe9f2ee,.005)
scene.add(new T.HemisphereLight(0xffffff,0xe7efea,1.75))
const sun=new T.DirectionalLight(0xffe3bd,2.1)
sun.position.set(3,5,2)
scene.add(sun)
const box=new T.BoxGeometry(), sphere=new T.IcosahedronGeometry(.5,1)
const materials=new Map()
function mesh(geometry,color,x,y,z,w=1,h=1,d=1){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}))
  const item=new T.Mesh(geometry,materials.get(color))
  item.position.set(x,y,z)
  item.scale.set(w,h,d)
  scene.add(item)
  return item
}
mesh(box,0x95ba85,550,-.2,-250,1500,.4,1500)
for(const {points,id} of east.buildings){
  const outline=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
  const height=id===938330346?10:id===938330355?30:19
  const solid=new T.ExtrudeGeometry(outline,{depth:height,bevelEnabled:false})
  solid.rotateX(-Math.PI/2)
  mesh(solid,0xfff9e9,0,0,0)
  if(id===938330347){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1], [a,b]=points[i]
      const width=Math.hypot(a-x,b-z)
      const count=Math.floor(width/3.4)
      for(let j=0;j<count;j++){
        const f=(j+.5)/count
        for(let floor=0;floor<5;floor++){
          const door=floor===0 && i===5 && Math.abs(f-.5)<.14
          const panel=mesh(box,door?0x25403e:0x577783,x+(a-x)*f,door?1.65:2.2+floor*3.6,z+(b-z)*f,door?3.42:2.35,door?3.3:2,.22)
          panel.rotation.y=Math.atan2(z-b,a-x)
        }
      }
    }
  }
  const cap=new T.ExtrudeGeometry(outline,{depth:.55,bevelEnabled:false})
  cap.rotateX(-Math.PI/2)
  mesh(cap,0x9baead,0,height,0)
}
function pave(points,width,color,y){
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1], [a,b]=points[i]
    const length=Math.hypot(a-x,b-z)
    mesh(box,color,(x+a)/2,y,(z+b)/2,width,.04,length+.55).rotation.y=Math.atan2(a-x,b-z)
  }
}
east.roads.forEach(r=>pave(r.points,11,0xc7c9be,.01))
pave(east.route,9,0xe1d7bd,.055)
pave(east.route.slice(0,-1),.24,0x279b83,.094)
pave(east.route.slice(-2),.24,0xf39e3c,.094)
const route=new T.CurvePath()
for(let i=1;i<east.route.length;i++){
  const point=([x,z])=>new T.Vector3(x,0,z)
  route.add(new T.LineCurve3(point(east.route[i-1]),point(east.route[i])))
}
const total=route.getLength()
const at=m=>route.getPoint(T.MathUtils.clamp(m/total,0,1))
function frameAt(m){
  const front=at(m+8).sub(at(m-8)).normalize()
  return {side:new T.Vector3(-front.z,0,front.x),front}
}
for(let m=12;m<total-48;m+=12){
  if([151,394].some(k=>Math.abs(k-m)<15))continue
  for(let sign of [-1,1]){
    const p=at(m).addScaledVector(frameAt(m).side,sign*7.4)
    mesh(box,0x775f47,p.x,2,p.z,.38,4,.38)
    mesh(sphere,sign===1?0x579763:0x71aa57,p.x,5,p.z,6,6+Math.sin(m),6)
    mesh(sphere,0x70966b,p.x,.028,p.z,6,.036,5)
  }
}
function signpost(m,label){
  const {side}=frameAt(m)
  const p=at(m).addScaledVector(side,3.4)
  const c=document.createElement('canvas')
  c.width=512;c.height=144
  const ctx=c.getContext('2d')
  ctx.fillStyle='#13514b';ctx.fillRect(0,0,512,144)
  ctx.textAlign='center';ctx.font='bold 62px sans-serif';ctx.fillStyle='white'
  ctx.fillText(label,256,94)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  const board=new T.Mesh(new T.PlaneGeometry(4,1.125),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  board.position.set(p.x,2.3,p.z)
  board.lookAt(at(m-10).setY(2.3))
  scene.add(board)
  mesh(box,0x375855,p.x,1,p.z,.14,2,.14)
}
signpost(10,'福大东门')
signpost(145,'北环路 ↗')
signpost(390,'教学区 ↗')
signpost(total-1,'东区教学楼')
let distance=0,playing=false,yaw=0,pitch=0,drag
const keys=new Set()
const play=$('#play')
function toggle(on){
  playing=on
  play.textContent=distance>=total?'再走一次':on?'暂停':'自动行走'
}
function reset(){distance=yaw=pitch=0;toggle(false)}
play.onclick=()=>{if(distance>=total)reset();toggle(!playing)}
$('#home').onclick=reset
window.onkeydown=e=>{
  if(['ArrowUp','ArrowDown','KeyW','KeyS'].includes(e.code)){toggle(false);keys.add(e.code)}
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{keys.clear();toggle(false)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{
  if(drag?.pointerId!==e.pointerId)return
  yaw-=(e.clientX-drag.clientX)*.005
  pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.clientY)*.004,-.9,.9)
  drag=e
}
$('progress').max=total
const clock=new T.Clock()
renderer.setAnimationLoop(()=>{
  const rate=playing?10:keys.has('ArrowUp')||keys.has('KeyW')?6:keys.has('ArrowDown')||keys.has('KeyS')?-6:0
  distance=T.MathUtils.clamp(distance+rate*Math.min(.1,clock.getDelta()),0,total)
  if(distance>=total||play.textContent==='再走一次')toggle(false)
  const heading=frameAt(distance).front
  const arrival=T.MathUtils.smoothstep(distance,total-16,total)
  camera.position.copy(at(distance)).setY(1.75+arrival*3)
  camera.position.x+=arrival*3
  camera.position.z+=arrival*7
  camera.rotation.set(.045+pitch+.18*arrival,Math.atan2(-heading.x,-heading.z)+yaw,0,'YXZ')
  $('progress').value=distance
  $('output').value=Math.round(distance)+' / '+Math.round(total)+' 米'
  $('span').textContent=distance>=total?'到达教学楼前':distance<151?'东门出发':distance<394?'沿北环路前行':'进入教学区'
  renderer.render(scene,camera)
})


