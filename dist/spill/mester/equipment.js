import {catalog,offer,builds,resourceNames,resourceUnit} from './catalog.js'

export const remaining=(g,id)=>g.gear?.[id]?.left||0
export const stockOf=(g,key)=>g.supplies?.[key]||0
export const serviceCost=id=>Math.ceil(catalog[id].price*.12)
export function gearValue(g,id){
  const part=g.gear?.[id]
  if(!part)return 0
  return Math.round(part.paid*(.25+.25*part.left/catalog[id].life))
}
export const workingExtractor=g=>g.extractor&&(!g.machine||remaining(g,g.machine)>0)
export function tradeIn(g,item){
  if(!item.machine||!g.extractor)return 0
  return g.machine?gearValue(g,g.machine):1600
}
export function supplyOrder(g,order,entry,emptyHive){
  const {kind,shop,type}=order
  const item=catalog[kind]
  if(type==='build'){
    if(!Object.hasOwn(builds,kind))return 'invalid'
    const {parts,time}=builds[kind]
    if(Object.entries(parts).some(([key,n])=>stockOf(g,key)<n))return 'parts'
    for(const [key,n] of Object.entries(parts))g.supplies[key]-=n
    if(kind==='ready')g.supplies.ready=stockOf(g,'ready')+10
    else if(kind==='hive')g.hives.push(emptyHive())
    else g.boxes++
    Object.assign(entry,{cost:0,time,ids:[]})
    return
  }
  if(!item)return 'invalid'
  if(type==='service'){
    if(!item.life||!g.gear?.[kind]||remaining(g,kind)>=item.life)return 'noService'
    g.gear[kind]={...g.gear[kind],left:item.life}
    Object.assign(entry,{cost:serviceCost(kind),time:.5,ids:[]})
    return
  }
  const listing=offer(g,shop,kind)
  if(!listing)return 'unavailable'
  if(!listing.left)return 'soldOut'
  const {cost}=listing
  Object.assign(entry,{cost,time:item.time,shop,ids:[]})
  if(item.machine){
    if(g.extractor&&item.minutes<=(catalog[g.machine]?.minutes??10))return 'upgrade'
    if(g.plan.some(a=>a.type==='goods'&&catalog[a.kind]?.machine))return 'oneMachine'
    entry.trade=tradeIn(g,item)
    entry.cost-=entry.trade
    if(g.machine)delete g.gear[g.machine]
    g.machine=kind
    g.extractor=true
  }
  if(item.life){
    if(g.gear[kind])return 'owned'
    g.gear[kind]={left:item.life,paid:cost}
  }else if(item.resource){
    g.supplies[item.resource]=stockOf(g,item.resource)+item.units
  }else if(kind==='hive')g.hives.push(emptyHive())
  else if(kind==='box')g.boxes++
  else if(kind!=='hire')return 'invalid'
}

export function benefits(g,entry){
  const {type,amount,direct,ids}=entry
  if(type==='sale'&&!direct)return
  if(type==='extract'&&g.machine&&remaining(g,g.machine))g.gear[g.machine]={...g.gear[g.machine],left:remaining(g,g.machine)-1}
  const units=type==='sale'?Math.ceil(amount/5):ids.length
  if(!units)return
  const notes=[]
  function consume(key,max,saving){
    const used=Math.min(stockOf(g,key),max)
    if(!used)return 0
    g.supplies[key]-=used
    notes.push(resourceNames[key]+' · '+used+' '+resourceUnit(key))
    return used*saving
  }
  if(type==='feed')entry.cost-=consume('food',units*10,14)
  if(type==='health')entry.cost-=consume('treat',units,170)
  if(type==='support')entry.cost-=consume('protein',units,100)
  if(type==='split')entry.cost-=consume('cups',units,35)+consume('cage',units,45)
  if(type==='sale'){
    const saved=consume('glass',amount,12)+consume('labels',amount,3)
    entry.packaging=amount*15-saved
    entry.cost-=saved
  }
  let minutes=0
  function wear(id,n){
    const used=Math.min(remaining(g,id),n)
    if(used){
      g.gear[id]={...g.gear[id],left:remaining(g,id)-used}
      if(!remaining(g,id))notes.push(catalog[id].name+' trenger service')
    }
    return used
  }
  let tankNeed=type==='sale'?units:0
  for(const id of Object.keys(g.gear)){
    const item=catalog[id]
    if(item.action===type || (item.machine&&type==='harvest'))minutes+=wear(id,units)*item.minutes
    if(item.capacity&&tankNeed){
      const already=g.plan.reduce((n,a)=>n+(a.tanks?.[id]||0),0)
      const used=wear(id,Math.min(tankNeed,Math.max(0,item.capacity/5-already)))
      if(used){
        entry.tanks={...entry.tanks,[id]:used}
        tankNeed-=used
        minutes+=used*5
      }
    }
  }
  if(minutes){
    entry.time=(Math.round(entry.time*60)-minutes)/60
    notes.push('Utstyret sparer '+minutes+' min')
  }
  if(notes.length)entry.notes=[...(entry.notes||[]),...notes]
}
