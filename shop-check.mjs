import assert from 'node:assert/strict'
import {start,preview,finish,project,remove,plan} from './dist/spill/mester/engine.js'
import {goods,catalog,range,offer} from './dist/spill/mester/catalog.js'
import {checkout,allowedBasket,cartFor,travel,enterStore,validTrip,lengthFor,leaveStore,deliver} from './dist/spill/mester/trip.js'
import {store} from './dist/spill/mester/storage.js'
import {shelfItems} from './dist/spill/mester/stock-shelves.js'
const base={...start(123),turn:5,cash:100000}
const buy=(kind,shop=1)=>({type:'goods',kind,shop})
assert.equal(goods.length,70)
assert.equal(range(9).length,39)
for(const shop of [1,9]){
  for(const item of range(shop)){
    const result=preview(base,buy(item.id,shop))
    assert.ok(result.next,item.id)
    assert.equal(result.entry.cost,offer(base,shop,item.id).cost)
    assert.equal(result.entry.time,item.time)
  }
  for(let turn=0;turn<60;turn++)assert.ok(range(shop).some(i=>offer({...base,turn},shop,i.id).deal))
}
assert.equal(preview(base,buy('motor12',9)).error,'unavailable')
const num=offer(base,9,'sugar').stock
const cart=Array(num).fill(buy('sugar',9))
assert.equal(cartFor(base,cart).next.supplies.food,num*10)
assert.equal(cartFor(base,[...cart,buy('sugar',9)]).error,'soldOut')
assert.ok(cartFor(base,[...cart,buy('sugar',1)]).next)
assert.deepEqual(base.supplies,{})
const out=travel(null,9)
const trip={...enterStore({...out,meters:lengthFor(out)}),basket:['wood','wax','shallow','sugar','smoker'].map(k=>buy(k,9))}
const old={...base,trip}
delete old.supplies
delete old.gear
assert.ok(validTrip(old))
const local=new Map(),storage={getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v)}
store(storage,'shop').save(old,null)
const saved=store(storage,'shop').load().game
assert.equal(travel(saved.trip,1),null)
assert.equal(leaveStore(saved.trip),saved.trip)
const bought=checkout(project(saved).next,saved.trip)
assert.ok(bought.total>0)
assert.equal(bought.entries.length,5)
assert.equal(bought.total,cartFor(project(saved).next,saved.trip.basket).total)
assert.equal(checkout(project(saved).next,bought.trip),null)
assert.equal(allowedBasket(bought.trip,bought.trip.basket.slice(0,-1)),false)
assert.ok(validTrip({...saved,trip:bought.trip}))
const restart=store(storage,'payment')
restart.save({...saved,trip:bought.trip},null)
const paid=restart.load().game.trip
assert.equal(paid.paid,5)
assert.equal(travel(paid,1).packed,5)
const extra=checkout(project(saved).next,{...paid,basket:[...paid.basket,buy('sugar',9)]})
assert.equal(extra.total,offer(base,9,'sugar').cost)
assert.equal(extra.entries.length,1)
assert.equal(extra.trip.paid,6)
const home=leaveStore(paid)
const yard=deliver({...saved,trip:{...home,meters:lengthFor(home)}})
assert.equal(deliver(yard),yard)
const stocked=shelfItems(project(yard).next)
assert.ok(stocked.some(x=>x.item?.id==='smoker'))
assert.ok(stocked.some(x=>x.item?.resource==='food'&&x.quantity==='10 kg'))
assert.ok(stocked.some(x=>x.item?.id==='wood'))
const apidea=checkout(base,{...trip,basket:[buy('apidea',9),buy('apidea',9)]})
const returnTrip=leaveStore(apidea.trip)
const arrived=deliver({...base,trip:{...returnTrip,meters:lengthFor(returnTrip)}})
for(const g of [project(arrived).next,finish(arrived,base.turn)]){
  assert.equal(shelfItems(g).find(x=>x.item?.resource==='apidea')?.quantity,'2 stk.')
}
const frames=plan(yard,{type:'build',kind:'ready'}).game
const boxes=plan(frames,{type:'build',kind:'box'}).game
const made=project(boxes).next
assert.ok(!shelfItems(made).some(x=>['wood','wax','shallow'].includes(x.item?.id)))
assert.equal(made.boxes,base.boxes+1)
assert.equal(made.supplies.ready,0)
assert.equal(remove(boxes,0).skipped.length,2)
assert.equal(preview(made,{type:'feed',ids:[1,2]}).entry.cost,140)
assert.equal(preview(made,{type:'check',ids:[1,2]}).next.gear.smoker.left,catalog.smoker.life-2)
assert.equal(made.gear.smoker.left,catalog.smoker.life)
const worn={...base,machine:'manual3',extractor:true,gear:{manual3:{left:1,paid:2850}},hives:base.hives.map(h=>({...h,summer:2}))}
const harvest=preview(worn,{type:'harvest',ids:[1,2]})
assert.equal(harvest.entry.cost,24)
assert.equal(Math.round(harvest.entry.time*60),115)
const service={type:'service',kind:'manual3'}
const serviced=preview(harvest.next,service)
assert.equal(serviced.next.gear.manual3.left,catalog.manual3.life)
assert.equal(preview(serviced.next,service).error,'noService')
assert.equal(worn.gear.manual3.left,1)
const upgrade=preview(worn,buy('motor4'))
assert.equal(upgrade.next.gear.manual3,undefined)
assert.equal(upgrade.entry.cost+upgrade.entry.trade,offer(worn,1,'motor4').cost)
const stock={...base,stock:{summer:15,heather:0}}
const packed=cartFor(stock,[buy('glass1'),buy('labels')]).next
const sale=preview(packed,{type:'sale',direct:true,kind:'summer',amount:15})
assert.equal(sale.entry.packaging,36)
assert.equal(sale.entry.cost,-2139)
assert.equal(sale.next.supplies.glass,0)
assert.equal(sale.next.supplies.labels,9)
const done=finish({...stock,plan:sale.next.plan},stock.turn)
assert.equal(done.cash,sale.next.cash)
assert.equal(done.ledger.reduce((n,a)=>n+a.change,base.cash),done.cash)
assert.equal(done.ledger.find(a=>a.type==='packaging').change,-36)
console.log('Godkjent. Sortiment, månedstilbud, tomme hyller, betaling, levering, lagerbeholdning, eldre lagring, montering, angring, slitasje, service, innbytte og emballasjeregnskap.')
