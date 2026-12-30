// All ground coordinates are [east, south] in metres. Yaw 0 looks north.
const sights = [
  { meter: 0, name: '东门' },
  { meter: 90, name: '林荫道' },
  { meter: 238, name: '北环路' },
  { meter: 455, name: '教学楼' },
]


// Keep OSM approaches, centre the paired 6 m decks on the garden axis.
const bridgeCenters=[7-10.771,7+10.771],bridgeStart=389,bridgeEnd=419,bridgeHalf=3
const bridgeRail=bridgeHalf-.13
const bridgeStairs=11,bridgeRun=4.94,bridgeInner=2.14

// These are views into the same open world. They are not extra legs of the
// measured route. All park geometry below is in [right, forward] metres.
const walks = [
  {id:'lake', name:'湖畔步道', at:[-17.55,319], target:[-39,408], pitch:.008},
  {id:'panorama', name:'双桥全景', at:[7,388.35], target:[7,485], pitch:.045},
  {id:'bridge', name:'卧龙桥', at:[bridgeCenters[0],382], target:[bridgeCenters[0],470], pitch:.12},
  {id:'dial', name:'日晷广场', at:[7,428], target:[7,437], pitch:.055},
  {id:'library', name:'图书馆', at:[7,446], target:[7,487], pitch:.34},
  {id:'music', name:'音乐厅', at:[110.5,270], target:[98,330], pitch:.18},
]
const lakeEdge = [
  [-19,151],[-19,348],[-14,370],[-14,bridgeStart],[28,bridgeStart],[32,354],
  [41,338],[48,313],[55,305],[64,312],[64,336],[58,362],[49,392],
  [42,bridgeEnd],[-42,bridgeEnd],[-60,420],[-85,426],[-112,414],
  [-131,396],[-139,363],[-127,319],[-132,280],[-119,230],[-106,206],
  [-89,171],[-63,157],[-34,148],
]
function bridgeLevel(front){
  const t=clamp((front-bridgeStart)/(bridgeEnd-bridgeStart),0,1)
  return .146+2.05*4*t*(1-t)
}

function offset([x,z], yaw, right, front) {
  return [x + right*Math.cos(yaw) - front*Math.sin(yaw),
          z - right*Math.sin(yaw) - front*Math.cos(yaw)]
}
const axis = Math.atan2(.954,-.299)
function avenue(front, right=0) { return offset([806,-167],axis,right,front) }
function angleTo([x,z], [a,b]) { return Math.atan2(x-a,z-b) }
function clamp(n, min, max) { return Math.min(max, Math.max(min,n)) }
function mix(a,b,u) { return a + (b-a)*u }
function between(a,b,u) { return [mix(a[0],b[0],u),mix(a[1],b[1],u)] }
function smooth(a,b,v) {
  const t=clamp((v-a)/(b-a),0,1)
  return t*t*(3-2*t)
}
function turn(a,b,t) {
  return a + Math.atan2(Math.sin(b-a),Math.cos(b-a))*t
}

function campusRoute(points) {
  const distances=[0]
  for(let i=1;i<points.length;i++) {
    const [x,z]=points[i-1], [a,b]=points[i]
    distances.push(distances[i-1]+Math.hypot(a-x,b-z))
  }
  const total=distances[distances.length-1]
  function at(m) {
    if(m<=0)return points[0]
    if(m>=total)return points[points.length-1]
    const i=distances.findIndex(d=>d>=m)
    return between(points[i-1],points[i],(m-distances[i-1])/(distances[i]-distances[i-1]))
  }
  function bearing(m, span=7) { return angleTo(at(m-span),at(m+span)) }
  function side(m,r) { return offset(at(m),bearing(m),r,0) }
  // The opening shot faces the stone. Slide past its north side, then join
  // the surveyed road centreline. Smooth the corners without cutting buildings.
  function eye(m) {
    const p=between(at(m),between(at(m-3),at(m+3),.5),.58)
    if(m>=34)return p
    const u=m/34
    const a=between(avenue(-3),avenue(5,15),u)
    const b=between(avenue(5,15),avenue(30,26.8),u)
    const c=between(avenue(30,26.8),at(34),u)
    const curve=between(between(a,b,u),between(b,c,u),u)
    return between(curve,p,smooth(28,34,m))
  }
  function view(m,aspect) {
    const start=smooth(0,23,m)
    const end=smooth(424,total,m)
    const pathYaw=angleTo(eye(Math.max(0,m-9)),eye(Math.min(total,m+9)))
    const heading=turn(axis,pathYaw,smooth(3,21,m))
    const position=between(eye(m),[440,-317],smooth(436,total,m))
    const yaw=turn(heading,angleTo(position,[430.4,-338.85]),end)
    const height=4.5-2.65*start+2.6*end
    const pitch=-.12+.178*start+.063*end
    const vertical=degrees=>2*Math.atan(Math.tan(degrees*Math.PI/360)/aspect)*180/Math.PI
    const fov=mix(clamp(vertical(61),34,78),clamp(vertical(91),58,79),start)
    return {position,yaw,height,pitch,fov}
  }
  // Project onto the camera track, including the two forecourts. Only the
  // route indicator and an explicit return to the tour use this projection.
  const track=[]
  for(let m=0;m<total;m+=2)track.push(view(m,1).position)
  track.push(view(total,1).position)
  function nearest([x,z]){
    let best=Infinity,meter=0
    for(let i=1;i<track.length;i++){
      const [a,b]=track[i-1],dx=track[i][0]-a,dz=track[i][1]-b
      const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1)
      const d=(a+dx*t-x)**2+(b+dz*t-z)**2
      if(d<best){
        best=d
        meter=mix((i-1)*2,Math.min(i*2,total),t)
      }
    }
    return meter
  }
  return {at,bearing,side,total,view,distances,nearest}
}
