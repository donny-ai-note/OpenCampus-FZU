// Bake the daylight assets listed in CREDITS.md for offline use.
const {readFileSync,writeFileSync}=require('node:fs')
const {join}=require('node:path')
const {pathToFileURL}=require('node:url')
const sharp=require('sharp')
const {FloatType}=require('three')

// Trace the skyline from the bridge into the same equirectangular UVs as campusSky.
async function hills(dir,sky,width){
  const grid=new Float32Array(768*768)
  for(let y=0;y<3;y++)for(let x=0;x<3;x++){
    const file=join(dir,'terrain', (1701+x)+'-'+(869+y)+'.png')
    const {data,info}=await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject:true})
    if(info.width!==256||info.height!==256||info.channels!==3)throw Error('Invalid tile '+file)
    for(let j=0;j<256;j++)for(let i=0;i<256;i++){
      const p=(j*256+i)*3
      grid[(y*256+j)*768+x*256+i]=data[p]*256+data[p+1]+data[p+2]/256-32768
    }
  }
  const lat=26.06252*Math.PI/180,lon=119.194334
  const x0=((lon+180)/360*2048-1701)*256-.5
  const y0=((1-Math.asinh(Math.tan(lat))/Math.PI)*1024-869)*256-.5
  const metres=40075017*Math.cos(lat)/(2048*256)
  function height(x,y){
    const k=Math.floor(y)*768+Math.floor(x),a=x%1,b=y%1
    return (grid[k]*(1-a)+grid[k+1]*a)*(1-b)+(grid[k+768]*(1-a)+grid[k+769]*a)*b
  }
  const eye=height(x0,y0)+1.8
  for(let u=0;u<width;u++){
    const a=((u+.5)/width-.444)*2*Math.PI
    let top=width/4
    for(let i=16;i<256;i+=.33){
      const x=x0+i*Math.sin(a),y=y0+i*Math.cos(a)
      const row=Math.round(width*(.25-Math.atan2(height(x,y)-eye,i*metres)/(2*Math.PI)))
      if(row>=top)continue
      const dx=(height(x+1,y)-height(x-1,y))/(2*metres)
      const dy=(height(x,y+1)-height(x,y-1))/(2*metres)
      const sun=Math.max(0,(.68-.60*dx-.40*dy)/Math.hypot(dx,1,dy))
      const haze=1-Math.exp(-i*metres/8450)
      while(top>row){
        const j=(--top*width+u)*3
        const light=sun*sun+.2*Math.sin(j*99.87)
        sky[j]=(28+65*light)*(1-haze)+183*haze
        sky[j+1]=(48+64*light)*(1-haze)+205*haze
        sky[j+2]=(48+28*light)*(1-haze)+227*haze
      }
    }
  }
}

async function build(dir){
  const {RGBELoader}=await import(pathToFileURL(require.resolve('three/addons/loaders/RGBELoader.js')))
  const hdr=readFileSync(join(dir,'sunflowers_puresky_4k.hdr'))
  const {width,height,data}=new RGBELoader().setDataType(FloatType).parse(
    hdr.buffer.slice(hdr.byteOffset,hdr.byteOffset+hdr.byteLength))
  if(width!==4096||height!==2048)throw Error('Expected a 4K sky')
  // Keep the upper hemisphere. Compress the sun and clouds before quantisation.
  const sky=Buffer.alloc(width*height*3/2)
  for(let i=0;i<sky.length/3;i++){
    for(let k=0;k<3;k++){
      const value=Math.max(0,data[4*i+k]*[.89,1,1.12][k]-.043)
      const linear=1-Math.exp(-2.98*value)
      sky[i*3+k]=Math.round(255*Math.pow(linear,.46))
    }
  }
  await hills(dir,sky,width)
  const jpg=name=>sharp(join(dir,name+'_1k.jpg'))
  // Isolate the intact spray on the right of the UV atlas, excluding padded UV islands.
  const leaves=jpg('tree_small_02_leaves_diff').extract({left:554,top:32,width:332,height:664})
  const mask=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="512">
    <path fill="white" d="
      M116 108 Q95 42 141 12 Q166 7 167 32 Q168 91 116 108
      M105 150 Q72 169 45 158 Q9 143 11 105 Q67 78 105 150
      M132 198 Q126 139 210 110 Q221 107 225 139 Q232 180 176 201 Q155 207 132 198
      M111 251 Q77 284 29 245 Q18 227 23 208 Q98 188 111 251
      M139 304 Q137 246 220 257 L242 270 Q244 304 190 316 Q161 320 139 304
      M113 348 Q87 395 35 367 Q16 352 22 335 Q72 290 113 348
      M139 398 Q144 346 219 364 Q244 374 203 408 Q162 426 139 398
      M112 428 Q78 460 36 436 Q12 392 70 398 Q98 399 112 428"/>
    <path d="M133 500 Q123 464 126 408 L123 357 L127 306 L120 256 L121 202 L113 148 L114 110
      M113 151 L98 147 M121 202 L146 192 M120 254 L102 249 M126 306 L151 300
      M123 347 L105 347 M126 400 L146 397 M124 432 L104 426"
      stroke="white" fill="none" stroke-width="3"/>
  </svg>`)).extractChannel('alpha').raw().toBuffer()
  const images={
    sky:sharp(sky,{raw:{width,height:height/2,channels:3}}),
    leaves:leaves.joinChannel(mask,{raw:{width:256,height:512,channels:1}}).resize(256,512),
    stone:jpg('concrete_floor_worn_02_diff').resize(512,512),
  }
  const encoded={}
  for(const [name,image] of Object.entries(images)){
    const raw=await image.webp({quality:name==='sky'?91:86}).toBuffer()
    encoded[name]='data:image/webp;base64,'+raw.toString('base64')
  }
  writeFileSync(join(__dirname,'../models/lakeside.js'),
    '// Poly Haven (CC0) · Mapzen Terrain Tiles · see CREDITS.md and tools/pack-lakeside.cjs\nconst lakeImages='+JSON.stringify(encoded)+'\n')
}
build(process.argv[2]).catch(error=>{console.error(error);process.exitCode=1})
