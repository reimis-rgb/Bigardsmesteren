// Kun for å lese eldre lagringer. Behold avtalte transportpriser og fremdrift.
import {yards,world} from './world.js'
import {sellers} from './market.js'


// Posisjonene er prosent av det tegnede spillkartet. Numrene tilhører lagrede reiser.
const homeId=10
const squareId=18
const keeper=(i,x,y)=>({type:'bees',name:sellers[i],seller:i,x,y})
const used=(i,name,x,y)=>({type:'used',name,seller:i,x,y})
const places=[
  keeper(0,17,8),{type:'shop',name:'Fjellby',x:49,y:7},keeper(1,83,9),
  used(12,'Ada Lien',15,23),keeper(2,46,21),keeper(3,81,25),
  keeper(4,16,35),keeper(5,55,33),keeper(6,85,43),
  {type:'shop',name:'Fjordvik',x:15,y:59},{type:'home',name:'Bigården',x:48,y:59},used(13,'Nils Nes',81,62),
  keeper(7,22,75),keeper(8,53,73),keeper(9,85,77),
  used(14,'Tuva Sol',15,92),keeper(10,45,90),keeper(11,79,92),
  {type:'square',name:'Markedsplassen',short:'Marked',x:41,y:46}
]
const layout=[
  [0,1,15],[1,2,15],[3,4,16],[4,5,14],[6,7,16],[7,8,13],
  [9,10,10],[10,11,15],[12,13,16],[13,14,18],[15,16,16],[16,17,19],
  [0,3,16],[3,6,17],[6,9,17],[9,12,12],[12,15,13],
  [1,4,15],[4,7,16],[7,10,14],[10,13,12],[13,16,13],
  [2,5,17],[5,8,14],[8,11,13],[11,14,13],[14,17,16],
  [squareId,homeId,18],[squareId,6,17],[squareId,7,10]
]
// Veilengde inkluderer svinger og avrundes opp til hele spillkilometer.
const km=(a,b)=>Math.max(1,Math.ceil(Math.hypot((a.x-b.x)*30/100,(a.y-b.y)*30/100)*1.04))
const roads=layout.map(([a,b])=>[a,b,km(places[a],places[b])])
const spurs=yards.map(p=>{
  if(!p.id)return {hub:homeId,km:0}
  const hub=places.map((a,i)=>({i,d:Math.hypot(a.x-p.x,a.y-p.y)})).sort((a,b)=>a.d-b.d)[0].i
  return {hub,km:km(places[hub],p)}
})
function routes(from){
  const paths=places.map(()=>({weight:Infinity,edges:[]}))
  paths[from]={weight:0,edges:[]}
  const left=new Set(places.keys())
  while(left.size){
    const node=[...left].reduce((a,b)=>paths[a].weight<=paths[b].weight?a:b)
    left.delete(node)
    roads.forEach(([a,b,time],i)=>{
      if(a!==node && b!==node)return
      const next=a===node?b:a
      const w=paths[node].weight+time
      if(w<paths[next].weight)paths[next]={weight:w,edges:[...paths[node].edges,i]}
    })
  }
  return paths.map(({weight,edges})=>({km:weight,seconds:weight*world.secondsPerKm,edges}))
}
const table=places.map((p,i)=>routes(i))
function roadPath(a,b){
  const segment=table[a.hub]?.[b.hub]
  if(!segment)return null
  const distance=segment.km+a.km+b.km
  return {km:distance,seconds:distance*world.secondsPerKm,edges:segment.edges,links:[a,b].filter(x=>x.km)}
}
const access=id=>({...spurs[id],point:yards[id]})
export const priorLotRoute=(a,b)=>a===b?{km:0,seconds:0,edges:[],links:[]}:roadPath(access(a),access(b))
export function priorRoute(from,to,home=0){
  if(from===to)return table[from]?.[to]
  const node=i=>i===homeId?access(home):{hub:i,km:0}
  return roadPath(node(from),node(to))
}
export const legacyRoute=(from,to)=>{
  const d=places.map(()=>Infinity)
  d[from]=0
  for(let i=0;i<places.length;i++)for(const [a,b,t] of layout){
    d[b]=Math.min(d[b],d[a]+t)
    d[a]=Math.min(d[a],d[b]+t)
  }
  // Historisk lengde trengs bare til omregning av posisjon i den eldste spillversjonen.
  return Math.min(60,d[to])
}
