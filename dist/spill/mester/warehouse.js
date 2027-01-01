import {workingExtractor} from './equipment.js'
import {workshop} from './workshop.js'
import {el} from '../../ui.js'
import {t} from '../i18n.js'
import {C} from './config.js'
import {inventoryOf} from './inventory.js'
import {itemIcon,hiveArt} from './hive-art.js'
import {names} from './labels.js'

export const boxCount=n=>n===1?t('oneSuper'):t('manySupers',n)
const weight=n=>n+' kg'
const strong=text=>el('strong',{},text)
const wrap=(cls,...children)=>el('div',{class:cls},...children)
const heading=text=>el('h3',{},text)
const title=(name,label)=>wrap('stock-label',itemIcon(name),label)
const pair=(label,count)=>wrap('pair',label,strong(count))

function equipmentTable(stock) {
  function line(name,label) {
    const {free,used,total}=stock[name]
    return el('tr',{},
      el('th',{scope:'row'},title(name,label)),
      el('td',{class:'available-count'},free),
      el('td',{},used), el('td',{},total))
  }
  return el('table',{class:'gear-table','aria-label':t('stockGear')},
    el('thead',{},el('tr',{},[t('shop'),t('availableCount'),t('inUse'),t('overall')].map(text=>el('th',{scope:'col'},text)))),
    el('tbody',{},line('hives',t('hives')),line('frames',t('frames')),line('supers',t('supers'))))
}

export const extractorText=owned=>owned?t('own'):t('rent')+C.price.rent+t('perKg')

function stockView(g,api) {
  const stock=inventoryOf(g)
  const {honey,onHives}=stock
  const placement=onHives.length?wrap('placements',
    heading(t('installed')),
    wrap('placement-list',onHives.map(({id,boxes})=>
      wrap('placement',strong(t('hiveLabel')+id),el('span',{},boxCount(boxes)))))):null
  return wrap('stock-view',
    wrap('gear-section',equipmentTable(stock),
      pair(stock.extractor?title('extractor',t('extractor')):t('extractor'),extractorText(workingExtractor(g)))),
    placement,
    wrap('honey-section',
      wrap('pair',heading(t('honeyStock')),strong(weight(honey.total))),
      pair(title('jar',names.summer),weight(honey.summer)),
      pair(title('jar',names.heather),weight(honey.heather))),
    pair(el('span',{},t('notHarvested')),weight(honey.pending)),workshop(g,api))
}

// Les både nåværende og planlagt lager uten å endre månedsplanen.
export function warehouse(game,projected,api,afterPlan=true) {
  if(!game.plan.length) return stockView(game,api)
  const body=el('div',{'aria-live':'polite'})
  function view(after) {
    now.setAttribute('aria-pressed',String(!after))
    future.setAttribute('aria-pressed',String(after))
    body.replaceChildren(stockView(after?projected:game,after?api:null))
  }
  const now=el('button',{type:'button','aria-pressed':'false',onclick:()=>view(false)},t('inStockNow'))
  const future=el('button',{type:'button','aria-pressed':'true',onclick:()=>view(true)},t('plannedStock'))
  view(afterPlan)
  return wrap('stock-switcher',el('div',{class:'view-switch',role:'group','aria-label':t('stockMode')},now,future),body)
}

export function previewStack(before,after) {
  const side=(label,h)=>wrap('stack-stage',el('span',{},label),hiveArt(h),strong(boxCount(h.boxes)))
  return wrap('stack-comparison',side(t('beforeAction'),before),side(t('afterAction'),after))
}
