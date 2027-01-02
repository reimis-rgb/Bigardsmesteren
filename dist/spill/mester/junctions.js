import {placeFor,homeId,lotId,roads,route,validPlace,tripPath,exitsAt,direction} from './places.js'
import {lengthFor,canTravel} from './trip.js'
import {claimIds} from './world.js'

// Stedsnummeret er stabilt også når en profil flytter inn eller en leieavtale utløper.
export function signNames(game,players,occupied){
  const names=new Map(players.map(p=>[p.id,p.name]))
  const mine=new Set(claimIds(game))
  return id=>{
    const p=placeFor(id)
    if(p.type==='yard'){
      const owner=mine.has(p.id)?game.playerId:occupied[p.id]
      const name=names.get(owner)
      if(name)return name
      if(mine.has(p.id))return game.homeLot===p.id?'Hjemme':'Min bigård'
      if(owner)return 'Lokal spiller'
    }
    if(id===homeId&&game.homeLot)return 'Midtkrysset'
    return p.name||'Veikryss '+id
  }
}

export function crossings(trip){
  const path=tripPath(trip),distance=lengthFor(trip)
  let km=0
  return path.edges.map((edge,i)=>{
    km+=roads[edge][2]
    const [prev,id,next]=path.steps.slice(i,i+3)
    const exits=exitsAt(id).filter(e=>e.to!==prev).map(({to})=>({
      to,turn:direction(placeFor(prev),placeFor(id),placeFor(to)),planned:to===next
    }))
    return {id,prev,exits,km,meters:distance*(km/path.km),last:next==null,
      planned:exits.find(e=>e.planned)?.turn||'mål'}
  })
}

// Vanlige kryss er også besøkssteder. På rene gjennomfartskryss velges en
// tilgjengelig fortsettelse slik at også neste avkjøring kan velges underveis.
function stopId(node,base){
  if(node===lotId(base))return homeId
  return validPlace(node)&&node!==homeId?node:null
}
export function turnTrip(game,trip,cross,turn,visit=false){
  if(!visit&&turn===cross.planned)return trip
  const stop=turn==='mål'
  const exit=cross.exits.find(e=>e.turn===turn)
  if(!stop&&!exit)return null
  const old=tripPath(trip)
  const driven=(trip.km??old.km)-old.km+cross.km
  if(!visit&&!stop&&!cross.last){
    const rerouted={network:2,diverted:true,base:trip.base,from:cross.id,via:exit.to,
      to:trip.to,track:trip.track,stage:trip.stage,market:trip.market,
      basket:trip.basket,packed:trip.basket.length,meters:0,lane:0}
    const path=tripPath(rerouted)
    if(path){
      rerouted.km=driven+path.km
      if(canTravel(game,rerouted))return rerouted
    }
    // Hvis omveien til målet blir for dyr, prøv et kortere besøk med retur.
  }
  let node=stop?cross.id:exit.to
  let to=stopId(node,trip.base)
  if(to==null){
    if(stop||visit)return null
    const onward=exitsAt(node).filter(e=>e.to!==cross.id&&route(cross.id,e.to).steps[1]===node)
      .sort((a,b)=>a.km-b.km)
    const onwardStop=onward.find(e=>stopId(e.to,trip.base)!=null)
    if(!onwardStop)return null
    node=onwardStop.to
    to=stopId(node,trip.base)
  }
  // Et stopp kan ligge på startnoden etter en runde. Bruk den siste
  // innkjøringen som avsluttet etappe, og behold hele kjørelengden.
  const from=stop?cross.prev:cross.id
  const extra=stop?0:route(from,node).km
  const changed={network:2,diverted:true,base:trip.base,from,to,track:trip.track,
    km:driven+extra,stage:to===homeId?'home':'out',
    market:placeFor(to).type!=='shop',basket:trip.basket,packed:trip.basket.length,meters:0,lane:0}
  if(stop)changed.meters=lengthFor(changed)
  return canTravel(game,changed)?changed:null
}

// Ta kun med rutedata. Når GPS-en legger om ruten, trenger vi innkjøringen
// for å kunne rygge og vise de opprinnelige veivalgene i riktig retning.
export function rememberApproach(trip,cross,next){
  if(next.meters!==0)return next
  const {from,to,via,diverted,priorReturn}=trip
  // En flat liste per kjøreetappe, uten å kopiere last eller hele spilltilstanden.
  const trail=Array.isArray(trip.trail)?trip.trail:[]
  return {...next,reverseRest:trip.reverseRest,trail:trip.approach?[...trail,trip.approach]:[],
    approach:{from,to,via,diverted,priorReturn,km:cross.km}}
}

export function passedCrossing(trip,meters){
  const path=tripPath(trip),length=lengthFor(trip)
  const prev=crossings(trip).findLast(c=>!c.last&&c.meters<=meters)
  if(prev)return {cross:prev,original:trip,edgeStart:prev.meters,length,km:path.km}
  const info=trip.approach
  if(!info||!trip.diverted||!Number.isSafeInteger(info.km)||info.km<1||(!info.diverted&&!validPlace(info.from))||!Number.isInteger(info.from)||!placeFor(info.from)||!validPlace(info.to))return null
  const {from,to,via,diverted,priorReturn}=info
  const trail=Array.isArray(trip.trail)?trip.trail:[]
  const original={network:2,approach:trail.at(-1),trail:trail.slice(0,-1),base:trip.base,track:trip.track,from,to,via,diverted,priorReturn,
    market:placeFor(to).type!=='shop',stage:to===homeId?'home':'out',basket:trip.basket,packed:trip.packed}
  if(!tripPath(original)?.km)return null
  const cross=crossings(original).find(c=>c.id===trip.from&&c.km===info.km)
  if(!cross)return null
  return {cross,original,edgeStart:0,length,km:path.km}
}

// Turbudsjettet regner hele km. Behold avrundingsresten mellom hvert
// tidssteg, tastetrykk og veivalg, slik at mange små rygginger også teller.
export function reverseCost(trip,km){
  const rest=trip.reverseRest
  const exact=2*km+(Number.isFinite(rest)&&Math.abs(rest)<=.5?rest:0)
  const extra=Math.round(exact)
  return {extra,reverseRest:exact-extra}
}

export function reversePlan(game,trip,meters,passed,offset=12){
  if(!passed||meters<passed.edgeStart)return null
  const {cross,original,edgeStart,length,km}=passed
  const overshoot=(meters-edgeStart)*km/length
  const {extra,reverseRest}=reverseCost(trip,overshoot)
  const booked=(trip.km??km)-km+Math.round(edgeStart*km/length)
  const back={...original,reverseRest,meters:Math.max(0,cross.meters-offset),lane:0,
    km:booked+extra+tripPath(original).km-cross.km}
  if(!canTravel(game,back))return null
  return {back,extra,overshoot}
}
