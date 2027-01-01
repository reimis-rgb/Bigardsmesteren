import {el} from '../../ui.js'
import {landscape} from './landscape.js'

const colors=['#dd573b','#178b81','#368bc9','#ef9d15','#8860b9','#d15265','#548840','#5a65b2','#c96328','#167377','#b94c83','#ce8415','#7f499e','#a564bc','#835cbf']
const hair=['#70381d','#b47439','#35251f','#914427','#d1c2a8','#453325','#41271b','#f2ca63','#e58b36','#302729','#583523','#e4dac3','#b76a30','#eab970','#64352b']
const faces=['#fbc78e','#e7a772','#b77648','#ffcf98','#ffd597','#f4ac73','#965331','#ffce94','#f4b574','#bc7340','#edac79','#f8c88c','#f3ac7e','#da996f','#a66034']
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')

function keeper(i){
  const skin=faces[i],wool=hair[i],shirt=colors[(i+5)%12]
  const hat=[0,1,6,7,11,12].includes(i),beard=[1,3,9,11,13].includes(i)
  const specs=[2,4,5,7,11,14].includes(i)
  return `<g stroke="#452b1e" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
    ${i%2===0?`<path fill="${wool}" d="M-29-4Q-32-37 0-33Q30-36 29-4L34 21Q30 33 12 26H-20Q-39 25-32 12Z"/>`:''}
    <path d="M-40 50Q-40 20-10 18H10Q40 20 40 50Z" fill="${shirt}"/>
    <path d="M-24 47L-27 24L-19 20L-13 34H13L19 20L27 24L24 48Z" fill="#ffefb8"/>
    <path d="M-10 14V22Q0 34 10 22V14" fill="${skin}"/>
    <circle cx="-24" cy="1" r="6" fill="${skin}"/><circle cx="24" cy="1" r="6" fill="${skin}"/>
    <rect x="-24" y="-25" width="48" height="48" rx="21" fill="${skin}"/>
    <path d="M-24 1Q-34-32-5-29Q28-35 24 1Q17-2 14-17Q-1-8-17-12L-21 0Z" fill="${wool}"/>
    ${beard?`<path d="M-23 3Q-14 13-9 8Q0 4 9 8Q17 12 23 3Q24 29 0 29Q-22 29-23 3" fill="${wool}"/>`:''}
    <g fill="#40291f" stroke="none"><ellipse cx="-10" cy="0" rx="2.5" ry="3.3"/><ellipse cx="10" cy="0" rx="2.5" ry="3.3"/></g>
    <path d="M-14-6q4-3 8-1m12 0q4-2 8 1" stroke-width="2.7" fill="none"/>
    <path d="M-5 12q5 5 10 0" fill="#fffdf3"/>
    <path d="M0 3l-2 3h4" fill="none" stroke="#923b20" opacity=".62" stroke-width="1.5"/>
    <path d="M-18 7h3m30 0h3" stroke="#d35237" stroke-width="4" opacity=".52"/>
    ${specs?'<g fill="#fffffe22"><circle cx="-11" r="8"/><circle cx="11" r="8"/><path d="M-3-1h6M-19-2l-5-1m43 1 5-1"/></g>':''}
    ${hat?`<path fill="#f3c469" d="M-24-19L-19-33Q-5-39 18-34L24-19Z"/><path d="M-23-23h45v7h-45z" fill="${shirt}"/><ellipse cy="-17" rx="35" ry="4" fill="#ffe290"/>`:
    i===4||i===8?`<circle cy="-30" r="12" fill="${wool}"/>`:
    i===5||i===9?`<path fill="${shirt}" d="M-24-15Q-22-37 1-35Q22-35 25-16L31-11Q4-15-24-15Z"/>`:''}
  </g>`
}

function art(i){
  const color=colors[i]
  return `<svg aria-hidden="true" focusable="false" viewBox="0 0 214 166">
    <ellipse cx="107" cy="155" rx="101" ry="10" fill="#53401e44"/>
    <g stroke="#57321a" stroke-width="3" stroke-linejoin="round">
      <path d="M18 45H196V126H18Z" fill="#955429"/>
      <path d="M25 42H189V125H25Z" fill="#704327"/>
      <path d="M17 33H29V121H17ZM185 33H197V121H185Z" fill="#efac59"/>
      <path d="M34 95H180M34 92H180" stroke="#9e6841"/>
      <g transform="translate(107 72)">${keeper(i)}</g>
      <g stroke-width="2" fill="#eba844">
        <path d="M35 88H68V113H35Z" fill="#d68236"/><rect x="32" y="84" width="39" height="8" rx="2" fill="#ffe497"/>
        <path d="M43 101h16M150 91h28" stroke-width="4"/>
        <rect x="147" y="88" width="31" height="24" rx="4" fill="#f2bc62"/><rect x="144" y="85" width="37" height="7" rx="2" fill="#fff3ba"/>
        <path d="M155 85v-6h13v6" fill="none" stroke="#ffe0a2" stroke-width="3"/>
        <image href="./bee.svg" x="149" y="89" width="26" height="24"/>
      </g>
      <path d="M19 118H195V155H19Z" fill="#b87030"/>
      <rect x="12" y="111" width="190" height="10" rx="3" fill="#ffce76"/>
      <rect x="24" y="122" width="166" height="31" rx="5" fill="#fff0b6" stroke-width="2.5"/>
      <path d="M30 136h3m148 0h3" stroke-width="4" stroke-linecap="round"/>
      <g class="fair-logo" stroke-width="1.6">
        <path d="M51 137H84M130 137H163" stroke="#b87734" stroke-width="3" stroke-linecap="round"/>
        <path d="M93 130l7-4 7 4v8l-7 4-7-4z" fill="#ffb623"/>
        <path d="M107 130l7-4 7 4v8l-7 4-7-4z" fill="#ffe478"/>
        <path d="M100 142l7-4 7 4v7l-7 4-7-4z" fill="#ff971d"/>
      </g>
      <path d="M8 33L24 6Q107 0 190 6L206 33Z" fill="#fff7d9"/>
      ${repeat(9,j=>{
        const x=8+j*22,top=24+j*166/9
        return `<path d="M${top} 6h18.44L${x+22} 33H${x}Z" stroke="none" fill="${j%2?'#fff5d5':color}"/>
         <path d="M${x} 32h22v7q-11 13-22 0Z" stroke-width="2.2" fill="${j%2?'#fff2c3':color}"/>`
      })}
      <path d="M8 32L24 6Q107 0 190 6L206 32" fill="none"/>
      <path stroke="white" opacity=".38" d="M27 9H187"/>
    </g></svg>`
}
export function stall(i,cls='stand-picture'){
  const pic=el('span',{class:cls})
  pic.innerHTML=art(i)
  return pic
}

export function fairScene(m){
  const node=el('div',{class:'fair-scene','aria-hidden':'true'})
  node.innerHTML=landscape(m)+`<svg class="bunting" viewBox="0 0 720 70">
    <path d="M0 0Q180 80 360 12Q540 80 720 0" fill="none" stroke="#61452b" stroke-width="2"/>
    ${repeat(20,j=>{
      const s=j<10?(j+.5)/10:(19.5-j)/10
      return `<path transform="translate(${j*36+18} ${80*s-68*s*s}) rotate(${(j<10?1:-1)*(12-22*s)})" d="M-11 0H11L0 21Z" stroke="#56301c" stroke-width="1.4" fill="${['#f7b719','#d9572b','#e8f4dc','#189e8b'][j%4]}"/>`
    })}</svg>`
  return node
}
