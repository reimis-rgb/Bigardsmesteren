import assert from 'node:assert/strict'
import {driving} from './dist/spill/mester/driving.js'
import {travel,lengthFor,validTrip,enterStore,leaveStore} from './dist/spill/mester/trip.js'
import {wayfinding} from './dist/spill/mester/wayfinding.js'
import {crossings,turnTrip,rememberApproach,signNames} from './dist/spill/mester/junctions.js'
import {turnPose} from './dist/spill/mester/turn-scene.js'
import {tripPath,placeFor} from './dist/spill/mester/places.js'
import {decode} from './dist/spill/mester/storage.js'
import {start} from './dist/spill/mester/engine.js'

// Bruk de virkelige knappene, tastelytterne og tidsstegene uten et grafisk miljø.
class Element extends EventTarget {
  nodes=[]
  style={}
  classList={add(){},remove(){},toggle(){}}
  clientWidth=0
  clientHeight=0
  setPointerCapture(){}
  setAttribute(key,value){this[key]=value}
  append(...items){this.nodes.push(...items)}
  querySelector(){return new Element()}
  replaceChildren(...items){this.nodes=items}
  get lastChild(){return this.nodes.at(-1)}
  remove(){}
  getContext(){return {}}
  send(type,props){this.dispatchEvent(Object.assign(new Event(type),props))}
  press(){
    this.send('pointerdown',{button:0,pointerId:7})
    this.send('pointerup',{pointerId:7})
  }
}
globalThis.Node=Element
globalThis.window=new Element()
globalThis.document=Object.assign(new Element(),{
  querySelector:()=>null,createElement:()=>new Element(),createTextNode:t=>t
})
globalThis.ResizeObserver=class{observe(){} disconnect(){}}
let frame
globalThis.requestAnimationFrame=f=>{frame=f;return 1}
globalThis.cancelAnimationFrame=()=>{frame=null}
function advance(seconds){
  const next=frame
  frame=null
  assert.ok(next)
  next(performance.now()+seconds*1000)
}
function drive(base){
  const game={...start(7),homeLot:base,turn:5}
  const trip=travel(null,1,game)
  const c=crossings(trip)[0]
  let result
  const ride=driving(trip,6,{game,getNames:()=>id=>'Sted '+id,
    checkpoint(){},redirect:next=>{result=next}})
  const [title,hud,scene,panel,controls,actions]=ride.view.nodes
  const [,,,,overlay,message]=scene.nodes
  const [wheel,pedals]=controls.nodes
  const [reverse,visit]=actions.nodes
  pedals.lastChild.press()
  return {c,dispose:ride.dispose,panel,wheel,hud,overlay,reverse,visit,message,title,result:()=>result,check(turn){
    assert.equal(result?.to,1)
    assert.equal(result.via,c.exits.find(e=>e.turn===turn).to)
  }}
}
for(const side of ['venstre','høyre']){
  const r=drive(61)
  assert.equal(r.c.planned,'rett')
  const button=r.wheel.nodes[side==='venstre'?0:2]
  button.press()
  button.press()
  advance(28)
  r.check(side)
  r.dispose()
}
const missed=drive(1)
assert.equal(missed.c.planned,'høyre')
advance(23)
missed.check('rett')
missed.dispose()
const t=drive(20)
assert.equal(t.c.planned,'høyre')
advance(34)
assert.equal(frame,null)
assert.equal(t.hud.nodes[0].textContent,'0 km/t')
window.send('keydown',{code:'ArrowLeft',key:'ArrowLeft'})
window.send('keyup',{code:'ArrowLeft',key:'ArrowLeft'})
advance(3)
t.check('venstre')
t.dispose()
console.log('Godkjent. Begge styreknapper, oversett GPS-sving, stopp i T-kryss og piltast.')

// Trykk på pilene i selve scenen. Sjekk både at svingen vises før
// etappebyttet, og at besøket legges til riktig sted uten dobbel omdirigering.
for(const side of [-1,1]){
  const r=drive(61)
  const turn=side<0?'venstre':'høyre'
  const exit=r.c.exits.find(e=>e.turn===turn)
  const arrow=r.overlay.nodes[side<0?0:1]
  arrow.send('click',{})
  assert.equal(arrow['aria-pressed'],'true')
  assert.equal(r.visit.hidden,false)
  r.visit.send('click',{})
  assert.equal(r.title.nodes[0].textContent,'Til Sted '+exit.to)
  advance(26.3)
  assert.equal(r.message.hidden,false)
  assert.ok(r.message.textContent.includes(turn))
  assert.equal(r.result(),undefined)
  assert.equal(r.overlay.hidden,true)
  const mid=turnPose(side,.5),end=turnPose(side,1)
  assert.equal(Math.sign(mid.offset),side)
  assert.ok(Math.abs(end.x-side*6)<1e-6&&Math.abs(end.z)<1e-6)
  assert.ok(Math.abs(end.yaw-side*Math.PI/2)<1e-6)
  r.overlay.nodes[side<0?1:0].send('click',{})
  advance(28)
  assert.equal(r.result().to,exit.to)
  assert.equal(r.result().from,r.c.id)
  assert.equal(frame,null)
  r.dispose()
  let arrived
  const leg=driving(r.result(),6,{game:{...start(7),homeLot:61,turn:5},
    getNames:()=>id=>'Sted '+id,checkpoint(){},arrive:t=>{arrived=t},
    rolling:{speed:7,throttle:true}})
  advance(50)
  assert.equal(arrived.to,exit.to)
  assert.equal(frame,null)
  leg.dispose()
}
window.matchMedia=()=>({matches:true})
const reduced=drive(61)
reduced.overlay.nodes[0].send('click',{})
advance(26.3)
reduced.check('venstre')
reduced.dispose()
console.log('Godkjent. Trykkbare piler, blinkretning, sving, valgt stopp og redusert bevegelse.')

// Samme fireveiskryss som på PC-bildet: Solvollen, Furuenga og Markedsplassen.
const g={...start(7),homeLot:54,turn:5}
const key=(code,repeat=false)=>window.send('keydown',{code,key:code,repeat})
const release=code=>window.send('keyup',{code,key:code})
function from(trip){
  let redirect,arrived
  const ride=driving(trip,6,{game:g,getNames:()=>id=>'Sted '+id,
    checkpoint(){},arrive:t=>{arrived=t},redirect:t=>{redirect=t}})
  const [,hud,,panel,controls,actions]=ride.view.nodes
  return {hud,panel,controls,reverse:actions.nodes[0],redirect:()=>redirect,arrived:()=>arrived,dispose:ride.dispose}
}
const original=travel(null,18,g)
const before=from(original)
assert.equal(before.reverse.hidden,true)
key('ArrowLeft');release('ArrowLeft')
assert.equal(before.panel.nodes[0]['aria-pressed'],'true')
key('ArrowUp')
assert.equal(before.panel.nodes[1]['aria-pressed'],'true')
key('ArrowLeft');release('ArrowLeft')
key('ArrowUp',true)
assert.equal(before.panel.nodes[0]['aria-pressed'],'true')
before.controls.nodes[0].nodes[1].press()
assert.equal(before.panel.nodes[1]['aria-pressed'],'true')
advance(26)
const missedTurn=before.redirect()
assert.equal(missedTurn.via,56)
before.dispose()
const beyond=from(JSON.parse(JSON.stringify(missedTurn)))
assert.equal(beyond.reverse.hidden,false)
key('KeyW')
advance(5)
release('KeyW')
key('KeyR')
advance(10)
const restored=beyond.redirect()
assert.equal(restored.to,18)
assert.equal(restored.from,original.from)
assert.equal(restored.km,original.km+2)
assert.ok(restored.meters<crossings(original)[0].meters)
beyond.dispose()
const retry=from(restored)
assert.equal(retry.hud.nodes[0].textContent,'0 km/t')
key('ArrowRight');release('ArrowRight')
key('KeyW')
advance(28)
assert.equal(retry.arrived().to,18)
retry.dispose()
console.log('Godkjent. Fra Skogkanten mot Furuenga, rygg tilbake, så til høyre til markedet.')

// Test også knappen med vanlig animasjon og en pause under ryggingen.
window.matchMedia=()=>({matches:false})
const touch=from({...missedTurn,meters:70})
touch.reverse.send('click',{})
assert.equal(touch.reverse.disabled,true)
advance(.3)
assert.ok(touch.hud.nodes[1].value<70 && touch.hud.nodes[1].value>0)
const modal=new Element()
document.querySelector=()=>modal
advance(.5)
assert.equal(frame,null)
document.querySelector=()=>null
modal.send('close',{})
advance(6)
assert.equal(touch.redirect().meters,restored.meters)
touch.dispose()
console.log('Godkjent. Ryggknapp, animasjon og pause ved åpen dialog.')

// Kjør samme tast og pedal gjennom alle scenebytter med en kontrollert klokke.
let now=100000
Object.defineProperty(performance,'now',{value:()=>now,configurable:true})
function step(seconds){
  const f=frame
  frame=null
  assert.ok(f,'Forventet ny animasjonsramme')
  now+=seconds*1000
  f(now)
}
function journey(initial,rolling,game=g){
  let instance,saved=initial,changes=0
  function mount(trip,motion){
    instance?.dispose()
    instance=driving(trip,6,{game,rolling:motion,getNames:()=>id=>'Sted '+id,
      checkpoint:t=>{saved=t},
      redirect:(t,m)=>{saved=t;changes++;mount(t,m)}})
  }
  mount(initial,rolling)
  return {
    get meter(){return instance.view.nodes[1].nodes[1].value},
    get speed(){return instance.view.nodes[1].nodes[0].textContent},
    get brake(){return instance.view.nodes[4].lastChild.nodes[0]},
    get status(){return instance.view.nodes[6].textContent},
    get changes(){return changes},
    get saved(){return saved},
    dispose(){instance.dispose()}
  }
}
const moving=journey({...original,meters:120},{speed:16})
key('ArrowDown')
step(.8)
assert.equal(moving.speed,'0 km/t')
const halt=moving.meter
assert.ok(halt>120&&halt<126)
key('ArrowDown',true)
step(.85)
assert.equal(moving.meter,halt)
step(.2)
assert.ok(moving.meter<halt)
assert.match(moving.speed,/^R /)
release('ArrowDown')
const released=moving.meter
step(.5)
assert.equal(moving.speed,'0 km/t')
assert.equal(moving.meter,released)
key('ArrowDown')
step(.8)
release('ArrowDown')
step(.1)
key('ArrowDown')
step(.7)
assert.equal(moving.meter,released)
step(.6)
assert.ok(moving.meter<released)
window.send('blur',{})
const paused=moving.meter
step(2)
assert.equal(moving.meter,paused)
key('KeyW')
step(1)
assert.ok(moving.meter>paused)
moving.dispose()

// Etappen starter før første kryss og går via tre vanlige kryss.
const long=travel(null,1,g)
const position=lengthFor(long)*15/tripPath(long).km
const multi=journey({...long,meters:position})
key('ArrowDown')
step(1)
assert.equal(multi.meter,position)
step(50)
assert.ok(multi.meter<crossings(long)[2].meters)
step(60)
step(60)
assert.equal(multi.meter,0)
assert.equal(multi.saved.km,long.km+30)
assert.equal(multi.speed,'0 km/t')
assert.ok(validTrip({...g,trip:multi.saved}))
release('ArrowDown')
step(.1)
key('KeyW')
step(2)
assert.ok(multi.meter>0)
multi.dispose()

// Legg om GPS-ruten to ganger, gjenåpne turen og rygg gjennom begge svingene.
function wrongTurn(trip){
  const c=crossings(trip)[0]
  const exit=c.exits.find(e=>!e.planned)
  return rememberApproach(trip,c,turnTrip(g,trip,c,exit.turn))
}
const wrongOnce=wrongTurn(long)
const wrongTwice=wrongTurn(wrongOnce)
const stored={...wrongTwice,meters:lengthFor(wrongTwice)/tripPath(wrongTwice).km}
const reopened=decode(JSON.stringify({version:1,revision:1,game:{...g,trip:stored}})).game.trip
for(const touch of [true,false]){
  const run=journey(reopened)
  if(touch)run.brake.send('pointerdown',{button:0,pointerId:20})
  else key('ArrowDown')
  step(12)
  assert.equal(run.changes,1)
  const afterFirst=run.meter
  step(.25)
  assert.ok(run.meter<afterFirst)
  step(55)
  assert.equal(run.changes,2)
  assert.equal(run.saved.from,long.from)
  assert.equal(run.saved.to,long.to)
  if(touch){
    step(.2)
    window.send('pointerup',{pointerId:20})
    const stop=run.meter
    step(1)
    assert.equal(run.meter,stop)
    assert.equal(run.speed,'0 km/t')
  }else{
    step(55)
    assert.equal(run.meter,0)
    const driven=crossings(long)[0].km+crossings(wrongOnce)[0].km+1
    assert.equal(run.saved.km,long.km+2*driven)
    assert.ok(validTrip({...g,trip:run.saved}))
    release('ArrowDown')
  }
  run.dispose()
}
// Stopp i et T-kryss skal ikke utløse rygging før bremsen holdes inne.
const tGame={...g,homeLot:20}
const tTrip=travel(null,1,tGame)
const stopLine=crossings(tTrip)[0].meters-6
const wait=journey({...tTrip,meters:stopLine},{speed:0},tGame)
step(4)
assert.equal(wait.meter,stopLine)
assert.equal(frame,null)
key('ArrowDown')
step(2)
assert.ok(wait.meter<stopLine)
release('ArrowDown')
wait.dispose()

// Det går også an å avbryte en påbegynt sving ved å rygge ut av den.
const line=crossings(original)[0].meters
const corner=journey({...original,meters:line-1},{speed:12})
key('ArrowRight')
release('ArrowRight')
key('KeyW')
step(.5)
assert.ok(corner.meter>line-.01)
release('KeyW')
key('ArrowDown')
step(4)
assert.ok(corner.meter<line-5)
release('ArrowDown')
key('ArrowUp')
step(5)
assert.equal(corner.saved.via,56)
corner.dispose()

const poor=journey({...original,meters:120},null,{...g,hours:0})
key('ArrowDown')
step(10)
assert.match(poor.status,/Ikke nok tid/)
assert.ok(poor.meter>0)
assert.equal(poor.saved.km,original.km)
poor.dispose()
delete performance.now
console.log('Godkjent. Brems, ett sekund i ro, slipp, pause, budsjett og rygging til start gjennom flere kryss og omveier.')

// Veiskiltet følger GPS-ruten hjem, uavhengig av gult rattvalg.
const signals=new AbortController()
let players=[]
const names=()=>signNames(g,players,{[placeFor(56).id]:'nabo'})
const board=trip=>wayfinding(trip,g,names,signals.signal,()=>{})
function returnFrom(id){
  const there=travel(null,id,g)
  return leaveStore(enterStore({...there,meters:lengthFor(there)}))
}
const homeTrip=returnFrom(18)
const homeSign=board(homeTrip)
players=[{id:'nabo',name:'Furuenga'}]
window.send('storage',{})
assert.equal(homeSign.label,'Skogkanten')
assert.deepEqual(homeSign.rows,[
  {turn:'venstre',home:true,label:'Hjem'},
  {turn:'rett',home:false,label:'Solvollen'},
  {turn:'høyre',home:false,label:'Furuenga'}
])
homeSign.update(homeSign.current.meters-16)
assert.equal(homeSign.sign.nodes[0].lastChild.textContent,'← Hjem')
homeSign.steer('right')
assert.equal(homeSign.turn,'høyre')
assert.equal(homeSign.rows.find(r=>r.home).turn,'venstre')
players=[{id:'nabo',name:'Asta'}]
window.send('storage',{})
assert.equal(homeSign.rows[2].label,'Asta')
const rerouted=board(homeSign.pass())
assert.equal(rerouted.rows.find(r=>r.home).turn,rerouted.current.planned)
for(const [from,turn] of [[65,'høyre'],[56,'rett']]){
  assert.equal(board(returnFrom(from)).rows.find(r=>r.home).turn,turn)
}
const more=board(returnFrom(4))
assert.equal(more.rows.length,2)
assert.ok(more.panel.nodes.some(btn=>btn.lastChild.textContent.startsWith('Hjem via ')))
const beforeTurn=more.rows
more.key('3')
assert.equal(more.pass(),null)
assert.equal(more.rows.find(r=>r.home).turn,'rett')
more.rewind(0)
assert.deepEqual(more.rows,beforeTurn)
homeSign.steer('left')
assert.equal(homeSign.pass(),null)
assert.equal(homeSign.current.last,true)
assert.equal(homeSign.rows.some(r=>r.home),false)
assert.equal(homeSign.sign.nodes[0].lastChild.hidden,true)
assert.equal(board(original).rows.some(r=>r.home),false)
signals.abort()
console.log('Godkjent. Skogkanten, tre hjemretninger, stedsnavn, ny rute, rygging og ankomst.')
