import {readFileSync,writeFileSync} from 'node:fs'
// Inputs: Overpass JSON with full way geometry. See data/README.md.
const sources=process.argv.slice(2).map(file=>JSON.parse(readFileSync(file)))
const ways=new Map(sources.flatMap(s=>s.elements).filter(e=>e.type==='way').map(e=>[e.id,e]))
const xy=({lon,lat})=>[Math.round((lon-119.19)*1000800)/10, Math.round((26.062-lat)*1107900)/10]
const pick=(id,start=0,end)=>ways.get(id).geometry.slice(start,end).map(xy)
const buildings=[340,342,343,344,345,346,347,348,349,350,351,352,353,354,355,356].map(n=>938330000+n)
buildings.push(1386307885)
const roads=[269461684,269464977,269465007,269464976,269465005,269467177,938330363,837820378,837821911,269466999,269466813]
const route=[...pick(269461684,1),...pick(269464976,1,13),...pick(938330363,0,1),[447,-326]]
const data={sources:sources.map(s=>s.osm3s.timestamp_osm_base),route,
 buildings:buildings.map(id=>({id,points:pick(id)})),
 roads:roads.map(id=>({id,points:pick(id,0,id===269464976?23:undefined)}))}
console.log(route,route.slice(1).reduce((sum,[x,z],i)=>sum+Math.hypot(x-route[i][0],z-route[i][1]),0))
writeFileSync('data/east.js','// © OpenStreetMap contributors · ODbL 1.0\nconst east='+JSON.stringify(data)+'\n')

