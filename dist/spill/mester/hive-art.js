import {hiveParts} from './hive-parts.js'
import {openSuper} from './super-art.js'
import {C} from './config.js'

const ns='http://www.w3.org/2000/svg'
const unit=24
function svg(viewBox) {
  const node=document.createElementNS(ns,'svg')
  node.setAttribute('viewBox',viewBox)
  node.setAttribute('aria-hidden','true')
  node.setAttribute('focusable','false')
  return node
}

function part(id,y=0) {
  const node=document.createElementNS(ns,'g')
  if(y)node.setAttribute('transform','translate(0 '+y+')')
  node.innerHTML=hiveParts[id]
  return node
}

// Kroppen står fast på bakken. Kassene stables under taket.
export function hiveArt(h) {
  const count=h.power ? Math.min(C.maxBoxes,Math.max(0,Math.trunc(h.boxes||0))) : 0
  const rise=count*unit
  const image=svg('0 0 110 '+(110+rise))
  image.classList.add('hive-art')
  image.setAttribute('data-boxes',count)
  image.append(part('body',rise))
  for(let i=count-1;i>=0;i--) image.append(part('super',i*unit))
  image.append(part('roof'))
  if(h.power) image.append(part('bee',rise))
  return image
}

const icons={
  map:'<path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17"/>',
  journal:'<path d="M3 4Q8 2 12 5Q17 2 21 4V20Q16 18 12 21Q8 18 3 20ZM12 5V21"/>',
  market:'<path d="M2 9 5 4H19L22 9Q22 14 17 11Q14 14 12 11Q9 14 7 11Q2 14 2 9ZM4 13V20H20V13M4 16H20M8 5L7 9M12 5V9M16 5L17 9"/>',
  spinning:'<path d="M12 2C10 7 5 10 5 15a7 7 0 0 0 14 0c0-5-5-8-7-13Z M8.5 15a3.5 3.5 0 0 0 3.5 3.5"/>',
  store:'<path d="M3 17H2V6a1 1 0 0 1 1-1h12l4 6 3 2v4h-2M8 17h7 M13 5v12M14 11h5"/><circle cx="5.5" cy="17" r="2.5"/><circle cx="17.5" cy="17" r="2.5"/>',
  warehouse:'<path d="M2 20V8l10-5 10 5v12H2Z M6 20V10h12v10 M6 14h12 M6 17h12"/>',
  shop:'<path d="M3 9h18l-2 11H5L3 9Z M7 9l3-6 M17 9l-3-6 M9 13v3 M15 13v3"/>',
  sale:'<path d="M6 3h12v4H6z M7 7 5 10v9q0 2 2 2h10q2 0 2-2v-9l-2-3 M5 11h14 M5 17h14"/>',
  ledger:'<path d="M5 3h15v18H5z M3 7h4 M3 12h4 M3 17h4 M11 8h5 M11 12h5 M11 16h3"/>'
}
export function toolIcon(name) {
  const icon=svg('0 0 24 24')
  icon.classList.add('tool-icon')
  icon.innerHTML=icons[name]
  return icon
}

const equipment={
  frames:'<g stroke="#543715" stroke-width="2.1" stroke-linejoin="round"><path fill="#d99c44" d="M6 5h24v20H6z"/><path fill="#ffe5a0" d="M2 10h24v19H2z"/><path fill="#ffbb30" d="M6 14h16v11H6z"/><path d="M1 10h27M4 5h27" stroke-linecap="round"/></g>',
  extractor:'<g stroke="#4c3824" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M9 22 7 30m16-8 2 8M16 7V2h7v3" fill="none"/><path fill="#aac0c7" d="M6 9v14q10 6 20 0V9Z"/><ellipse cx="16" cy="9" rx="10" ry="3" fill="#f1faf9"/><path d="M10 14v7" stroke="white"/><path d="M17 21h4v5h-4z" fill="#ffbf3b"/></g>',
  jar:'<g stroke="#5b381d" stroke-width="2"><path d="M8 7h16v4l2 3v12q0 3-3 3H9q-3 0-3-3V14l2-3Z" fill="currentColor"/><rect x="7" y="3" width="18" height="6" rx="2" fill="#ffd663"/><path d="M6 16h20v8H6z" fill="#fff4cc"/><path d="M10 12h3" stroke="#fff" stroke-linecap="round"/></g>'
}
export function itemIcon(name) {
  const icon=svg(name==='hives'?'0 0 110 110':name==='supers'?'0 0 110 84':'0 0 32 32')
  icon.classList.add('item-icon','item-'+name)
  if(name==='hives') icon.append(part('body'),part('roof'))
  else if(name==='supers') icon.innerHTML=openSuper('box')
  else icon.innerHTML=equipment[name]
  return icon
}
