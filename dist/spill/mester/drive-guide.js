import {el} from '../../ui.js'
import {curves,roads,onCurve,route,placeFor} from './places.js'
import {highlight} from './map-art.js'

// Bruk reiseretningen, også når spilleren følger en vei baklengs.
export function along(path,fraction){
  let left=path.km*Math.max(0,Math.min(1,fraction))
  for(const [i,edge] of path.edges.entries()){
    const [from,,km]=roads[edge]
    if(left>=km&&i+1<path.edges.length){left-=km;continue}
    const p=onCurve(curves[edge],path.steps[i]===from?left/km:1-left/km)
    const [a,b,c]=path.steps.slice(i,i+3).map(placeFor)
    let turn='mål'
    if(c){
      const cross=(b.col-a.col)*(c.row-b.row)-(b.row-a.row)*(c.col-b.col)
      turn=cross===0?'rett':cross>0?'høyre':'venstre'
    }
    return {p,turn,km:Math.max(0,km-left)}
  }
}
export function driveGuide(trip){
  const path=route(trip.from,trip.to,trip.base)
  const points=path.steps.map(placeFor)
  const xs=points.map(p=>p.x*22),ys=points.map(p=>p.y*22)
  const mid=v=>(Math.min(...v)+Math.max(...v))/2
  const range=v=>Math.max(...v)-Math.min(...v)
  const side=Math.max(290,range(xs),range(ys)*1.35)*1.33
  const w=side/98
  const line=highlight(path.edges)
  const viewBox=[mid(xs)-side/2,mid(ys)-side*.37,side,side*.74].join(' ')
  const box=el('div',{class:'wf-gps','aria-label':'Navigasjon langs ruten'})
  box.innerHTML=`<svg viewBox="${viewBox}" aria-hidden="true">
    <path d="${highlight(roads.map((_,i)=>i))}" stroke="#f9edbf" stroke-width="${w*2.5}" fill="none"/>
    <path d="${line}" fill="none" stroke="#204c81" stroke-linecap="round" stroke-width="${w*6}"/>
    <path d="${line}" fill="none" stroke="#63d3ff" stroke-width="${w*2.5}"/>
    <circle cx="${xs.at(-1)}" cy="${ys.at(-1)}" r="${w*4.5}" fill="#ffc234" stroke="#562e12" stroke-width="${w*2}"/>
    <circle class="wf-vehicle" r="${w*5}" fill="#075fc2" stroke="white" stroke-width="${w*2.4}"/>
  </svg><strong></strong>`
  const dot=box.querySelector('.wf-vehicle'),label=box.querySelector('strong')
  const signs={rett:'↑',høyre:'↱',venstre:'↰',mål:'⚑'}
  let previous
  function draw(fraction){
    // GPS-visningen oppdateres i trinn på maksimalt 20 spillmeter.
    const step=Math.floor(path.km*fraction*50)
    if(previous===step)return
    previous=step
    const {p,turn,km}=along(path,fraction)
    dot.setAttribute('cx',p.x*22);dot.setAttribute('cy',p.y*22)
    const distance=km>=1?(Math.ceil(km*10)/10).toLocaleString('nb-NO')+' km':Math.ceil(km*1000)+' m'
    label.textContent=fraction>=1?'Framme':signs[turn]+' '+distance
    label.setAttribute('aria-label',fraction>=1?'Framme':(turn==='mål'?'Mål':turn==='rett'?'Rett frem':'Sving til '+turn)+' om '+distance)
  }
  return {box,draw}
}
