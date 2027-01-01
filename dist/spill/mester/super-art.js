import {C} from './config.js'

// Samme åpne kasse i butikk, bruktmarked, bil, kvittering og lager.
// Langsidene er parallelle med vektoren (64, 8), dybden med (28, -19).
const bars=Array.from({length:C.frames},(_,i)=>{
  const x=20+i*5.4,y=27+i*.675
  return `<g data-bar="${i+1}" transform="translate(${x} ${y})">
    <path d="M0 0 18-12.2l4.6.575L4.6.575Z" fill="#ffbd49" stroke="#73421e" stroke-width=".9"/>
    <path d="M1.8-.5 18.4-11.6" stroke="#ffe396" stroke-width="1.2"/>
  </g>`
}).join('')

export function openSuper(kind){
  const framed=kind==='box'
  return `<g data-super="${framed?'framed':'empty'}" stroke="#463929" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M9 29 37 10 101 18 73 37Z" fill="#c7fff0"/>
    <path d="M19 27 38 14 91 20.6 72 33.6Z" fill="#184b44" stroke-width="1.5"/>
    <path d="M19 27 38 14v15.4Z" fill="#267d71" stroke-width="1.3"/>
    <path d="M38 18 85 24" fill="none" stroke="#2c685c" stroke-width="2"/>
    ${framed?bars:''}
    <path d="M9 29 73 37 101 18V52L73 71 9 63Z" fill="#68d9c6"/>
    <path d="M73 37 101 18V52L73 71Z" fill="#208e86"/>
    <path d="m12 35 58 7" stroke="#d3fff2" stroke-width="3"/>
    <path d="m12 57 58 7" stroke="#36b8a6" stroke-width="3"/>
    <path d="m30 47 22 2.75m30-5.5 10-7" stroke="#174942" stroke-width="4"/>
    <path d="m31 50 20 2.5" stroke="#bfffea" stroke-width="1.8"/>
    <path d="M9 59 73 67 101 48V52L73 71 9 63Z" fill="#fff3cf"/>
  </g>`
}
