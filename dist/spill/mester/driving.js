import {el} from '../../ui.js'
import {t} from '../i18n.js'
import {landscape} from './landscape.js'
import {remainingDistance,lengthFor,driveStep,mapped,remainingSeconds} from './trip.js'
import {placeFor,homeId,stopId,timeLabel} from './places.js'
import {renderer} from './road.js'
import {driveGuide} from './drive-guide.js'
import {makeVan} from './van.js'

const div=(cls,...args)=>el('div',{class:cls},args)
const keyMap={ArrowUp:'throttle',KeyW:'throttle',Space:'throttle',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'}

// Scenen eier tastatur, berøring og animasjon helt til spilleren forlater den.
export function driving(trip,m,{checkpoint,arrive,cancel,enter,home,manifest}) {
  const events=new AbortController(), {signal}=events
  const returning=trip.stage==='home'
  const distance=lengthFor(trip)
  const assisted=mapped(trip)
  const dest=placeFor(stopId(trip))
  const canCancel=!returning&&(!assisted||trip.from===homeId)
  const state={meters:trip.meters,lane:trip.lane,speed:0}
  const keys=new Map(), pedals=new Map(), burst={}
  const canvas=el('canvas',{'aria-hidden':'true'})
  const backdrop=div('drive-horizon')
  backdrop.innerHTML=landscape(m)
  const svg=backdrop.querySelector('svg')
  svg.setAttribute('viewBox','0 0 720 191')
  svg.setAttribute('preserveAspectRatio','xMidYMax slice')
  const van=makeVan(trip.basket)
  const paint=renderer(canvas,m,returning,van.position,trip)
  const speed=el('strong',{},'0 km/t')
  const remaining=el('strong',{},distance+' m')
  const progress=el('progress',{value:trip.meters,max:distance,'aria-label':t('roadProgress')})
  const timer=el('strong',{class:'road-clock'})
  const hud=div('road-hud',speed,progress,remaining,assisted?timer:null)
  const target=el('h2',{},returning?t('toYard'):dest.type==='square'?'Til markedsplassen':'Til '+dest.name)
  const status=el('p',{class:'road-tip',role:'status'})
  const guide=assisted?driveGuide(trip):null
  const scenery=div('drive-viewport',backdrop,canvas,van.button,guide?.box)
  const head=div('route-title',target)
  if(canCancel)head.append(el('button',{class:'button flat',type:'button',onclick:cancel},t('cancelTrip')))
  const buttons={}
  let throttleOn=false
  const active=k=>(k==='throttle' && throttleOn) || [...keys.values(),...pedals.values()].includes(k) || (burst[k]||0)>0
  let frame=0,last=0,stopped=false,savedAt=state.meters,steer=0
  function save() {
    if(stopped || state.meters===distance)return
    checkpoint({...trip,meters:state.meters,lane:state.lane})
    savedAt=state.meters
  }
  function stopInputs(){
    throttleOn=false
    keys.clear();pedals.clear()
    for(const key of Object.keys(buttons)){
      burst[key]=0
      buttons[key].classList.remove('held')
    }
    steer=0
    state.speed=0
    last=0
  }
  function pause() {
    if(stopped)return
    stopInputs()
    save()
    draw()
  }
  function pedal(control,label,cls){
    const button=el('button',{class:'pedal '+cls,type:'button','aria-label':label},label)
    buttons[control]=button
    function engage() {
      if(control==='throttle')throttleOn=true
      if(control==='brake')throttleOn=false
      burst[control]=control==='brake'?.34:.24
      wake()
    }
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0||stopped)return
      button.setPointerCapture(e.pointerId)
      pedals.set(e.pointerId,control)
      engage()
    })
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      button.addEventListener(event,e=>{pedals.delete(e.pointerId); if(event==='pointercancel')burst[control]=0})
    }
    button.addEventListener('contextmenu',e=>e.preventDefault())
    button.addEventListener('click',e=>{if(e.detail===0)engage()})
    return button
  }
  const controls=div('drive-controls',
    div('steering',pedal('left',t('driveLeft'),'turn'),pedal('right',t('driveRight'),'turn')),
    div('pedals',pedal('brake',t('brake'),'brake'),pedal('throttle',t('throttle'),'accelerator')))
  const view=div('drive-view',head,hud,scenery,controls,status)
  if(trip.basket.length)view.append(div('truck-load',el('strong',{},t('loadTitle')),manifest))
  const getControls=()=>({throttle:active('throttle'),brake:active('brake'),steer:Number(active('right'))-Number(active('left'))})
  function draw(){
    guide?.draw(state.meters/distance)
    paint(state,steer,active('brake'))
    for(const [name,button] of Object.entries(buttons))button.classList.toggle('held',active(name))
    buttons.throttle.setAttribute('aria-pressed',String(active('throttle')))
    const speedLabel=Math.round(state.speed*3.6)+' km/t'
    const left=remainingDistance(trip,state.meters)
    if(speed.textContent!==speedLabel)speed.textContent=speedLabel
    if(remaining.textContent!==left)remaining.textContent=left
    progress.value=state.meters
    if(assisted){
      const label=timeLabel(remainingSeconds(trip,state))
      if(timer.textContent!==label)timer.textContent=label
    }
    const warn=!assisted && Math.abs(state.lane)>.68
    buttons.left.classList.toggle('turn-now',warn && state.lane>0)
    buttons.right.classList.toggle('turn-now',warn && state.lane<0)
    const needGas=!active('throttle') && !state.speed
    const recover=state.lane>0?(needGas?t('resumeLeft'):t('veerLeft')):(needGas?t('resumeRight'):t('veerRight'))
    const tip=assisted?(needGas?'Trykk på Gass for å kjøre. Bilen følger veien når du slipper rattet.':'Styr med Venstre og Høyre. Slipp for styrehjelp. Trykk på bilen for å tute.'):warn?recover:t('pedalHelp')+(needGas?' '+t('vanHint'):'')
    if(status.textContent!==tip)status.textContent=tip
    status.classList.toggle('on-verge',warn)
  }
  function finish() {
    if(stopped)return
    stopped=true
    stopInputs()
    draw()
    if(returning){home({...trip,meters:distance,lane:0});return}
    arrive({...trip,meters:distance,lane:0})
    target.textContent=dest.name
    const entry=el('button',{type:'button',class:'button primary enter-shop',onclick:enter},dest.type==='square'?'Gå inn på markedsplassen':trip.market?'Besøk '+dest.name:t('enterShop'))
    controls.replaceChildren(entry)
    controls.classList.add('parked')
    status.remove()
  }
  function tick(now){
    frame=0
    if(stopped||signal.aborted)return
    if(document.hidden||document.querySelector('dialog[open]')){pause();return}
    // Bruk medgått tid også når enheten tegner få bilder per sekund.
    // Ved pause eller skjult vindu blir tidspunktet satt på nytt ved neste start.
    const dt=last?Math.min(assisted?60:.35,Math.max(0,(now-last)/1000)):0
    last=Math.max(last,now)
    const steps=Math.max(1,Math.ceil(dt*60))
    for(let i=0;i<steps && state.meters<distance;i++){
      const input=getControls()
      steer=input.steer
      Object.assign(state,driveStep(state,input,dt/steps,returning,trip))
      for(const name in burst)burst[name]=Math.max(0,burst[name]-dt/steps)
    }
    if(state.meters===distance){finish();return}
    draw()
    if(state.meters-savedAt>20)save()
    if(state.speed || (throttleOn && Math.abs(state.lane)<.85) || keys.size || pedals.size || Object.values(burst).some(x=>x>0))wake()
    else {save();last=0}
  }
  function wake(){
    if(stopped||frame||signal.aborted)return
    if(!last)last=performance.now()
    frame=requestAnimationFrame(tick)
  }
  window.addEventListener('keydown',e=>{
    if(!keyMap[e.code]||e.ctrlKey||e.altKey||e.metaKey||stopped||document.querySelector('dialog[open]'))return
    if(e.code==='Space' && e.target.closest('button'))return
    e.preventDefault()
    if(!e.repeat && ['left','right'].includes(keyMap[e.code]))burst[keyMap[e.code]]=.16
    if(keyMap[e.code]==='brake')throttleOn=false
    keys.set(e.code,keyMap[e.code])
    wake()
  },{signal})
  window.addEventListener('keyup',e=>keys.delete(e.code),{signal})
  window.addEventListener('blur',pause,{signal})
  window.addEventListener('pagehide',pause,{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal})
  const observer=new ResizeObserver(()=>paint(state,steer,active('brake')))
  observer.observe(canvas)
  if(trip.meters===distance)finish()
  else draw()
  return {view,dispose(){stopped=true;cancelAnimationFrame(frame);events.abort();observer.disconnect();van.dispose()}}
}
