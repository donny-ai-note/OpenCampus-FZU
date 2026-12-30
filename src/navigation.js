// World coordinates are metres. A walker is a horizontal disc with room for
// the camera's near plane. Store only nearby solids in each 12 m grid cell.
function campusGround() {
  const cells=new Map()
  const radius=.36
  const cell=n=>Math.floor(n/12)
  const key=(x,z)=>x*4096+z
  function insert(shape,dx,dz){
    const {x,z}=shape
    for(let i=cell(x-dx-radius);i<=cell(x+dx+radius);i++){
      for(let j=cell(z-dz-radius);j<=cell(z+dz+radius);j++){
        const k=key(i,j)
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(shape)
      }
    }
  }
  function disk([x,z],r,top=Infinity){insert({x,z,r:r+radius,top},r,r)}
  function box([x,z],a,w,d,top=Infinity) {
    const c=Math.cos(a),s=Math.sin(a)
    const u=w/2+radius,v=d/2+radius
    insert({x,z,c,s,u,v,top},Math.abs(c*u)+Math.abs(s*v),Math.abs(s*u)+Math.abs(c*v))
  }
  function wall(a,b,thickness=.45,top) {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1])
    box(between(a,b,.5),angleTo(a,b),thickness,length+thickness,top)
  }
  function resolve(p,clearance=0){
    // The bounds include the plaza, axial gardens, lake shore and teaching area.
    const [right,front]=localPoint(p,[806,-167],axis)
    // The southern end wall projects 2.5 m in front of the library origin.
    const f=clamp(front,-11.1,Math.abs(right)<44?467:462)
    const bound=avenue(f,clamp(right,-46,clamp(58+(f-102)*1.23,58,291)))
    p[0]=bound[0];p[1]=bound[1]
    const obstacles=cells.get(key(cell(p[0]),cell(p[1])))
    if(!obstacles)return
    for(const o of obstacles){
      if(clearance>o.top)continue
      const dx=p[0]-o.x,dz=p[1]-o.z
      if(o.r){
        const r2=dx*dx+dz*dz
        if(r2>=o.r*o.r)continue
        const k=o.r/Math.sqrt(r2||1)
        p[0]=o.x+(r2?dx*k:o.r)
        p[1]=o.z+dz*k
      }else{
        const u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c
        const x=o.u-Math.abs(u),z=o.v-Math.abs(v)
        if(x<=0||z<=0)continue
        const du=x<z?Math.sign(u||1)*x:0
        const dv=x<z?0:Math.sign(v||1)*z
        p[0]+=o.c*du+o.s*dv
        p[1]+=o.c*dv-o.s*du
      }
    }
  }
  // Probe the camera arm without sliding it along walls or moving the walker.
  function cameraReach(from,to,y0,y1){
    const steps=Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])/.14)
    for(let i=1;i<=steps;i++){
      const p=between(from,to,i/steps)
      const [x,z]=p
      const clearance=mix(y0,y1,i/steps)-height(p)-.16
      resolve(p,clearance)
      if(clearance<0||Math.hypot(p[0]-x,p[1]-z)>.001)return (i-1)/steps
    }
    return 1
  }
  function step(from,yaw,side,forward){
    const count=Math.max(1,Math.ceil(Math.hypot(side,forward)/.14))
    let p=from
    for(let i=0;i<count;i++){
      const next=offset(p,yaw,side/count,forward/count)
      resolve(next)
      resolve(next)
      // At a corner two walls may compete. Stay on the accessible side.
      if(Math.hypot(next[0]-p[0],next[1]-p[1])>.21)break
      p=next
    }
    return p
  }
  function height(p,sole=false){
    const [x,z]=localPoint(p,hallOrigin,hallYaw)
    if(Math.abs(x)<7.45&&z>-7.65&&z<0){
      return .09+.56*clamp((z+7.65)/2.7,0,1)
    }
    const [right,front]=localPoint(p,avenue(0),axis)
    // The camera follows a smooth ramp. Shoes land on individual stair treads.
    if(front>=bridgeStart&&front<=bridgeEnd){
      const lateral=Math.min(...bridgeCenters.map(x=>Math.abs(right-x)))
      const end=Math.min(front-bridgeStart,bridgeEnd-front)
      if(sole&&lateral<bridgeInner&&end<bridgeRun){
        const step=bridgeRun/bridgeStairs
        return bridgeLevel(bridgeStart+(Math.floor(end/step)+1)*step)
      }
      if(lateral<=bridgeHalf)return bridgeLevel(front)
    }
    if(front>343 && Math.abs(right)<44)return .146
    if(front>=149 && front<344 && right< -13)return .148
    return .08
  }
  return {box,disk,wall,step,height,cameraReach}
}

const hallOrigin=[430.4,-338.85],hallYaw=.302
function localPoint([x,z],[a,b],yaw){
  const dx=x-a,dz=z-b
  return [dx*Math.cos(yaw)-dz*Math.sin(yaw),-dx*Math.sin(yaw)-dz*Math.cos(yaw)]
}

// Radial dead zone. Thumb travel beyond the rim is clamped, including diagonals.
function stickVector(dx,dy,range){
  const len=Math.hypot(dx,dy)
  const strength=clamp((len/range-.1)/.9,0,1)
  const gain=strength/(len||1)
  return {side:dx*gain,front:-dy*gain}
}

// Keep a separate pointer owner for each surface. Releasing the look finger
// must not cancel a held movement stick (or vice versa).
function touchController(walk,onStick){
  let stick,look
  const point=t=>({id:t.identifier??t.pointerId??0,x:t.clientX??t.pageX??t.x,y:t.clientY??t.pageY??t.y})
  function contact(event,owner,ending=false){
    const list=event.changedTouches?.length?event.changedTouches:(ending?[]:event.touches)
    if(!list)return
    for(let i=0;i<list.length;i++){
      const p=point(list[i])
      if(owner && owner.id!==p.id)continue
      if(ending||Number.isFinite(p.x+p.y))return p
    }
  }
  function releasing(event,owner){
    if(!owner)return false
    if(event.changedTouches?.length)return !!contact(event,owner,true)
    return !contact(event,owner)
  }
  function aim(p){
    const {side,front}=stickVector(p.x-stick.x,p.y-stick.y,stick.range)
    onStick(side,-front)
    walk.move(front,side)
  }
  function release(){
    if(!stick)return
    stick=undefined
    onStick(0,0)
    walk.move(0,0)
  }
  return {
    press(event,center){
      if(stick)return
      const p=contact(event)
      if(!p)return
      stick={id:p.id,x:center?.x??p.x,y:center?.y??p.y,range:center?.range??34}
      aim(p)
    },
    steer(event){if(stick){const p=contact(event,stick);if(p)aim(p)}},
    lift(event){if(releasing(event,stick))release()},
    startLook(event){if(!look)look=contact(event)},
    pan(event){
      if(!look)return
      const p=contact(event,look)
      if(p){walk.drag(p.x-look.x,p.y-look.y);look=p}
    },
    endLook(event){if(releasing(event,look))look=undefined},
    cancel(){release();look=undefined},
  }
}
