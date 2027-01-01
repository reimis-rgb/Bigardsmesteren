import {maintain,workComb,operations,needsWall,slots,strength,unit} from './comb.js'
import {yardAt} from './world.js'
import {roadBudget} from './places.js'
import {farmOrder,farmNames,forage,onHeather,nextSeason,site} from './apiaries.js'
import {supplyOrder,gearValue,benefits,remaining,stockOf} from './equipment.js'
import {C} from './config.js'
import {secondHand,isUsed} from './places.js'
import {wares,marketQuote,qualityFactor} from './market.js'

export const month = g => g.turn % 12 + 1
export const year = g => Math.floor(g.turn / 12) + 1
export const living = g => g.hives.filter(h => h.power > 0)
export const kg = h => h.summer + h.heather
export const space = h => C.baseKg + C.boxKg * h.boxes - kg(h)
export const old = h => h.age >= C.oldAge
export const freeBoxes = g => g.boxes - g.hives.reduce((n,h) => n + h.boxes,0)
export const actions = ['check','add','split','queen','health','move','harvest','remove','feed','support','merge']
export const shop = ['hive','colony','box','extractor','hire']
const clamp = (n,low=0,high=100) => Math.min(high,Math.max(low,n))
const between = (n,a,b) => n >= a && n <= b
const p = C.price

// One independent stream per month and hive. Plan order and herd size never
// change another hive's rolls, or the weather on a replay.
function random(seed) {
  let x = seed | 0
  return () => {
    x = (Math.imul(x,1664525) + 1013904223) | 0
    return (x >>> 0) / 4294967296
  }
}
function calendar(seed) {
  const draw = random(seed)
  const weather = v => v < C.forecastCold ? 0 : v < C.forecastWarm ? 1 : 2
  const days = []
  for (let i=0; i<C.months; i++) {
    const forecast = weather(draw())
    const actual = draw() < C.accuracy ? forecast : weather(draw())
    days.push({forecast,actual,poorHeather:draw()<C.heatherFail,events:Math.floor(draw()*2**32)})
  }
  return days
}

export function bloom(g,actual=false) {
  const m = month(g), spring = g.turn - m + 4
  const april = g.calendar[spring]
  const berry = 7 - (m>4 || actual ? april.actual : april.forecast)
  if (m === berry) return 'raspberry'
  return ['','rest','rest','rest','willow','fruit','meadow','clover','heather','heather','rest','rest','rest'][m]
}

function hive(id, power=0, history=[]) {
  return {id,power,history,rack:null,expanded:0,broodDelta:0,line:null,age:C.queenAge,food:power ? C.feed : 0,boxes:0,summer:0,heather:0,
    pressure:C.initialPressure,sick:false,young:0,away:false,checked:false,replaced:false}
}
export function start(seed) {
  const g = {seed,marketVersion:1,openEnded:true,calendar:calendar(seed),turn:0,cash:C.cash,hours:C.hours,
    boxes:C.supers,gear:{},supplies:{},extractor:false,hives:[hive(1,C.strength),hive(2,C.strength)],
    stock:{summer:0,heather:0},yield:0,harvest:0,losses:0,ledger:[],years:[],plan:[],report:null,end:null}
  for(const h of g.hives)h.insulated=true
  g.startValue = value(g).total
  return g
}

export function replay(previous) {
  const g=start(previous.seed)
  g.calendar=previous.calendar
  g.homeLot=previous.homeLot
  g.comparison={profit:value(previous).profit,harvest:previous.harvest,losses:previous.losses}
  return g
}

export function value(g) {
  const equipment = (g.hives.length*p.hive + g.boxes*p.box + (g.extractor&&!g.machine?p.extractor:0))*C.resale +
    Object.keys(g.gear||{}).reduce((sum,id)=>sum+gearValue(g,id),0)
  const bees = living(g).length * C.liveValue
  const honey = kg(g.stock)*C.stockValue
  const total = g.cash + equipment + bees + honey
  return {cash:g.cash,equipment,bees,honey,total,profit:total-g.startValue}
}

export function swarmRisk(h,m) {
  if (!between(m,5,7) || h.power<C.swarmPower) return 0
  const chance = (space(h)<C.crowdSpace||h.power>=(1+h.boxes)*10*unit ? C.swarmCramped : C.swarmBase) + (old(h)?C.swarmOld:0)
  return h.checked ? chance*C.checkFactor : chance
}
export function winter(h,cold=false) {
  const risks = {weak:strength(h)<Math.ceil(C.weak/unit), food:h.food<C.winterFeed, disease:h.sick,
    pressure:h.pressure>=C.highPressure, old:old(h), cold}
  const risk = h.food===0 ? 1 : C.winterBase + (risks.weak?C.weakRisk:0) +
    (risks.food?C.lowFoodRisk:0) + (risks.disease?C.diseaseRisk:0) +
    (risks.pressure?C.pressureRisk:0) + (risks.old?C.oldRisk:0) + (cold?C.winterPenalty:0)
  return {risk:Math.min(1,risk), causes:Object.keys(risks).filter(k=>risks[k])}
}
export function alerts(g,h) {
  const m = month(g), items = []
  if (!h.power) return items
  if (h.food <= C.consumption[m-1]+C.coldFood || (m>=9 && h.food<C.winterFeed+C.consumption.slice(m-1).reduce((a,b)=>a+b))) items.push('food')
  if (h.sick) items.push('disease')
  if (h.pressure>=C.highPressure) items.push('pressure')
  if (strength(h)<Math.ceil(C.weak/unit)) items.push('weak')
  if (swarmRisk(h,m)>C.swarmBase) items.push('swarm')
  if (between(m,5,10) && kg(h) && (space(h)<C.crowdSpace || m>=9)) items.push('harvest')
  if (between(m,4,8) && !h.boxes) items.push('space')
  if (old(h)) items.push('old')
  return items
}

export const price = (type,direct) =>
  (direct?p.direct-p.packaging:p.wholesale) + (type==='heather'?p.heather:0)

// Planning and execution share this single, transactional reducer. Never write
// through the source snapshot, including when a batch fails on the last hive.
function copy(g) {
  const next={...g,leases:{...g.leases},brood:(g.brood||[]).map(q=>({...q})),records:[...(g.records||[])],
    totals:{...(g.totals??{0:g.yield})},gear:{...g.gear},supplies:{...g.supplies},stock:{...g.stock},hives:g.hives.map(h=>({...h,rack:h.rack?.map(f=>({...f}))??null})),plan:[...g.plan]}
  for(const h of next.hives)maintain(next,h)
  return next
}
function record(g,h,type,amount) {
  h.history = [...h.history,{turn:g.turn,type,amount}]
}
function apply(g,order) {
  const {type,ids=[],amount,kind,direct} = order
  const local = actions.includes(type), m = month(g)
  const n = local ? ids.length : 1
  const entry = {type,ids,kind,direct,amount:type==='sale'?amount:undefined,cost:(p[type]||0)*n,time:C.time[type]*n}
  if (g.end) return 'ended'
  // Bare allerede lagrede kjøp kan fullføres etter de tidligere reglene.
  if ((type==='queen'||type==='colony') && !order.legacy)return 'marketOnly'
  if (local && (!n || new Set(ids).size!==n)) return 'select'
  if (C.season[type] && !between(m,...C.season[type])) return 'season'
  if(Object.hasOwn(operations,type)){
    const problem=workComb(g,order,entry)
    if(problem)return problem
    for(const id of new Set(ids))record(g,g.hives[id-1],type)
  }else if(type==='drive'){
    if(!Number.isSafeInteger(order.km)||order.km<1)return 'invalid'
    Object.assign(entry,roadBudget(order.km))
  }else if (Object.hasOwn(farmNames,type)){
    const problem=farmOrder(g,order,entry,hive)
    if(problem)return problem
  } else if (['goods','service','build'].includes(type)) {
    const problem=supplyOrder(g,order,entry,()=>hive(g.hives.length+1))
    if(problem)return problem
  } else if (type==='sale') {
    if (!['summer','heather'].includes(kind) || !Number.isSafeInteger(amount) || amount<=0 || amount>g.stock[kind]) return 'stock'
    g.stock[kind]-=amount
    entry.cost = -price(kind,direct)*amount
    entry.time = direct ? Math.ceil(amount/C.directKg)*C.time.direct : C.time.wholesale
  } else if (type==='hive') {
    g.hives.push(hive(g.hives.length+1))
  } else if (type==='box') {
    g.boxes++
  } else if (type==='extractor') {
    if (g.extractor) return 'owned'
    g.extractor = true
  } else if (type==='used') {
    const offer=secondHand(g,order.seller).find(a=>a.kind===kind)
    if(!offer)return 'unavailable'
    if(g.plan.some(a=>isUsed(a)&&a.seller===order.seller&&a.kind===kind))return 'reserved'
    if(kind==='hive')g.hives.push(hive(g.hives.length+1))
    else if(kind==='box')g.boxes++
    else if(kind==='extractor'){
      if(g.extractor)return 'owned'
      g.extractor=true
    }else return 'invalid'
    Object.assign(entry,offer,{ids:[]})
  } else if (type==='market') {
    const {offer,h,error}=marketQuote(g,order)
    if(error)return error
    const {seller,cost,time}=offer
    const line={turn:g.turn,seller,kind}
    if(wares[kind].empty){
      const nuc=kind==='nuc'
      Object.assign(h,hive(h.id,nuc?32:C.newStrength,h.history))
      if(nuc){h.age=0;h.young=C.youngMonths}
    }else{
      h.age=0
      h.replaced=true
    }
    h.line=line
    h.history=[...h.history,{type,...line}]
    Object.assign(entry,line,{ids:[h.id],cost,time})
  } else if (type==='colony') {
    const empty = g.hives.find(h=>!h.power)
    if (!empty) return 'empty'
    Object.assign(empty,hive(empty.id,C.newStrength,empty.history))
    record(g,empty,type)
    entry.ids = [empty.id]
  } else if (local) {
    if (type==='merge' && n!==2) return 'pair'
    for (const id of ids) {
      const h = g.hives[id-1]
      if (!h?.power) return 'living'
      if (g.plan.some(a=>a.type===type && a.ids.includes(id))) return 'duplicate'
      if (type==='merge' && g.plan.some(a=>a.ids.includes(id))) return 'busy'
    }
    for (const id of ids) {
      const h = g.hives[id-1]
      switch(type) {
        case 'check': h.checked=true; if(order.physical)entry.physical=true; break
        case 'add':
          if (!freeBoxes(g)) return 'boxes'
          if (h.boxes>=C.maxBoxes) return 'full'
          h.boxes++
          break
        case 'remove':
          if (!h.boxes) return 'noBox'
          if (space(h)<C.boxKg) return 'filled'
          h.boxes--
          break
        case 'split': {
          if (strength(h)<C.splitMin/unit || h.young) return 'strength'
          const empty = g.hives.find(x=>!x.power&&site(x)===site(h))
          if (!empty) return 'emptyLocal'
          const share = Math.round(h.power*C.splitShare)
          const from=order.i??h.rack.findIndex(f=>f.brood)
          if(order.i!=null&&(!Number.isInteger(from)||from<0||from>=slots(h)||!h.rack[from].brood||h.rack[from].key!==order.key))return 'badFrame'
          if(order.i!=null)Object.assign(entry,{i:from,key:order.key})
          Object.assign(empty,hive(empty.id,share,empty.history),{
            age:0,young:C.youngMonths,food:Math.floor(h.food/2),pressure:h.pressure,sick:h.sick})
          h.power-=share
          h.food-=empty.food
          maintain(g,empty)
          if(from>=0){
            const to=Math.floor(slots(empty)/2)
            const source=h.rack[from],blank=empty.rack[to]
            // Leave the mother queen and harvest accounts with the mother hive.
            h.rack[from]={...blank,brood:0,pollen:false,drone:false,summer:source.summer,heather:source.heather}
            empty.rack[to]={...source,summer:0,heather:0}
            empty.queenKey=source.key
            entry.notes=['Yngelramme '+(from+1)+' til kube '+empty.id]
          }
          entry.cost+=p.queen
          record(g,empty,'daughter',id)
          break
        }
        case 'queen':
          if (!h.age) return 'newQueen'
          h.age=0
          h.line=null
          h.replaced=true
          break
        case 'health':
          h.pressure=clamp(h.pressure-C.healthDrop)
          h.sick=false
          break
        case 'move':
          if (onHeather(h,m,g)) return 'away'
          h.away=true
          break
        case 'harvest':
          if (!kg(h)) return 'noHoney'
          entry.amount=(entry.amount||0)+kg(h)
          if (!g.extractor || (g.machine&&ids.indexOf(id)>=remaining(g,g.machine))) entry.cost+=p.rent*kg(h)
          for (const k of ['summer','heather']) {
            g.stock[k]+=h[k]
            h[k]=0
          }
          break
        case 'feed': h.food+=C.feedKg; break
        case 'support':
          if (strength(h)>Math.floor(C.supportMax/unit)) return 'strong'
          h.power+=C.supportGain
          break
        case 'merge': {
          const other = g.hives[ids[1]-1]
          if (kg(other)) return 'filled'
          if(site(h)!==site(other))return 'different'
          if (other.away!==h.away) return 'location'
          h.power=clamp(h.power+other.power)
          h.food+=other.food
          if(other.age<h.age)h.line=other.line??null
          h.age=Math.min(h.age,other.age)
          h.pressure=Math.max(h.pressure,other.pressure)
          h.sick ||= other.sick
          h.young=Math.min(h.young,other.young)
          record(g,other,'merged',h.id)
          Object.assign(other,hive(other.id,0,other.history))
          entry.time=C.time.merge
          break
        }
      }
      record(g,h,entry.physical?'physical':type)
      if (type==='merge') break
    }
  } else if (type!=='hire') return 'invalid'
  for(const h of g.hives)maintain(g,h)
  benefits(g,entry)
  if (entry.cost>g.cash) return 'cash'
  if (Math.round(entry.time*60)>Math.round(g.hours*60)) return 'hours'
  if(order.legacy)entry.legacy=true
  g.cash-=entry.cost
  g.hours=Math.round((g.hours-entry.time)*60)/60
  g.plan.push(entry)
  return null
}

export function preview(projected,order) {
  const next=copy(projected)
  const error=apply(next,order)
  return error ? {error} : {next,entry:next.plan.at(-1)}
}

export function project(g,orders=g.plan) {
  const next=copy(g)
  next.plan=[]
  const skipped=[]
  for (const order of orders) {
    const result=preview(next,order)
    if (result.error) skipped.push(order)
    else Object.assign(next,result.next)
  }
  return {next,skipped}
}

export function plan(g,order) {
  const result=preview(project(g).next,order)
  return result.error ? result : {game:{...g,plan:result.next.plan}}
}

export function remove(g,index) {
  if(g.plan[index]?.type==='drive')return {game:g,skipped:[]}

  const {next,skipped}=project(g,g.plan.filter((_,i)=>i!==index))
  if(skipped.some(a=>a.type==='drive'))return {game:g,skipped:[],locked:true}
  return {game:{...g,plan:next.plan},skipped}
}

function simulate(g,h,report) {
  const m=month(g), day=g.calendar[g.turn], weather=day.actual
  const draw=random(day.events ^ Math.imul(h.id,0x9e3779b1))
  const infection=draw(), swarm=draw(), loss=draw()
  const row={id:h.id,events:[],production:0,before:h.power,framesBefore:strength(h)}
  const note = type => row.events.push(type)
  const cold = weather===0
  h.pressure=clamp(h.pressure+C.healthRise+(between(m,5,8)?C.healthSummer:0))
  if (!h.sick && infection<(h.pressure>=C.highPressure?C.diseaseHigh:C.disease)) {
    h.sick=true
    note('infection')
  }
  const swarmed=swarm<swarmRisk(h,m)
  if (swarmed) {
    h.power=Math.round(h.power*(1-C.swarmLoss))
    note('swarmed')
  } else if (h.checked) note('checked')
  const heather=onHeather(h,m,g)
  const crop=heather?'heather':'summer'
  const potential=heather ? C.heather[m-8]*(day.poorHeather?C.heatherPoor:1)
    : (yardAt(g,site(h)).kind===3&&m===4?2:C.nectar[m-1])+(report.bloom==='raspberry'?C.raspberry:0)
  const factor=qualityFactor(g,h)
  const mating=h.line?.kind==='virgin' && h.line.turn===g.turn
  const amount=mating?0:Math.round(potential*forage(h,m,g)*C.weatherYield[weather]*(h.power/100)*factor*
    (h.young?C.youngYield:1)*(h.replaced?C.queenYield:1)*(old(h)?C.oldYield:1)*
    (swarmed?C.swarmYield:1)*(h.sick?C.sickYield:1))
  row.production=Math.min(space(h),amount)
  row.crop=crop
  if (amount>row.production) note('cramped')
  if (heather) note(day.poorHeather?'poorHeather':'away')
  if (mating)note('mating')
  else if (h.replaced) note('replaced')
  if (h.young) note('young')
  if (potential && old(h)) note('old')
  if (h.sick) note('disease')
  h[crop]+=row.production
  row.site=site(h)
  g.totals[row.site]=(g.totals[row.site]||0)+row.production
  g.yield+=row.production
  report.production[crop]+=row.production

  const chill=cold&&needsWall(h)&&(!h.insulated||slots(h)>strength(h))
  if(chill)note('chill')
  const need=(chill?1:0)+C.consumption[m-1]+(cold && !between(m,4,9)?C.coldFood:0)
  h.food+=C.forage[m-1]-need
  const hungry=h.food<0
  if (hungry) note('hungry')
  h.food=Math.max(0,h.food)
  let growth=C.growth[m-1]+(h.broodDelta||0)*3+(h.young?C.youngGrowth:0)+(h.checked?C.checkGrowth:0)
  h.broodDelta=0
  if (growth>0) growth*=factor*(cold?C.coldGrowth:1)*(old(h)?C.oldGrowth:1)
  h.power=clamp(h.power+Math.round(growth)-(h.sick?C.diseaseLoss:0)-(hungry?C.hungerLoss:0),1)
  h.age++
  h.young=Math.max(0,h.young-1)
  h.checked=h.replaced=false
  if (m===9) h.away=false
  if (m===12) {
    const {risk,causes}=winter(h,cold)
    if (loss<risk) {
      row.loss=causes
      record(g,h,'lost')
      g.losses++
      Object.assign(h,hive(h.id,0,h.history))
    } else {
      h.power=Math.max(1,h.power-C.winterLoss)
      note('winter')
    }
  }
  row.after=h.power
  row.framesAfter=strength(h)
  report.hives.push(row)
}

export function accounts(g,y) {
  const rows=g.ledger.filter(r=>year(r)===y)
  const income=rows.reduce((n,r)=>n+Math.max(r.change,0),0)
  const expense=rows.reduce((n,r)=>n+Math.max(-r.change,0),0)
  return {income,expense,net:income-expense}
}

function book(g,entry) {
  const {type,ids,kind,direct,amount,cost}=entry
  if (type==='harvest'||type==='extract') g.harvest+=amount
  if (!cost) return
  const packaging=direct ? (entry.packaging??p.packaging*amount) : 0
  g.ledger.push({turn:g.turn,type,ids,kind,amount,direct,change:-cost+packaging,
    ...(Object.hasOwn(farmNames,type)?{site:entry.site,batch:entry.batch}:{}),
    ...(type==='drive'?{km:entry.km}:{}),
    ...(type==='goods'?{shop:entry.shop}:{}),
    ...(type==='market'||type==='used'?{seller:entry.seller}:{})})
  if (packaging) g.ledger.push({turn:g.turn,type:'packaging',kind,amount,change:-packaging})
}

// Ved vintertap kan spilleren vente til juni og kjøpe en avlegger.
export function recoverable(g) {
  const saved=Math.min(kg(g.stock),stockOf(g,'glass'))*12+Math.min(kg(g.stock),stockOf(g,'labels'))*3
  return living(g).length>0 || g.cash+saved+g.stock.summer*price('summer',true)+
    g.stock.heather*price('heather',true)>=wares.nuc.price
}

export function finish(g,expectedTurn) {
  if (g.trip || g.end || g.turn!==expectedTurn) return g
  const {next,skipped}=project(g)
  if (skipped.length) throw Error('Invalid plan')
  next.ledger=[...g.ledger]
  for (const entry of next.plan) book(next,entry)
  const report={turn:g.turn,weather:g.calendar[g.turn].actual,bloom:bloom(g,true),
    production:{summer:0,heather:0},harvest:next.harvest-g.harvest,net:next.cash-g.cash,hives:[]}
  for (const h of living(next)) simulate(next,h,report)
  nextSeason(next,report)
  delete next.visitedStalls
  next.report=report
  next.plan=[]
  next.hours=C.hours
  next.turn++
  for(const h of next.hives)maintain(next,h)
  if (!recoverable(next)) next.end='bankrupt'
  else if (next.turn===next.calendar.length){
    next.calendar=[...next.calendar,...calendar(next.seed^Math.imul(next.turn,37783))]
  }
  if (month(g)===12 || next.end) {
    const y=year(g), last=g.years.at(-1)
    next.years=[...g.years,{year:y,...accounts(next,y),...value(next),count:living(next).length,
      harvest:next.harvest-(last?.totalHarvest||0),totalHarvest:next.harvest,
      losses:next.losses-(last?.totalLosses||0),totalLosses:next.losses}]
  }
  return next
}
