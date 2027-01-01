import {yards,world,clock} from './world.js'
import {sellers} from './market.js'
import './prior-roads.js'
export {legacyRoute} from './prior-roads.js'
import {C} from './config.js'

// Posisjonene er prosent av det tegnede spillkartet. Numrene tilhører lagrede reiser.
export const homeId=10
export const squareId=18
const keeper=(i,x,y)=>({type:'bees',name:sellers[i],seller:i,x,y})
const used=(i,name,x,y)=>({type:'used',name,seller:i,x,y})
export const places=[
  keeper(0,17,8),{type:'shop',name:'Fjellby',x:49,y:7},keeper(1,83,9),
  used(12,'Ada Lien',15,23),keeper(2,46,21),keeper(3,81,25),
  keeper(4,16,35),keeper(5,55,33),keeper(6,85,43),
  {type:'shop',name:'Fjordvik',x:15,y:59},{type:'home',name:'Bigården',x:48,y:59},used(13,'Nils Nes',81,62),
  keeper(7,22,75),keeper(8,53,73),keeper(9,85,77),
  used(14,'Tuva Sol',15,92),keeper(10,45,90),keeper(11,79,92),
  {type:'square',name:'Markedsplassen',short:'Marked',x:41,y:46}
]
export const categories={home:'Hjemme',shop:'Utstyrsbutikk',bees:'Birøkter',used:'Brukt utstyr',square:'Birøktermarked'}
// Hver tomt har en stabil id og er et reelt veikryss. Eldre lagringer
// bruker fortsatt stopp 10 for hjemmebigården, uansett valgt hjemsted.
export const lotId=id=>id?18+id:homeId
const extras=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,119,120]
const reserved=new Map([[15,1],[47,squareId],[66,9],[71,homeId],[30,3],[75,11],[88,15]])
const empty=extras.filter(x=>![...reserved.values()].includes(x))
const nodes=[...places,...yards.slice(1),{},{}]
export const placeFor=id=>nodes[id]
export const validPlace=id=>Number.isInteger(id)&&id>=0&&id<=lotId(yards.length-1)
const grid=[]
const wave=v=>Math.sin(v*47.13+1.96)
for(let j=0;j<=10;j++)for(let i=0;i<=10;i++){
  const index=j*11+i
  const lot=yards.slice(1).find(p=>p.x===5+i*9&&p.y===5+j*9)
  const id=lot?lotId(lot.id):reserved.get(index)??empty.shift()
  grid.push(id)
  const x=5+9*i+1.3*Math.sin(j*1.17+i*.45)+1.15*wave(index+58)
  const y=5+9*j+1.5*Math.cos(i*1.1+j*.57)+1.12*wave(index*13)
  Object.assign(nodes[id],{x,y,col:i,row:j})
  if(lot)lot.type='yard'
}
Object.assign(yards[0],{x:places[homeId].x,y:places[homeId].y})
export const intersection=(i,j)=>nodes[grid[11*j+i]]
export const roads=[],curves=[]
const adj=nodes.map(()=>[])
function join(index,target,trunk,bridge=false){
  const a=grid[index],b=grid[target],p=nodes[a],q=nodes[b]
  const dx=q.x-p.x,dy=q.y-p.y,k=wave(index*23+target)*.23
  const controls=[p,{x:p.x+.35*dx-k*dy,y:p.y+.35*dy+k*dx},
    {x:q.x-.32*dx+k*dy*.75,y:q.y-.32*dy-k*dx*.75},q]
  const curve={controls,trunk,bridge}
  let last=p,d=0
  for(let j=1;j<=16;j++){
    const r=onCurve(curve,j/16)
    d+=Math.hypot(r.x-last.x,r.y-last.y)
    last=r
  }
  const km=Math.max(1,Math.round(d*world.width/100))
  const edge=roads.length
  roads.push([a,b,km])
  curves.push(curve)
  adj[a].push({to:b,edge,km})
  adj[b].push({to:a,edge,km})
}
export function onCurve(curve,t){
  const [a,b,c,d]=curve.controls,s=1-t
  const at=k=>s*s*s*a[k]+3*s*s*t*b[k]+3*s*t*t*c[k]+t*t*t*d[k]
  return {x:at('x'),y:at('y')}
}
for(let j=0;j<=10;j++)for(let i=0;i<=10;i++){
  const n=j*11+i
  const mainX=[0,2,4,6,8,10].includes(j),mainY=[0,2,5,8,10].includes(i)
  if(i<10&&(i!==3||mainX)&&(mainX||(i+j*3)%4!==0))join(n,n+1,mainX,i===3)
  if(j<10&&(mainY||i===3||i===4||(j+i*5)%4!==1))join(n,n+11,mainY)
}
// Beregn korteste vei med avstand langs de samme kurvene som tegnes på kartet.
const cache=new Map()
function routes(source,blocked=-1){
  if(blocked===-1&&cache.has(source))return cache.get(source)
  const dist=nodes.map(()=>Infinity),prev=[],done=new Set()
  dist[source]=0
  while(done.size<nodes.length){
    let n=-1
    for(let i=0;i<nodes.length;i++)if(!done.has(i)&&(n<0||dist[i]<dist[n]))n=i
    done.add(n)
    for(const {to,km,edge} of adj[n])if(edge!==blocked&&dist[n]+km<dist[to]){
      dist[to]=dist[n]+km
      prev[to]={n,edge}
    }
  }
  const table=dist.map((km,id)=>{
    if(!Number.isFinite(km))return null
    const edges=[],steps=[id]
    for(let v=id;v!==source;v=prev[v].n){edges.unshift(prev[v].edge);steps.unshift(prev[v].n)}
    return {km,seconds:km*world.secondsPerKm,edges,steps}
  })
  if(blocked===-1)cache.set(source,table)
  return table
}
export function route(from,to,home=0){
  const node=id=>id===homeId?lotId(home):id
  return routes(node(from))[node(to)]
}
export const lotRoute=(a,b)=>route(lotId(a),lotId(b))
for(const y of yards)y.km=lotRoute(0,y.id).km
export const roadBudget=(distance,trailer=false)=>({km:distance,cost:distance*(trailer?4:3),time:distance/60})
export const stopId=trip=>trip?.to??(trip?.market?squareId:9)
export const timeLabel=clock
export const inventoryNames={box:'Skattekasse med rammer',hive:'Kube med rammer',extractor:'Slynge'}
export const isUsed=a=>a?.type==='used'
export const usedPlace=seller=>places.find(p=>p.type==='used'&&p.seller===seller)
export const secondHandLabel=a=>inventoryNames[a.kind]+' (brukt) · '+usedPlace(a.seller).name
// Begrenset vareutvalg og pris per selger. Alle varer kan brukes med en gang.
export function secondHand(g,seller){
  if(!usedPlace(seller))return []
  const goods=[['box','hive'],['extractor','box'],['hive','extractor']]
  return goods[(seller-12+g.turn)%3].map((kind,i)=>({
    type:'used',seller,kind,cost:Math.round(C.price[kind]*(.6+((g.turn+seller+i)%3)*.1)),time:C.time[kind]
  }))
}
export function localItem(id,item){
  const p=places[id]
  if(!p)return false
  if(p.type==='shop')return (item?.type==='goods'&&item.shop===id)||['hive','box','extractor','hire'].includes(item)
  if(p.type==='square')return item?.type==='market' && Number.isInteger(item.seller) && !!sellers[item.seller]
  if(p.type==='bees')return item?.type==='market' && item.seller===p.seller
  return p.type==='used' && isUsed(item) && item.seller===p.seller
}

// Første avkjøring etter et manuelt veivalg starter på en fysisk kartnode.
// Node 10 er da et vanlig kryss dersom spilleren bor et annet sted.
// Etter en feilkjøring er første vei gitt av føreren. Finn veien videre
// til det opprinnelige målet uten å kreve U-sving i neste kryss.
const detours=new Map()
export function tripPath(t){
  if(!t.diverted)return route(t.from,t.to,t.base)
  const goal=t.to===homeId?lotId(t.base):t.to
  if(t.via==null)return route(t.from,goal)
  const first=adj[t.from]?.find(e=>e.to===t.via)
  if(!first||!validPlace(goal))return null
  const key=[t.from,t.via,goal].join('/')
  if(detours.has(key))return detours.get(key)
  let rest=route(t.via,goal)
  if(rest.steps[1]===t.from)rest=routes(t.via,first.edge)[goal]
  if(!rest)return null
  const km=first.km+rest.km
  const path={km,seconds:km*world.secondsPerKm,steps:[t.from,...rest.steps],edges:[first.edge,...rest.edges]}
  if(detours.size>=128)detours.delete(detours.keys().next().value)
  detours.set(key,path)
  return path
}
export const exitsAt=id=>adj[id]
export function direction(a,b,c){
  const cross=(b.col-a.col)*(c.row-b.row)-(b.row-a.row)*(c.col-b.col)
  return cross===0?'rett':cross>0?'høyre':'venstre'
}
