import {openSuper} from './super-art.js'
import {el} from '../../ui.js'
import {isPurchase,titleOf} from './market.js'
import {stopId,places,homeId,timeLabel,route,isUsed,secondHandLabel} from './places.js'
import {t} from '../i18n.js'
import {shop,preview} from './engine.js'
import {cartFor,loadedCount} from './trip.js'
import {names,errors,months} from './labels.js'
import {itemIcon,toolIcon} from './hive-art.js'

const div=(cls,...args)=>el('div',{class:cls},args)
const strong=label=>el('strong',{},label)
const pair=(label,value)=>div('pair',el('span',{},label),strong(value))
const picture={
  colony:'<svg viewBox="0 0 110 110" aria-hidden="true"><ellipse cx="57" cy="96" rx="45" ry="7" fill="#61322244"/><g stroke="#463929" stroke-width="2" stroke-linejoin="round"><path fill="#cb7831" d="M14 37 40 27 96 34V85L75 96 14 90Z"/><path fill="#ffce6c" d="M14 38 75 45V96L14 90Z"/><path fill="#ffedac" d="M11 37 37 24 99 32 74 47Z"/><path fill="#815033" d="M11 37 74 47 99 32V39L74 54 11 44Z"/><path fill="#524739" d="M23 52 65 57V85L23 80Z"/><path d="M28 54V80M35 54V80M42 54V81M49 55V82M56 56V83M62 56V84" stroke="#958671" stroke-width="3"/><path d="M41 32V19L69 22V35" fill="none" stroke-width="4"/><path d="M81 63 91 56" stroke-width="4"/></g><image href="./bee.svg" x="49" y="1" width="47" height="43"/><image href="./bee.svg" x="13" y="43" width="42" height="40"/></svg>',
  hire:'<svg viewBox="0 0 110 110" aria-hidden="true"><ellipse cx="55" cy="96" rx="45" ry="6" fill="#61322244"/><g stroke="#493321" stroke-width="2.6"><g transform="rotate(-11 50 55)"><rect x="18" y="13" width="64" height="81" rx="6" fill="#c47b3a"/><rect x="25" y="20" width="50" height="67" rx="2" fill="#fffee6"/><path d="M33 36h31M33 47h28M33 58h25M33 69h33" stroke="#ae9668" stroke-linecap="round"/><rect x="38" y="9" width="25" height="15" rx="4" fill="#849d9f"/></g><circle cx="72" cy="70" r="29" fill="#52b9ad"/><circle cx="72" cy="70" r="23" fill="#fffbec"/><path d="M72 54v16l13 6" fill="none" stroke-width="4" stroke-linecap="round"/></g></svg>'
}
export function productArt(type) {
  const block=div('goods-art')
  if(picture[type])block.innerHTML=picture[type]
  else if(type==='hive')block.append(itemIcon('hives'),itemIcon('frames'))
  else if(type==='box'||type==='shallow') {
    block.innerHTML='<svg viewBox="0 0 110 84" aria-hidden="true"><ellipse cx="55" cy="71" rx="47" ry="6" fill="#5a331a33"/>'+openSuper(type)+'</svg>'
  } else block.append(itemIcon('extractor'))
  return block
}

export function cargoLabel(basket) {
  return [...shop.map(type=>{
    const n=basket.filter(k=>k===type||k?.type===type).length
    return n?n+' × '+names[type].toLowerCase():null
  }),...basket.filter(isGoods).map(a=>catalog[a.kind].name),...basket.filter(isPurchase).map(titleOf),...basket.filter(isUsed).map(secondHandLabel)].filter(Boolean).join(' · ')
}

import {catalog,groups,range,offer,equipmentGrade,isGoods,itemTitle,resourceUnit} from './catalog.js'
import {stockOf,remaining,serviceCost,tradeIn} from './equipment.js'
import {illustration} from './product-art.js'

export function art(item){
  if(['hive','box','shallow','hire'].includes(item.art))return productArt(item.art)
  const block=div('goods-art')
  block.innerHTML=illustration(item)
  return block
}
const btn=(label,fn,cls='button subtle',attrs={})=>el('button',{type:'button',class:cls,onclick:fn,...attrs},label)
const span=text=>el('span',{},text)
const matches=(item,kind)=>isGoods(item)&&item.kind===kind
const goodsOrder=(shop,kind)=>({type:'goods',kind,shop})
const simplify=s=>s.toLowerCase().replaceAll('ø','o').replaceAll('å','a').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
// Bruk en linje per vare på kvitteringen, også ved flere like pakker.
export function receiptList(entries,money){
  const rows=new Map()
  for(const entry of entries){
    const item=isGoods(entry)?catalog[entry.kind]:null
    const name=item?.name||(isPurchase(entry)?titleOf(entry):isUsed(entry)?secondHandLabel(entry):names[entry.type]||entry.type)
    const icon=isUsed(entry)?entry.kind:entry.type
    const line=rows.get(name)||{item,icon,count:0,cost:0}
    line.count++
    line.cost+=entry.cost
    rows.set(name,line)
  }
  return div('delivery-lines',Array.from(rows,([name,line])=>div('delivery-row',
    line.item?art(line.item):['box','hive','extractor'].includes(line.icon)?productArt(line.icon):div('cargo-mark',toolIcon('warehouse')),
    span(line.count+' × '+name),strong(money(line.cost)))))
}

export function shopView(base,trip,{change,buy,depart,modal,close,money,hours,duration,openMap}){
  const id=stopId(trip),site=places[id]
  const backTime=route(id,homeId,trip.base).km+' km · '+timeLabel(route(id,homeId,trip.base).seconds)
  let packed=loadedCount(trip)
  let basket=trip.basket.slice(),category='all'
  const goods=range(id)
  const rack=div('rack')
  const ticket=div('receipt-items'),sum=div('receipt-total'),count=strong('')
  const pay=btn('Kjøp',purchase,'button primary pay')
  const home=btn('Kjør hjem',()=>leave(depart),'button subtle shop-home')
  const actions=div('shop-actions',pay,home)
  const pending=()=>basket.length-packed
  const car=div('car-summary')
  const notice=el('p',{class:'cart-notice',role:'status'})
  const budget=div('shop-budget')
  const cartDetails=btn('',showCart,'open-cart')
  const receipt=div('receipt',div('pair',el('h3',{},'Handlekurv'),count),ticket,sum,car,cartDetails,notice,actions)
  const search=el('input',{type:'search',placeholder:'Søk i hele butikken','aria-label':'Søk i hele butikken',oninput:()=>{category='all';filter()}})
  const tabs=div('aisles')
  const counters=div('shop-count')
  const cards=[]
  const categories={all:'Alle',...groups,deals:'Tilbud'}
  const tabList=Object.entries(categories).map(([key,title])=>{
    const button=btn(title,()=>{category=key;search.value='';filter()},'aisle')
    tabs.append(button)
    return {key,button}
  })
  function filter(){
    const term=simplify(search.value.trim())
    let shown=0
    for(const {item,block,listing} of cards){
      block.hidden=!(category==='all'||category===item.group||(category==='deals'&&listing.deal))||
        !simplify(item.name+' '+groups[item.group]+' '+item.detail).includes(term)
      if(!block.hidden)shown++
    }
    for(const {key,button} of tabList)button.setAttribute('aria-pressed',String(category===key))
    counters.replaceChildren(span(shown?shown+' av '+goods.length+' varer':'Ingen treff'),span('Ny levering hver måned'))
    rack.hidden=!shown
  }
  const tally=kind=>basket.slice(packed).filter(a=>matches(a,kind)).length
  function notify(s,error=false){notice.classList.toggle('problem',error);notice.textContent=s}
  function update(list){
    const bill=cartFor(base,list)
    if(!bill.next){notify(errors[bill.error]||t('cartDependency'),true);return false}
    basket=list
    change(basket)
    redraw(bill)
    return true
  }
  function adjust(item,step){
    const list=basket.slice()
    if(step>0)list.push(goodsOrder(id,item.id))
    else{
      const i=list.findLastIndex(x=>matches(x,item.id))
      if(i<packed)return
      list.splice(i,1)
    }
    if(update(list))notify(t('cartStatus',item.name,tally(item.id)))
  }
  function details(item){
    const {next}=cartFor(base,basket)
    const listing=offer(next,id,item.id)
    const {error}=preview(next,goodsOrder(id,item.id))
    const trade=['upgrade','oneMachine'].includes(error)?0:tradeIn(next,item)
    modal(item.name,art(item),el('p',{},item.detail),
      pair('Butikkpris',money(listing.cost)),
      listing.deal?pair('Før tilbud',money(listing.regular)):null,
      trade?pair('Innbytte',money(trade)):null,
      trade?pair('Å betale',money(listing.cost-trade)):null,
      pair('Igjen i butikken',listing.left),item.time?pair('Tidsbruk',duration(item.time)):null,
      item.life?pair('Utstyrsklasse',equipmentGrade(item)):null,
      item.life?pair('Bruk før service',item.life):null,
      item.life?pair('Service',money(serviceCost(item.id))+' · 30 min'):null,
      item.resource?pair('Lager med kurven',stockOf(next,item.resource)+' '+resourceUnit(item.resource)):null,
      next.gear?.[item.id]?pair('Bruk igjen',remaining(next,item.id)):null,
      error?el('p',{class:'hint'},errors[error]):null,
      div('tools',btn('Tilbake',close),btn('Legg i kurven',()=>{adjust(item,1);close()},'button primary',{disabled:!!error})))
  }
  function lineName(a){
    return isGoods(a)?itemTitle(a):isPurchase(a)?titleOf(a):isUsed(a)?secondHandLabel(a):names[a.type]||a.type
  }
  function leave(fn){
    if(pending())return showCart(true)
    close()
    fn()
  }
  function purchase(){
    if(!pending())return
    const result=buy()
    if(!result){notify('Kjøpet kunne ikke fullføres. Sjekk kurven.',true);return}
    packed=loadedCount(result.trip)
    redraw(cartFor(base,basket))
    notify('Kjøpet er lagt i bilen.')
    modal('Kjøp gjennomført',pair('Betalt',money(result.total)),
      receiptList(result.entries,money),
      el('p',{class:'hint'},'Varene er i bilen. De blir tilgjengelige når du kommer hjem.'),
      btn('Kjør hjem · '+backTime,()=>leave(depart),'button primary wide'),
      div('tools',btn('Handle mer',close),btn('Kjør videre',()=>leave(()=>openMap('all')))))
  }
  function showCart(leaving=false){
    const entries=cartFor(base,basket).next.plan.slice(base.plan.length)
    const lines=entries.map((a,i)=>{
      const cut=()=>basket.filter((_,index)=>index!==i)
      const locked=i<packed
      return div('shop-line',strong(lineName(a)),div('pair',span(money(a.cost)),
        locked?span('I bilen'):btn('Ta ut',()=>{if(update(cut()))showCart()},'button flat',
          {'aria-label':'Ta ut '+lineName(a),disabled:!cartFor(base,cut()).next})))
    })
    modal('Handlekurv',leaving?el('p',{class:'hint'},'Du har varer i kurven. Kjøp dem eller tøm kurven før du kjører.'):null,
      pending()?btn(pay.textContent,purchase,'button primary wide'):null,
      lines.length?lines:el('p',{},'Kurven er tom.'),sum.cloneNode(true),
      pending()?btn('Tøm kurven',()=>{if(update(basket.slice(0,packed))){notify('Kurven er tømt.');close()}},'button subtle wide'):null,
      btn('Tilbake til butikken',close,'button subtle wide'),
      pending()?null:btn('Kjør hjem · '+backTime,()=>leave(depart),'button primary wide'))
  }
  for(const item of goods){
    const listing=offer(base,id,item.id)
    const info=btn([art(item),strong(item.name)],()=>details(item),'goods-info',{'aria-label':'Vis '+item.name})
    const minus=btn('−',()=>adjust(item,-1),'',{'aria-label':'Ta ut '+item.name})
    const plus=btn('+',()=>adjust(item,1),'',{'aria-label':'Legg til '+item.name})
    const quantity=strong('0'),status=div('availability'),reason=div('stock-hint')
    const cost=div('price-tag',strong(money(listing.cost)),listing.deal?el('s',{},money(listing.regular)):null)
    const block=div('goods',info,cost,status,div('quantity',minus,quantity,plus),reason)
    if(listing.deal)block.append(div('discount','−20 %'))
    cards.push({item,listing,minus,quantity,plus,status,reason,block,cost})
    rack.append(block)
  }
  function redraw({next}){
    const loaded=cartFor(base,basket.slice(0,packed)).next
    const total=loaded.cash-next.cash
    const time=Math.round((loaded.hours-next.hours)*60)/60
    for(const {item,minus,quantity,plus,status,reason,block,cost} of cards){
      const qty=tally(item.id)
      const listing=offer(next,id,item.id)
      const {error}=preview(next,goodsOrder(id,item.id))
      const trade=['upgrade','oneMachine'].includes(error)?0:tradeIn(next,item)
      const machinePrice=listing.cost-trade
      cost.firstChild.textContent=money(machinePrice)
      quantity.textContent=qty
      minus.disabled=!qty
      plus.disabled=!!error
      status.textContent=listing.left?listing.left+' på lager':'Utsolgt'
      status.classList.toggle('empty',!listing.left)
      reason.textContent=trade?'Med innbytte':({cash:'For lite penger',hours:'For lite tid',owned:qty?'I kurven':'Du har denne',upgrade:qty?'I kurven':'Har tilsvarende',oneMachine:'Slynge valgt',soldOut:''})[error]||''
      reason.hidden=!reason.textContent
      block.classList.toggle('picked',qty>0)
    }
    const lines=new Map()
    for(const [i,a] of next.plan.slice(base.plan.length).entries()){
      if(i<packed)continue
      const name=lineName(a)
      const row=lines.get(name)||{count:0,cost:0}
      row.count++;row.cost+=a.cost;lines.set(name,row)
    }
    ticket.replaceChildren(...(pending()?[...lines].map(([name,item])=>pair(item.count+' × '+name,money(item.cost))):[el('p',{class:'hint'},'Velg varer med +. Trykk på en vare for å se hva den gjør.')]))
    budget.replaceChildren(pair('Igjen',money(next.cash)),strong(hours(next.hours)))
    count.textContent=pending()===1?'1 vare':pending()+' varer'
    car.textContent=packed?'I bilen · '+packed+(packed===1?' vare':' varer'):''
    pay.disabled=!pending()
    pay.textContent=pending()?'Kjøp · '+money(total):'Kjøp'
    home.title='Kjør hjem · '+backTime
    cartDetails.replaceChildren(span('Se kurv ('+pending()+')'),strong(money(total)))
    sum.replaceChildren(pair('Å betale',money(total)),pair('Tidsbruk',duration(time)))
  }
  redraw(cartFor(base,basket))
  filter()
  return div('store-view outfitter',div('storefront',div('shop-name',el('h2',{},site.name+' utstyr'),
    span((id===9?'Nærbutikk':'Faghandel')+' · '+months[base.turn%12+1])),budget),
    div('shop-search',search,btn([toolIcon('map'),'Kjør videre'],()=>leave(()=>openMap('all')),'button subtle route-more')),
    tabs,counters,div('store-grid',rack,receipt))
}
