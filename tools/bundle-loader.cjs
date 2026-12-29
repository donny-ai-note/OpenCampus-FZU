// node tools/bundle-loader.cjs <three@0.160.1 package> <esbuild@0.25.12 package>
const path = require('node:path')
const three = path.resolve(process.argv[2] || 'node_modules/three')
const build = require(path.resolve(process.argv[3] || 'node_modules/esbuild'))
const names = Object.keys(require(path.join(three,'build/three.cjs')))
build.build({
  entryPoints: [path.join(three,'examples/jsm/loaders/GLTFLoader.js')],
  format: 'iife', globalName: 'CampusLoaders', bundle: true, minify: true,
  banner: {js:'/* Three.js 0.160.1 GLTFLoader | MIT | see vendor/LICENSE */'},
  outfile: path.join(__dirname,'../vendor/gltf-loader.min.js'),
  plugins: [{
    name: 'reuse-global-three',
    setup(ctx) {
      ctx.onResolve({filter:/^three$/},()=>({path:'three',namespace:'shared'}))
      ctx.onLoad({filter:/.*/,namespace:'shared'},()=>({
        contents: names.map(k=>'export const '+k+'=THREE.'+k).join('\n')
      }))
    }
  }]
})
