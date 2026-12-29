const $=q=>document.querySelector(q)
const query=new URLSearchParams(location.search)
const notice=$('#notice')
const slider=$('#position')
const total=Math.round(campusRoute(east.route).total)
const stops=sights.map(({meter,name})=>{
  const el=document.createElement('button')
  el.textContent=name
  el.onclick=()=>tour.skip(meter)
  $('#stops').append(el)
  return el
})
let tour,meters=0,evening=false,place='',counter=''
const label=m=>m>=total?'东区教学楼':m>=394?'教学区入口':m>=151?'北环路':m>=33?'林荫道':'东门广场'

function showMessage(text,action,fn) {
  notice.textContent=text+' '
  const button=document.createElement('button')
  button.textContent=action
  button.onclick=fn
  notice.append(button)
  notice.hidden=false
}
function update(m,running,status,warm,free,walked,direction,area){
  meters=m
  evening=warm
  $('#time span').textContent=warm?'黄昏':'晴天'
  $('#time').setAttribute('aria-pressed',String(warm))
  place=area||label(m)
  counter=free?'已走 '+walked+' 米':m+' / '+total+' 米'
  $('#location').textContent=place
  $('#heading').textContent='朝'+direction
  $('output').value=counter
  document.body.dataset.mode=free?'free':running?'auto':'ready'
  slider.value=m
  slider.style.setProperty('--at',m/total*100+'%')
  const active=m>=total?3:m>=151?2:m>=33?1:0
  stops.forEach((el,i)=>el.classList.toggle('active',!free&&i===active))
  $('#play').classList.toggle('running',running)
  $('#play span').textContent=free?'回到路线':running?'暂停':m>=total?'再走一次':m?'继续走':'自动行走'
  $('#prev').disabled=!m
  $('#next').disabled=m>=total
  $('#map').href='map.html?m='+m+(warm?'&sunset=1':'')
  if(status==='error')showMessage('东门模型加载失败。','重试',()=>tour.retry())
  else notice.hidden=status==='ok'
  document.body.dataset.model=status
}

async function loadModel(){
  const bytes=Uint8Array.from(atob(eastGateGLB),c=>c.charCodeAt(0))
  const asset=await new CampusLoaders.GLTFLoader().parseAsync(bytes.buffer,'')
  return asset.scene
}

function postcard(canvas){
  tour.frame()
  const card=document.createElement('canvas')
  const ctx=card.getContext('2d')
  card.width=1536
  const w=1440,h=Math.round(w*canvas.height/canvas.width)
  card.height=h+253
  ctx.fillStyle='#fffaed'
  ctx.fillRect(0,0,card.width,card.height)
  ctx.drawImage(canvas,48,48,w,h)
  ctx.fillStyle='#11493f'
  ctx.font='bold 54px sans-serif'
  ctx.fillText('福州大学 · '+place,48,h+139)
  ctx.font='bold 28px sans-serif'
  ctx.fillText('OPEN CAMPUS   /   QISHAN     01',48,h+202)
  ctx.textAlign='right'
  ctx.font='bold 33px sans-serif'
  ctx.fillText((evening?'黄昏':'晴天')+'  ·  '+counter,1488,h+136)
  ctx.font='24px sans-serif'
  ctx.fillText('非官方漫游   /   © OpenStreetMap contributors   ·   openstreetmap.org/copyright',1488,h+201)
  const a=document.createElement('a')
  a.download='OpenCampus-FZU-'+meters+'m.png'
  a.href=card.toDataURL()
  a.click()
}

function boot(){
  const renderer=new THREE.WebGLRenderer({antialias:true})
  const canvas=renderer.domElement
  $('#stage').append(canvas)
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight,false)
  tour=createCampus(THREE,east,renderer,{
    width:innerWidth,height:innerHeight,loadModel,update,
    quality:!query.has('lite') && renderer.capabilities.isWebGL2,
  })
  slider.max=total
  if(matchMedia('(pointer:fine) and (min-width:686px)').matches)$('#help').textContent='WASD 移动 · 拖动或 Q / E 转向 · Shift 快走'
  slider.oninput=()=>tour.skip(+slider.value)
  if(!tour.visit(query.get('view')))tour.skip(Number(query.get('m')))
  if(query.has('sunset'))tour.light(true)
  if(query.has('photo'))$('#interface').hidden=true
  const explore=$('#explore'), places=$('#places')
  function expand(open){
    places.hidden=!open
    explore.setAttribute('aria-expanded',String(open))
  }
  for(const view of walks){
    const button=document.createElement('button')
    button.textContent=view.name
    button.dataset.view=view.id
    button.onclick=()=>{
      resetInput()
      tour.visit(view.id)
      expand(false)
      explore.focus({preventScroll:true})
    }
    places.append(button)
  }
  explore.onclick=()=>expand(places.hidden)
  document.addEventListener('pointerdown',e=>{
    if(!places.contains(e.target)&&!explore.contains(e.target))expand(false)
  })
  $('#play').onclick=()=>tour.toggle()
  $('#center').onclick=()=>tour.center()
  $('#reverse').onclick=()=>tour.reverse()
  $('#prev').onclick=()=>tour.skip([...sights].reverse().find(s=>s.meter<meters)?.meter??0)
  $('#next').onclick=()=>tour.skip(sights.find(s=>s.meter>meters)?.meter??total)
  $('#time').onclick=()=>tour.light(!evening)
  $('#photo').onclick=()=>postcard(canvas)
  window.onresize=()=>tour.resize(innerWidth,innerHeight)
  const keys=new Set()
  const keyNames=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight']
  const down=(...codes)=>Number(codes.some(c=>keys.has(c)))
  function controls(){
    tour.move(down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),
      down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),!!down('ShiftLeft','ShiftRight'))
    tour.rotate(down('KeyE')-down('KeyQ'))
  }
  window.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(e.target===slider&&e.code.startsWith('Arrow'))return
    if(keyNames.includes(e.code)){
      e.preventDefault()
      if(!keys.has(e.code)){keys.add(e.code);controls()}
    }
    if(e.repeat)return
    if(e.code==='Space'&&e.target===document.body){e.preventDefault();tour.toggle()}
    if(e.code==='Escape'){
      if(places.hidden)tour.center()
      else {expand(false);explore.focus()}
    }
  }
  window.onkeyup=e=>{if(keys.delete(e.code))controls()}
  const stick=$('#stick'),thumb=$('#thumb')
  const pointer=touchController(tour,(x,y)=>{
    thumb.style.transform='translate('+x*stick.clientWidth*.29+'px,'+y*stick.clientWidth*.29+'px)'
  })
  function resetInput(){keys.clear();pointer.cancel();tour.pause()}
  window.onblur=resetInput
  document.onvisibilitychange=()=>{if(document.hidden)resetInput();tour.show(!document.hidden)}
  window.onpagehide=e=>{if(!e.persisted)tour.dispose()}
  for(const target of [stick,canvas]){
    const move=target===stick
    const point=e=>({changedTouches:[e]})
    target.onpointerdown=e=>{
      if(e.button!==0)return
      if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
      target.setPointerCapture(e.pointerId)
      if(move){
        const box=stick.getBoundingClientRect()
        pointer.press(point(e),{x:box.left+box.width/2,y:box.top+box.height/2,range:box.width*.31})
      }else pointer.startLook(point(e))
    }
    target.onpointermove=e=>move?pointer.steer(point(e)):pointer.pan(point(e))
    target.onlostpointercapture=target.onpointerup=target.onpointercancel=e=>{
      if(move)pointer.lift(point(e))
      else pointer.endLook(point(e))
    }
    target.oncontextmenu=e=>e.preventDefault()
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    tour.show(false)
    showMessage('图形上下文已丢失。','重新打开',()=>location.reload())
  })
}
try{boot()}catch(error){
  console.error(error)
  showMessage('无法启动三维场景，请检查 WebGL 支持。','查看路线图',()=>location.assign('map.html'))
}
