import {el} from '../../ui.js'
import {t} from '../i18n.js'
import {landscape} from './landscape.js'
import {remainingDistance,lengthFor,driveStep,mapped,remainingSeconds,canTravel} from './trip.js'
import {placeFor,homeId,stopId,timeLabel,tripPath} from './places.js'
import {renderer} from './road.js'
import {driveGuide} from './drive-guide.js'
import {turnSide,turnSeconds} from './turn-scene.js'
import {rememberApproach,passedCrossing,reversePlan,reverseCost} from './junctions.js'
import {wayfinding} from './wayfinding.js'
import {makeVan} from './van.js'

const div=(cls,...args)=>el('div',{class:cls},args)
const keyMap={ArrowUp:'throttle',KeyW:'throttle',Space:'throttle',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'}

// Scenen eier tastatur, berøring og animasjon helt til spilleren forlater den.
export function driving(trip,m,{checkpoint,arrive,cancel,enter,home,manifest,game,getNames,redirect,rolling}) {
  // Veivalgene leser samme lokale tur når kjørelengden øker under rygging.
  trip={...trip}
  const events=new AbortController(), {signal}=events
  const returning=trip.stage==='home'
  const distance=lengthFor(trip)
  const assisted=mapped(trip)
  if(assisted)trip.km??=tripPath(trip).km
  const dest=placeFor(stopId(trip))
  const canCancel=!trip.diverted&&!returning&&(!assisted||trip.from===homeId)
  const state={meters:trip.meters,lane:trip.lane,speed:rolling?.speed||0}
  const keys=new Map(rolling?.keys), pedals=new Map(rolling?.pedals), burst={}
  const canvas=el('canvas',{'aria-hidden':'true'})
  const backdrop=div('drive-horizon')
  backdrop.innerHTML=landscape(m)
  const svg=backdrop.querySelector('svg')
  svg.setAttribute('viewBox','0 0 720 191')
  svg.setAttribute('preserveAspectRatio','xMidYMax slice')
  const van=makeVan(trip.basket)
  const signs=assisted?wayfinding(trip,game,getNames,signal,onChoice):null
  const paint=renderer(canvas,m,returning,van.position,trip,signs)
  const speed=el('strong',{},'0 km/t')
  const remaining=el('strong',{},distance+' m')
  const progress=el('progress',{value:trip.meters,max:distance,'aria-label':t('roadProgress')})
  const timer=el('strong',{class:'road-clock'})
  const hud=div('road-hud',speed,progress,remaining,assisted?timer:null)
  const originalTitle=returning?t('toYard'):dest.type==='square'?'Til markedsplassen':'Til '+dest.name
  const target=el('h2',{},originalTitle)
  const status=el('p',{class:'road-tip',role:'status'})
  const guide=assisted?driveGuide(trip):null
  const scenery=div('drive-viewport',backdrop,canvas,van.button,guide?.box,signs?.overlay,signs?.message,signs?.sign)
  const head=div('route-title',target)
  if(canCancel)head.append(el('button',{class:'button flat',type:'button',onclick:cancel},t('cancelTrip')))
  const buttons={}
  let throttleOn=!!rolling?.throttle
  const active=k=>(k==='throttle' && throttleOn) || [...keys.values(),...pedals.values()].includes(k) || (burst[k]||0)>0
  let frame=0,last=0,stopped=false,savedAt=state.meters,steer=0
  let waiting=false,phase=null,reversing=null,reverseNotice=''
  let passed=assisted?passedCrossing(trip,state.meters):null
  const reverse=assisted?el('button',{type:'button',class:'reverse-button','aria-keyshortcuts':'R',onclick:backUp}):null
  const lowMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const kmPerMeter=assisted?tripPath(trip).km/distance:0
  const brakeHeld=()=>[...keys.values(),...pedals.values()].includes('brake')
  let backSpeed=rolling?.backSpeed||0,brakedFor=backSpeed?1:0
  let reverseTurn=rolling?.reverseTurn
  const paintRoad=()=>{
    // Vis den faktisk kjørte svingen baklengs, uavhengig av neste GPS-valg.
    const arc=reverseTurn&&backSpeed&&!lowMotion?1-(signs.current.meters-state.meters)/(3*Math.PI):0
    if(arc>0&&turnSide(reverseTurn))paint(state,0,false,arc,reverseTurn)
    else paint(state,steer,active('brake')&&!backSpeed,phase)
  }
  function releaseBrake(){
    if(brakeHeld())return
    if(backSpeed)save()
    brakedFor=backSpeed=0
    reverseTurn=null
    reverseNotice=''
  }
  function brakeMotion(){
    return {keys:[...keys].filter(([,v])=>v==='brake'),pedals:[...pedals].filter(([,v])=>v==='brake')}
  }
  function blockReverse(message){
    reverseNotice=message
    backSpeed=0
    return false
  }
  // Manuell rygging fortsetter gjennom kryss. Bare en tidligere omlegging
  // av GPS-ruten krever ny scene. Da følger den holdte bremsen med.
  function reverseStep(dt){
    if(reverseNotice)return false
    burst.brake=0
    waiting=false
    steer=state.lane=0
    throttleOn=false
    burst.throttle=0
    backSpeed=Math.min(8,backSpeed+8*dt)
    if(phase!=null){
      phase=Math.max(0,phase-backSpeed*dt/(3*Math.PI))
      if(phase===0){
        phase=null
        signs.rewind(state.meters)
      }
      return false
    }
    const meters=Math.max(0,state.meters-backSpeed*dt)
    const {extra,reverseRest}=reverseCost(trip,(state.meters-meters)*kmPerMeter)
    const budget='Ikke nok tid eller penger til å rygge lenger.'
    if(extra&&!canTravel(game,{...trip,km:trip.km+extra}))return blockReverse(budget)
    trip.km+=extra
    trip.reverseRest=reverseRest
    state.meters=meters
    if(passed&&meters<passed.edgeStart){
      reverseTurn=passed.cross.planned
      passed=passedCrossing(trip,meters)
      signs.rewind(meters)
    }else if(extra)signs.rewind(meters)
    if(meters>0)return false
    if(!passed)return blockReverse('Du er tilbake ved starten av etappen.')
    const plan=reversePlan(game,trip,0,passed,.001)
    if(!plan)return blockReverse(budget)
    const exit=passed.cross.exits.find(e=>e.to===tripPath(trip).steps[1])
    stopped=true
    redirect(plan.back,{...brakeMotion(),backSpeed,reverseTurn:exit?.turn})
    return true
  }
  function backUp(){
    if(stopped||!passed||reversing||brakeHeld()||phase!=null||signal.aborted)return
    const result=reversePlan(game,trip,state.meters,passed)
    if(!result){
      reverseNotice='Ikke nok tid eller penger til å rygge og fullføre turen.'
      draw()
      return
    }
    save()
    stopInputs()
    waiting=false
    reversing={...result,start:state.meters,elapsed:0,duration:lowMotion?0:Math.min(4,.65+result.overshoot*2)}
    signs.lock()
    signs.message.textContent='Rygger til '+signs.getName(passed.cross.id)
    draw()
    wake()
  }
  function pass(){
    const cross=signs.current
    const next=signs.pass()
    reverseNotice=''
    if(!next){
      passed=passedCrossing(trip,state.meters)
      return false
    }
    stopped=true
    const inputs=brakeHeld()?brakeMotion():{throttle:throttleOn,keys:[...keys].filter(([,v])=>v==='throttle')}
    redirect(rememberApproach(trip,cross,next),{speed:state.speed,...inputs})
    return true
  }
  function onChoice(){
    if(stopped||reversing)return
    reverseNotice=''
    if(waiting&&signs.turn!=='vent'){
      waiting=false
      last=0
      wake()
    }
    draw()
  }
  function save() {
    if(stopped || reversing || phase!=null || state.meters===distance)return
    checkpoint({...trip,meters:state.meters,lane:state.lane})
    savedAt=state.meters
  }
  function stopInputs(){
    throttleOn=false
    keys.clear();pedals.clear()
    brakedFor=backSpeed=0
    reverseTurn=null
    reverseNotice=''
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
    if(assisted){
      const shortcut={left:'←',straight:'↑',right:'→',brake:'↓',throttle:'W'}[control]
      button.append(el('kbd',{class:'drive-key','aria-hidden':'true'},shortcut))
    }
    function engage() {
      if(stopped||reversing)return
      if(['left','straight','right'].includes(control))signs?.steer(control)
      if(control==='throttle')throttleOn=true
      if(control==='brake'){throttleOn=false;burst.throttle=0;reverseNotice=''}
      burst[control]=control==='brake'?.34:.24
      wake()
    }
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0||stopped||reversing)return
      button.setPointerCapture(e.pointerId)
      pedals.set(e.pointerId,control)
      engage()
    })
    for(const event of ['pointerup','pointercancel','lostpointercapture']){
      button.addEventListener(event,e=>{
        pedals.delete(e.pointerId)
        if(event==='pointercancel')burst[control]=0
        if(control==='brake'){releaseBrake();wake()}
      })
    }
    button.addEventListener('contextmenu',e=>e.preventDefault())
    button.addEventListener('click',e=>{if(e.detail===0)engage()})
    return button
  }
  // Ved scenebytte forsvinner pekergrepet på den gamle pedalen.
  for(const event of ['pointerup','pointercancel']){
    window.addEventListener(event,e=>{
      if(pedals.delete(e.pointerId)){releaseBrake();wake()}
    },{signal})
  }
  const controls=div('drive-controls',
    div('steering',pedal('left',t('driveLeft'),'turn'),assisted?pedal('straight','Rett fram','turn straight'):null,pedal('right',t('driveRight'),'turn')),
    div('pedals',pedal('brake',t('brake'),'brake'),pedal('throttle',t('throttle'),'accelerator')))
  if(assisted){
    buttons.brake.title='Hold bremsen inne i ett sekund etter stopp for å rygge'
    buttons.brake.setAttribute('aria-label',t('brake')+'. '+buttons.brake.title)
    buttons.brake.append(el('small',{class:'brake-hint'},'Hold for å rygge'))
  }
  const view=div('drive-view',head,hud,scenery,signs?.panel,controls,signs?div('drive-actions',reverse,signs.visitButton):null,status)
  if(trip.basket.length)view.append(div('truck-load',el('strong',{},t('loadTitle')),manifest))
  const getControls=()=>({throttle:active('throttle'),brake:active('brake'),steer:Number(active('right'))-Number(active('left'))})
  function draw(){
    if(signs){
      const title=signs.visitName?'Til '+signs.visitName:
        !returning&&dest.type==='yard'?'Til '+signs.destination:originalTitle
      if(target.textContent!==title)target.textContent=title
    }
    if(reverse){
      reverse.hidden=!passed
      reverse.disabled=!!reversing||brakeHeld()||phase!=null
      if(passed){
        const caption='Rygg til '+signs.getName(passed.cross.id)
        if(reverse.textContent!==caption)reverse.textContent=caption
      }
      buttons.straight.disabled=!signs.straightAllowed
      buttons.straight.classList.toggle('turn-now',signs.turn==='rett')
    }
    signs?.update(state.meters)
    guide?.draw(state.meters/distance)
    scenery.classList.toggle('reversing',!!reversing||backSpeed>0)
    paintRoad()
    for(const [name,button] of Object.entries(buttons))button.classList.toggle('held',active(name))
    buttons.throttle.setAttribute('aria-pressed',String(active('throttle')))
    const speedLabel=reversing?'R · Rygg':(backSpeed?'R ':'')+Math.round((backSpeed||state.speed)*3.6)+' km/t'
    const left=remainingDistance(trip,state.meters)
    if(speed.textContent!==speedLabel)speed.textContent=speedLabel
    if(remaining.textContent!==left)remaining.textContent=left
    progress.value=state.meters
    if(assisted){
      const label=timeLabel(remainingSeconds(trip,state))
      if(timer.textContent!==label)timer.textContent=label
    }
    const warn=!assisted && Math.abs(state.lane)>.68
    buttons.left.classList.toggle('turn-now',signs?signs.turn==='venstre':warn && state.lane>0)
    buttons.right.classList.toggle('turn-now',signs?signs.turn==='høyre':warn && state.lane<0)
    const needGas=!active('throttle') && !state.speed
    const recover=state.lane>0?(needGas?t('resumeLeft'):t('veerLeft')):(needGas?t('resumeRight'):t('veerRight'))
    const guidance=phase!=null?signs.message.textContent:signs?.notice||(waiting?'Velg en tilgjengelig vei med skiltene.':
      signs?.turn==='vent'?'Velg retning før krysset. Bilen venter hvis du ikke velger.':
      turnSide(signs?.turn)?signs.heading+' · Bilen svinger til '+signs.turn+' i neste kryss.':
      signs?.newRoute?'Gult viser veien du tar. Velg blått for å følge GPS-en.':
      trip.via!=null&&state.meters<65?'GPS-en har funnet en ny rute. Trykk på stedsnavnet for å stoppe der.':
      'Blått viser GPS-forslaget. Gult viser hvor du kjører. Velg retning med piltastene eller skiltene.')
    const braking=assisted&&brakeHeld()?(backSpeed?'Rygger · Slipp bremsen for å stoppe.':
      state.speed?'Bremser …':'Hold bremsen inne i ett sekund for å rygge.'):''
    const tip=reversing?signs.message.textContent:reverseNotice||braking|| (assisted?((needGas?'Trykk på Gass. ':'')+guidance):warn?recover:t('pedalHelp')+(needGas?' '+t('vanHint'):''))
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
    const stopName=signs?.destination||dest.name
    target.textContent=stopName
    const entry=el('button',{type:'button',class:'button primary enter-shop',onclick:enter},dest.type==='square'?'Gå inn på markedsplassen':trip.market?'Besøk '+stopName:t('enterShop'))
    controls.replaceChildren(entry)
    controls.classList.add('parked')
    signs?.panel.remove()
    signs?.sign.remove()
    signs?.overlay.remove()
    signs?.message.remove()
    signs?.visitButton.remove()
    reverse?.remove()
    status.remove()
  }
  function tick(now){
    frame=0
    if(stopped||signal.aborted)return
    const dialog=document.querySelector('dialog[open]')
    if(document.hidden||dialog){
      pause()
      if(dialog&&reversing)dialog.addEventListener('close',wake,{once:true,signal})
      return
    }
    // Bruk medgått tid også når enheten tegner få bilder per sekund.
    // Ved pause eller skjult vindu blir tidspunktet satt på nytt ved neste start.
    const dt=last?Math.min(assisted?60:.35,Math.max(0,(now-last)/1000)):0
    last=Math.max(last,now)
    if(reversing){
      reversing.elapsed+=dt
      const f=reversing.duration?Math.min(1,reversing.elapsed/reversing.duration):1
      const ease=f*f*(3-2*f)
      state.meters=reversing.start+(passed.edgeStart-reversing.start)*ease
      state.lane=0
      if(f===1){
        stopped=true
        redirect(reversing.back,null)
      }else{draw();wake()}
      return
    }
    const steps=Math.max(1,Math.ceil(dt*60))
    for(let i=0;i<steps && state.meters<distance;i++){
      const input=getControls()
      const step=dt/steps
      // Verken automatisk brems ved T-kryss eller et kort trykk teller som hold.
      if(assisted&&brakeHeld()&&state.speed===0){
        if(brakedFor>=1){
          if(reverseStep(step))return
          if(reverseNotice)break
          continue
        }
        brakedFor=Math.min(1,brakedFor+step)
      }else brakedFor=0
      if(phase!=null){
        const speed=state.speed
        const pace=6*Math.PI/2/turnSeconds
        state.speed=Math.max(0,Math.min(pace,speed+step*(input.brake?-23:input.throttle?8:-10)))
        phase+=step*(speed+state.speed)/(6*Math.PI)
        if(phase>=1){
          phase=null
          state.lane=0
          state.meters=signs.current.meters
          if(pass())return
        }
        continue
      }
      steer=input.steer
      const mustWait=signs?.turn==='vent'
      if(mustWait&&signs.current.meters-state.meters<=6+state.speed**2/46){
        input.brake=true
      }
      const entrySpeed=state.speed
      Object.assign(state,driveStep(state,input,dt/steps,returning,trip))
      if(mustWait&&state.meters>=signs.current.meters-6){
        // Vent ved T-kryss. Ikke gjett en retning, selv ved lange bilder.
        state.meters=Math.max(savedAt,signs.current.meters-6)
        state.speed=0
        waiting=true
        if(brakeHeld())continue
        last=0
        save()
        draw()
        return
      }
      if(signs && state.meters>=signs.current.meters){
        if(turnSide(signs.turn)&&!lowMotion){
          // Hold den gamle etappen åpen til kamera og bil er på den nye veien.
          signs.lock()
          phase=0
          state.meters=signs.current.meters-.001
          state.lane=0
          state.speed=Math.min(entrySpeed||state.speed,3*Math.PI/turnSeconds)
          steer=0
          for(const name in burst)burst[name]=0
        }else if(pass())return
      }
      for(const name in burst)burst[name]=Math.max(0,burst[name]-dt/steps)
    }
    if(state.meters===distance){finish();return}
    draw()
    if(Math.abs(state.meters-savedAt)>20)save()
    if(reverseNotice&&brakeHeld()){save();last=0;return}
    if(state.speed || (throttleOn && Math.abs(state.lane)<.85) || keys.size || pedals.size || Object.values(burst).some(x=>x>0))wake()
    else {save();last=0}
  }
  function wake(){
    if(stopped||frame||signal.aborted)return
    if(!last)last=performance.now()
    frame=requestAnimationFrame(tick)
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||stopped||document.querySelector('dialog[open]'))return
    if(reversing)return
    if(signs&&e.code==='KeyR'){
      e.preventDefault()
      if(!e.repeat)backUp()
      return
    }
    if(!e.repeat&&signs?.key(e.key)){e.preventDefault();return}
    if(!keyMap[e.code])return
    if(e.code==='Space' && e.target.closest('button'))return
    e.preventDefault()
    // Velg rett fram én gang. Å holde gassen inne skal ikke oppheve en ny sving.
    if(!e.repeat&&e.code==='ArrowUp'&&signs?.straightAllowed&&signs.turn!=='mål'){
      signs.steer('straight')
    }
    if(!e.repeat && ['left','right'].includes(keyMap[e.code])){
      signs?.steer(keyMap[e.code])
      burst[keyMap[e.code]]=.16
    }
    if(keyMap[e.code]==='brake'){
      if(e.repeat)return
      reverseNotice=''
      throttleOn=false
      burst.throttle=0
    }
    keys.set(e.code,keyMap[e.code])
    wake()
  },{signal})
  window.addEventListener('keyup',e=>{
    if(keys.delete(e.code)&&keyMap[e.code]==='brake'){
      releaseBrake()
      if(!frame)wake()
    }
  },{signal})
  window.addEventListener('blur',pause,{signal})
  window.addEventListener('pagehide',pause,{signal})
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)pause()
    else if(reversing)wake()
  },{signal})
  const observer=new ResizeObserver(paintRoad)
  observer.observe(canvas)
  if(trip.meters===distance){
    if(returning)queueMicrotask(()=>{if(!signal.aborted)finish()})
    else finish()
  }else{
    draw()
    if(rolling)wake()
  }
  return {view,dispose(){stopped=true;cancelAnimationFrame(frame);events.abort();observer.disconnect();van.dispose()}}
}
