import assert from 'node:assert/strict'
import {start,finish,project,remove,plan} from './dist/spill/mester/engine.js'
import {world,claimIds,yards} from './dist/spill/mester/world.js'
import {homeId,route,lotRoute,legacyRoute,places,roadBudget} from './dist/spill/mester/places.js'
import {checkout,travel,canTravel,provision,enterStore,validTrip,leaveStore,deliver,lengthFor,remainingDistance} from './dist/spill/mester/trip.js'
import {directory} from './dist/spill/mester/profiles.js'
import {store} from './dist/spill/mester/storage.js'
import {transport} from './dist/spill/mester/apiaries.js'
const slots=yards.slice(1)
assert.equal(slots.length,100)
assert.equal(new Set(slots.map(y=>[y.x,y.y].join())).size,100)
assert.equal(world.width,50)
assert.equal(world.height,50)
for(const y of slots){
  for(const other of slots){
    const p=lotRoute(y.id,other.id)
    assert.equal(p.km,lotRoute(other.id,y.id).km)
    if(y!==other)assert.ok(p.km>0)
    assert.equal(p.seconds,5*p.km)
  }
  for(const i of places.keys()){
    const path=route(homeId,i,y.id)
    assert.equal(path.km,route(i,homeId,y.id).km)
    assert.equal(path.seconds,path.km*5)
  }
}
const fake=new Map(),cache={getItem:k=>fake.get(k)??null,setItem:(k,v)=>fake.set(k,v)}
const db=directory(cache)
for(let i=1;i<=20;i++){
  const id='local-'+i
  db.save({id,name:'Test '+i,homeLot:i},{...start(i),homeLot:i,playerId:id})
  assert.equal(db.get(id).game.seed,i)
}
assert.equal(Object.keys(db.occupied()).length,20)
assert.throws(()=>db.save({id:'duplicate',name:'Test A'},{...start(5),homeLot:16}))
const june={...start(99),turn:5,homeLot:61}
const deposit=plan(june,{type:'lease',site:90}).game
assert.deepEqual(claimIds(project(deposit).next),[61,90])
const at=trip=>({...trip,meters:lengthFor(trip)})
const out=travel(null,9,june)
assert.equal(out.km,4)
assert.equal(remainingDistance(out,0),'4 km')
assert.equal(canTravel({...june,cash:5},out),false)
assert.equal(canTravel({...june,hours:1/60},out),false)
assert.equal(canTravel(june,out),true)
const shop=enterStore(at(out))
assert.equal(provision(june,shop).next.cash,9976)
const load=checkout(provision(june,shop).next,{...shop,basket:['box']}).trip
const home=at(leaveStore(load))
assert.equal(home.km,8)
const delivered=deliver({...june,trip:home})
assert.equal(deliver(delivered),delivered)
assert.equal(project(delivered).next.cash,9476)
assert.equal(remove(delivered,0).game,delivered)
assert.equal(project(remove(delivered,1).game).next.cash,9976)
const third=enterStore(at(travel(load,18,june)))
const expected=route(10,9,61).km+route(9,18,61).km+route(18,10,61).km
const trip=at(leaveStore(third))
assert.equal(trip.km,expected)
assert.ok(validTrip({...june,trip}))
const arrived=finish(deliver({...june,trip}),5)
assert.equal(arrived.cash,9500-expected*3)
assert.equal(arrived.ledger.filter(x=>x.type==='drive').length,1)
assert.equal(transport(june,0,3,5).cost,lotRoute(61,3).km*8)
assert.equal(roadBudget(10).cost,30)
const legacy=store(cache,'old')
legacy.save({...start(5),trip:{from:10,to:9,stage:'store',meters:(legacyRoute(10,9)-1)*16,lane:0,basket:['box'],packed:0,market:false}},null)
assert.ok(validTrip(legacy.load().game))
assert.equal(start(47).openEnded,true)
const oldGame=game=>decode(JSON.stringify({version:1,revision:1,game})).game
const limited={...start(47),homeLot:61,openEnded:false,turn:59}
const finished={...limited,turn:60,end:'complete'}
assert.deepEqual(oldGame(finished),finished)
assert.equal(finish(finished,60),finished)
assert.deepEqual(oldGame(limited),{...limited,openEnded:true})
assert.equal(oldGame({...limited,openEnded:undefined}).openEnded,true)
let open=oldGame(limited)
for(let i=0;i<2;i++){
  open.turn=open.calendar.length-1
  open.hives.forEach(h=>{h.power=90;h.food=60;h.pressure=1;h.sick=false;h.age=1})
  open=finish(open,open.turn)
  assert.equal(open.end,null)
  assert.equal(open.calendar.length,open.turn+60)
  const disk=store(cache,'free'+i)
  disk.save(open,null)
  assert.equal(disk.load().game.turn,open.turn)
}
console.log('Godkjent. 100 plasser, 20 lokale spillere, 10 000 avstandspar, turbudsjett, flere stopp, eldre reise og fri drift til år 11.')

import {lotId,roads,placeFor} from './dist/spill/mester/places.js'
import {along} from './dist/spill/mester/drive-guide.js'
import {destinations} from './dist/spill/mester/map-view.js'
import {priorRoute} from './dist/spill/mester/prior-roads.js'
import {decode} from './dist/spill/mester/storage.js'
const pins=destinations(june,{occupied:db.occupied(),players:db.read()})
assert.equal(pins.filter(a=>a.kind==='mine').length,1)
assert.equal(pins.filter(a=>a.kind==='player').length,20)
assert.equal(pins.filter(a=>a.kind==='free').length,79)
assert.ok(!pins.some(a=>a.p.type==='bees'))
assert.equal(new Set(pins.map(p=>p.id)).size,pins.length)
assert.equal(pins.find(a=>a.number===8).who,'Test 8')
assert.equal(travel(null,lotId(61),june),null)
for(const lot of slots){
  const id=lotId(lot.id)
  assert.ok(roads.filter(([a,b])=>[a,b].includes(id)).length>=2)
  if(lot.id===61)continue
  const drive=travel(null,id,june)
  assert.ok(validTrip({...june,trip:drive}))
  const parked=enterStore(at(drive))
  assert.ok(validTrip({...june,trip:parked}))
  assert.ok(!validTrip({...june,trip:{...parked,basket:['box']}}))
  const returned=at(leaveStore(parked))
  assert.equal(project(deliver({...june,trip:returned})).next.cash,june.cash-6*drive.km)
  const other=travel(parked,1,june)
  assert.ok(validTrip({...june,trip:other}))
  for(const t of [drive,returned,other]){
    const path=route(t.from,t.to,t.base)
    assert.equal(path.km,path.edges.reduce((d,i)=>d+roads[i][2],0))
    for(const f of [0,.25,.5,.75,1]){
      const {p,km,turn}=along(path,f)
      assert.ok(km>=0&&Number.isFinite(p.x)&&Number.isFinite(p.y))
      assert.ok(['mål','rett','venstre','høyre'].includes(turn))
      if(f===0||f===1){
        const end=placeFor(path.steps.at(f?-1:0))
        assert.ok(Math.hypot(p.x-end.x,p.y-end.y)<.0001)
      }
    }
  }
}
assert.equal(route(10,9,100).seconds,280)
assert.equal(priorRoute(10,9,61).km,1)
const priorGame=t=>decode(JSON.stringify({version:1,revision:15,game:{...june,cash:6,trip:t}})).game
const oldLeg={...out,network:undefined,km:1,meters:32}
const resumed=priorGame(oldLeg)
assert.equal(resumed.trip.meters/lengthFor(resumed.trip),.5)
const before=priorGame({...oldLeg,stage:'store',meters:64})
assert.equal(provision(before,before.trip).next.cash,0)
assert.ok(validTrip(before))
const resumedHome=leaveStore(before.trip)
assert.equal(resumedHome.km,2)
assert.equal(project(deliver({...before,trip:at(resumedHome)})).next.cash,0)
const moved=plan(deposit,{type:'transfer',ids:[1],site:90,network:1}).game
const savedKm=moved.plan.at(-1).km
delete moved.plan.at(-1).network
const restored=decode(JSON.stringify({version:1,revision:5,game:moved}))
assert.equal(project(restored.game).next.plan.at(-1).km,savedKm)
console.log('Godkjent. Spillerkart, navigasjon over veikryss, besøk, retur og eldre avtaler.')
