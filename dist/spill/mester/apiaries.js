import {strength} from './comb.js'
import {grade} from './market.js'
import {stockOf,remaining} from './equipment.js'

import {yards,yardAt} from './world.js'
import {priorLotRoute} from './prior-roads.js'
import {lotRoute,roadBudget} from './places.js'
export {yards}
export const site=h=>h.site??0
export const rented=(g,id)=>id===0||g.leases?.[id]>g.turn
export const atSite=(g,id)=>g.hives.filter(h=>site(h)===id)
export const spots=g=>yards.filter(y=>rented(g,y.id))
export const forage=(h,m,g)=>{const y=yardAt(g,site(h));return y.months.includes(m)?y.gain:1}
export const onHeather=(h,m,g)=>h.away||(yardAt(g,site(h)).kind===5&&[8,9].includes(m))
export const farmNames={lease:'Leie',transfer:'Flytt med varebil',graft:'Omlarving',placeCell:'Celle i Apidea',inspectQueen:'Paringskontroll',installQueen:'Sett inn dronning',sellQueen:'Dronningsalg',sellColony:'Salg av bifolk',discard:'Avslutt avl'}
export const farmErrors={
  emptyLocal:'Flytt en tom kube til samme bigård før du deler.',lease:'Leien kan fornyes i siste måned.',place:'Velg en annen aktiv bigård.',capacity:'Det er ikke nok ledige plasser her.',
  van:'Velg inntil fire kuber fra samme sted, eller tolv med tilhenger.',awayHive:'Kuber på lyngtrekk må komme tilbake først.',
  breedingSeason:'Omlarving er åpen fra mai til juli.',mother:'Velg et friskt bifolk med minst 7 fulle rammer med bier og en etablert dronning.',
  noCup:'Kjøp cellekopper i butikken.',needle:'Du trenger en omlarvingsnål i brukbar stand.',noApidea:'Du trenger en ledig Apidea eller parekassett.',
  stage:'Avlen er ikke på riktig trinn.',target:'Velg en kube med bifolk uten ny dronning denne måneden.',
  expired:'Forny leien først, eller velg en annen plass.',colony:'Velg et friskt bifolk med minst 4 fulle rammer med bier, uten honning eller skattekasser. Behold minst ett bifolk.',
  saleSeason:'Selg bifolk fra mai til august.',different:'Kubene må være i samme bigård.',already:'Denne avlen finnes allerede.'
}
export function farmTitle(a){
  const place=a.site!=null?' · '+yards[a.site].name:''
  const ids=a.ids?.length?' · Kube '+a.ids.join(', '):''
  const tag=a.batch?' · D'+a.batch:''
  return farmNames[a.type]+tag+place+ids
}
export const freeNucs=g=>stockOf(g,'apidea')+(remaining(g,'mating')>0?1:0)-(g.brood||[]).filter(b=>b.stage!=='cell').length
export const drones=(g,id)=>atSite(g,id).filter(h=>strength(h)>=7&&!h.sick&&!h.away).length
export function odds(b,weather){
  return Math.max(15,Math.min(97,[42,70,79][weather]+Math.min(12,b.drones*4)+((b.terrain??yards[b.site]?.kind)===6?15:0)+(b.quality-3)*4+b.bonus))
}
const draw=(g,b,offset)=>{
  let n=g.seed^Math.imul(b.start+11,67577)^Math.imul(b.batch+offset,82529)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return (n^(n>>>16))>>>0
}
function wear(g,id){
  const left=remaining(g,id)
  if(!left)return false
  g.gear[id]={...g.gear[id],left:left-1}
  return true
}
function consume(g,id){
  if(!stockOf(g,id))return false
  g.supplies[id]--
  return true
}
function log(g,h,type,amount){
  h.history=[...h.history,{type,turn:g.turn,amount}]
}
export const queenPrice=(g,b)=>(b.stage==='mated'?240+70*b.stars:230)+Math.min(150,(g.reputation||0)*10)
export function transport(g,from,to,count,network=2){
  const a=from||g.homeLot||0,b=to||g.homeLot||0,home=g.homeLot||0
  const way=network===1?priorLotRoute:lotRoute
  const total=way(home,a).km+way(a,b).km+way(b,home).km
  const bill=roadBudget(total,count>4)
  return {...bill,time:bill.time+count*10/60}
}
export function farmOrder(g,o,e,empty){
  const {type,ids=[],site:id,batch}=o
  const h=g.hives[ids[0]-1],y=yards[id],m=g.turn%12+1
  const b=g.brood.find(q=>q.batch===batch)
  const release=()=>{g.brood=g.brood.filter(q=>q!==b)}
  Object.assign(e,{time:.25,cost:0,site:id,batch})
  if(type==='lease'){
    if(id===g.homeLot||!Number.isInteger(id)||!y?.rent||g.leases[id]>g.turn+1)return 'lease'
    g.leases[id]=Math.max(g.turn,g.leases[id]||0)+12
    e.cost=y.rent
  }else if(type==='transfer'){
    if(!Number.isInteger(id)||!y||!rented(g,id)||!h||site(h)===id)return 'place'
    const list=ids.map(i=>g.hives[i-1])
    if(new Set(ids).size!==ids.length||list.some(x=>!x||site(x)!==site(h))||ids.length>(remaining(g,'trailer')?12:4))return 'van'
    if(list.some(x=>x.away))return 'awayHive'
    if(atSite(g,id).length+ids.length>y.max)return 'capacity'
    if(ids.length>4)wear(g,'trailer')
    e.network=o.network===1?1:2
    const bill=transport(g,site(h),id,ids.length,e.network)
    Object.assign(e,bill,{notes:['Fra '+yardAt(g,site(h)).name,bill.km+' km · '+(ids.length>4?4:3)+' kr/km']})
    for(const x of list){x.site=id;log(g,x,type,y.name)}
  }else if(type==='graft'){
    if(m<5||m>7)return 'breedingSeason'
    if(ids.length!==1||!h||strength(h)<7||h.sick||!h.age||h.away)return 'mother'
    if(!wear(g,'needle'))return 'needle'
    if(!consume(g,'cups'))return 'noCup'
    if(freeNucs(g)<=g.brood.filter(q=>q.stage==='cell').length)return 'noApidea'
    const serial=batch??(g.serial||0)+1
    if(!Number.isSafeInteger(serial)||serial<=(g.serial||0))return 'already'
    e.batch=g.serial=serial
    e.time=wear(g,'cellBar') ? .25 : .5
    const quality=grade(g,h.line)||3
    g.brood.push({batch:serial,start:g.turn,stage:'cell',mother:h.id,quality})
    h.power-=3
    log(g,h,type,'D'+serial)
    e.notes=['1 cellekopp · litt under en halv ramme med bier','Flytt cellen til Apidea før månedsskiftet']
  }else if(type==='sellColony'){
    if(m<5||m>8)return 'saleSeason'
    if(ids.length!==1||!h||strength(h)<4||h.sick||h.away||h.summer+h.heather||h.boxes||g.hives.filter(x=>x.power).length<=1||h.line?.turn===g.turn)return 'colony'
    e.time=1
    e.kind=h.young||h.power<55?'nuc':'folk'
    e.cost=-(e.kind==='nuc'?950:1550)
    log(g,h,type)
    Object.assign(h,empty(h.id,0,h.history))
  }else{
    if(!b)return 'stage'
    if(type==='placeCell'){
      if(!Number.isInteger(id)||b.stage!=='cell'||!y||!rented(g,id))return 'stage'
      if(id&&g.leases[id]<=g.turn+1)return 'expired'
      if(freeNucs(g)<1)return 'noApidea'
      b.site=id
      b.terrain=yardAt(g,id).kind
      b.stage='virgin'
      b.drones=drones(g,id)
      b.bonus=(consume(g,'protector')?4:0)+(wear(g,'incubator')?6:0)+(consume(g,'miniFrame')?3:0)
      e.cost=consume(g,'food')?0:14
      e.time=.5
      e.notes=['1 kg fôr · Dronningen klekkes','Selg uparet nå eller kontroller paring neste måned']
    }else if(type==='inspectQueen'){
      if(b.stage!=='check')return 'stage'
      if(!b.success){
        e.notes=['Paringen mislyktes · kassetten er ledig']
        release()
      }else{
        b.stage='mated'
        b.stars=Math.min(5,Math.max(1,b.quality+draw(g,b,831)%3-1))
        e.notes=['Paret · '+b.stars+' av 5 stjerner']
      }
    }else if(type==='installQueen'){
      if(b.stage!=='mated')return 'stage'
      if(ids.length!==1||!h?.power||!h.age||h.line?.turn===g.turn)return 'target'
      h.line={kind:'bred',turn:g.turn,batch,mother:b.mother,stars:b.stars}
      h.age=0
      h.replaced=true
      log(g,h,type,'D'+batch)
      e.time=.5
      release()
    }else if(type==='sellQueen'){
      if(!['virgin','mated'].includes(b.stage))return 'stage'
      e.kind=b.stage
      const cage=consume(g,'cage')
      e.cost=-queenPrice(g,b)+(cage?0:25)
      e.notes=[b.stars?'Paret · '+b.stars+' av 5':'Uparet',cage?'1 dronningbur fra lager':'Bur inkludert · 25 kr']
      if(b.stars>=4)g.reputation=(g.reputation||0)+1
      release()
    }else if(type==='discard')release()
    else return 'invalid'
    if(['sellQueen','installQueen','discard'].includes(type)||type==='inspectQueen'&&!b.success){
      g.records.push({batch,mother:b.mother,turn:g.turn,stars:b.stars,type,id:h?.id,price:-e.cost})
    }
  }
}
export function nextSeason(g,report){
  const news=[]
  for(const y of spots(g)){
    const id=y.id
    if(!id)continue
    if(g.leases[id]===g.turn+1){
      for(const h of atSite(g,id)){h.site=0;log(g,h,'transfer','Hjemme')}
      delete g.leases[id]
      news.push(y.name+' · Leien utløp. Kubene er hjemme.')
    }else if(g.leases[id]===g.turn+2)news.push(y.name+' · Én måned igjen. Forny under Bigårder.')
  }
  g.brood=g.brood.filter(b=>{
    if(b.stage==='virgin'){
      b.stage='check'
      b.chance=odds(b,report.weather)
      b.success=draw(g,b,0)%100<b.chance
      news.push('D'+b.batch+' · Kontroller paringen i Dronningavl.')
      return true
    }
    if(b.stage==='cell'||(b.stage==='check'&&g.turn>b.start)||(b.stage==='mated'&&g.turn>=b.start+2)){
      news.push('D'+b.batch+(b.stage==='cell'?' · Cellen ble ikke flyttet til Apidea.':' · Fristen gikk ut. Kassetten er ledig.'))
      g.records.push({batch:b.batch,turn:g.turn,mother:b.mother,type:'expired'})
      return false
    }
    return true
  })
  report.news=news
}
