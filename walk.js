const $=q=>document.querySelector(q)
const query=new URLSearchParams(location.search)
const notice=$('#notice')
const slider=$('#position')
const perspective=$('#perspective')
const total=Math.round(campusRoute(east.route).total)
const stops=sights.map(({meter,name})=>{
  const el=document.createElement('button')
  el.textContent=name
  el.onclick=()=>tour.skip(meter)
  $('#stops').append(el)
  return el
})
let tour,meters=0,place='',counter=''
const label=m=>m>=total?'东区教学楼':m>=394?'教学区入口':m>=151?'北环路':m>=33?'林荫道':'东门广场'

function showMessage(text,action,fn) {
  notice.textContent=text+' '
  const button=document.createElement('button')
  button.textContent=action
  button.onclick=fn
  notice.append(button)
  notice.hidden=false
}
function routeLink(){
  const first=perspective.getAttribute('aria-pressed')==='false'
  $('#map').href='map.html?m='+meters+(first?'&camera=first':'')
}
function update(m,running,status,free,walked,direction,area){
  meters=m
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
  routeLink()
  if(status==='error')showMessage('东门模型加载失败。','重试',()=>tour.retry())
  else notice.hidden=status==='ok'
  document.body.dataset.model=status
}

async function loadModel(){
  const bytes=Uint8Array.from(atob(eastGateGLB),c=>c.charCodeAt(0))
  const asset=await new CampusLoaders.GLTFLoader().parseAsync(bytes.buffer,'')
  return asset.scene
}

// A classic script works from file:// as well as GitHub Pages.
function localScript(src){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.onload=resolve
    script.onerror=reject
    script.src=src
    document.head.append(script)
  })
}

async function loadDaylight(){
  try{
    await localScript('models/lakeside.js')
    const loader=new THREE.TextureLoader()
    const maps={}
    await Promise.all(Object.entries(lakeImages).map(async ([key,url])=>{
      const texture=await loader.loadAsync(url)
      texture.wrapS=THREE.RepeatWrapping
      if(key==='stone')texture.wrapT=THREE.RepeatWrapping
      if(key==='leaves')texture.colorSpace=THREE.SRGBColorSpace
      maps[key]=texture
    }))
    return maps
  }catch(error){
    console.warn('天空和材质未加载，使用基础光照。',error)
  }
}

async function loadLibrary(){
  try{
    await localScript('models/library-detail.js')
    const raw=atob(libraryDetailGzip)
    const packed=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)packed[i]=raw.charCodeAt(i)
    const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))
    const bytes=await new Response(stream).arrayBuffer()
    const asset=await new CampusLoaders.GLTFLoader().parseAsync(bytes,'')
    document.body.dataset.library='detail'
    return asset.scene
  }catch(error){
    console.warn('图书馆精细模型不可用，保留简化模型。',error)
    document.body.dataset.library='fallback'
  }
}

function postcard(canvas){
  tour.frame()
  const card=document.createElement('canvas')
  const ctx=card.getContext('2d')
  card.width=1536
  const w=1440,h=Math.round(w*canvas.height/canvas.width)
  card.height=h+253
  ctx.fillStyle='#fcfbf8'
  ctx.fillRect(0,0,card.width,card.height)
  ctx.drawImage(canvas,48,48,w,h)
  ctx.fillStyle='#a03529'
  ctx.fillRect(48,h+90,7,55)
  ctx.fillStyle='#25272b'
  ctx.font='600 52px '+getComputedStyle($('#location')).fontFamily
  ctx.fillText('福州大学 · '+place,79,h+136)
  ctx.font='25px sans-serif'
  ctx.fillText('旗山校区   /   OpenCampus-FZU',48,h+201)
  ctx.textAlign='right'
  ctx.font='32px sans-serif'
  ctx.fillText(counter,1488,h+136)
  ctx.fillStyle='#555960'
  ctx.font='24px sans-serif'
  ctx.fillText('非官方漫游   /   © OpenStreetMap contributors   ·   openstreetmap.org/copyright',1488,h+201)
  if(document.body.dataset.library==='detail'){
    ctx.font='17px sans-serif'
    ctx.fillText('图书馆改编自《循弧入湖》 · LILTJAYGOIN（AI 参与制作） · github.com/LILTJAYGOIN/fzu-qishan-campus · CC BY 4.0 · creativecommons.org/licenses/by/4.0/',1488,h+235,w)
  }
  const a=document.createElement('a')
  a.download='OpenCampus-FZU-'+meters+'m.png'
  a.href=card.toDataURL()
  a.click()
}

async function boot(){
  const renderer=new THREE.WebGLRenderer({antialias:true})
  const canvas=renderer.domElement
  $('#stage').append(canvas)
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight,false)
  const quality=!query.has('lite') && renderer.capabilities.isWebGL2
  const maps=quality?await loadDaylight():null
  tour=createCampus(THREE,east,renderer,{
    width:innerWidth,height:innerHeight,loadModel,loadLibrary:window.DecompressionStream&&loadLibrary,update,onView:setupMap(),
    quality,maps,
  })
  slider.max=total
  slider.oninput=()=>tour.skip(+slider.value)
  if(!tour.visit(query.get('view')))tour.skip(Number(query.get('m')))
  if(query.has('photo'))$('#interface').hidden=true
  function setPerspective(third){
    tour.follow(third)
    perspective.setAttribute('aria-pressed',String(third))
    $('#perspective span').textContent=third?'第三人称':'第一人称'
    perspective.title=third?'切换到第一人称 (V)':'切换到第三人称 (V)'
    routeLink()
  }
  setPerspective(query.get('camera')!=='first')
  perspective.onclick=()=>setPerspective(perspective.getAttribute('aria-pressed')!=='true')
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
    if(e.code==='KeyV')perspective.click()
    if(e.code==='Space'&&e.target===document.body){e.preventDefault();tour.toggle()}
    if(e.code==='Escape'){
      if($('#minimap').getAttribute('aria-expanded')==='true')$('#minimap').click()
      else if(places.hidden)tour.center()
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
boot().catch(error=>{
  console.error(error)
  showMessage('无法启动三维场景，请检查 WebGL 支持。','查看路线图',()=>location.assign('map.html'))
})

function setupMap(){
  const button=$('#minimap'),svg=$('#minimap svg'),pin=$('#you')
  drawCampusMap($('#terrain'))
  button.onclick=()=>button.setAttribute('aria-expanded',button.getAttribute('aria-expanded')!=='true')
  const sites=[
    ['东门',avenue(16),6],
    ['图书馆',avenue(485,7),24],
    ['东区教学楼',hallOrigin,13],
    ['音乐厅 · 示意',avenue(322,99),24],
    ['山北行政楼',[580,87],21],
    ['日晷广场',avenue(437,7),4.2],
    ['思勤湖',avenue(379,-44),3],
  ].map(([name,[x,z],height])=>{
    const el=document.createElement('span')
    el.textContent=name
    $('#labels').append(el)
    const text=document.createElementNS(svg.namespaceURI,'text')
    text.setAttribute('x',x)
    text.textContent=name
    $('#terrain').append(text)
    return {el,text,anchor:new THREE.Vector3(x,height,z)}
  })
  const point=new THREE.Vector3()
  return (camera,view,[x,z])=>{
    svg.setAttribute('viewBox',[x-142,z-142,284,284].join(' '))
    pin.setAttribute('transform','translate('+x+' '+z+') rotate('+(-camera.rotation.y*180/Math.PI)+')')
    const visible=[]
    for(const {el,text,anchor} of sites){
      const dx=Math.abs(anchor.x-x),dy=Math.abs(anchor.z-z)
      const halfWidth=text.textContent.length*11
      const nearPin=dx<halfWidth+18&&dy<28
      const labelZ=nearPin?z-28:anchor.z
      text.setAttribute('y',labelZ)
      text.style.display=dx+halfWidth>140||dy>116?'none':''
      // Keep labels inside the round inset and clear of its north mark.
      text.classList.toggle('edge',labelZ<z-82||Math.hypot(dx+halfWidth,dy+18)>137)
      point.copy(anchor).project(camera)
      const left=(1+point.x)*innerWidth/2,top=(1-point.y)*innerHeight/2
      el.hidden=view==='panorama'||point.z< -1||point.z>1||anchor.distanceTo(camera.position)>185||
        left<60||left>innerWidth-60||top<95||top>innerHeight-200||
        visible.some(p=>Math.abs(left-p.left)<115&&Math.abs(top-p.top)<38)
      if(el.hidden)continue
      visible.push({left,top})
      el.style.transform='translate(-50%,-100%) translate('+left+'px,'+top+'px)'
    }
  }
}
