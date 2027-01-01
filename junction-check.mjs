import assert from 'node:assert/strict'
import {start,project} from './dist/spill/mester/engine.js'
import {crossings,turnTrip,signNames} from './dist/spill/mester/junctions.js'
import {travel,validTrip,lengthFor,deliver,enterStore,leaveStore,checkout,provision} from './dist/spill/mester/trip.js'
import {tripPath,placeFor,lotId,homeId,route,roads,exitsAt,validPlace} from './dist/spill/mester/places.js'
import {decode} from './dist/spill/mester/storage.js'
import {directory} from './dist/spill/mester/profiles.js'
const g={...start(7),homeLot:61,playerId:'mine',turn:5}
const data=new Map()
const db=directory({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)})
db.save({id:'mine',name:'Raimund',homeLot:61},g)
const labels=()=>signNames(g,db.read(),db.occupied('mine'))
assert.equal(labels()(lotId(61)),'Raimund')
assert.equal(labels()(lotId(1)),'Skogkanten')
db.save({id:'new',name:'Asta',homeLot:1},{...start(8),homeLot:1,playerId:'new'})
assert.equal(labels()(lotId(1)),'Asta')
assert.equal(placeFor(lotId(1)).name,'Skogkanten')
const at=t=>({...t,meters:lengthFor(t)})
const load=(game,trip)=>decode(JSON.stringify({game:{...game,trip},version:1,revision:1}))?.game.trip
const shop=enterStore(at(travel(null,9,g)))
const paid=checkout(provision(g,shop).next,{...shop,basket:['box']}).trip
const back=leaveStore(paid)
const end=crossings(back)[0]
assert.equal(end.id,lotId(61))
const detour=turnTrip(g,back,end,end.exits[0].turn)
assert.ok(detour&&detour.km>back.km)
assert.deepEqual(load(g,detour),detour)
assert.deepEqual(detour.basket,['box'])
const home=leaveStore(enterStore(at(detour)))
assert.equal(home.km,back.km+2*tripPath(detour).km)
const done=project(deliver({...g,trip:at(home)})).next
assert.equal(done.cash,g.cash-500-3*home.km)
assert.equal(done.plan.filter(p=>p.type==='drive').length,1)
assert.equal(turnTrip({...g,cash:524},back,end,end.exits[0].turn),null)
assert.equal(turnTrip({...g,hours:0},back,end,end.exits[0].turn),null)
const ride=travel(null,1,g)
const first=crossings(ride)[0]
const stop=turnTrip(g,ride,first,'mål')
assert.equal(stop.km,first.km)
assert.equal(stop.meters,lengthFor(stop))
assert.equal(enterStore(stop).stage,'store')
assert.ok(load(g,stop))
assert.equal(turnTrip(g,ride,first,first.planned),ride)
assert.equal(turnTrip(g,ride,first,'ugyldig'),null)
let count=0
const nodes=new Set()
for(const [a,b] of roads)for(const [from,id] of [[a,b],[b,a]]){
  // Sjekk begge kjøreretninger på hver vei, også de tre gjennomfartskryssene.
  const node=validPlace(id)&&id!==homeId?id:
    exitsAt(id).find(e=>e.to!==from&&route(from,e.to).steps[1]===id).to
  const to=node===lotId(g.homeLot)?homeId:node
  const trip={...ride,from,to,diverted:true,stage:to===homeId?'home':'out',km:route(from,node).km}
  const cross=crossings(trip)[0]
  assert.equal(cross.id,id)
  assert.equal(cross.exits.length,exitsAt(id).length-1)
  assert.equal(new Set(cross.exits.map(x=>x.turn)).size,cross.exits.length)
  assert.ok(labels()(id))
  nodes.add(id)
  for(const exit of cross.exits){
    const next=turnTrip(g,trip,cross,exit.turn)
    assert.ok(next,from+' -> '+id+' -> '+exit.to)
    if(exit.planned){assert.equal(next,trip);continue}
    assert.equal(tripPath(next).steps[1],exit.to)
    assert.equal(next.km,cross.km+tripPath(next).km)
    assert.ok(validTrip({...g,trip:next}))
    count++
  }
}
assert.equal(nodes.size,121)
console.log('Godkjent.',count,'veivalg, lokale skilt, lagring, stopp, omvei, kjøp og retur.')

// Kjør feil ved Fjellby-ruten. Den valgte veien kommer før GPS-ens forslag.
for(const base of [1,20,61]){
  const game={...g,homeLot:base}
  const original=travel(null,1,game)
  const crossing=crossings(original)[0]
  for(const exit of crossing.exits.filter(e=>!e.planned)){
    const wrong=turnTrip(game,original,crossing,exit.turn)
    assert.equal(wrong.to,original.to)
    assert.equal(wrong.via,exit.to)
    const path=tripPath(wrong)
    assert.deepEqual(path.steps.slice(0,2),[crossing.id,exit.to])
    assert.equal(path.steps.at(-1),1)
    assert.equal(wrong.km,crossing.km+path.km)
    for(let i=2;i<path.steps.length;i++)assert.notEqual(path.steps[i-2],path.steps[i])
    assert.deepEqual(load(game,wrong),wrong)
    assert.equal(load(game,{...wrong,via:999}),undefined)
    const next=crossings(wrong)[0]
    if(validPlace(next.id)&&next.id!==homeId){
      const visit=turnTrip(game,wrong,next,'mål')
      assert.ok(load(game,visit))
      assert.equal(visit.km,crossing.km+next.km)
    }
  }
}
console.log('Godkjent. Feilkjøring, ny GPS-rute uten U-sving, besøk og lagring underveis.')

import {rememberApproach,passedCrossing,reversePlan} from './dist/spill/mester/junctions.js'
// Last med betalte varer skal bevares under rygging, også etter gjenåpning.
const missedHome=rememberApproach(back,end,detour)
const partway={...missedHome,meters:lengthFor(missedHome)/tripPath(missedHome).km}
const savedTrip=load(g,partway)
const wayBack=passedCrossing(savedTrip,savedTrip.meters)
const undo=reversePlan(g,savedTrip,savedTrip.meters,wayBack)
assert.equal(undo.extra,2)
assert.equal(undo.back.stage,'home')
assert.ok(load(g,undo.back))
assert.deepEqual(undo.back.basket,['box'])
assert.equal(undo.back.km,back.km+2)
assert.equal(reversePlan({...g,hours:0},savedTrip,savedTrip.meters,wayBack),null)
const unloaded=project(deliver({...g,trip:at(undo.back)})).next
assert.equal(unloaded.cash,g.cash-500-3*(back.km+2))
const overshot=first.meters+lengthFor(ride)/tripPath(ride).km
const preceding=passedCrossing(ride,overshot)
const reversed=reversePlan(g,ride,overshot,preceding)
assert.equal(reversed.back.km,ride.km+2)
assert.ok(reversed.back.meters<first.meters)
assert.ok(load(g,reversed.back))
console.log('Godkjent. Rygging med last, omberegnet GPS, lagret tur, kostnader og tidsbudsjett.')
