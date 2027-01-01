import assert from 'node:assert/strict'
import {driving} from './dist/spill/mester/driving.js'
import {travel} from './dist/spill/mester/trip.js'
import {crossings} from './dist/spill/mester/junctions.js'
import {turnPose} from './dist/spill/mester/turn-scene.js'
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
  const [title,hud,scene,panel,controls,visit]=ride.view.nodes
  const [,,,,overlay,message]=scene.nodes
  const [wheel,pedals]=controls.nodes
  pedals.lastChild.press()
  return {c,dispose:ride.dispose,panel,wheel,hud,overlay,visit,message,title,result:()=>result,check(turn){
    assert.equal(result?.to,1)
    assert.equal(result.via,c.exits.find(e=>e.turn===turn).to)
  }}
}
for(const side of ['venstre','høyre']){
  const r=drive(61)
  assert.equal(r.c.planned,'rett')
  const button=r.wheel.nodes[side==='venstre'?0:1]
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
