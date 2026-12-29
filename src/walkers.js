// A single instanced draw for the people on the pavement. Phase depends on
// distance so that replay, direct jumps and postcard captures show the same pose.
function walkers(T,scene,route,shadows) {
  const coats=[0xfaf4df,0xe38555,0x6eacba,0xffcf58,0x578cb5,0xf3c2b3]
  const paths=[
    [48,1,1],[57,1,1],[119,-1,-1],[121,-1,-1],
    [188,1,1],[189.4,1,1],[241,-1,-1],[267,1,1],
    [366,-1,-1],[367.5,-1,-1],[313,1,1],
  ]
  const parts=18
  const mesh=new T.InstancedMesh(new T.SphereGeometry(.5,7,5),
    new T.MeshLambertMaterial(),paths.length*parts)
  mesh.receiveShadow=!!shadows
  mesh.frustumCulled=false
  scene.add(mesh)
  const joint=new T.Object3D()
  const color=new T.Color()
  const hair=0x372d2d, skin=0xe6ac7d, denim=0x354765, cream=0xfaf6e7
  let fresh=true
  return function pose(distance) {
    let n=0
    paths.forEach(([m,side,dir],i)=>{
      const pace=.96+.06*(i%3)
      const t=m+dir*distance*.1*pace
      const p=route.side(t,side*(5.91+(i%2)*.27))
      const yaw=route.bearing(t)+(dir<0?Math.PI:0)
      const phase=distance*.61*pace+m*.43
      const stride=Math.sin(phase)
      const lift=.045*Math.abs(stride)
      const coat=coats[i%coats.length], bag=coats[(i+3)%coats.length]
      const s=.97+.046*(i%3)
      function part(x,y,z,w,h,d,c,swing=0) {
        const q=offset(p,yaw,x*s,z*s)
        joint.position.set(q[0],.06+y*s,q[1])
        joint.scale.set(w*s,h*s,d*s)
        joint.rotation.set(swing,yaw,0,'YXZ')
        joint.updateMatrix()
        mesh.setMatrixAt(n,joint.matrix)
        if(fresh)mesh.setColorAt(n,color.set(c))
        n++
      }
      for(const r of [-1,1]){
        const step=stride*r, raised=.105*Math.max(0,-r*Math.cos(phase))
        part(.109*r,.65+lift,.086*step,.194,.52,.215,denim,-step*.38)
        part(.109*r,.3+raised,.238*step-.04,.154,.47,.167,denim,-step*.31+.14)
        part(.109*r,.093+raised,.301*step+.015,.18,.15,.33,cream)
        part(.216*r,1.235+lift,-.046*step,.166,.367,.21,coat,step*.37)
        part(.244*r,1.003+lift,-.141*step,.113,.298,.13,skin,step*.39)
        part(.23*r,.855+lift,-.189*step,.115,.156,.126,skin)
      }
      part(0,.887+lift,0,.41,.303,.31,denim)
      part(0,1.172+lift,0,.505,.688,.353,coat)
      part(0,1.148+lift,-.18,.385,.515,.276,bag)
      part(0,1.064+lift,-.29,.28,.2,.093,denim)
      part(0,1.596+lift,.006,.348,.398,.337,skin)
      part(0,1.697+lift,-.048,.39,.335,.397,hair)
    })
    mesh.instanceMatrix.needsUpdate=true
    fresh=false
  }
}
