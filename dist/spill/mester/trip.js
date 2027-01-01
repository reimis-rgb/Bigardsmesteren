import {project,preview,shop} from './engine.js'
import {tripPath,placeFor,lotId,homeId,stopId,route,validPlace,localItem,isUsed} from './places.js'

export const distance=160
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export const beginTrip=(market=false)=>({stage:'out',meters:0,lane:0,basket:[],market})

// Gamle lagringer kan fremdeles være underveis på den opprinnelige 160 m lange veien.
export const mapped=trip=>trip?.to!=null
export const durationFor=trip=>mapped(trip)?tripPath(trip)?.seconds:11
export const lengthFor=trip=>mapped(trip)?16*(durationFor(trip)-1):distance
// Tiden til mål med full gass inkluderer akselerasjon fra nåværende fart.
export function remainingSeconds(trip,state){
  const left=lengthFor(trip)-state.meters
  if(left<=0)return 0
  const toFull=(16-state.speed)/8
  const ramp=(state.speed+16)*toFull/2
  const seconds=left<ramp?(Math.sqrt(state.speed**2+16*left)-state.speed)/8:toFull+(left-ramp)/16
  return Math.max(1,Math.ceil(seconds-1e-6))
}
// packed kommer fra tidligere stopp. paid omfatter også det som er kjøpt her.
export const loadedCount=trip=>trip.paid??trip.packed??0
export const pendingShop=trip=>trip?.stage==='store'&&placeFor(stopId(trip))?.type==='shop'&&trip.basket.length>loadedCount(trip)
export function checkout(base,trip){
  if(!pendingShop(trip)||!allowedBasket(trip,trip.basket))return null
  const bill=cartFor(base,trip.basket)
  if(!bill.next)return null
  const entries=bill.next.plan.slice(base.plan.length+loadedCount(trip))
  const total=entries.reduce((sum,a)=>sum+a.cost,0)
  return {trip:{...trip,paid:trip.basket.length},total,entries}
}
export function travel(trip,to,game=null){
  if(trip && (trip.stage!=='store'||pendingShop(trip)))return null
  const from=trip?stopId(trip):homeId
  if(!validPlace(from)||!validPlace(to)||from===to)return null
  const basket=trip?.basket||[]
  const base=trip?.base??game?.homeLot??0
  const track=trip?.track??(!trip&&!!game)
  if(base&&(from===lotId(base)||to===lotId(base)))return null
  const km=(trip?.km||0)+(to===homeId&&trip?.priorReturn!=null?trip.priorReturn:route(from,to,base).km)
  return {network:2,base,track,km,stage:to===homeId?'home':'out',from,to,market:placeFor(to).type!=='shop',meters:0,lane:0,basket,packed:basket.length}
}
// En last fra andre stopp forblir i bilen til hjemkomst.
export function allowedBasket(trip,list){
  const packed=trip.packed||0,locked=loadedCount(trip)
  if(list.length<locked||!trip.basket.slice(0,locked).every((item,i)=>item===list[i]))return false
  return list.slice(packed).every(item=>localItem(stopId(trip),item)||(!mapped(trip)&&trip.basket.includes(item)))
}

// Ved returen kjører vi den samme veien sett fra motsatt retning.
export function bend(meters,home,distance=160,variant=0) {
  const x=clamp(home ? distance-meters : meters,0,distance)
  const offset=(4.4*Math.sin(x/(16+variant))+1.55*Math.sin(x/9.3))*Math.sin(Math.PI*x/distance)
  return home?-offset:offset
}

// Fart i m/s. Kjøretiden styres av spillerens gass, brems og plassering.
export function driveStep(state,controls,dt,home,trip=null) {
  const distance=lengthFor(trip)
  const guided=mapped(trip)
  const {meters,lane,speed}=state
  const side=Math.abs(lane)
  const cap=!guided && side>.67?7:16
  const acceleration=controls.brake?-23:controls.throttle?(speed>cap?-14:8):-10
  const offRoad=!guided && side>=.85 && lane*controls.steer>=0
  const v=offRoad?Math.max(0,speed-24*dt):clamp(speed+acceleration*dt,0,16)
  const next=Math.min(distance,meters+(speed+v)*.5*dt)
  if(next===distance)return {meters:distance,speed:0,lane:0}
  const steer=controls.steer*dt*(1.15+v*.042)*(v>0?1:0)
  // Styrehjelp følger svingene og sentrerer rolig når spilleren slipper rattet.
  const drift=guided?(!controls.steer && v>0?lane*Math.min(1,dt*2.7):0):(bend(next,home)-bend(meters,home))*.29
  const limit=guided?.73:1.03
  const x=clamp(lane+steer-drift,-limit,limit)
  const approach=clamp((distance-next)/10,0,1)
  return {meters:next,speed:v,lane:x*approach}
}

// Handlekurven er en separat liste. Bare gyldige kjøp kan bli med hjem.
export function cartFor(base,basket) {
  let next=base
  for(const item of basket) {
    let order
    if(item?.type==='goods')order={type:'goods',kind:item.kind,shop:item.shop}
    else if(item?.type==='market')order={type:'market',seller:item.seller,kind:item.kind,ids:item.ids}
    else if(isUsed(item))order={type:'used',seller:item.seller,kind:item.kind}
    else if(item?.type==='colony'&&item.legacy)order={type:'colony',legacy:true}
    else if(shop.includes(item)&&item!=='colony')order={type:item}
    else return {error:'invalid'}
    const result=preview(next,order)
    if(result.error)return {error:result.error}
    next=result.next
  }
  return {next,total:base.cash-next.cash,time:Math.round((base.hours-next.hours)*60)/60}
}

// På tur holder vi av penger og arbeidstid helt hjem, også ved flere stopp.
export function provision(g,trip){
  if(!trip?.track)return {next:g}
  const km=trip.km+(trip.to===homeId?0:trip.priorReturn??route(trip.to,homeId,trip.base).km)
  return preview(g,{type:'drive',km})
}
export function canTravel(g,trip){
  if(!trip)return false
  const {next}=provision(g,trip)
  return !!next&&!!cartFor(next,trip.basket).next
}
export function remainingDistance(trip,meters){
  const distance=lengthFor(trip)
  const full=mapped(trip)?tripPath(trip).km*1000:distance
  const m=Math.max(0,Math.ceil(full*(distance-meters)/distance))
  return m>=1000?(Math.ceil(m/100)/10).toLocaleString('nb-NO')+' km':m+' m'
}
export function validTrip(g) {
  const trip=g.trip
  if(trip==null)return true
  const {stage,meters,lane,basket}=trip
  if(trip.paid!=null&&(!Number.isInteger(trip.paid)||stage!=='store'||
    !Array.isArray(basket)||trip.paid<=(trip.packed||0)||trip.paid>basket.length||
    placeFor(stopId(trip))?.type!=='shop'))return false
  if(mapped(trip)){
    const diverted=trip.diverted===true
    const origin=diverted?trip.from:trip.from===homeId?lotId(trip.base):trip.from
    const target=trip.to===homeId?lotId(trip.base):trip.to
    if((trip.diverted!=null||trip.via!=null)&&!diverted)return false
    if(diverted&&(!Number.isInteger(origin)||!placeFor(origin)||!Number.isSafeInteger(trip.km)||
      !validPlace(target)||!tripPath(trip)||trip.km<tripPath(trip).km))return false
    if((trip.base&&((!diverted&&trip.from===lotId(trip.base))||trip.to===lotId(trip.base)))||
      (!diverted&&!validPlace(trip.from))||!validPlace(trip.to)||origin===target||
      (trip.to===homeId)!==(stage==='home')||!Array.isArray(basket)||
      !Number.isInteger(trip.packed)||trip.packed<0||trip.packed>basket.length||
      (!diverted&&trip.from===homeId&&trip.packed!==0)||(stage!=='store'&&basket.length!==trip.packed)||
      !allowedBasket(trip,basket))return false
  }
  const distance=lengthFor(trip)
  if(g.end || !['out','store','home'].includes(stage) || !Array.isArray(basket) ||
    !Number.isFinite(meters) || meters<0 || meters>distance || !Number.isFinite(lane) ||
    Math.abs(lane)>1.04 || (!mapped(trip) && stage==='out' && basket.length) ||
    (stage==='store' && meters!==distance))return false
  return canTravel(project(g).next,trip)
}

export function enterStore(trip) {
  if(trip.stage!=='out' || trip.meters!==lengthFor(trip))return trip
  return {...trip,stage:'store'}
}

export function leaveStore(trip) {
  if(trip.stage!=='store'||pendingShop(trip))return trip
  if(mapped(trip))return travel(trip,homeId)
  const {paid,...old}=trip
  return {...old,stage:'home',meters:0,lane:0}
}

// Varene og turen blir oppdatert i samme lagring ved hjemkomst.
export function deliver(g) {
  if(g.trip?.stage!=='home' || g.trip.meters!==lengthFor(g.trip))return g
  const {trip,...yard}=g
  const result=cartFor(provision(project(yard).next,trip).next,trip.basket)
  if(!result.next)throw Error('Invalid cart')
  return {...yard,plan:result.next.plan}
}
