// The daylight texture includes the skyline traced from the bridge.
function campusSky(T,scene,maps) {
  const hemi=new T.HemisphereLight(0xe5f2ff,0xbeb3a0,1.44)
  const sun=new T.DirectionalLight(0xfff4de,3.32)
  const sky=new T.Mesh(new T.SphereGeometry(980,32,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    defines:maps?{CLOUDS:1}:{},
    uniforms:{clouds:{value:maps?.sky}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D clouds;
      float hash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                  mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      float ridge(vec2 p){
        return noise(p)*.46+noise(p*2.1)*.26+noise(p*4.3)*.15+noise(p*9.)*.08+
               noise(p*22.)*.035+noise(p*52.)*.015;
      }
      void main(){
        vec3 d=normalize(ray);
        vec2 h=normalize(d.xz+vec2(.00001));
        float v=max(0.,d.y);
        vec3 horizon=vec3(.855,.911,.932);
        #ifdef CLOUDS
          vec2 uv=vec2(.444+atan(d.x,d.z)*.159155,asin(v)*.63662);
          vec3 sky=texture2D(clouds,uv).rgb;
          sky=mix(horizon,sky,smoothstep(-.04,.015,d.y));
        #else
          vec3 sky=mix(horizon,vec3(.22,.52,.78),smoothstep(.0,.72,pow(v,.62)));
          float cloud=ridge(d.xz/(v+.05)*1.65+vec2(18.,4.));
          sky=mix(sky,vec3(1.),smoothstep(.46,.72,cloud)*smoothstep(.09,.29,v));
          if(d.y<.26){
            float high=.036+.199*ridge(h*3.6+vec2(1.,15.));
            float low=.014+.168*ridge(h*6.+vec2(18.,3.));
            float slope=ridge(h*42.+d.y*vec2(21.,-13.));
            vec3 farHill=mix(vec3(.47,.596,.68),vec3(.78,.827,.864),slope);
            vec3 nearHill=mix(vec3(.23,.36,.37),vec3(.56,.68,.69),slope);
            float haze=.6*(1.-smoothstep(.0,.14,v));
            sky=mix(sky,mix(farHill,horizon,haze),1.-smoothstep(high-.001,high+.001,d.y));
            sky=mix(sky,mix(nearHill,horizon,haze),1.-smoothstep(low-.001,low+.001,d.y));
          }
        #endif
        gl_FragColor=vec4(pow(sky,vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=-2
  scene.add(hemi,sun,sun.target,sky)
  scene.fog=new T.FogExp2(0xc3d7e4,.00194)
  function frame(camera,shadows){
    sky.position.copy(camera.position)
    const p=[camera.position.x,camera.position.z]
    const [,f]=localPoint(p,avenue(0),axis)
    // Aim the shadow map into the view so a turn also lights the approach.
    const focus=offset(p,camera.rotation.y,0,48*smooth(320,385,f)*(1-smooth(407,465,f)))
    const [x,z]=focus.map(n=>Math.round(n/12)*12)
    const moved=sun.target.position.x!==x || sun.target.position.z!==z
    sun.target.position.set(x,0,z)
    sun.position.set(x+88,100,z+59)
    if(shadows&&moved)shadows.needsUpdate=true
  }
  return {frame,sun}
}
