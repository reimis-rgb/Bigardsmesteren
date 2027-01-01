import {yards,rented} from './apiaries.js'
import {el} from '../../ui.js'
import {mountMap} from './map-pan.js'
import {places,curves,placeFor,lotId,route,homeId,squareId,stopId,timeLabel,secondHand,inventoryNames} from './places.js'
import {terrain,markerArt,highlight} from './map-art.js'
import {range} from './catalog.js'
import {canTravel,travel,provision,cartFor} from './trip.js'
import {seasonDialog} from './market-ui.js'
import {month} from './engine.js'
import {world} from './world.js'

const div=(cls,...args)=>el('div',{class:cls},args)
const span=(text,cls='')=>el('span',{class:cls},text)
const bold=text=>el('strong',{},text)
const btn=(name,fn,cls='',content=name)=>el('button',{class:'wf-btn '+cls,type:'button','aria-label':name,title:name,onclick:fn},content)
const glyphs={back:'M20 12H4M11 5l-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M6 6l12 12M18 6 6 18',
  all:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',here:'M12 3a9 9 0 1 1-.01 0M12 1v4m0 14v4M1 12h4m14 0h4M12 10a2 2 0 1 1-.01 0',
  route:'M6 19h11a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h9m-3-3 3 3-3 3M5 17a2 2 0 1 1-.01 0',
  search:'M10 3a7 7 0 1 1-.01 0m5 12 6 6',go:'M21 3L3 10l8 3 3 8Z'}
function icon(key){
  const node=span('','wf-icon')
  node.innerHTML=`<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[key]}"/></svg>`
  return node
}
function picture(type){
  const node=span('','wf-art')
  node.innerHTML=markerArt(type)
  return node
}
const normalize=s=>s.toLowerCase().replaceAll('ø','o').replaceAll('æ','ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const km=p=>p.km+' km · '+timeLabel(p.seconds)
const depots={3:'Nordbu',11:'Østbu',15:'Vestbu'}
export function destinations(g,api){
  const names=new Map((api.players||[]).map(p=>[p.id,p.name]))
  const result=yards.slice(1).map(y=>{
    const home=g?.homeLot===y.id,own=home||g&&rented(g,y.id),owner=api.occupied[y.id]
    const kind=own?'mine':owner?'player':'free'
    const who=owner?names.get(owner)||'Lokal spiller':''
    const label=home?'Hjemme':own?'Min bigård':owner?who:'Ledig'
    return {id:home?homeId:lotId(y.id),p:y,y,kind,who,label,name:y.name,number:y.id}
  })
  for(const [id,p] of places.entries()){
    if(p.type==='bees'||id===homeId&&(!g||g.homeLot))continue
    const label={shop:'Utstyrsbutikk',square:'Marked',used:'Brukt utstyr',home:'Hjemme'}[p.type]
    result.push({id,p,kind:id===homeId?'mine':p.type,label,name:depots[id]||p.name})
  }
  return result
}
// Samme kart og koordinater før og etter at spilleren velger hjemmebigård.
export function mapView(g,trip,filter,api){
  const start=!g,base=g?.homeLot||0,from=trip?stopId(trip):homeId
  const all=destinations(g,api),find=id=>all.find(x=>x.id===id)
  const here=find(from)||{id:from,p:placeFor(from),name:placeFor(from).name}
  const way=(a,b)=>route(a,b,base)
  const available=all.filter(x=>x.kind==='free')
  const near=(items,id)=>items.slice().sort((a,b)=>way(id,a.id).km-way(id,b.id).km)
  const shops=all.filter(x=>x.kind==='shop')
  const first=near(available,9)[0]||find(homeId)
  const now=trip?cartFor(provision(g,trip).next,trip.basket).next:g
  let selected,goal=null,camera,path,side=0
  const view=div('wayfinder'+(start?' wf-start':''))
  const map=div('wf-map')
  map.innerHTML=terrain()+'<svg class="wf-line" viewBox="0 0 2200 2200" aria-hidden="true"><path/><path/><path/></svg>'
  const frame=el('div',{class:'wf-frame',tabIndex:0,role:'region','aria-label':'Kart over Melliferadalen. Dra eller bruk piltaster. Zoom med to fingre eller pluss og minus.'},map)
  const info=div('wf-info')
  const back=btn('Tilbake',api.back,'wf-circle',icon('back'))
  const title=el('h2',{tabIndex:-1},start?api.words.choose:'Fra '+here.name)
  const subtitle=start?available.length+' '+api.words.available+' · '+world.width+' × '+world.height+' km':
    api.money(now.cash)+' · '+api.hours(now.hours)
  const head=div('wf-head',back,div('wf-heading',title,span(subtitle)),
    btn('Søk på kartet',()=>searchOpen(),'wf-search',[icon('search'),span('Søk')]))
  const controls={out:btn('Zoom ut',null,'wf-circle',icon('minus')),plus:btn('Zoom inn',null,'wf-circle',icon('plus')),
    level:span('','wf-level'),here:btn(start?'Vis valgt plass':'Vis hvor du er',null,'wf-circle',icon('here')),
    reset:btn('Vis alt',null,'wf-circle',icon('all'))}
  const compass=div('wf-controls',controls.plus,controls.out,controls.reset,controls.here)
  const mini=btn('Gå til et område på oversiktskartet',jump,'wf-mini','')
  mini.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M37 -5Q39 16 35 33T39 65T36 105" stroke="#3897bb" stroke-width="5" fill="none"/><path d="${highlight(curves.flatMap((c,i)=>c.trunk?[i]:[]))}" stroke="#fdf0bd" stroke-width="22" transform="scale(.04545)" fill="none"/><path class="wf-mini-line" stroke="#085fba" stroke-width="50" transform="scale(.04545)" fill="none"/><circle r="4" fill="#ffcd35" stroke="#503211" stroke-width="2"/><rect width="50" height="50" fill="#fff4" stroke="#184331" stroke-width="3" rx="3"/></svg>`
  const miniRect=mini.querySelector('rect'),miniDot=mini.querySelector('circle')
  function jump(event){
    if(!event.detail)return camera.reset()
    const r=mini.getBoundingClientRect()
    camera.focus({x:100*(event.clientX-r.left)/r.width,y:100*(event.clientY-r.top)/r.height})
  }
  const routeBtn=btn('Vis hele ruten',()=>fit(),'wf-show',[icon('route'),'Vis rute'])
  const key=div('wf-key',span('Ledig','free'),!start?span('Min','mine'):null,all.some(x=>x.kind==='player')?span('Spiller','player'):null)
  const scene=div('wf-scene',frame,compass,mini,routeBtn,key)
  function change(v){
    const clamp=n=>Math.max(0,Math.min(1,n))
    side=v.side
    const level=side<610?'tiny':side<1000?'small':side<1420?'medium':side<2050?'large':'detail'
    if(map.dataset.level!==level)map.dataset.level=level
    const w=v.w*side,h=v.h*side
    const right=p=>w-(p.x/100-v.x)*side
    const down=p=>h-(p.y/100-v.y)*side
    const corners=[selected.p,start?goal.p:here.p]
    const padding=w>470?162:114
    mini.hidden=v.z<1.18||corners.some(p=>right(p)<padding&&down(p)<padding&&right(p)>-22&&down(p)>-22)
    for(const {p,button,kind} of all){
      if(kind==='free'&&level!=='detail'){button.classList.remove('wf-edge');continue}
      const x=w-right(p),y=h-down(p)
      button.classList.toggle('wf-edge',x<35||right(p)<38||right(p)<100&&y<215||!mini.hidden&&right(p)<132&&down(p)<135)
    }
    for(const [key,value] of Object.entries({x:clamp(v.x),y:clamp(v.y),width:clamp(v.x+v.w)-clamp(v.x),height:clamp(v.y+v.h)-clamp(v.y)}))
      miniRect.setAttribute(key,100*value)
  }
  function fit(){camera.fit(path.steps.map(placeFor))}
  function trace(){
    const d=highlight(path.edges)
    for(const line of map.querySelectorAll('.wf-line path'))line.setAttribute('d',d)
    mini.querySelector('.wf-mini-line').setAttribute('d',d)
    miniDot.setAttribute('cx',selected.p.x)
    miniDot.setAttribute('cy',selected.p.y)
    routeBtn.hidden=!path.km
  }
  function marker(item){
    const {name,number,kind,p,id,label}=item
    const text=number?'Plass '+number+' · '+name+' · '+label:name+' · '+label
    const flag=kind==='free'?span('+','wf-plus'):picture(item.y?'home':p.type)
    const caption=!start&&id===from&&id!==homeId?'Du er her':kind==='player'?item.who:kind==='free'?name:id===homeId?'Hjemme':kind==='square'?'Marked':name
    const button=btn(text,()=>pick(item,side<1050?'focus':'reveal'),'wf-pin '+kind,[flag,span(caption,'wf-caption')])
    button.style.left=p.x+'%';button.style.top=p.y+'%'
    if(!start&&from===id)button.classList.add('wf-origin')
    button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))camera?.reveal(p)})
    item.button=button
    map.append(button)
  }
  all.forEach(marker)
  const results=div('wf-results')
  const search=el('input',{type:'search',placeholder:'Sted, nummer eller spiller','aria-label':'Sted, nummer eller spiller',autocomplete:'off',oninput:list})
  const filters=div('wf-types')
  const finder=div('wf-find',div('wf-query',icon('search'),search,btn('Lukk søk',searchClose,'wf-circle',icon('close'))),filters,results)
  finder.hidden=true
  const types={all:'Alle',free:'Ledige',...start?{}:{mine:'Mine'},player:'Spillere',shop:'Butikk',square:'Marked',used:'Brukt'}
  let type='all'
  for(const [k,v] of Object.entries(types)){
    const button=btn(v,()=>{type=k;list()},'wf-filter')
    button.dataset.kind=k
    filters.append(button)
  }
  function searchOpen(){
    for(const node of view.children)node.inert=node!==finder
    search.value='';type='all';finder.hidden=false;list();search.focus()
  }
  function searchClose(){
    finder.hidden=true
    for(const node of view.children)node.inert=false
    frame.focus({preventScroll:true})
  }
  finder.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();searchClose()}
    if(e.key==='Enter'&&e.target===search){e.preventDefault();results.querySelector('button')?.click()}
  })
  function list(){
    for(const b of filters.children)b.setAttribute('aria-pressed',String(b.dataset.kind===type))
    const q=normalize(search.value.trim()).replace(/^#|^plass\s*/,'')
    const origin=start?selected.id:from
    const subset=all.filter(a=>(type==='all'||type===a.kind)&&
      (/^\d+$/.test(q)?String(a.number||'').startsWith(q):normalize([a.name,a.label,a.y?.detail,a.who,types[a.kind]].join(' ')).includes(q)))
    const rank=a=>String(a.number)===q?-10:a.number?1:0
    const sorted=near(subset,origin).sort((a,b)=>rank(a)-rank(b))
    results.replaceChildren(...sorted.map(a=>{
      const title=(a.number?'#'+a.number+' · ':'')+a.name
      const len=way(origin,a.id).km
      return btn(title+' · '+a.label,()=>{searchClose();pick(a,'focus')},'wf-result',[
        span('','wf-dot '+a.kind),div('wf-result-text',bold(title),span(a.label)),span(len?len+' km':start?'Valgt':'Her')])
    }))
    if(!sorted.length)results.append(div('wf-empty',type==='player'?'Ingen andre spillerprofiler funnet på denne enheten.':'Ingen treff. Prøv et annet søk.'))
    results.scrollTop=0
  }
  const heading=(a,status)=>div('wf-name',a.number?span('#'+a.number,'wf-number'):null,bold(a.name),status?span(status,'wf-state '+a.kind):null)
  const nextFree=()=>pick(available[(available.indexOf(selected)+1)%available.length],'focus')
  function startCard(a){
    const {y,kind}=a
    const error=div('wf-error')
    const to=el('select',{'aria-label':'Vis vei til',onchange:()=>{goal=find(Number(to.value));pick(a,'fit')}},
      [...shops,find(squareId),...all.filter(a=>a.kind==='used')].map(dest=>el('option',{value:dest.id},dest.id===squareId?'Marked':dest.name)))
    to.value=String(goal.id)
    const free=kind==='free'
    const go=btn(free?api.words.start:'Opptatt',()=>{
      try{api.choose(y.id)}catch(e){error.textContent=e.message||'Kunne ikke lagre profilen.'}
    },'wf-primary',[free?api.words.start:'Opptatt',icon('next')])
    go.disabled=!free
    const count=y.max+' '+({nb:'kuber',en:'hives',pl:'uli'})[api.language]
    return [heading(a,free?count:a.who),div('wf-note',y.detail),
      div('wf-road',icon('route'),to,bold(km(path))),error,
      div('wf-actions',btn('Neste ledige plass',nextFree,'wf-other','Neste ledige'),go)]
  }
  function tripCard(a){
    const {y,id,p,kind}=a,origin=id===from
    const next=travel(trip,id,g)
    const total=next?next.km+(id===homeId?0:way(id,homeId).km):0
    const drive=btn('Kjør til '+a.name+' · '+timeLabel(path.seconds),()=>api.start(id),'wf-primary',[icon('go'),id===homeId?'Kjør hjem':'Kjør'])
    drive.disabled=!canTravel(g,next)
    const controls=[]
    let summary=a.label
    if(y)summary=(kind==='player'?a.who+' · ':kind==='free'?api.money(y.rent)+'/år · ':'')+y.detail
    if(kind==='shop')summary=(id===9?'Nærbutikk':'Faghandel')+' · '+range(id).length+' varer'
    if(kind==='square')summary=month(g)<3?'Salget åpner 1. mars':'12 birøktere · Dronninger og bifolk'
    if(kind==='used')summary=g.visitedStalls?.includes(p.seller)?secondHand(g,p.seller).map(i=>inventoryNames[i.kind]).join(' · '):'Brukt utstyr · '+p.name
    if(!trip&&['free','mine'].includes(kind))controls.push(btn(kind==='mine'?'Administrer':'Se leieplass',()=>api.lease(id===homeId?0:y.id),'wf-other'))
    if(kind==='square')controls.push(btn('Salgsdatoer',()=>seasonDialog(g,api),'wf-other'))
    if(!origin)controls.push(drive)
    else controls.push(btn(trip?'Til stoppet':'Til bigården',api.back,'wf-primary'))
    const cost=drive.disabled?'For lite tid eller penger':api.money(total*3)+' inkl. retur'
    return [heading(a,origin?'Du er her':y?a.kind==='free'?y.max+' kuber':a.kind==='player'?'Spiller':'Min':null),
      div('wf-note',summary),origin?div('wf-road',icon('here'),'Velg neste stopp på kartet'):
        div('wf-road',icon('route'),bold(km(path)),span(cost,drive.disabled?'wf-error':'')),div('wf-actions',controls)]
  }
  function pick(item,mode){
    if(start&&!item.y){goal=item;item=selected;mode='fit'}
    selected=item
    if(start)goal??=near(shops,item.id)[0]
    path=start?way(item.id,goal.id):way(from,item.id)
    for(const a of all){
      a.button.setAttribute('aria-pressed',String(a===item))
      a.button.classList.toggle('wf-goal',a===goal)
    }
    trace()
    info.replaceChildren(...(start?startCard(item):tripCard(item)))
    if(!camera)return
    if(mode==='fit')fit()
    else if(mode==='focus')camera.focus(item.p)
    else camera.reveal(item.p)
  }
  function pickType(kind){
    const choices=near(all.filter(a=>a.kind===kind&&a.id!==from),from)
    if(choices.length)pick(choices[(choices.indexOf(selected)+1)%choices.length],'fit')
    else pick(here,'focus')
  }
  const quick=start?null:div('wf-quick',
    btn('Butikker',()=>pickType('shop'),'','Butikk'),btn('Marked',()=>pickType('square')),
    btn('Brukt utstyr',()=>pickType('used'),'','Brukt'),
    trip?btn('Vis hjemvei',()=>pick(find(homeId),'fit'),'','Hjem'):btn('Ledig plass',()=>pickType('free'),'','Ledige'))
  if(start)pick(first)
  else if(filter==='yards')pickType('free')
  else if(filter==='shop'||filter==='used')pickType(filter)
  else if(trip&&filter==='all')pick(find(homeId))
  else pick(find(squareId))
  view.append(head,scene,div('wf-bottom',quick,info),finder)
  return {view,mount(){
    camera=mountMap(frame,map,controls,selected.p,()=>start?selected.p:here.p,{change})
    if(!start||path.km<=10)fit()
    return camera.dispose
  }}
}
