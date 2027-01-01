import {openSuper} from './super-art.js'
import {catalog} from './catalog.js'
import {el} from '../../ui.js'
import {t} from '../i18n.js'

// Lasten er synlig gjennom rutene i de to bakdørene.
function packageInWindow(type,x){
  if(!type || type==='hire')return ''
  if(type==='virgin'||type==='mated')return '<g transform="translate('+x+' 39)" stroke="#482d15" stroke-width="1.8"><rect width="44" height="25" rx="4" fill="#ffdb83"/><rect x="4" y="4" width="36" height="17" rx="2" fill="#fff5c3"/><image href="./bee.svg" x="8" y="0" width="28" height="24"/></g>'
  if(type==='box'||type==='shallow')return '<g transform="translate('+(x-5)+' 30) scale(.49)">'+openSuper(type)+'</g>'
  const color='#e9ab52'
  const cargo=type==='extractor'?
    '<rect x="3" y="6" width="38" height="26" rx="6" fill="url(#van-metal)"/><ellipse cx="22" cy="7" rx="19" ry="5" fill="#46636c"/><path d="M4 10Q22 18 40 10" stroke="#52c0a3" stroke-width="4"/><path d="M22 6V0h13" fill="none" stroke="#ccd7d3" stroke-width="3"/>':
    '<rect x="0" y="6" width="44" height="26" rx="3" fill="'+color+'"/><path d="M7 6v26M37 6v26" stroke="#80512d" stroke-width="3"/><path d="M16 14H28" stroke-width="3.5"/>'
  return '<g transform="translate('+x+' 33)" stroke="#422d1a" stroke-width="1.8">'+cargo+'</g>'
}

export function vanArt(basket){
  const items=basket.map(k=>typeof k==='string'?k:catalog[k.kind]?.machine?'extractor':k.kind||'colony')
  const cargo=items.filter(k=>k!=='hire' && k!=='extractor')
  if(items.includes('extractor'))cargo.unshift('extractor')
  return `<svg viewBox="0 0 220 188" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <linearGradient id="van-paint" x2="0" y2="1">
        <stop stop-color="#ffe89a"/><stop offset=".18" stop-color="#ffcd3c"/><stop offset=".73" stop-color="#ffb31e"/><stop offset="1" stop-color="#df7917"/>
      </linearGradient>
      <linearGradient id="van-metal">
        <stop stop-color="#64838e"/><stop offset=".32" stop-color="#f8ffff"/><stop offset=".72" stop-color="#abbfc2"/><stop offset="1" stop-color="#647881"/>
      </linearGradient>
      <linearGradient id="van-glass" x2=".28" y2="1">
        <stop stop-color="#234455"/><stop offset="1" stop-color="#508797"/>
      </linearGradient>
      <g id="van-side" stroke="#372a1f" stroke-width="3">
        <rect x="35" y="144" width="28" height="34" rx="6" fill="#272729"/>
        <path d="M39 164H59M39 170H59M39 175H59" stroke="#48494b" stroke-width="2"/>
        <path d="M33 95 8 88V76" fill="none" stroke="#26353c" stroke-width="7"/>
        <rect x="2" y="58" width="19" height="33" rx="6" fill="#394756"/>
        <rect x="5" y="61" width="12" height="22" rx="4" fill="#86c5d2" stroke="none"/>
        <path d="m8 70 6-5" stroke="#e0f7ff" stroke-width="2"/>
      </g>
      <g id="van-edge">
        <rect x="31" y="104" width="14" height="47" rx="5" fill="#6d3029" stroke="#392826" stroke-width="2.5"/>
        <rect class="van-brakelight" x="33" y="106" width="10" height="18" rx="3" fill="#d72d21"/>
        <rect x="33" y="127" width="10" height="8" rx="2" fill="#ffefb0"/>
        <rect x="33" y="138" width="10" height="10" rx="2" fill="#f35d1e"/>
        <path d="M36 110v9" stroke="#ff9881" stroke-width="2.5"/>
        <path d="M32 46h13M32 84h13" stroke="#6b4226" stroke-width="6"/>
        <path d="M32 45h12M32 83h12" stroke="#ffdf81" stroke-width="2"/>
      </g>
      <g id="van-cell"><path d="M0-8 7-4V4L0 8-7 4V-4Z" fill="#ffde62" stroke="#ac6016" stroke-width="1.6"/></g>
    </defs>
    <ellipse cx="110" cy="177" rx="105" ry="10" fill="#142324" opacity=".39"/>
    <g class="van-flank" stroke="#432f19" stroke-width="3" stroke-linejoin="round">
      <ellipse cx="43" cy="156" rx="12" ry="17" fill="#20262b"/>
      <path d="M0 13 41 23Q48 25 49 38L56 82 71 95V146L58 151Q54 129 42 132Q29 132 27 158L0 163Z" fill="#de8114"/>
      <path d="M1 18 41 27Q45 30 46 38L52 84 66 98 3 106Z" fill="#ffbe23" stroke="none"/>
      <path d="M32 40 44 43 49 81 32 81Z" fill="#488396"/>
      <path d="M27 25V129M32 95H40" fill="none" stroke="#87491e"/>
      <path d="M59 107H71V119H59Z" fill="#fff6b1"/>
    </g>
    <use href="#van-side"/><use href="#van-side" transform="translate(220 0) scale(-1 1)"/>
    <g class="van-shell">
      <path d="M26 148V43Q28 17 36 11Q46 3 65 3H155Q174 3 184 11Q192 17 194 43V148Q194 164 181 164H39Q26 164 26 148Z" fill="url(#van-paint)" stroke="#412d21" stroke-width="4"/>
      <path d="M35 41Q36 12 57 11H161Q183 11 185 41" fill="none" stroke="#fff3ac" stroke-width="5"/>
      <path d="M26 94V152Q26 164 41 164H179Q194 164 194 152V94L183 105H37Z" fill="#e68719"/>
      <rect x="39" y="18" width="142" height="136" rx="12" fill="url(#van-paint)" stroke="#935015" stroke-width="2.5"/>
      <path d="M110 19V154" stroke="#774419" stroke-width="2.5"/>
      <path d="M113 20V151" stroke="#fff0a0" stroke-width="1.5"/>
      <rect x="84" y="6" width="52" height="8" rx="3" class="van-brakelight" fill="#cf331b" stroke="#412d21" stroke-width="2.3"/>
      <rect x="46" y="26" width="57" height="40" rx="7" fill="url(#van-glass)" stroke="#343437" stroke-width="4"/>
      <rect x="117" y="26" width="57" height="40" rx="7" fill="url(#van-glass)" stroke="#343437" stroke-width="4"/>
      ${packageInWindow(cargo[0],52)}${packageInWindow(cargo[1],123)}
      <path d="M50 54V34Q50 30 55 30H77ZM62 61 88 30H96L70 61ZM121 54V34Q121 30 126 30H148ZM133 61 159 30H167L141 61Z" fill="#bff7fe" opacity=".27"/>
      <path d="M28 103H192V143H28Z" fill="#193e36"/>
      <path d="M45 106H175L183 122 175 140H45L37 122Z" fill="#225c4c" stroke="#113c31" stroke-width="2"/>
      <use href="#van-edge"/><use href="#van-edge" transform="translate(220 0) scale(-1 1)"/>
      <g fill="#ffef69" stroke="#ffba11" stroke-width="2">
        <rect class="indicator-left" x="32" y="135" width="12" height="14" rx="3"/>
        <rect class="indicator-right" x="176" y="135" width="12" height="14" rx="3"/>
      </g>
      <g transform="translate(110 84)">
        <use href="#van-cell" x="-35" y="3"/><use href="#van-cell" x="-49" y="3"/><use href="#van-cell" x="-42" y="-9"/>
        <use href="#van-cell" x="35" y="3"/><use href="#van-cell" x="49" y="3"/><use href="#van-cell" x="42" y="-9"/>
        <path d="M0-26 24-14V13L0 26-24 13V-14Z" fill="#fff3c4" stroke="#3b2b1d" stroke-width="3"/>
        <image href="./bee.svg" x="-22" y="-18" width="44" height="37"/>
      </g>
      <text x="110" y="133" font-size="26" font-weight="900" font-family="system-ui,sans-serif" letter-spacing="-.7" text-anchor="middle" fill="#fff7db" stroke="#152d28" stroke-width="2" paint-order="stroke">${t('vanName')}</text>
      <rect x="84" y="144" width="21" height="6" rx="3" fill="#343437"/>
      <rect x="115" y="144" width="21" height="6" rx="3" fill="#343437"/>
      <rect x="23" y="153" width="174" height="15" rx="5" fill="#495560" stroke="#302a27" stroke-width="3"/>
      <path d="M32 157H77M143 157H188" stroke="#92a5a9" stroke-width="3"/>
      <rect x="81" y="153" width="58" height="15" rx="3" fill="#fffcdf" stroke="#382718" stroke-width="2"/>
      <text x="110" y="164" font-size="10.5" font-weight="800" text-anchor="middle" fill="#362916">BIE 01</text>
    </g>
  </svg>`
}

// Ett kort bilhorn ved trykk, med synlig tilbakemelding også uten lyd.
export function makeVan(basket){
  const button=el('button',{type:'button',class:'bee-van',title:t('vanHint'),'aria-label':t('honk')+' · '+t('vanName')})
  button.innerHTML=vanArt(basket)
  const bubble=el('span',{class:'horn-bubble','aria-hidden':'true'},t('honkBubble'))
  button.append(bubble)
  let sound=null,timer=null
  function honk(){
    if(timer!==null)return
    button.classList.add('honking')
    timer=setTimeout(()=>{timer=null;button.classList.remove('honking')},830)
    try{
      const Audio=window.AudioContext||window.webkitAudioContext
      if(!Audio)return
      sound??=new Audio()
      if(sound.state==='suspended')sound.resume().catch(()=>{})
      const now=sound.currentTime
      for(const frequency of [405,511]){
        const osc=sound.createOscillator(),gain=sound.createGain()
        osc.type='triangle'
        osc.frequency.value=frequency
        osc.connect(gain);gain.connect(sound.destination)
        gain.gain.setValueAtTime(0,now)
        for(const [t0,t1] of [[0,.105],[.18,.34]]){
          gain.gain.setValueAtTime(0,now+t0)
          gain.gain.linearRampToValueAtTime(.052,now+t0+.012)
          gain.gain.setValueAtTime(.052,now+t1-.025)
          gain.gain.linearRampToValueAtTime(0,now+t1)
        }
        osc.start(now);osc.stop(now+.36)
      }
    }catch{ /* Snakkeboblen fungerer også i nettlesere uten lyd. */ }
  }
  button.addEventListener('click',honk)
  const side=button.querySelector('.van-flank')
  function position({x,y,scale,tilt,brake,flank=0,signal=0}){
    side.setAttribute('transform','translate('+(flank<0?32:188)+' 0) scale('+flank+' 1)')
    button.classList.toggle('left-signal',signal<0)
    button.classList.toggle('right-signal',signal>0)
    const w=220*scale
    const width=w.toFixed(2)+'px'
    if(button.style.width!==width)button.style.width=width
    button.style.transform='translate3d('+(x-w/2)+'px,'+(y-177*scale)+'px,0) rotate('+tilt+'rad)'
    button.classList.toggle('braking',brake)
  }
  return {button,position,dispose(){
    button.removeEventListener('click',honk)
    clearTimeout(timer)
    if(sound && sound.state!=='closed')sound.close().catch(()=>{})
  }}
}
