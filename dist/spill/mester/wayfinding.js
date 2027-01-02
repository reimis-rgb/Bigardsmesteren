import {el} from '../../ui.js'
import {crossings,turnTrip} from './junctions.js'
import {tripPath} from './places.js'
import {lengthFor} from './trip.js'

const directions=[
  ['venstre','←','Venstre','1'],['rett','↑','Rett fram','2'],['høyre','→','Høyre','3']
]
const arrows={vent:'?',venstre:'←',rett:'↑',høyre:'→',mål:'⚑'}
const span=text=>el('span',{},text)

export function wayfinding(trip,game,getNames,signal,redraw){
  const list=crossings(trip),length=lengthFor(trip),scale=tripPath(trip).km*1000/length
  let index=list.findIndex(c=>c.meters>trip.meters)
  if(index<0)index=list.length-1
  let names=getNames(),selected,choices,notice='',locked=false,visit=null,visiting=false
  const name=el('bdi'),distance=span(''),caption=span('')
  const homeHint=el('span',{class:'home-hint'})
  const sign=el('button',{type:'button',class:'junction-sign'},el('span',{class:'junction-info'},distance,homeHint),name,caption)
  let rows=[]
  const panel=el('div',{class:'junction-panel',role:'group','aria-label':'Velg vei i neste kryss'})
  const overlay=el('div',{class:'turn-arrows'})
  const message=el('div',{class:'turn-message',role:'status'})
  const visitButton=el('button',{type:'button',class:'turn-visit',onclick:()=>{
    if(!visit||locked)return
    visiting=!visiting
    mark()
    redraw()
  }})
  const keys=new Map()
  const exitName=()=>names(list[index].exits.find(e=>e.turn===selected)?.to)
  function choose(turn){
    if(signal.aborted||locked)return
    if(!choices.get(turn)){
      notice=choices.has(turn)?'Ikke nok tid eller penger til denne veien.':'Ingen vei til '+turn+' i neste kryss.'
      redraw()
      return
    }
    notice=''
    if(selected!==turn)visiting=false
    selected=turn
    mark()
    redraw()
  }
  function mark(){
    const c=list[index]
    sign.disabled=locked||!choices.get('mål')||(c.last&&selected==='mål')
    sign.setAttribute('aria-pressed',String(selected==='mål'))
    caption.textContent=selected==='mål'?(c.last?'Mål · stopp':'Stopper her'):
      choices.get('mål')?'Trykk for å stoppe':'Gjennomkjøring'
    for(const {button,turn,arrow} of keys.values()){
      for(const control of [button,arrow])if(control){
        control.setAttribute('aria-pressed',String(selected===turn))
        control.disabled=locked||!choices.get(turn)
      }
    }
    visit=c.exits.some(e=>e.turn===selected)&&turnTrip(game,trip,c,selected,true)
    visitButton.hidden=locked||!visit||visit.to===choices.get(selected)?.to
    visitButton.setAttribute('aria-pressed',String(visiting))
    if(visit)visitButton.textContent=(visiting?'✓ Stopp valgt ved ':'Stopp ved ')+exitName()
    message.hidden=!locked
    if(locked&&['venstre','høyre'].includes(selected))message.textContent=arrows[selected]+' Svinger til '+selected+' mot '+exitName()
    overlay.hidden=locked
  }
  function build(keep=false){
    const c=list[index]
    notice=''
    locked=false
    choices=new Map([['mål',turnTrip(game,trip,c,'mål')]])
    panel.replaceChildren()
    overlay.replaceChildren()
    keys.clear()
    for(const [turn,symbol,title,key] of directions){
      const exit=c.exits.find(e=>e.turn===turn)
      if(!exit)continue
      choices.set(turn,turnTrip(game,trip,c,turn))
      const onclick=()=>choose(turn)
      const button=el('button',{type:'button',class:exit.planned?'planned':'',
        'aria-keyshortcuts':key+' '+({venstre:'ArrowLeft',rett:'ArrowUp',høyre:'ArrowRight'})[turn],onclick},el('strong',{},symbol+' '+title),el('bdi'))
      panel.append(button)
      const arrow=turn==='rett'?null:el('button',{type:'button',class:'road-arrow '+turn,onclick},symbol)
      if(arrow)overlay.append(arrow)
      keys.set(key,{button,turn,title,exit,arrow})
    }
    if(!keep||!choices.get(selected)){
      visiting=false
      selected=c.last?'mål':c.exits.length===1?c.planned:choices.get('rett')?'rett':'vent'
    }
    updateNames()
  }
  function updateNames(){
    const c=list[index]
    const goingHome=trip.stage==='home'&&!c.last
    name.textContent=names(c.id)
    name.title=name.textContent
    homeHint.hidden=!goingHome
    homeHint.textContent=goingHome?arrows[c.planned]+' Hjem':''
    rows=[]
    for(const [key,{button,title,exit,arrow,turn}] of keys){
      // GPS-ruten bestemmer hjem-pilen også når spilleren velger en annen vei.
      const home=goingHome&&exit.planned
      const place=names(exit.to)
      const label=home?(exit.to===list.at(-1).id?'Hjem':'Hjem via '+place):place
      const allowed=choices.get(turn)
      rows.push({turn,home,label:home?'Hjem':place})
      button.lastChild.textContent=allowed?label:'Mangler tid eller penger'
      button.title=key+' · '+title+' mot '+label
      button.setAttribute('aria-label',button.title+(exit.planned?', foreslått rute':'')+(allowed?'':', mangler tid eller penger'))
      if(arrow)arrow.setAttribute('aria-label','Sving til '+turn+' mot '+label)
    }
    mark()
  }
  sign.addEventListener('click',()=>choose('mål'))
  window.addEventListener('storage',()=>{
    names=getNames()
    updateNames()
    redraw()
  },{signal})
  build()
  return {
    panel,sign,overlay,message,visitButton,
    steer(side){choose({left:'venstre',straight:'rett',right:'høyre'}[side])},
    get straightAllowed(){return !locked&&!!choices.get('rett')},
    getName(id){return names(id)},
    lock(){locked=true;mark()},
    rewind(meters){
      const old=index
      while(index>0&&list[index-1].meters>meters)index--
      build(old===index&&!locked)
    },
    get notice(){return notice},
    get heading(){return arrows[selected]+' '+exitName()},
    get visitName(){return visiting?exitName():null},
    get newRoute(){return !visiting&&choices.get(selected)?.via!=null&&selected!==list[index].planned},
    key(key){
      if(key==='0'&&!sign.disabled){choose('mål');return true}
      const item=keys.get(key)
      if(item)choose(item.turn)
      return !!item
    },
    get turn(){return selected},
    get current(){return list[index]},
    get label(){return name.textContent},
    get rows(){return rows},
    get destination(){return names(list.at(-1).id)},
    update(meters){
      const m=Math.max(0,Math.ceil((list[index].meters-meters)*scale))
      const next=(homeHint.hidden?arrows[selected]+' ':'')+(m>=1000?(Math.ceil(m/100)/10).toLocaleString('nb-NO')+' km':m+' m')
      if(distance.textContent!==next)distance.textContent=next
    },
    pass(){
      if(selected==='vent')throw Error('Mangler veivalg')
      const next=visiting?visit:choices.get(selected)
      if(next!==trip)return next
      if(!list[index].last){index++;build()}
      return null
    }
  }
}
