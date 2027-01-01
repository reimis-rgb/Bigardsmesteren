import {curves,intersection,onCurve} from './places.js'
const pt=p=>Math.round(p.x*22)+' '+Math.round(p.y*22)
export const strokeOf=({controls:c})=>'M'+pt(c[0])+'C'+c.slice(1).map(pt).join(' ')
const lines=curves.map(strokeOf)
export const highlight=edges=>edges.map(i=>lines[i]).join(' ')
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const leaves=['#3a915c','#4b9954','#72ae4d','#418454']
const use=(symbol,x,y,size=1,angle=0)=>`<use href="#wf-${symbol}" transform="translate(${Math.round(x)} ${Math.round(y)}) rotate(${angle}) scale(${size.toFixed(2)})"/>`
let art
export function terrain(){
  if(art)return art
  let seed=217
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const each=(n,fn)=>repeat(n,i=>fn(i%10,Math.floor(i/10)))
  const tree=(x,y,s=1)=>use(random()<.46?'pine':'oak',x,y,s*(.62+.6*random()))
  const forest=repeat(4,k=>`<g id="wf-wood${k}"><ellipse fill="${leaves[k]}" opacity=".53" rx="67" ry="46"/>${repeat(13,i=>tree((random()-.5)*111,i*6-29))}</g>`)
  const artDefs=`<defs>
  <linearGradient id="wf-water" x2=".3" y2="1"><stop stop-color="#47b9c7"/><stop offset="1" stop-color="#288bb0"/></linearGradient>
  <linearGradient id="wf-land" x2=".2" y2="1"><stop stop-color="#96bf77"/><stop offset=".4" stop-color="#badb82"/><stop offset="1" stop-color="#8fc575"/></linearGradient>
  <pattern width="12" height="12" id="wf-grain" patternUnits="userSpaceOnUse" patternTransform="rotate(25)"><path stroke="#fff29c" stroke-width="4" d="M5 0V12"/></pattern>
  <g id="wf-pine"><ellipse rx="15" ry="6" cx="3" fill="#25512c" opacity=".28"/><path d="M0 0v-22" stroke="#704626" stroke-width="6"/><path fill="#206149" d="M0-51l17 43Q0 0-17-8Z"/><path fill="#38865a" d="M0-51l12 29Q0-16-12-22Z"/><path fill="#66ae62" d="M0-51l-2 43-14-1Z"/></g>
  <g id="wf-oak"><ellipse rx="18" ry="6" cx="3" fill="#25512c" opacity=".29"/><path d="M0 0v-22" stroke="#794928" stroke-width="6"/><circle cy="-25" r="20" fill="#358451"/><circle cx="-5" cy="-30" r="16" fill="#75ad43"/><circle cx="-9" cy="-35" r="9" fill="#a2c951"/></g>${forest}
  <g id="wf-farm"><ellipse rx="36" ry="11" fill="#604215" opacity=".25"/><path fill="#fff6d4" d="M-25-23L-15-36 27-21V0H-25Z"/><path fill="#c78f56" d="M-4-21H27V0H-4Z"/><path stroke="#9e3c2a" stroke-width="5" fill="#df6040" d="M-29-20l14-18H17L31-20H-3L-15-38"/><path fill="#684325" d="M-19 0v-15h9V0M2-15h6v7H2M14-15h6v7h-6Z"/></g>
  <g id="wf-field"><rect x="-69" y="-41" width="138" height="82" rx="22" fill="#e7bc46" stroke="#98b254" stroke-width="5"/><rect x="-69" y="-41" width="138" height="82" rx="22" fill="url(#wf-grain)"/></g>
  <g id="wf-peak"><ellipse rx="59" ry="14" fill="#668956" opacity=".5"/><path fill="#7c9694" d="M-58 0L0-95 58 0Z"/><path fill="#577679" d="M0-95L58 0H11Z"/><path fill="#f9ffeb" d="M-26-53L0-95 27-51 6-61-1-47-9-61Z"/></g>
  <path id="wf-ripple" d="M-14 0q7-3 14 0t14 0" stroke="#bcf4e7" stroke-width="3" stroke-linecap="round" fill="none"/>
  <g id="wf-pool"><path fill="url(#wf-water)" stroke="#f1e3a6" stroke-width="7" d="M-62-11Q-53-59-6-46T53-29Q86 2 40 31T-19 35Q-73 31-62-11Z"/>${use('ripple',-20,-17)}${use('ripple',16,13,.8)}</g>
  <g id="wf-meadow">${repeat(17,i=>`<circle cx="${Math.round(random()*105-52)}" cy="${Math.round(random()*60-30)}" r="${2+i%3}" fill="${['#fffbd5','#f9db35','#fffde4','#ff9573'][i%4]}"/>`)}</g>
  </defs>`
  const blocks=each(100,(i,j)=>{
    if(i===3)return ''
    const cell=[intersection(i,j),intersection(i+1,j),intersection(i,j+1),intersection(i+1,j+1)]
    const center=k=>cell.reduce((v,p)=>v+5.5*p[k],0)
    const x=center('x'),y=center('y'),angle=Math.round(random()*52-26)
    const n=(i*3+j*7+i*j)%13
    if((!j&&i%3)||n===12)return use('peak',x-22,y+27,1.12)+use('peak',x+32,y+37,.87)+tree(x-53,y+42)
    if(n===6)return use('pool',x,y,.94,angle)+tree(x-58,y+34)+tree(x-39,y+51,.8)
    if(n===0||n===2||n===4||n===9)return use('wood'+(j%4),x,y,.93)+use('meadow',x+40,y+55,.55)
    if(n===5||n===8)return use('meadow',x,y,1.3)+tree(x+41,y-26)+tree(x-50,y+42)
    return use('field',x,y-9,.93,angle)+tree(x-53,y+42)+use('farm',x+15,y+46,.92)+tree(x+53,y+31,.78)
  })
  const border=repeat(110,i=>[tree(14,i*20),tree(2186,i*20),tree(i*20,32),tree(i*20,2193)].join(''))
  const riverAt=j=>(intersection(3,j).x+intersection(4,j).x)*11
  let stream='M'+riverAt(0)+' -20',water=''
  for(let j=0;j<11;j++){
    const x=riverAt(j),y=(intersection(3,j).y+intersection(4,j).y)*11
    stream+=' Q'+(x+35*Math.sin(j*14))+' '+(y-94)+' '+x+' '+y
    water+=use('ripple',x-6,y-19,.68)+use('ripple',x+2,y+42,.8)
  }
  stream+=' L'+riverAt(10)+' 2230'
  const river=[['#7ab671',87],['#ede1a6',68],['#7ad8cf',53],['url(#wf-water)',42]].map(([color,width])=>`<path d="${stream}" stroke="${color}" stroke-width="${width}" fill="none"/>`).join('')+water
  const strokes=(d,width,color)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`
  const main=lines.filter((_,i)=>curves[i].trunk).join(' '),all=lines.join(' ')
  const bridges=curves.filter(c=>c.bridge).map(c=>{
    const p=onCurve(c,.5),q=onCurve(c,.6)
    return `<g transform="translate(${pt(p)}) rotate(${Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI})"><rect x="-51" y="-16" width="102" height="32" fill="#704124" rx="5"/><path d="M-48 0H48" stroke="#e8ae66" stroke-width="22" stroke-dasharray="10 2"/></g>`
  }).join('')
  art=`<svg viewBox="0 0 2200 2200" aria-hidden="true" class="wf-country">${artDefs}<path fill="url(#wf-land)" d="M0 0H2200V2200H0Z"/>
    ${repeat(108,i=>`<ellipse cx="${Math.round(random()*2200)}" cy="${Math.round(random()*2200)}" rx="${98+i%9*10}" ry="${65+i%8*11}" opacity=".22" fill="${['#6fb964','#e3e681','#96b649'][i%3]}"/>`)}
    ${border}${blocks}${river}
    ${strokes(all,21,'#a69359')}${strokes(main,31,'#9a814d')}${strokes(all,15,'#f4d996')}${strokes(main,25,'#fae6b4')}
    <path d="${main}" fill="none" stroke="#d3af72" stroke-width="3" stroke-dasharray="12 13"/>${bridges}</svg>`
  return art
}

export function markerArt(type){
  const building={
    square:'<path d="M5 18H55V42H5Z" fill="#9d4929"/><rect x="11" y="18" width="38" height="16" fill="#613e26"/><circle cx="30" cy="24" r="5" fill="#ffdd9b"/><path d="M3 32H57V45H3Z" fill="#ffb02c"/><path d="M6 38H54" stroke="#ffe2a1"/><path d="M1 14 9 2H51L59 14V19H1Z" fill="#fff5c3"/><path d="M3 16 11 4H15L9 16ZM20 16 23 4H27L26 16ZM35 16 34 4H38L41 16ZM51 16 46 4H50L57 16Z" stroke="#cb3a27" fill="#cb3a27"/><path d="M1 18Q6 24 11 18Q16 24 21 18Q26 24 31 18Q36 24 41 18Q46 24 51 18Q56 24 59 18" fill="#ffebae"/>',
    shop:'<rect x="7" y="13" width="46" height="32" fill="#eb7040"/><rect x="14" y="25" width="12" height="20" fill="#844530"/><rect x="31" y="25" width="16" height="12" fill="#adedef"/><path d="M2 14 9 2H51L58 14Z" fill="#ca402a"/><path d="M4 14H56V20H4Z" fill="#fff7cd"/><path d="M10 15v4m13-4v4m14-4v4m13-4v4" stroke="#db3726" stroke-width="6"/>',
    bees:'<path d="M9 45V21L30 6 50 21V45Z" fill="#fff2b1"/><path d="M41 14V4h7v17" fill="#fc9057"/><path d="M2 20 30 1 58 20 54 25 30 9 6 25Z" fill="#208b79"/><rect x="16" y="27" width="11" height="18" fill="#9e5429"/><rect x="34" y="24" width="11" height="11" fill="#8adadc"/><path d="M39 24V35M34 30H45" stroke-width="1.5"/>',
    used:'<path fill="#9962ba" d="M8 45V18L17 7H43L52 18V45Z"/><path fill="#dabff3" d="M7 23H53V45H7Z"/><path fill="#ffda59" d="M4 20H56V28H4Z"/><path fill="#fcffec" d="M19 38Q16 35 20 32L34 18Q31 7 42 5L39 12 43 15 50 12Q50 22 39 23L25 38Q22 41 19 38Z"/>',
    home:'<path fill="#ffb02d" d="M8 12H52V42H8Z"/><path fill="#43937e" d="M3 13V6H57V13Z"/><path d="M8 23H52M8 33H52M14 42V47M46 42V47M24 18H36M24 28H36"/><image href="./bee.svg" x="30" y="-7" width="33" height="30"/>'
  }[type]
  return `<svg viewBox="-3 -5 66 56" aria-hidden="true"><ellipse cx="30" cy="45" rx="30" ry="5" fill="#4934154a"/><g stroke="#452913" stroke-width="2.9" stroke-linejoin="round" stroke-linecap="round">${building}</g></svg>`
}
