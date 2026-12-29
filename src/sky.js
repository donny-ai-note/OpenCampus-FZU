// Analytic sky and layered hill silhouettes. There are no downloaded sky maps.
function campusSky(T, scene) {
  const hemi=new T.HemisphereLight(0xfff9ed,0xe2e9f6,1.83)
  const sun=new T.DirectionalLight(0xffeed2,2.18)
  const warm={value:0}
  const sky=new T.Mesh(new T.SphereGeometry(980,32,18),new T.ShaderMaterial({
    uniforms:{warm},side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform float warm;
      float hash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float ridge(vec2 p){
        return noise(p)*.55+noise(p*2.1)*.26+noise(p*5.2)*.12+noise(p*16.)*.055+noise(p*52.)*.015;
      }
      void main(){
        vec3 d=normalize(ray);
        vec2 h=normalize(d.xz+vec2(.00001));
        float v=max(0.,d.y);
        vec3 top=mix(vec3(.16,.59,.89),vec3(.35,.40,.67),warm);
        vec3 bottom=mix(vec3(.99,.974,.887),vec3(1.,.81,.58),warm);
        vec3 sky=mix(bottom,top,smoothstep(.0,.62,pow(v,.69)));
        float light=max(0.,dot(d,normalize(vec3(-.99,.40-warm*.19,-.165))));
        vec3 sunlight=vec3(1.,.94,.72);
        sky+=pow(light,12.)*.21*sunlight;
        sky=mix(sky,sunlight,.98*smoothstep(.99925,.99934,light));
        if(d.y>.065){
          vec2 p=d.xz/(v+.05)*1.45;
          float cloud=ridge(p+vec2(18.,4.));
          float opacity=smoothstep(.50,.74,cloud)*smoothstep(.09,.29,v);
          sky=mix(sky,mix(vec3(1.),vec3(1.,.79,.67),warm),.84*opacity);
        }
        if(d.y<.32){
          float farEdge=.092+.265*ridge(h*3.6+vec2(1.,15.));
          float nearEdge=.035+.186*ridge(h*6.+vec2(18.,3.));
          vec3 back=mix(vec3(.49,.69,.78),vec3(.71,.57,.61),warm);
          vec3 fore=mix(vec3(.27,.54,.60),vec3(.43,.41,.55),warm);
          sky=mix(sky,mix(bottom,back,smoothstep(.025,.24,v)),1.-smoothstep(farEdge-.002,farEdge+.002,d.y));
          sky=mix(sky,mix(bottom,fore,smoothstep(-.075,.175,v)),1.-smoothstep(nearEdge-.002,nearEdge+.002,d.y));
        }
        gl_FragColor=vec4(sky,1.);
      }`
  }))
  sky.renderOrder=-2
  scene.add(hemi,sun,sun.target,sky)
  scene.fog=new T.FogExp2(0xc9e3e4,.00173)
  function timeOfDay(evening) {
    warm.value=evening?1:0
    sun.color.set(evening?0xffad62:0xfff0d4)
    sun.intensity=evening?2.85:2.23
    hemi.color.set(evening?0xffdce1:0xfffdf3)
    hemi.groundColor.set(evening?0xad98cb:0xd2e0eb)
    hemi.intensity=evening?1.38:1.94
    scene.fog.color.set(evening?0xf3c1a1:0xc9e3e4)
  }
  function frame(camera,evening,shadows){
    sky.position.copy(camera.position)
    const [x,z]=[camera.position.x,camera.position.z].map(n=>Math.round(n/22)*22)
    const moved=sun.target.position.x!==x || sun.target.position.z!==z
    sun.target.position.set(x,0,z)
    sun.position.set(x+75,evening?53:109,z-48)
    if(shadows && moved)shadows.needsUpdate=true
  }
  return {frame,timeOfDay,sun}
}
