import {el} from '../../ui.js'
import {catalog,builds,resourceNames,resourceUnit} from './catalog.js'
import {stockOf,remaining} from './equipment.js'

const div=(cls,...nodes)=>el('div',{class:cls},nodes)
const strong=s=>el('strong',{},s)
const hint=s=>el('p',{class:'hint'},s)
const heading=s=>el('h3',{},s)
const pair=(a,b)=>div('pair',el('span',{},a),strong(b))
export function workshop(g,api){
  const supply=Object.entries(g.supplies||{}).filter(([,n])=>n>0)
  const tools=Object.keys(g.gear||{})
  function control(label,order){
    if(!api)return null
    const {entry,reason,label:cost}=api.quote(order)
    return entry?el('button',{class:'button subtle wide',type:'button',onclick:()=>api.commit(order)},label+' · '+cost):hint(reason)
  }
  const projects=Object.entries(builds).map(([kind,recipe])=>{
    const parts=Object.entries(recipe.parts)
    return div('build-choice',strong(recipe.name),
      parts.map(([key,n])=>pair(resourceNames[key],stockOf(g,key)+' / '+n)),
      control(recipe.name,{type:'build',kind}))
  })
  const list=tools.map(id=>{
    const item=catalog[id],left=remaining(g,id)
    return div('gear-row',pair(item.name,left+' / '+item.life+' bruk igjen'),
      hint(item.detail),left===0?el('p',{class:'danger'},'Trenger service'):null,
      left<item.life?control('Utfør service',{type:'service',kind:id}):null)
  })
  return div('workshop',heading('Forbruksvarer og deler'),
    supply.length?supply.map(([key,n])=>pair(resourceNames[key],n+' '+resourceUnit(key))):hint('Ingen varer på hylla ennå.'),
    el('details',{open:supply.some(([key])=>Object.values(builds).some(b=>key in b.parts))},
      el('summary',{},'Monter rammer og bygg kuber'),projects),
    heading('Verktøy og service'),list.length?list:hint('Utstyr du kjøper, brukes automatisk.'))
}
