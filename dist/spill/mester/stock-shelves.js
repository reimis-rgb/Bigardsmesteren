import {el} from '../../ui.js'
import {catalog,goods,resourceNames,resourceUnit,isGoods} from './catalog.js'
import {inventoryOf} from './inventory.js'
import {art,productArt} from './shop.js'

const div=(cls,...nodes)=>el('div',{class:cls},nodes)
// Les den faktiske beholdningen. Flere pakningsstørrelser kan fylle samme hylle.
export function shelfItems(g){
  const items=[]
  const {hives,supers}=inventoryOf(g)
  for(const [id,stock] of [['hive',hives],['box',supers]]){
    if(stock.free)items.push({item:catalog[id],name:catalog[id].name,quantity:stock.free+' ledig'+(stock.free===1?'':'e')})
  }
  for(const [key,n] of Object.entries(g.supplies||{})){
    if(!n)continue
    const item=key==='drawn'?catalog.ready:goods.find(a=>a.resource===key)
    if(!item)continue
    const prefix=['labels','glass'].includes(key)?'Til ':''
    const details=key==='food'?'Sukker, vinterfôr og fôrdeig':null
    items.push({item,name:resourceNames[key],quantity:prefix+n+' '+resourceUnit(key),details})
  }
  for(const [id,gear] of Object.entries(g.gear||{})){
    const item=catalog[id]
    if(!item)continue
    items.push({item,name:item.name,quantity:gear.left?gear.left+' av '+item.life+' bruk igjen':'Trenger service'})
  }
  if(g.extractor&&!g.machine)items.push({name:'Honningslynge',quantity:'1 stk.'})
  return items
}
export function shelves(g){
  const items=shelfItems(g)
  const purchases=g.plan.filter(isGoods)
  const latest=new Set(purchases.map(a=>catalog[a.kind]?.resource||a.kind))
  const recent=row=>latest.has(row.item?.resource||row.item?.id)
  items.sort((a,b)=>Number(recent(b))-Number(recent(a)))
  const cards=items.map(row=>div('shelf-card',row.item?art(row.item):productArt('extractor'),
    div('shelf-info',el('strong',{},row.name),el('span',{},row.quantity),
      row.details?el('small',{},row.details):null)))
  return el('section',{class:'warehouse-shelves','aria-label':'Varer på lager'},
    el('h3',{tabIndex:-1},'Varer på lager'),
    items.length?div('shelf-cards',cards):el('p',{class:'hint'},'Ingen ledige varer på hyllene.'))
}
