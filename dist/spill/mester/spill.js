import {inspectHive} from './inspection.js'
import {strengthText,strength,slots,needsWall,wallName,coverage} from './comb.js'
import {farmUI} from './farm-ui.js'
import {farmTitle,farmNames,farmErrors,site,spots,atSite,yards,rented} from './apiaries.js'
import { t } from "../i18n.js";
import {el} from '../../ui.js'
import {isGoods,itemTitle,builds,catalog} from './catalog.js'
import {C} from './config.js'
import {start,replay,finish,project,preview,remove,month,year,kg,bloom,living,space,freeBoxes,
  old,alerts,swarmRisk,winter,actions,price,value,accounts} from './engine.js'
import {profileUI,directory} from './profiles.js'
import {account} from './account-ui.js'
import {claimIds} from './world.js'
import {store,decode} from './storage.js'
import {hiveArt,toolIcon} from './hive-art.js'
import {signNames} from './junctions.js'
import {driving} from './driving.js'
import {marketView,bookLine,queenBook,rating} from './market-ui.js'
import {isPurchase,purchases,sellers,wares,dueNow,titleOf} from './market.js'
import {checkout,pendingShop,canTravel,provision,cartFor,enterStore,leaveStore,deliver,travel,allowedBasket,mapped} from './trip.js'
import {placeFor,route,timeLabel,stopId,homeId,isUsed,secondHandLabel} from './places.js'
import {mapView} from './map-view.js'
import {shopView,cargoLabel,receiptList} from './shop.js'
import {roomView} from './rooms.js'
import {warehouse,previewStack} from './warehouse.js'
import {landscape,season} from './landscape.js'
import {months,blooms,weather,names,effects,errors,concerns,events,rules} from './labels.js'

const main=document.querySelector('main')
const dialog=document.querySelector('#game-dialog')
const footer=document.querySelector('#save')
const number=new Intl.NumberFormat('nb-NO')
const money=n=>number.format(n===0?0:n)+t("currency")
const hours=n=>{
  const min=Math.round(Math.abs(n)*60)
  return (n<0?'−':'')+(!min||min%60===0?number.format(min/60)+' t':(min>=60?Math.floor(min/60)+' t ':'')+min%60+' min')
}
const duration=n=>n<0?'+'+hours(-n):hours(n)
const date=g=>months[month(g)]+t("yearLabel")+year(g)
let uid='lokalt',profiles
try{profiles=directory(localStorage);uid=profiles.last()}catch{}
const occupied=()=>profiles?.occupied(uid)||{}
const selectedProfile=()=>profiles?.read().find(p=>p.id===uid)
function switchTo(id,play=true){
  close()
  uid=id
  profiles.select(id)
  mapFilter=null;focusYard=null;room=null
  load()
  playing=play
  render()
  window.scrollTo(0,0)
}
function cloud(){
  account({modal,close,snapshot:()=>game?{profile:selectedProfile()||null,game,best}:null,restore:s=>{
    const data=decode(JSON.stringify({...s,version:1,revision:1}))
    if(!data||s.profile&&(!/^[a-f0-9-]{36}$/.test(s.profile.id)||s.profile.homeLot!==data.game.homeLot))throw Error('invalid')
    const id=s.profile?.id||'lokalt'
    const other=profiles.occupied(id)
    if(claimIds(project(data.game).next).some(i=>other[i]))throw Error('occupied')
    if(s.profile&&!profiles.read().some(p=>p.id===id))profiles.save(s.profile,data.game,data.best)
    else{
      const target=store(localStorage,id)
      target.load()
      target.save(data.game,data.best)
    }
    switchTo(id)
  }})
}
const players=profileUI({modal,close,db:profiles,active:()=>uid,switchTo,cloud,newGame:p=>{
  const initial=start(crypto.getRandomValues(new Uint32Array(1))[0])
  profiles.save(p,{...initial,homeLot:p.homeLot,worldId:p.worldId,playerId:p.id})
  switchTo(p.id)
}})
let db,game,best,saved=true,playing=false,projected

function load() {
  try {
    db=store(localStorage,uid)
    const data=db.load()
    game=data.game
    best=data.best
    saved=true
  } catch { saved=false }
}
function status() {
  footer.textContent=saved ? t("saveStatus") : t('failed')
  footer.classList.toggle('danger',!saved)
}
function persist(next) {
  game=next
  if (game.end==='complete') best=Math.max(best??-Infinity,value(game).profit)
  try {
    db.save(game,best)
    saved=true
  } catch(e) {
    if (e.message==='stale') return location.reload()
    saved=false
  }
  status()
}
function update(next) {
  persist(next)
  playing=true
  render()
}
function reloadIfChanged() {
  try {
    if (saved && db) {
      const current=db.load()
      if (JSON.stringify(game)!==JSON.stringify(current.game)) {
        dialog.close()
        mapFilter=null
        game=current.game
        best=current.best
        render()
      }
    }
  } catch { saved=false; status() }
}
window.addEventListener('pageshow',reloadIfChanged)
window.addEventListener('storage',e=>{
  if (!e.key || (db && e.key.startsWith(db.key))) reloadIfChanged()
})

const box=(cls,...content)=>el('div',{class:cls},...content)
const heading=text=>el('h2',{},text)
const sub=text=>el('h3',{},text)
const strong=text=>el('strong',{},text)
const hint=text=>el('p',{class:'hint'},text)
const action=(text,onclick,cls='subtle',attrs={})=>el('button',{type:'button',class:'button '+cls,onclick,...attrs},text)
const row=(a,b)=>box('pair',el('span',{},a),strong(b))
const details=(label,...rest)=>el('details',{},el('summary',{},label),rest)
function close(){dialog.close()}
const icon=(symbol,text)=>box('inline',el('span',{'aria-hidden':'true'},symbol),text)
function modal(title,...content) {
  dialog.replaceChildren(el('button',{type:'button',class:'dialog-close','aria-label':t('close'),onclick:close},'×'),
    el('h2',{id:'dialog-heading',tabIndex:-1},title),...content.flat(Infinity).filter(node=>node!=null))
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop=0
  dialog.querySelector('h2').focus({preventScroll:true})
}
let focusYard=null
const farms=farmUI({occupied,get:()=>projected,modal,quote,commit,money,hours,summary,map:openMap,
  view:id=>{focusYard=id;close();mapFilter=null;room=null;render();window.scrollTo(0,0)},
  hive:id=>hiveDialog([id])})
function showRules() {
  modal(t('rules'),sub('Kart og kjøring'),hint('Melliferadalen dekker 50 × 50 km med 100 startplasser ved veikryss. Dra kartet med én finger, zoom med to eller søk etter et sted, et nummer eller en spiller. GPS-en foreslår veien i blått. Velg neste sving med pilene på veien, Venstre og Høyre, piltastene eller skiltene. Trykk «Stopp ved» for å besøke stedet pilen viser. Gult viser ditt valg. Uten valg kjører bilen rett fram eller venter i T-kryss. Ved feilkjøring finner GPS-en en ny rute til målet hvis du har nok tid og penger. Trykk på stedsnavnet for å stoppe og besøke et annet sted. På PC styrer du med ← ↑ → eller 1, 2 og 3. Hold ↑ for å velge rett fram og gi gass. W gir gass uten å endre retning. Hold ↓ eller Brems for å bremse. Ett sekund etter at bilen har stoppet, begynner den å rygge. Hold inne for å rygge gjennom kryssene helt til starten av etappen. Slipp for å stoppe. Med R eller «Rygg til …» stopper bilen automatisk før forrige kryss. Bruk 0 for å stoppe ved stedet. Skiltene viser navn på lokale spillere. Ved fri kjøring tar 1 km fem sekunder. Hver kilometer bruker ett arbeidsminutt og koster 3 kr, eller 4 kr med tilhenger. Ledige plasser deles mellom profiler på denne enheten.'),sub('Flere bigårder'),hint('Velg Bigårder for å leie plass i tolv måneder og flytte kuber med varebilen. Hver plass har eget trekk og produksjonsregnskap. Forny siste måned eller få kubene tilbake.'),sub('Dronningavl'),hint('Kjøp Apidea, cellekopper og omlarvingsnål. Velg avlsdronning i mai, juni eller juli. Sett cellen i kassetten samme måned og kontroller paring neste måned.'),...rules.flatMap(([label,body])=>[sub(label),el('p',{},body)]),action(t("toGame"),close,'primary wide'))
}
document.querySelector('#show-rules').onclick=showRules

function begin(same=false) {
  if(!same&&profiles)return players.register()
  if(same&&game?.homeLot&&occupied()[game.homeLot])return players.register()

  const launch=()=>{
    close()
    focusYard=null;update(same?replay(game):start(crypto.getRandomValues(new Uint32Array(1))[0]))
    window.scrollTo(0,0)
  }
  if (game && !game.end) {
    modal(t("replace"),el('p',{},t("replaceHint", date(game))),
      box('tools',action(t("cancel"),close),action(t("restart"),launch,'primary')))
  } else launch()
}
function scene(m,hives) {
  const yard=box('yard '+season(m))
  yard.innerHTML=landscape(m)
  const image=()=>el('img',{src:'./spill/mester/kube.svg',alt:''})
  if (!hives) {
    yard.classList.add('cover')
    const backdrop=yard.querySelector('svg')
    if (document.body.classList.contains('home')) {
      backdrop.setAttribute('preserveAspectRatio','none')
      const sun=backdrop.querySelectorAll('circle[cx="494"]')
      const fitSun=()=>{
        if(!backdrop.isConnected) return observer.disconnect()
        const ratio=(backdrop.clientHeight/320)/(backdrop.clientWidth/720)
        if(Number.isFinite(ratio) && ratio>0) {
          for(const circle of sun) {
            circle.setAttribute('transform','translate(494 68) scale('+Math.min(1,ratio)+' '+Math.min(1,1/ratio)+') translate(-494 -68)')
          }
        }
      }
      const observer=new ResizeObserver(fitSun)
      observer.observe(backdrop)
    }
    yard.append(box('cover-hives',image(),image()))
  } else {
    const levels=Math.max(0,...hives.map(h=>h.boxes))
    const rowOfHives=box('hives',...hives.map(h=>{
      const warning=alerts(projected,h)[0]
      const text=!h.power?t("emptyHive"):warning?concerns[warning]:h.away?t("heather"):h.young?t("newSplit"):t("healthyColony")
      return el('button',{type:'button','data-hive':h.id,class:h.power?'':'empty',onclick:()=>hiveDialog([h.id])},
        hiveArt(h),box('tag',strong(t("hiveLabel")+h.id),h.power?el('span',{},strength(h)+(strength(h)===1?' ramme':' rammer')):null,
          levels ? el('span',{class:'box-count'+(h.boxes?'':' none')},
            h.boxes===1?t('singleBox'):t('multipleBoxes',h.boxes)) : null,
          el('span',{class:warning?'warn':''},text),site(h)?el('small',{},yards[site(h)].name):null))
    }))
    rowOfHives.style.setProperty('--levels',levels)
    yard.append(rowOfHives)
  }
  return yard
}
function welcome() {
  const resume=game && !game.end
  return box('game-layout welcome',scene(7),
    box('panel stack',heading(t('masterTitle')),
      !resume && best==null ? el('p',{},t("masterIntro")) : null,
      resume?strong((selectedProfile()?.name?selectedProfile().name+' · ':'')+date(game)+' · '+money(game.cash)):null,
      action(t('newGame'),()=>begin(),(resume?'subtle':'primary')+' wide'),
      action(game?.end?t("showResult"):t('resume'),()=>{playing=true; render()},(resume?'primary':'subtle')+' wide',{disabled:!game}),
      action(t('rules'),showRules,'subtle wide'),
      profiles?action('Bytt spiller · Profiler',players.list,'subtle wide player-link'):null,
      profiles?action('Logg inn · Skylagring',cloud,'subtle wide player-link'):null,best!=null?row(t('record'),money(best)):null))
}
function summary(g) {
  return box('summary',strong(date(g)),strong(icon('◉',money(g.cash))),strong(icon('◷',hours(g.hours))))
}
function stock(g) {
  return box('stock',row(names.summer,g.stock.summer+' kg'),row(names.heather,g.stock.heather+' kg'))
}
function notices(g,visible) {
  if (!living(g).length) return box('notice-list',t("noColonies"))
  const issues=new Map()
  for (const h of visible) for (const code of alerts(g,h)) {
    if (!issues.has(code)) issues.set(code,[])
    issues.get(code).push(h.id)
  }
  const top=Object.keys(concerns).filter(code=>issues.has(code)).slice(0,3)
  if (!top.length) return hint(t("allGood"))
  return box('notice-list',top.map(code=>{
    const ids=issues.get(code)
    return action('⚠ '+concerns[code]+t("warningHive")+ids.join(', '),()=>hiveDialog(ids),'flag')
  }))
}
function description(a) {
  if(a.type==='drive')return 'Varebil · '+a.km+' km · 3 kr/km'
  if(farmNames[a.type])return farmTitle(a)+(a.type==='sellColony'?' · '+wares[a.kind].name:'')
  if(isGoods(a)||a.type==='service')return itemTitle(a)
  if(a.type==='build')return builds[a.kind].name
  if(isPurchase(a))return titleOf(a)
  if(isUsed(a))return secondHandLabel(a)
  if (a.type==='sale') return names[a.direct?'direct':'wholesale']+' · '+names[a.kind].toLowerCase()+' '+a.amount+' kg'
  return (a.physical?names.physical:names[a.type])+(a.ids?.length?t("numberLabel")+[...new Set(a.ids)].join(', '):'')+(a.type==='harvest'?' · '+a.amount+' kg':'')
}
function planRow(a,i) {
  function undo() {
    const {game:next,skipped,locked}=remove(game,i)
    if(locked)return modal('Turen er kjørt',hint('Du trenger dette tiltaket for å dekke en gjennomført tur.'),action('Lukk',close))
    if (!skipped.length) update(next)
    else modal(t("related"),hint(t("removeAlso")),
      ...skipped.map(x=>el('p',{},description(x))),box('tools',action(t("cancel"),close),
      action(t("removeActions"),()=>{close();update(next)},'primary')))
  }
  return box('pair item',box('',strong(description(a)),hint(money(-a.cost)+' · '+duration(a.time)),a.notes?.length?hint(a.notes.join(' · ')):null),
    a.type==='drive'?hint('Kjørt'):action(t("remove"),undo,'flat',{'aria-label':t("remove") + " " + description(a)}))
}
// Rommet er en visning av lageret. Lagringsformat og spillregler er de samme.
let room=null,roomAfter=true,justSpun=0
function openRoom(name,after=true){
  close()
  room=name
  roomAfter=after
  justSpun=0
  render()
  window.scrollTo(0,0)
  main.querySelector('.room-head h2')?.focus({preventScroll:true})
}
function warehouseDialog(){openRoom('warehouse')}
function stockDetails(){
  modal(t('stockDetails'),warehouse(game,projected,{quote,commit:order=>{commit(order);stockDetails()}},roomAfter),
    box('tools',action(t('back'),close),action(t('spinning'),()=>openRoom('spinning'))))
}
const fairAPI={modal,close,money,hours,duration,names}
let mapFilter=null
function openMap(filter='all'){
  close()
  mapFilter=filter
  render()
  window.scrollTo(0,0)
  main.querySelector('.wf-head h2')?.focus({preventScroll:true})
}
function showMarket(){openMap('square')}
function farmTools(g){
  const places=spots(g)
  if(focusYard!=null&&!rented(g,focusYard))focusYard=null
  const due=places.filter(y=>g.leases[y.id]===g.turn+1)
  const filter=el('select',{'aria-label':'Vis bigård',onchange:()=>{focusYard=filter.value==='all'?null:Number(filter.value);render()}},
    el('option',{value:'all'},'Alle bigårder'),places.map(y=>el('option',{value:String(y.id)},y.name+' · '+atSite(g,y.id).length)))
  filter.value=focusYard==null?'all':String(focusYard)
  return box('farm-tools',
    action([toolIcon('map'),'Bigårder · '+places.length],farms.list),
    action([toolIcon('journal'),'Dronningavl'+(g.brood.length?' · '+g.brood.length:'')],farms.start),
    places.length>1?filter:null,
    due.map(y=>action(y.name+' · Siste leiemåned',()=>farms.location(y.id),'flag')),
    g.brood.some(q=>q.stage==='check'||q.stage==='cell'||(q.stage==='mated'&&q.start+2===g.turn))?action('Avl · Frist denne måneden',farms.start,'flag'):null)
}
function boardTools() {
  const tool=(name,open)=>action([toolIcon(name),t(name)],open,'subtle')
  return box('tools yard-tools',tool('warehouse',warehouseDialog),tool('spinning',()=>openRoom('spinning')),
    tool('map',()=>openMap()),tool('market',()=>openMap('square')),tool('journal',()=>queenBook(projected,fairAPI)),
    tool('sale',saleDialog),tool('ledger',ledgerDialog))
}
function board() {
  const g=projected, m=month(g), turn=game.turn
  const forecast=g.calendar[g.turn].forecast
  const tools=farmTools(g)
  const visible=focusYard==null?g.hives:atSite(g,focusYard)
  const count=visible.filter(h=>h.power).length
  return [summary(g),box('game-layout',
    box('stack',
      box('weather',icon(['☂','⛅','☀'][forecast],t("forecast")+weather[forecast]),icon('✿',blooms[bloom(g)])),
      tools,scene(m,visible),
      focusYard!=null?box('pair',strong(yards[focusYard].name+' · '+(g.totals[focusYard]||0)+' kg produsert'),action('Administrer',()=>farms.location(focusYard),'flat')):null,
      box('pair',strong(focusYard==null?t("stockSummary",count,kg(g.stock)):count+" bifolk · Felles lager "+kg(g.stock)+" kg"),
        action(t("selectMore"),()=>hiveDialog([]),'flat',{disabled:count<2})),
      visible.length?notices(g,visible):action("Flytt kuber hit",()=>farms.transfer(focusYard),"primary wide"),
      boardTools()),
    box('panel stack',heading(t('plan')),g.plan.length?box('items',...g.plan.map(planRow)):hint(t("noActions")),
      row(t("left"),money(g.cash)+' · '+hours(g.hours)),
      action(t('finish'),()=>{
        if (game.turn!==turn || dialog.open || game.end) return
        update(finish(game,turn))
        window.scrollTo(0,0)
        reportDialog()
      },'primary wide',{id:'finish'}),
      stock(g),profiles?action('Profiler og skylagring',players.list,'subtle wide'):null,box('tools',game.report?action(t('last'),reportDialog,'flat'):null,
        action(t('start'),()=>{playing=false;render();window.scrollTo(0,0)},'flat'))))]
}
let disposeTrip=null
function render(rolling) {
  disposeTrip?.()
  disposeTrip=null
  if(!playing || !game || game.end || game.trip){room=null;justSpun=0}
  document.body.classList.toggle('mapping',!!mapFilter)
  document.body.classList.toggle('indoors',!!room&&!mapFilter)
  document.body.classList.toggle('on-trip',!!(playing && game?.trip && !game.end && !mapFilter))
  document.body.classList.toggle("home",!playing || !game)
  status()
  if (!playing || !game) return main.replaceChildren(welcome())
  if (game.end) return main.replaceChildren(result())
  projected=project(game).next
  if(mapFilter){
    const atlas=mapView(projected,game.trip,mapFilter,{
      ...fairAPI,occupied:occupied(),players:profiles?.read()||[],back:()=>openMap(null),start:startDrive,lease:id=>{openMap(null);farms.location(id)}
    })
    main.replaceChildren(atlas.view)
    disposeTrip=atlas.mount()
    return
  }
  if(game.trip)return renderTrip(rolling)
  if(room){
    main.replaceChildren(roomView(game,projected,room,roomAfter,justSpun,{
      open:openRoom,modal,close,drive:()=>openMap('shop'),sell:saleDialog,overview:stockDetails,
      quote,commit,money,duration
    }))
    justSpun=0
    return
  }
  main.replaceChildren(...board())
}

function quote(order) {
  const {type}=order
  if(type==='lease'&&occupied()[order.site])return {reason:'Opptatt av en annen lokal spiller.'}
  const {entry,next,error}=preview(projected,order)
  let reason=errors[error]||farmErrors[error]||error
  if (error==='season') {
    const [a,b]=C.season[type]
    reason=t("available")+months[a].toLowerCase()+'–'+months[b].toLowerCase()+'.'
  }
  if (error) return {reason}
  if(game.trip&&!canTravel(next,game.trip))return {reason:'Dette salget påvirker handlekurven. Fullfør turen først.'}
  return {entry,next,label:money(entry.cost)+' · '+duration(entry.time)}
}
function commit(order) {
  if(order.type==='lease'&&occupied()[order.site])return modal('Opptatt',hint('En annen lokal spiller bruker denne plassen.'))

  const {next,entry}=preview(projected,order)
  if (!next||game.trip&&!canTravel(next,game.trip)) return
  if(room){
    roomAfter=true
    justSpun=order.type==='harvest'?entry.amount:0
  }
  close()
  update({...game,plan:next.plan})
}
function choices(orders) {
  const rows=orders.map(order=>({order,...quote(order)}))
  return box('choices',...rows.sort((a,b)=>Boolean(a.reason)-Boolean(b.reason)).map(({order,label,reason})=>{
    const type=order.type
    return el('button',{type:'button',class:'choice',disabled:!!reason,'data-order':type,
      onclick:()=>confirmOrder(order)},box('pair',strong(names[type]),reason?null:strong(label)),
      hint(reason||effects[type]))
  }))
}
function confirmOrder(order) {
  const {entry,next,label}=quote(order), type=order.type
  const ids=order.ids||[]
  const back=()=>hiveDialog(ids)
  modal(names[type],hint(description(entry)),el('p',{},effects[type]),row(t("costTime"),label),entry.notes?.length?hint(entry.notes.join(' · ')):null,
    row(t("after"),money(next.cash)+' · '+hours(next.hours)),
    ['add','remove'].includes(type)?row(t('remainingSupers'),freeBoxes(next)):null,
    ...ids.map(id=>{
      const a=projected.hives[id-1], b=next.hives[id-1]
      const risk=h=>Math.round(swarmRisk(h,month(game))*100)+' %'
      if (!b.power) return row(t("hiveLabel")+id,t("free"))
      if (type==='harvest') return row(t("hiveLabel")+id,kg(a)+t("toStock"))
      if (type==='feed') return row(t("hiveFeed")+id,a.food+' → '+b.food+' kg')
      if (type==='health') return row(t("hivePressure")+id,a.pressure+' → '+b.pressure+' %')
      if (type==='add'||type==='remove') return box('stack-change',
        sub(t('hiveLabel')+id),previewStack(a,b),
        row(t('freeSpace'),space(a)+' → '+space(b)+' kg'),row(t('swarmRisk'),risk(a)+' → '+risk(b)))
      if (type==='check') return row(t("hiveRisk")+id,risk(a)+' → '+risk(b))
      if (type==='move') return row(t("hiveLabel")+id,t("return"))
      if (type==='queen') return row(t("hiveQueen")+id,a.age+t("resetAge"))
      return row(t("hiveStrength")+id,strength(a)+' → '+strengthText(b))
    }),box('tools',action(t("back"),back),action(t('confirm'),()=>commit(order),'primary')))
}
function startDrive(to) {
  if(game.end)return
  const trip=travel(game.trip,to,game)
  if(!canTravel(projected,trip))return
  close()
  mapFilter=null
  update({...game,trip})
  window.scrollTo(0,0)
}

function renderTrip(rolling) {
  const trip=game.trip
  if(trip.stage==='store'){
    const stop=placeFor(stopId(trip))
    if(stop.type==='yard'){
      const owner=occupied()[stop.id]
      const name=profiles?.read().find(p=>p.id===owner)?.name
      const status=owner?'Bigård · '+(name||'Annen spiller'):rented(projected,stop.id)?'Din leieplass':'Ledig plass'
      const leave=()=>{update({...game,trip:leaveStore(game.trip)});window.scrollTo(0,0)}
      const back=route(stopId(trip),homeId,trip.base)
      main.replaceChildren(box('wf-visit',box('panel stack',heading(stop.name),strong(status),
        hint(stop.detail+' · Plass til '+stop.max+' kuber'),
        hint(trip.basket.length?'I bilen · '+cargoLabel(trip.basket):'Varebilen er tom.'),action('Kart · Kjør videre',()=>openMap('all'),'subtle wide'),
        action('Kjør hjem · '+back.km+' km · '+timeLabel(back.seconds),leave,'primary wide'))))
      return
    }
    const visitPlace=stop.type==='shop'?shopView:marketView
    main.replaceChildren(visitPlace(provision(projected,trip).next,trip,{
      ...fairAPI,
      sales:farms.sales,openMap,
      visit:visitedStalls=>persist({...game,visitedStalls}),
      buy:()=>{
        if(game.trip?.stage!=='store'||game.trip.to!==trip.to)return null
        const result=checkout(provision(projected,game.trip).next,game.trip)
        if(result)persist({...game,trip:result.trip})
        return result
      },
      change:basket=>{
        if(allowedBasket(game.trip,basket))persist({...game,trip:{...game.trip,basket}})
      },
      depart:()=>{
        if(game.trip?.stage!=='store'||pendingShop(game.trip))return
        update({...game,trip:leaveStore(game.trip)})
        window.scrollTo(0,0)
      }
    }))
    return
  }
  const checkpoint=next=>{
    if(game.trip?.stage===next.stage && (game.trip.meters!==next.meters || game.trip.lane!==next.lane || game.trip.km!==next.km || game.trip.reverseRest!==next.reverseRest))
      persist({...game,trip:next})
  }
  const ride=driving(trip,month(game),{
    manifest:cargoLabel(trip.basket),game:projected,rolling,
    getNames:()=>signNames(projected,profiles?.read()||[],occupied()),
    redirect:(next,motion)=>{
      persist({...game,trip:next})
      render(motion)
    },
    checkpoint,arrive:checkpoint,
    cancel:()=>{
      if(game.trip?.stage!=='out'||game.trip.diverted||(mapped(game.trip)&&game.trip.from!==homeId))return
      const {trip:unused,...yard}=game
      update(yard)
      window.scrollTo(0,0)
    },
    enter:()=>{
      if(game.trip?.stage!=='out')return
      const next=enterStore(game.trip)
      if(next.stage!=='store')return
      const seller=placeFor(stopId(next)).seller
      const visitedStalls=[...new Set([...(game.visitedStalls||[]),...(seller==null?[]:[seller])])]
      update({...game,trip:next,visitedStalls})
      window.scrollTo(0,0)
    },
    home:finalTrip=>{
      if(game.trip?.stage!=='home')return
      const next=deliver({...game,trip:finalTrip})
      const hasStock=finalTrip.basket.some(a=>isGoods(a)?a.kind!=='hire':isUsed(a)||['hive','box','extractor'].includes(a))
      if(hasStock){room='warehouse';roomAfter=true}
      update(next)
      window.scrollTo(0,0)
      if(finalTrip.basket.length){
        const delivered=next.plan.slice(-finalTrip.basket.length)
        const hasMachine=finalTrip.basket.some(a=>a==='extractor'||a?.kind==='extractor'||catalog[a?.kind]?.machine)
        const showStock=()=>{
          close()
          if(room!=='warehouse')warehouseDialog()
          const title=main.querySelector('.warehouse-shelves h3')
          title?.focus({preventScroll:true})
          title?.scrollIntoView({block:'start'})
        }
        modal(hasStock?'Levert på lager':t('homeAgain'),
          receiptList(delivered,money),
          hasStock?hint('Varene er klare til bruk. Kjøpet er med i månedsplanen.'):hint(t('purchasesInPlan')),
          hasStock?action('Se varer på lager',showStock,'primary wide'):null,
          box('tools',
            finalTrip.basket.some(isPurchase)?action('Dronningboka',()=>queenBook(projected,fairAPI),'subtle'):null,
            hasMachine?action(t('spinning'),()=>openRoom('spinning'),'subtle'):null,
            action(t('toYardPlay'),()=>openRoom(null),hasStock?'subtle':'primary')))
      }
    }
  })
  disposeTrip=ride.dispose
  main.replaceChildren(ride.view)
}

function hiveInfo(h) {
  const age=Math.floor(h.age/12)+t("ageYears")+h.age%12+t("ageMonths")
  const danger=Math.round(swarmRisk(h,month(game))*100)
  const history=details(t("history"),h.history.length?h.history.slice().reverse().map(e=>
    row(date(e),isPurchase(e)?wares[e.kind].name+' · '+sellers[e.seller]:(farmNames[e.type]||names[e.type])+(e.amount?' '+e.amount:''))):hint(t("noneYet")))
  if (!h.power) return box('inventory',row('Bigård',yards[site(h)].name),hint(t("emptyEquipment", C.frames)),history)
  return box('inventory',
    row('Bigård',yards[site(h)].name),row(t("strength"),strengthText(h)),row(t("queen"),h.line?age+(old(h)?' · '+t("aging"):''):age+' · '+(old(h)?t("aging"):h.replaced?t("new"):t("good"))),
    h.line?.kind==='bred'?box('queen-info',strong('Egen avl · D'+h.line.batch),hint('Mor fra kube '+h.line.mother+' · '+date(h.line)),rating(projected,h.line)):h.line?box('queen-info',strong(sellers[h.line.seller]+' · '+date(h.line)),
      hint(h.line.kind==='virgin' && h.line.turn===game.turn?'Uparet · pares denne måneden':wares[h.line.kind].name+' ved kjøp'),
      rating(projected,h.line)):null,
    row('Rammer i yngelrommet',slots(h)+' av 10'),
    needsWall(h)?row(wallName(h),'Etter ramme '+slots(h)):null,
    row(t("food"),h.food+' kg'),row(t("supers"),h.boxes),row(t("freeSpace"),space(h)+' kg'),
    row(t("ripe"),h.summer+t("summerKg")+h.heather+t("heatherKg")),
    row(t("swarmRisk"),danger+' %'),row(t("health"),h.sick?t("disease"):t("healthy")),
    row(t("pressure"),h.pressure+' %'),h.away?row(t("location"),t("heather")):null,
    h.young?row(t("newSplit"),h.young+t("fullProduction")):null,
    month(game)>=9?row(t("winterRisk"),Math.round(winter(h).risk*100)+' %'):null,history)
}
function hiveDialog(ids) {
  const g=projected
  const single=ids.length===1 && g.hives[ids[0]-1]
  const group=living(g).filter(h=>focusYard==null||site(h)===focusYard||ids.includes(h.id))
  const select=box('select-hives',group.map(h=>action(t("number")+h.id,()=>{
    hiveDialog(ids.includes(h.id)?ids.filter(i=>i!==h.id):[...ids,h.id])
  },'subtle',{'aria-pressed':String(ids.includes(h.id))})),
    action(t("all"),()=>hiveDialog(group.map(h=>h.id)),'flat'))
  const info=single?hiveInfo(single):ids.map(id=>details(t("hiveLabel")+id,hiveInfo(g.hives[id-1])))
  const work=single && !single.power?action(t('driveForBees'),showMarket,'primary wide'):
    ids.length?box('stack',action('Kjøp bier på markedet',showMarket,'subtle wide'),
      choices(actions.filter(type=>type!=='queen').map(type=>({type,ids})))):hint(t("selectHives"))
  modal(single?t("hiveLabel")+single.id:ids.length?t("actionsFor", ids.length):t("multiple"),
    summary(g),single?.power?action('Åpne kuben · Fysisk kontroll',()=>inspectHive(single.id,{
      get:()=>projected,modal,quote,commit,back:()=>hiveDialog(ids)
    }),'primary wide'):null,group.length>1 && (!single || single.power)?select:null,info,work)
}

function saleDialog() {
  const g=projected
  const kind=el('select',{'aria-label':t("kind")},['summer','heather'].map(k=>
    el('option',{value:k,disabled:!g.stock[k]},names[k]+' · '+g.stock[k]+' kg')))
  const amount=el('input',{type:'number',inputMode:'numeric',min:1,step:1,'aria-label':t("weight"),class:'input'})
  const channel=el('select',{'aria-label':t("channel")},
    el('option',{value:'direct'},names.direct),el('option',{value:'wholesale'},names.wholesale))
  const output=box('inventory')
  function refresh() {
    const direct=channel.value==='direct', n=Number(amount.value)
    const order={type:'sale',direct,amount:n,kind:kind.value}
    const {entry,reason}=quote(order)
    const perKg=price(kind.value,direct)
    const packing=direct?(entry?entry.packaging/n:C.price.packaging):0
    output.replaceChildren(row(t("priceKg"),money(perKg+(direct?C.price.packaging:0))),
      row(t("packKg"),money(packing)),row(t("netKg"),money(entry?-entry.cost/n:perKg)),
      ...(entry?.notes?.length?[hint(entry.notes.join(' · '))]:[]),
      ...(entry?[row(t("netIncome"),money(-entry.cost)),row(t("time"),hours(entry.time))]:[hint(reason)]),
      action(t('confirm'),()=>commit(order),'primary wide',{disabled:!entry}))
  }
  kind.onchange=()=>{
    amount.max=g.stock[kind.value]
    amount.value=amount.max
    refresh()
  }
  channel.onchange=amount.oninput=refresh
  if (kg(g.stock)) {
    kind.value=g.stock.summer?'summer':'heather'
    kind.onchange()
  }
  modal(t('sale'),summary(g),action('Min salgsbod · Dronninger og bifolk',farms.sales,'subtle wide'),kg(g.stock)?box('stack',kind,channel,el('label',{},t("weight"),amount),output):
    box('stack',stock(g),hint(t("stockEmpty"))))
}
function yearly(y) {
  return box('inventory',row(t("income"),money(y.income)),row(t("expenses"),money(y.expense)),row(t("net"),money(y.net)),
    row(t("harvested"),y.harvest+' kg'),row(t("survivors"),y.count),row(t("losses"),y.losses),
    row(t("balance"),money(y.cash)),row(t("value"),money(y.total)))
}
function years() {
  return game.years.map(y=>details(t("yearNumber")+y.year+' · '+money(y.total)+' · '+y.harvest+' kg',yearly(y)))
}
function ledgerDialog() {
  const g=game, current=accounts(g,year(g))
  modal(t('ledger'),row(t("balance"),money(g.cash)),row(t("now"),money(value(g).total)),
    ...(!g.end?[row(t("netYear"),money(current.net))]:[]),...years(),sub(t("book")),
    hint(t("finishedMonths")),
    ...g.ledger.slice().reverse().map(a=>box('item',hint(date(a)),row(description(a),money(a.change)))))
}
function reportDialog() {
  const r=game.report, annual=month(r)===12, y=game.years.at(-1)
  // Bring losses and swarming to the front even in large apiaries.
  const importance=h=>h.loss?3:h.events.includes('swarmed')?2:h.events.includes('infection')?1:0
  const rows=[...r.hives].sort((a,b)=>importance(b)-importance(a)).map(h=>box('item',
    row(t("hiveLabel")+h.id+(h.site?' · '+yards[h.site].name:''),(h.framesBefore??coverage(h.before))+' → '+(h.framesAfter??coverage(h.after))+' rammer med bier'),
    h.production?hint('+'+h.production+' kg '+names[h.crop].toLowerCase()):null,
    h.events.length?hint(h.events.map(e=>events[e]).join(' · ')):null,
    h.loss?el('p',{class:'danger'},t("loss")+(h.loss.map(k=>concerns[k]).join(', ')||t("unexpected"))):null))
  const ratings=dueNow(game)
  modal(date(r),r.news?.map(s=>box('farm-panel',s)),ratings.length?box('queen-news',sub('Nytt i dronningboka'),
    hint('Vurdering per 1. '+months[month(game)].toLowerCase()+' år '+year(game)+', seks måneder etter kjøpet.'),ratings.map(a=>bookLine(game,a))):null,hint(weather[r.weather]+' · '+blooms[r.bloom]),
    row(t("production"),kg(r.production)+' kg'),row(t("stored"),r.harvest+' kg'),row(t("net"),money(r.net)),
    annual?sub(t('year')+t("yearLabel")+y.year):null,annual?yearly(y):null,
    !rows.length?hint(t("noBees")):null,
    ...rows.slice(0,3),rows.length>3?details(t("moreHives")+(rows.length-3)+')',...rows.slice(3)):null,
    action(game.end?t("showFinal"):t("nextMonth")+months[month(game)].toLowerCase(),close,'primary wide'))
}
function result() {
  const v=value(game)
  return box('game-layout',
    box('stack',scene(7),box('panel stack',heading(t('total')),strong(t(game.end)),
      box('profit',money(v.profit)),row(t("yield"),game.yield+' kg'),row(t("harvested"),game.harvest+' kg'),
      row(t("losses"),game.losses),row(t('record'),best==null?t("noRecord"):money(best)))),
    box('panel stack',heading(t("final")),row(t("balance"),money(v.cash)),row(t("shop"),money(v.equipment)),
      row(t("colonies"),money(v.bees)),row(t("honeyStock"),money(v.honey)),row(t("endValue"),money(v.total)),
      row(t("initial"),money(game.startValue)),
      game.comparison?details(t('compare'),row(t('total'),money(game.comparison.profit)),
        row(t("harvested"),game.comparison.harvest+' kg'),row(t("losses"),game.comparison.losses),
        row(t("difference"),money(v.profit-game.comparison.profit))):null,
      ...years(),action(t('ledger'),ledgerDialog),(purchases(game).length||game.records?.length)?action('Dronningboka',()=>queenBook(game,fairAPI)):null,
      action(t('last'),reportDialog),action(t("replayWeather"),()=>begin(true),'primary wide'),action(t('fresh'),()=>begin())))
}

load()
render()

