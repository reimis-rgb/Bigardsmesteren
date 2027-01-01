import {priorRoute,legacyRoute} from './prior-roads.js'
import {validTrip,lengthFor} from './trip.js'
import {C} from './config.js'
import {project, value} from './engine.js'

const version=1
const prefix='bicontrol.bigardsmesteren.v'+version+'.'

export function decode(raw) {
  try {
    const data=JSON.parse(raw)
    const g=data.game
    // Viderefør pågående femårsspill lokalt og ved henting av sikkerhetskopi.
    if(!g.end)g.openEnded=true
    // Behold andelen av turen som er kjørt og beløpet som var satt av til hjemveien.
    const trip=g.trip
    if(trip?.to!=null&&trip.network==null){
      const before=priorRoute(trip.from,trip.to,trip.base)
      if(!before?.km)return null
      const sec=trip.legacyRoad||trip.track==null?legacyRoute(trip.from,trip.to):before.seconds
      delete trip.legacyRoad
      trip.track??=false
      trip.meters=trip.meters/(16*(sec-1))*lengthFor(trip)
      trip.network=2
      if(trip.track&&trip.to!==10)trip.priorReturn=priorRoute(trip.to,10,trip.base).km
    }
    for(const action of g.plan)if(action.type==='transfer'&&!action.network)action.network=1
    if(!g.marketVersion){
      // Behold gamle månedsplaner og handlekurver, også midt på hjemturen.
      g.marketVersion=1
      for(const a of g.plan)if(a.type==='colony'||a.type==='queen')a.legacy=true
      if(g.trip?.basket.includes('colony'))g.trip.basket=g.trip.basket.map(x=>x==='colony'?{type:'colony',legacy:true}:x)
    }
    if (data.version!==version || !Number.isSafeInteger(data.revision) ||
        !Number.isInteger(g.turn) || g.turn<0 || g.turn>g.calendar.length || (g.turn===g.calendar.length && !g.end) ||
        !Array.isArray(g.calendar) || g.calendar.length%C.months!==0 || !g.calendar.length ||
        ![g.ledger,g.years,g.hives,g.plan].every(Array.isArray) ||
        !g.hives.every((h,i)=>h.id===i+1 && Array.isArray(h.history)) ||
        !Number.isFinite(value(g).profit) || project(g).skipped.length || !validTrip(g)) return null
    return data
  } catch { return null }
}

export function store(storage,uid) {
  const key=prefix+(uid?'user.'+encodeURIComponent(uid):'guest')+'.'
  let revision=0
  function latest() {
    return [0,1].map(i=>decode(storage.getItem(key+i))).filter(Boolean)
      .sort((a,b)=>b.revision-a.revision)[0]
  }
  return {
    key,
    load() {
      const current=latest()
      revision=current?.revision??0
      return current || {game:null,best:null}
    },
    save(game,best) {
      if ((latest()?.revision??0)!==revision) throw Error('stale')
      const next=revision+1
      const slot=key+(next%2)
      const raw=JSON.stringify({version,revision:next,game,best})
      // An interrupted/quota-limited write cannot overwrite the last good slot.
      storage.setItem(slot,raw)
      if (storage.getItem(slot)!==raw) throw Error('write')
      revision=next
    }
  }
}
