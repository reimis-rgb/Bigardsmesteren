import {slots} from './comb.js'
import {C} from './config.js'
import {freeBoxes,living,kg} from './engine.js'

// Les fra samme øyeblikksbilde som brettet. Ingen egne lagertall skal lagres.
export function inventoryOf(g) {
  const count = (total,used) => ({free:total-used,used,total})
  const active = living(g)
  const total = g.hives.length
  const onHives = active.filter(h=>h.boxes>0).map(h=>({id:h.id,boxes:h.boxes}))
  const pending = active.reduce((sum,h)=>sum+kg(h),0)
  return {
    hives:count(total,active.length),
    frames:count(total*C.frames,active.reduce((n,h)=>n+slots(h),0)),
    supers:count(g.boxes,g.boxes-freeBoxes(g)),
    extractor:g.extractor,
    onHives,
    honey:{summer:g.stock.summer,heather:g.stock.heather,total:kg(g.stock),pending}
  }
}
