import {el} from '../../ui.js'
import {crossings,turnTrip} from './junctions.js'
import {tripPath} from './places.js'
import {lengthFor} from './trip.js'

const directions=[
  ['venstre','←','Venstre','1'],['rett','↑','Rett fram','2'],['høyre','→','Høyre','3']
]
const arrows={vent:'?',venstre:'←',rett:'↑',høyre:'→',mål:'⚑'}
const span=text=>el('span',{},text)

// Én skiltgruppe per veistrekning. Hent kun profildata ved start eller endring.
export function wayfinding(trip,game,getNames,signal,redraw){
  const list=crossings(trip),length=lengthFor(trip),scale=tripPath(trip).km*1000/length
  let index=list.findIndex(c=>c.meters>trip.meters)
  if(index<0)index=list.length-1
  let names=getNames(),selected,choices,notice=''
  const name=el('bdi'),distance=span(''),caption=span('')
  const sign=el('button',{type:'button',class:'junction-sign'},distance,name,caption)
  const panel=el('div',{class:'junction-panel',role:'group','aria-label':'Velg vei i neste kryss'})
  const keys=new Map()
  function choose(turn){
    if(signal.aborted)return
    if(!choices.get(turn)){
      notice=choices.has(turn)?'Ikke nok tid eller penger til denne veien.':'Ingen vei til '+turn+' i neste kryss.'
      redraw()
      return
    }
    notice=''
    selected=turn
    mark()
    redraw()
  }
  function mark(){
    const c=list[index]
    sign.disabled=!choices.get('mål')||(c.last&&selected==='mål')
    sign.setAttribute('aria-pressed',String(selected==='mål'))
    caption.textContent=selected==='mål'?(c.last?'Mål · stopp':'Stopper her'):
      choices.get('mål')?'Trykk for å stoppe':'Gjennomkjøring'
    for(const {button,turn} of keys.values())button.setAttribute('aria-pressed',String(selected===turn))
  }
  function build(){
    const c=list[index]
    notice=''
    choices=new Map([['mål',turnTrip(game,trip,c,'mål')]])
    panel.replaceChildren()
    keys.clear()
    for(const [turn,arrow,title,key] of directions){
      const exit=c.exits.find(e=>e.turn===turn)
      if(!exit)continue
      const option=turnTrip(game,trip,c,turn)
      choices.set(turn,option)
      const button=el('button',{type:'button',class:exit.planned?'planned':'',disabled:!option,
        'aria-keyshortcuts':key,onclick:()=>choose(turn)},
        el('strong',{},arrow+' '+title),el('bdi'))
      panel.append(button)
      keys.set(key,{button,turn,title,exit})
    }
    // GPS-en anbefaler bare en retning. Uten rattutslag kjører bilen rett fram.
    selected=c.last?'mål':c.exits.length===1?c.planned:choices.get('rett')?'rett':'vent'
    updateNames()
    mark()
  }
  function updateNames(){
    name.textContent=names(list[index].id)
    for(const [key,{button,title,exit}] of keys){
      const label=names(exit.to)
      button.lastChild.textContent=button.disabled?'Mangler tid eller penger':label
      button.title=key+' · '+title+' mot '+label
      button.setAttribute('aria-label',button.title+(exit.planned?', foreslått rute':'')+(button.disabled?', mangler tid eller penger':''))
    }
  }
  sign.addEventListener('click',()=>choose('mål'))
  window.addEventListener('storage',()=>{
    names=getNames()
    updateNames()
    redraw()
  },{signal})
  build()
  return {
    panel,sign,
    steer(side){choose(side==='left'?'venstre':'høyre')},
    get notice(){return notice},
    get newRoute(){return choices.get(selected)?.via!=null&&selected!==list[index].planned},
    key(key){
      if(key==='0'&&!sign.disabled){choose('mål');return true}
      const item=keys.get(key)
      if(item)choose(item.turn)
      return !!item
    },
    get turn(){return selected},
    get current(){return list[index]},
    get label(){return name.textContent},
    get destination(){return names(list.at(-1).id)},
    update(meters){
      const m=Math.max(0,Math.ceil((list[index].meters-meters)*scale))
      const next=arrows[selected]+' '+(m>=1000?(Math.ceil(m/100)/10).toLocaleString('nb-NO')+' km':m+' m')
      if(distance.textContent!==next)distance.textContent=next
    },
    pass(){
      if(selected==='vent')throw Error('Mangler veivalg')
      const next=choices.get(selected)
      if(next!==trip)return next
      if(!list[index].last){index++;build()}
      return null
    }
  }
}
