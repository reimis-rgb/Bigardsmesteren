import {slots} from './comb.js'
import {shelves} from './stock-shelves.js'
import {catalog} from './catalog.js'
import {workingExtractor,remaining} from './equipment.js'
import {el} from '../../ui.js'
import {t} from '../i18n.js'
import {C} from './config.js'
import {inventoryOf} from './inventory.js'
import {living,month,kg} from './engine.js'
import {names,months} from './labels.js'
import {itemIcon,toolIcon} from './hive-art.js'
import {drawRoom,sectionOf} from './room-art.js'

const div=(cls,...args)=>el('div',{class:cls},args)
const strong=s=>el('strong',{},s)
const hint=s=>el('p',{class:'hint'},s)
const row=(a,b)=>div('pair',a,strong(b))
const weight=n=>n+' kg'
const button=(text,onclick,cls='subtle')=>el('button',{type:'button',class:'button '+cls,onclick},text)

export function equipmentRows(g,type){
  if(type==='supers')return inventoryOf(g).onHives.map(h=>[h.id,h.boxes])
  return living(g).map(h=>[h.id,type==='frames'?slots(h):1])
}

export function readyHives(g){
  return living(g).filter(h=>kg(h)>0)
}

export function roomView(game,projected,room,after,spun,api) {
  const {open,modal,close,drive,sell,overview,quote,commit,money,duration}=api
  const working=after || !game.plan.length
  const g=working?projected:game
  const stock=inventoryOf(g)
  const {honey,extractor}=stock
  const wash=room==='spinning'
  const other=wash?'warehouse':'spinning'
  const usable=workingExtractor(g)
  const rent=g.machine?catalog[g.machine].name+(usable?'':' · Trenger service'):extractor?t('buyExtractor'):t('rented',C.price.rent)
  const home=button(t('toYardPlay'),()=>open(null),'subtle')
  const head=div('room-head',el('h2',{tabIndex:-1},toolIcon(room),t(room)),home)
  const scene=div('room-interior'+(spun && usable?' extracting':''))
  scene.innerHTML=drawRoom(stock,month(g),wash)
  const door=button(el('span',{},t(other)),()=>open(other,after),'room-object passage')
  scene.append(door)

  const shopButton=()=>button(t('driveShop'),drive,'primary')
  const back=()=>button(t('back'),close)
  function inspect(type,quantity){
    const art=div('gear-detail')
    const result=div('shelf-zoom',art)
    const pageTitle=el('strong',{'aria-live':'polite'})
    let page=0
    const prev=button(t('prevShelf'),()=>view(page-1))
    const next=button(t('nextShelf'),()=>view(page+1))
    function view(index){
      const section=sectionOf(type,quantity,index)
      page=section.page
      art.innerHTML=section.svg
      prev.disabled=page===0
      next.disabled=page+1===section.pages
      pageTitle.textContent=t('shelfPage',page+1,section.pages)
      if(section.pages>1 && !pageTitle.parentNode)result.append(div('shelf-nav',prev,pageTitle,next))
    }
    view(0)
    return result
  }
  function equipment(type){
    const qty=stock[type]
    const rows=equipmentRows(g,type)
    modal(t(type),inspect(type,qty.free),div('room-gear',div('stack',row(t('availableCount'),qty.free),
      row(t('inUse'),qty.used),row(t('overall'),qty.total))),
      type!=='supers'?hint(t('frameUnit',C.frames)):null,
      rows.length?el('h3',{},t('inUse')):null,
      rows.length?div('placement-list',rows.map(([id,n])=>div('placement',strong(t('hiveLabel')+id),el('span',{},n+' '+t('pcs'))))):null,
      div('tools',back(),working?shopButton():null))
  }
  function showHoney(){
    modal(t('honeyStock'),div('honey-section',row(names.summer,weight(honey.summer)),
      row(names.heather,weight(honey.heather)),row(t('overall'),weight(honey.total))),
      row(t('notHarvested'),weight(honey.pending)),
      div('tools',back(),working?button(t('sale'),sell,'primary'):null))
  }
  function showExtractor(){
    modal(t('extractor'),div('machine-info',itemIcon('extractor'),strong(rent)),
      g.machine?row('Bruk igjen',remaining(g,g.machine)):null,
      hint(usable?t('noRent'):'Utfør service under Se beholdning på lageret. Inntil da leier du slynge for 12 kr/kg.'),back(),
      working?button(names.harvest,harvest,'primary wide'):null)
  }
  function harvest(){
    const choices=readyHives(g)
    const [first,last]=C.season.harvest
    const dates=t('available')+months[first].toLowerCase()+'–'+months[last].toLowerCase()+'.'
    if(!choices.length || month(g)<first || month(g)>last){
      modal(names.harvest,el('p',{},choices.length?dates:t('noRipe')+' '+dates),row(t('ripe'),weight(honey.pending)),back())
      return
    }
    const ids=new Set(choices.map(h=>h.id))
    const result=div('inventory')
    function refresh(){
      if(!ids.size){result.replaceChildren(hint(t('selectHives')));return}
      const order={type:'harvest',ids:[...ids]}
      const {entry,next,reason,label}=quote(order)
      if(!entry){result.replaceChildren(hint(reason));return}
      result.replaceChildren(row(t('harvestTotal'),weight(entry.amount)),
        row(t('costTime'),label),...(entry.notes?.length?[hint(entry.notes.join(' · '))]:[]),row(t('after'),money(next.cash)+' · '+duration(next.hours)),
        button(t('spinNow'),()=>commit(order),'primary wide'))
    }
    const buttons=choices.map(h=>{
      const control=button([strong(t('hiveLabel')+h.id),el('span',{},weight(kg(h)))],()=>{
        if(ids.has(h.id))ids.delete(h.id)
        else ids.add(h.id)
        control.setAttribute('aria-pressed',String(ids.has(h.id)))
        refresh()
      })
      control.setAttribute('aria-pressed','true')
      return control
    })
    refresh()
    modal(names.harvest,el('p',{},usable?rent:t('outsideRent',C.price.rent)),hint(t('chooseHarvest')),div('select-hives harvest-picks',buttons),
      hint(t('spinPlan')),result)
  }
  function spot(type,text,access,cb){
    const control=button(el('span',{},text),cb,'room-object '+type)
    control.setAttribute('aria-label',access)
    scene.append(control)
  }
  if(wash){
    if(extractor)spot('drum',t('extractor'),t('extractor')+' · '+rent,showExtractor)
    else if(working)spot('vacant',t('shopForExtractor'),t('shopForExtractor'),()=>{
      modal(t('buyExtractor'),hint(t('emptySpinBay')),hint('Velg blant to manuelle og tre elektriske modeller i Fjellby. Fjordvik har de to manuelle.'),
        row(t('time'),duration(C.time.extractor)),hint(t('outsideRent',C.price.rent)),
        div('tools',back(),shopButton()))
    })
    spot('jars',weight(honey.total),t('honeyStock')+' · '+weight(honey.total),showHoney)
  }else{
    for(const [type,one,many] of [['supers','singleBox','multipleBoxes'],['frames','singleFrame','frameCount'],['hives','singleHive','hiveCount']]){
      const n=stock[type].free
      const text=n===1?t(one):t(many,n)
      spot(type,text,text+' · '+t('availableCount'),()=>equipment(type))
    }
  }
  const tabs=game.plan.length?el('div',{class:'view-switch',role:'group','aria-label':t('stockMode')},
    [false,true].map(future=>el('button',{type:'button','aria-pressed':String(future===after),
      onclick:()=>{if(future!==after)open(room,future)}},future?t('plannedStock'):t('inStockNow')))):null
  const actions=wash?div('room-actions',button(usable?names.harvest:t('rentExternal'),harvest,'primary'),button(t('sale'),sell)):
    div('room-actions',button(t('stockDetails'),overview),shopButton())
  const caption=wash?div('room-facts',strong(t('waiting',honey.pending)),el('span',{},rent)):
    el('p',{class:'room-caption'},stock.frames.free?t('touchGear'):t('busyFrames',stock.frames.used))
  return div('room-page',head,scene,
    div('room-bottom',tabs,caption),
    wash?null:shelves(g),
    wash && !extractor && !spun?el('p',{class:'room-caption'},projected.extractor?t('plannedMachine'):t('emptySpinBay')):null,
    spun?el('p',{class:'spin-confirm',role:'status'},usable?t('spinAdded',spun):t('externalDone',spun)):null,
    working?actions:div('room-now',hint(t('nowOnly')),button(t('showAfter'),()=>open(room,true),'primary')))
}
