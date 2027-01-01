import {start, value, plan, finish, month, replay, remove, project, living} from './dist/spill/mester/engine.js'
import {store} from './dist/spill/mester/storage.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import messages from './dist/spill/messages.js'
import * as labels from './dist/spill/mester/labels.js'
const files = fs.readdirSync('dist/spill/mester').filter(x=>x.endsWith('.js'))
for (const name of files){
  const src=fs.readFileSync('dist/spill/mester/'+name,'utf8')
  for(const [,key] of src.matchAll(/\bt\(['"]([^'"]+)['"]/g)) assert.ok(messages[key],key)
  assert.doesNotMatch(src,/firebase|firestore|fetch\(|https:\/\//i)
}
assert.ok(labels.rules.every(row=>row.every(Boolean)))
import {offers,grade,qualityFactor,wares,sellers,purchases,dueNow} from './dist/spill/mester/market.js'
const marketOrder=(g,kind,id)=>{
  const seller=sellers.findIndex((_,i)=>offers(g,i).some(a=>a.kind===kind))
  return {type:'market',seller,kind,ids:[id]}
}
const init=start(200)
assert.equal(init.startValue,13500)
assert.equal(init.cash,10000)
assert.equal(init.hives.length,2)
assert.equal(value({...init, cash:25500, hives:[...init.hives,...init.hives],boxes:6,stock:{summer:10,heather:0}}).profit,20200)
const food={type:'feed',ids:[1]}
const ready=plan(init,food).game
assert.equal(project(ready).next.cash,9860)
assert.equal(plan(ready,food).error,'duplicate')
assert.equal(project(remove(ready,0).game).next.cash,10000)
const data=new Map()
const local={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
const db=store(local,'lokalt')
db.save(init,null)
db.save(ready,null)
const loaded=store(local,'lokalt').load().game
assert.deepEqual(loaded,JSON.parse(JSON.stringify(ready)))
const feb=finish(loaded,0)
assert.equal(feb.cash,9860)
assert.equal(feb.hours,12)
assert.equal(finish(feb,0),feb)
assert.equal(feb.ledger.length,1)
data.set(db.key+'0','invalid')
assert.deepEqual(store(local,'lokalt').load().game,init)
for(let seed=1;seed<=20;seed++) {
  let g=start(seed)
  for(let i=0;i<60;i++){
    const m=month(g)
    const add=order=>{g=plan(g,order).game??g}
    if(!living(g).length && m>=3)add(marketOrder(g,m>=6?'nuc':'folk',1))
    for(const h of living(g)){
      const act=type=>add({type,ids:[h.id]})
      if(m===4 && !h.boxes) act('add')
      if(m===6 || m===7) act('check')
      if([6,7,8,10].includes(m) && h.summer) act('harvest')
      if(h.food<=7 || (m===10 && h.food<19)) act('feed')
      if(h.sick || h.pressure>48) act('health')
    }
    const n=project(g).next.stock.summer
    if(n>0) add({type:'sale',direct:false,amount:n,kind:'summer'})
    const next=finish(g,i)
    assert.equal(next.turn,i+1)
    assert.equal(next.years.length,Math.floor((i+1)/12))
    assert.equal(next.cash,10000+next.ledger.reduce((sum,e)=>sum+e.change,0))
    assert.equal(finish(next,i),next)
    g=next
  }
  assert.equal(g.end,null)
  assert.equal(g.calendar.length,120)
  assert.equal(finish(g,60).turn,61)
  assert.deepEqual(replay(g).calendar,g.calendar)
  assert.equal(replay(g).openEnded,true)
}
console.log("Godkjent. Lokal gjenoppretting, månedsplan, årsoppgjør, resultatberegning og 20 × 60 måneder.")

import {inventoryOf} from './dist/spill/mester/inventory.js'
import {C} from './dist/spill/mester/config.js'
import {boxCount} from './dist/spill/mester/warehouse.js'

const april={...start(27),turn:3}
const inPlan=(g,order)=>{
  const r=plan(g,order)
  assert.ok(r.game,r.error)
  return r.game
}
const afterPlan=g=>inventoryOf(project(g).next)
const gear=inventoryOf(april)
assert.deepEqual(gear.hives,{free:0,used:2,total:2})
assert.deepEqual(gear.frames,{free:4,used:16,total:20})
assert.deepEqual(gear.supers,{free:2,used:0,total:2})
assert.equal(gear.extractor,false)
assert.equal(boxCount(1),'1 skattekasse')
assert.equal(boxCount(2),'2 skattekasser')
const onFirst=inPlan(april,{type:'add',ids:[1]})
assert.deepEqual(inventoryOf(onFirst),gear)
assert.deepEqual(afterPlan(onFirst).supers,{free:1,used:1,total:2})
assert.deepEqual(afterPlan(onFirst).onHives,[{id:1,boxes:1}])
assert.deepEqual(afterPlan(remove(onFirst,0).game),gear)
const onBoth=inPlan(april,{type:'add',ids:[1,2]})
assert.deepEqual(afterPlan(onBoth).supers,{free:0,used:2,total:2})
const may=finish(onBoth,april.turn)
assert.deepEqual(inventoryOf(may),{...afterPlan(onBoth),frames:{free:2,used:18,total:20}})
assert.equal(plan(may,{type:'add',ids:[1]}).error,'boxes')
const buyBox=inPlan(may,{type:'box'})
const twoHigh=inPlan(buyBox,{type:'add',ids:[1]})
assert.deepEqual(afterPlan(twoHigh).onHives,[{id:1,boxes:2},{id:2,boxes:1}])
assert.deepEqual(afterPlan(twoHigh).supers,{free:0,used:3,total:3})
assert.equal(remove(twoHigh,0).skipped.length,1)
const threeHigh=inPlan(inPlan(finish(twoHigh,4),{type:'box'}),{type:'add',ids:[1]})
assert.deepEqual(afterPlan(threeHigh).onHives,[{id:1,boxes:C.maxBoxes},{id:2,boxes:1}])
const offFirst=inPlan(may,{type:'remove',ids:[1]})
assert.deepEqual(afterPlan(offFirst).supers,{free:1,used:1,total:2})
assert.deepEqual(afterPlan(offFirst).onHives,[{id:2,boxes:1}])
const spareHive=inPlan(may,{type:'hive'})
assert.deepEqual(afterPlan(spareHive).frames,{free:12,used:18,total:30})
const moreBees=inPlan(spareHive,marketOrder(spareHive,'folk',3))
assert.deepEqual(afterPlan(moreBees).hives,{free:0,used:3,total:3})
assert.equal(afterPlan(inPlan(moreBees,{type:'extractor'})).extractor,true)
const merged=inPlan(may,{type:'merge',ids:[1,2]})
assert.deepEqual(afterPlan(merged).supers,{free:1,used:1,total:2})
assert.deepEqual(afterPlan(merged).frames,{free:10,used:10,total:20})
const fullHive=structuredClone(may)
Object.assign(fullHive.hives[0],{summer:10,heather:4})
assert.equal(plan(fullHive,{type:'remove',ids:[1]}).error,'filled')
assert.deepEqual(inventoryOf(fullHive).honey,{summer:0,heather:0,total:0,pending:14})
const harvested=inPlan(fullHive,{type:'harvest',ids:[1]})
assert.deepEqual(afterPlan(harvested).honey,{summer:10,heather:4,total:14,pending:0})
const sold=inPlan(harvested,{type:'sale',direct:true,kind:'summer',amount:3})
assert.deepEqual(afterPlan(sold).honey,{summer:7,heather:4,total:11,pending:0})
assert.deepEqual(afterPlan(remove(sold,1).game),afterPlan(harvested))
const testStore=store(local,'lager')
testStore.save(threeHigh,null)
assert.deepEqual(afterPlan(store(local,'lager').load().game),afterPlan(threeHigh))
const lost=structuredClone(may)
lost.turn=11
lost.hives.forEach(h=>h.food=0)
assert.deepEqual(inventoryOf(finish(lost,11)).supers,{free:2,used:0,total:2})
console.log('Godkjent. Lager, flere kuber, kjøp, angring, høsting, salg, sammenslåing, vintertap og lagring av stabler.')

import {beginTrip,enterStore,leaveStore,deliver,driveStep,cartFor,validTrip,distance} from './dist/spill/mester/trip.js'
const tripDB=store(local,'butikk')
const tripSave=g=>{
  assert.ok(validTrip(g))
  tripDB.save(g,null)
  const restored=tripDB.load().game
  assert.deepEqual(restored.trip,g.trip)
  return restored
}
const base=project(onFirst).next
const headingOut=tripSave({...onFirst,trip:beginTrip()})
assert.equal(finish(headingOut,headingOut.turn),headingOut)
assert.equal(enterStore(headingOut.trip),headingOut.trip)
assert.equal(leaveStore(headingOut.trip),headingOut.trip)
assert.equal(deliver(headingOut),headingOut)
assert.ok(!validTrip({...headingOut,trip:{...beginTrip(),basket:['box']}}))
assert.ok(!validTrip({...headingOut,trip:{...beginTrip(),stage:'store'}}))
assert.ok(!validTrip({...headingOut,trip:{...beginTrip(),stage:'home',meters:-1}}))
assert.ok(!validTrip({...headingOut,trip:{...beginTrip(),lane:2}}))
const accel={throttle:true,steer:0,brake:false}
const dt=1/60
function drive(home){
  let car={meters:0,lane:0,speed:0}
  assert.deepEqual(driveStep(car,{...accel,throttle:false},dt,home),car)
  const rolling=driveStep(car,accel,.25,home)
  assert.ok(rolling.speed>0)
  assert.ok(driveStep(rolling,{...accel,brake:true},dt,home).speed<rolling.speed)
  for(let i=0;i<1200;i++)car=driveStep(car,accel,dt,home)
  assert.ok(car.meters>0 && car.meters<distance)
  assert.equal(car.speed,0)
  assert.ok(Math.abs(car.lane)>=.85)
  for(let i=0;i<1800 && car.meters<distance;i++){
    car=driveStep(car,{...accel,steer:Math.abs(car.lane)>.34?-Math.sign(car.lane):0},dt,home)
  }
  assert.equal(car.meters,distance)
  assert.equal(car.speed,0)
  assert.equal(car.lane,0)
  return car.meters
}
const arrival=tripSave({...headingOut,trip:{...headingOut.trip,meters:drive(false)}})
const shelf=enterStore(arrival.trip)
assert.equal(shelf.stage,'store')
const aprilBees=marketOrder(base,'folk',3)
assert.equal(cartFor(base,[marketOrder(base,'folk',1)]).error,'empty')
assert.equal(cartFor(base,['colony']).error,'invalid')
assert.equal(cartFor(base,['extractor','extractor']).error,'owned')
assert.equal(cartFor(base,['feed']).error,'invalid')
assert.equal(cartFor({...base,cash:0},['box']).error,'cash')
assert.equal(cartFor({...base,hours:0},['box']).error,'hours')
assert.equal(cartFor({...base,hours:0},['hire','box']).next.hours,3.5)
assert.equal(cartFor(base,['hive',aprilBees]).next.hives.length,3)
const basket=['hive','box','box']
const bill=cartFor(base,basket)
assert.equal(bill.total,2200)
assert.equal(bill.time,1.5)
const browsing=tripSave({...arrival,trip:{...shelf,basket}})
assert.deepEqual(afterPlan(browsing),afterPlan(onFirst))
assert.ok(!validTrip({...browsing,trip:{...shelf,basket:['colony']}}))
const returnTrip=leaveStore(checkout(base,browsing.trip).trip)
assert.equal(returnTrip.stage,'home')
assert.equal(returnTrip.meters,0)
const onRoad=tripSave({...browsing,trip:{...returnTrip,meters:75.24,lane:.2}})
assert.equal(deliver(onRoad),onRoad)
assert.deepEqual(afterPlan(onRoad),afterPlan(onFirst))
assert.equal(project(onRoad).next.cash,base.cash)
const back=tripSave(deliver({...onRoad,trip:{...onRoad.trip,meters:drive(true)}}))
assert.equal(back.trip,undefined)
assert.equal(back.plan.length,onFirst.plan.length+3)
assert.equal(deliver(back),back)
assert.deepEqual(afterPlan(back).supers,{free:3,used:1,total:4})
assert.deepEqual(afterPlan(back).hives,{free:1,used:2,total:3})
assert.equal(project(back).next.cash,base.cash-bill.total)
assert.equal(project(back).next.hours,base.hours-bill.time)
assert.equal(finish(back,back.turn).cash,base.cash-bill.total)
assert.deepEqual(afterPlan(remove(back,back.plan.length-1).game).supers,{free:2,used:1,total:3})
const empty=deliver({...onFirst,trip:{...leaveStore(shelf),meters:distance}})
assert.deepEqual(afterPlan(empty),afterPlan(onFirst))
assert.equal(project(empty).next.cash,base.cash)
console.log('Godkjent. Styring begge veier, brems, butikk, kjøpsgrenser, lagring underveis, levering én gang og tom retur.')

import {drawRoom,sectionOf} from './dist/spill/mester/room-art.js'
import {equipmentRows,readyHives} from './dist/spill/mester/rooms.js'

const objects=(art,prop)=>art.split('data-prop="'+prop+'"').length-1
const inside=(g,spinning=false)=>drawRoom(afterPlan(g),month(g),spinning)
assert.equal(objects(inside(april),'super'),2)
assert.equal(objects(inside(april),'frame'),4)
assert.equal(objects(inside(april),'hive'),0)
assert.equal(objects(inside(onFirst),'super'),1)
assert.equal(objects(inside(onBoth),'super'),0)
assert.equal(objects(inside(spareHive),'hive'),1)
assert.equal(objects(inside(spareHive),'frame'),12)
assert.equal(objects(inside(moreBees),'frame'),5)
assert.equal(objects(inside(moreBees),'hive'),0)
assert.deepEqual(equipmentRows(project(onBoth).next,'frames'),[[1,8],[2,8]])
assert.deepEqual(equipmentRows(project(twoHigh).next,'supers'),[[1,2],[2,1]])
assert.equal(objects(inside(back),'frame'),14)
assert.equal(objects(inside(back),'super'),3)
assert.equal(objects(inside(merged),'frame'),10)
for(const [type,prop] of [['supers','super'],['frames','frame'],['hives','hive']]){
  for(const qty of [0,1,2,4,5,6,7,10,20,21,30,45,100]){
    let count=0
    const {pages}=sectionOf(type,qty)
    for(let page=0;page<pages;page++){
      const section=sectionOf(type,qty,page)
      assert.equal(objects(section.svg,prop),section.n)
      assert.doesNotMatch(section.svg,/undefined|NaN/)
      count+=section.n
    }
    assert.equal(count,qty)
    assert.equal(sectionOf(type,qty,pages).page,pages-1)
  }
}
assert.deepEqual(readyHives(project(fullHive).next).map(h=>h.id),[1])
assert.equal(readyHives(project(harvested).next).length,0)
assert.equal(objects(inside(harvested,true),'super'),0)
assert.ok(objects(inside(harvested,true),'summer')>0)
assert.ok(objects(inside(harvested,true),'heather')>0)
assert.equal(objects(inside(harvested),'summer'),0)
assert.equal(objects(inside(fullHive,true),'summer'),0)
assert.equal(project(fullHive).next.cash-project(harvested).next.cash,14*C.price.rent)
const ownMachine=inPlan(fullHive,{type:'extractor'})
const withOwn=inPlan(ownMachine,{type:'harvest',ids:[1]})
assert.equal(project(withOwn).next.cash,project(ownMachine).next.cash)
const cancelled=remove(withOwn,1).game
assert.deepEqual(afterPlan(cancelled),afterPlan(ownMachine))
assert.equal(objects(inside(cancelled,true),'heather'),0)
assert.equal(plan(withOwn,{type:'harvest',ids:[1]}).error,'duplicate')
assert.equal(plan(april,{type:'harvest',ids:[1]}).error,'season')
for(const m of [1,4,7,10])for(const mode of [true,false]){
  const art=drawRoom(gear,m,mode)
  assert.doesNotMatch(art,/undefined|NaN/)
}
console.log('Godkjent. Lager og slyngerom, reoler, ledige rammer, alle hyllesider, leie og egen slynge, honningsorter og angring.')

import {vanArt} from './dist/spill/mester/van.js'

const cartMachine=tripSave({...fullHive,trip:{...shelf,basket:['extractor']}})
const homeMachine=tripSave({...cartMachine,trip:{...leaveStore(checkout(project(cartMachine).next,cartMachine.trip).trip),meters:distance-1}})
const deliveredMachine=tripSave(deliver({...homeMachine,trip:{...homeMachine.trip,meters:distance}}))
const reversedMachine=tripSave(remove(deliveredMachine,0).game)
const roomNow=g=>drawRoom(inventoryOf(g),month(g),true)
for(const room of [inside(init,true),inside(harvested,true),inside(cartMachine,true),
                  inside(deliver(homeMachine),true),roomNow(deliveredMachine),inside(reversedMachine,true)]){
  assert.equal(objects(room,'vacant'),1)
  assert.equal(objects(room,'extractor'),0)
  assert.doesNotMatch(room,/spinner-wheel|spinner-arm|class="pour"/)
}
const settledMachine=tripSave(finish(deliveredMachine,deliveredMachine.turn))
const restoredMachine=store(local,'butikk').load().game
assert.deepEqual(afterPlan(deliveredMachine),afterPlan(ownMachine))
assert.equal(project(deliveredMachine).next.cash,fullHive.cash-C.price.extractor)
assert.equal(project(reversedMachine).next.cash,fullHive.cash)
for(const room of [inside(deliveredMachine,true),roomNow(settledMachine),roomNow(restoredMachine),inside(withOwn,true)]){
  assert.equal(objects(room,'extractor'),1)
  assert.equal(objects(room,'vacant'),0)
  assert.match(room,/spinner-wheel/)
}
// Spillet må også virke når nettleseren blokkerer eksterne SVG-fragmenter.
import {hiveParts} from './dist/spill/mester/hive-parts.js'
import {openSuper} from './dist/spill/mester/super-art.js'
import {catalog as shopCatalog} from './dist/spill/mester/catalog.js'
import {C as gameConfig} from './dist/spill/mester/config.js'
for(const part of ['body','roof','bee','super']){
  assert.match(hiveParts[part],/<path /)
  assert.doesNotMatch(hiveParts[part],/<use |href=| id=/)
}
for(const file of files)assert.doesNotMatch(fs.readFileSync('dist/spill/mester/'+file,'utf8'),/kube\.svg#/)
const framedArt=openSuper(shopCatalog.box.art)
const emptyArt=openSuper(shopCatalog.shallow.art)
assert.equal((framedArt.match(/data-bar=/g)||[]).length,gameConfig.frames)
assert.match(emptyArt,/data-super="empty"/)
assert.doesNotMatch(emptyArt,/data-bar=/)
assert.ok(inside(april).includes(framedArt))
const cargoWithBoxes=vanArt([{type:'goods',kind:'shallow'},{type:'used',kind:'box'}])
assert.ok(cargoWithBoxes.includes(framedArt)&&cargoWithBoxes.includes(emptyArt))
console.log('Godkjent. Selvstendige kubetegninger, tomme skattekasser og kasser med ti rammer i butikk, bil og lager.')
const emptyVan=vanArt([])
assert.match(emptyVan,/>Birøkter<\/text>/)
assert.match(emptyVan,/href="\.\/bee\.svg"/)
assert.match(emptyVan,/van-brakelight/)
assert.equal(vanArt(['hire']),emptyVan)
assert.doesNotMatch(emptyVan,/url\(#van-metal\)/)
assert.match(vanArt(homeMachine.trip.basket),/url\(#van-metal\)/)
assert.match(vanArt(['box','box','extractor']),/url\(#van-metal\)/)
assert.notEqual(vanArt(['box']),emptyVan)
console.log('Godkjent. Tomt slyngerom ved start og leie, slynge etter hjemkomst, angring, månedsskifte, lagring, logo og last i kassebilen.')

import {cargoLabel} from './dist/spill/mester/shop.js'
import {recoverable} from './dist/spill/mester/engine.js'

assert.equal(sellers.length,12)
assert.equal(new Set(sellers).size,12)
for(let turn=0;turn<60;turn++){
  const g={...init,turn}
  const all=sellers.flatMap((_,i)=>offers(g,i))
  for(const [kind,item] of Object.entries(wares)){
    const parts=all.filter(a=>a.kind===kind)
    const active=month(g)>={folk:3,virgin:5,mated:6,nuc:6}[kind]
    if(!active){
      assert.equal(parts.length,0)
      for(let seller=0;seller<sellers.length;seller++)
        assert.equal(plan(g,{type:'market',seller,kind,ids:[1]}).error,'unavailable')
    }else{
      assert.ok(parts.length>=3)
      assert.equal(Math.min(...parts.map(a=>a.cost)),item.price)
      assert.ok(parts.every(a=>!('grade' in a)))
    }
  }
}
assert.equal(plan(may,{type:'queen',ids:[1]}).error,'marketOnly')
assert.equal(plan(init,{type:'colony'}).error,'marketOnly')
const june={...start(10),turn:5,visitedStalls:[2,4,7]}
const fresh=marketOrder(june,'mated',1)
const virgin=marketOrder(june,'virgin',2)
const sw=marketOrder(june,'nuc',3)
const flock=marketOrder(june,'folk',4)
assert.equal(plan(june,{...fresh,seller:-1}).error,'unavailable')
assert.equal(plan(june,{...fresh,ids:[1,2]}).error,'select')
assert.equal(plan({...june,cash:0},fresh).error,'cash')
assert.equal(plan({...june,hours:0},fresh).error,'hours')
assert.equal(plan(june,{...sw,ids:[2]}).error,'empty')
assert.equal(plan(inPlan(june,fresh),{...fresh,ids:[2]}).error,'reserved')
assert.equal(plan(inPlan(june,fresh),{...virgin,ids:[1]}).error,'newQueen')
assert.equal(cartFor(june,['hive',{...fresh,ids:[3]}]).error,'living')
const orderList=['hive','hive',fresh,virgin,sw,flock]
const marketBill=cartFor(june,orderList)
assert.equal(marketBill.next.hives.length,4)
assert.equal(marketBill.next.hives[2].young,C.youngMonths)
assert.equal(marketBill.next.hives[3].power,C.newStrength)
assert.match(cargoLabel(orderList),/Paret dronning/)
assert.match(cargoLabel(orderList),/Avlegger/)
assert.match(vanArt([virgin]),/bee.svg/)
const queued=tripSave({...june,trip:{...shelf,market:true,basket:orderList}})
const roadHome=tripSave({...queued,trip:{...leaveStore(queued.trip),meters:distance-1}})
assert.equal(deliver(roadHome),roadHome)
assert.equal(purchases(roadHome).length,0)
const received=tripSave(deliver({...roadHome,trip:{...roadHome.trip,meters:distance}}))
assert.deepEqual(received.plan,JSON.parse(JSON.stringify(marketBill.next.plan)))
assert.equal(purchases(received).length,4)
assert.equal(purchases(remove(received,2).game).length,3)
assert.equal(project(remove(received,2).game).next.hives[0].line,null)
assert.equal(remove(received,0).skipped.length,1)
let assessed=received
for(let monthsLater=0;monthsLater<=6;monthsLater++){
  const snapshot=project(assessed).next
  assert.equal(purchases(assessed).length,4)
  assert.equal(dueNow(assessed).length,monthsLater===6?4:0)
  for(const h of snapshot.hives){
    const entry=purchases(assessed).find(a=>a.ids[0]===h.id)
    assert.equal(h.line.seller,entry.seller)
    assert.equal(grade(snapshot,h.line),grade(snapshot,entry))
    if(monthsLater<6){
      assert.equal(grade(snapshot,h.line),0)
      assert.equal(qualityFactor(snapshot,h),1)
    }else assert.ok(grade(snapshot,h.line)>=1 && grade(snapshot,h.line)<=5)
  }
  if(monthsLater===6)break
  assessed=tripSave(finish(assessed,assessed.turn))
  assert.equal(assessed.visitedStalls,undefined)
  if(monthsLater===0){
    assert.equal(assessed.cash,june.cash-marketBill.total)
    assert.equal(assessed.report.hives[1].production,0)
    assert.ok(assessed.report.hives[1].events.includes('mating'))
    assert.equal(assessed.report.hives[0].events.includes('mating'),false)
  }
}
assert.deepEqual(purchases(store(local,'butikk').load().game),purchases(assessed))
const crossYear=inPlan({...init,turn:9},marketOrder({...init,turn:9},'mated',1))
const transferred=purchases(crossYear)[0]
assert.equal(grade({...crossYear,turn:14},transferred),0)
assert.ok(grade({...crossYear,turn:15},transferred)>0)
const range=new Set()
for(let seed=1;seed<25;seed++){
  const g={seed,turn:5}
  sellers.forEach((_,i)=>offers(g,i).forEach(item=>{
    const line={...item,turn:5}
    range.add(grade({...g,turn:11},line))
    assert.equal(grade({...g,turn:11},line),grade({...g,turn:15},line))
  }))
}
assert.deepEqual([...range].sort(),[1,2,3,4,5])
const emptyYard={...init,hives:init.hives.map(h=>({...h,power:0})),cash:1200}
assert.equal(recoverable(emptyYard),true)
assert.equal(recoverable({...emptyYard,cash:1199}),false)
const legacy={...init,trip:{...shelf,basket:['hive','colony']}}
delete legacy.marketVersion
const legacyGame=tripSaveBeforeMarket(legacy)
function tripSaveBeforeMarket(game){
  const before=store(local,'v5')
  before.load()
  before.save(game,null)
  return store(local,'v5').load().game
}
assert.equal(deliver({...legacyGame,trip:{...leaveStore(checkout(project(legacyGame).next,legacyGame.trip).trip),meters:distance}}).plan.length,2)
const oldPlan={...april,plan:[{type:'queen',ids:[1]}]}
delete oldPlan.marketVersion
assert.equal(project(tripSaveBeforeMarket(oldPlan)).next.hives[0].age,0)
console.log('Godkjent. Alle salgsdatoer i fem år, marked og butikk på samme tur, 12 selgere, kubevalg, levedyktighet, seks måneders hemmelighold, årsbytte, 5 kvalitetsnivåer og eldre spill.')

// Samme vær, samme kube og to ulike selgere. Ingen effekt før datoen.
const comparison={...start(72),turn:17}
comparison.calendar[17].actual=1
comparison.hives[0].boxes=1
const possible=sellers.map((_,seller)=>({turn:11,kind:'folk',seller})).filter(line=>
  offers({...comparison,turn:11},line.seller).some(offer=>offer.kind==='folk'))
const graded=possible.sort((a,b)=>grade(comparison,a)-grade(comparison,b))
const timed=(line,turn)=>{
  const rig=structuredClone(comparison)
  rig.hives[0].line=line
  rig.turn=turn
  return finish(rig,turn).report.hives[0]
}
const weak=graded[0],strongest=graded.at(-1)
assert.ok(grade(comparison,weak)<grade(comparison,strongest))
assert.deepEqual(timed(weak,16),timed(strongest,16))
assert.ok(timed(weak,17).production<timed(strongest,17).production)
assert.ok(timed(weak,17).after<timed(strongest,17).after)
const mergedLines=structuredClone(comparison)
Object.assign(mergedLines.hives[1],{line:strongest,age:6})
const survivor=project(inPlan(mergedLines,{type:'merge',ids:[1,2]})).next
assert.deepEqual(survivor.hives[0].line,strongest)
assert.equal(survivor.hives[1].line,null)
const finalMonth={...init,turn:59}
assert.equal(grade({...finalMonth,turn:60},{...strongest,turn:59}),0)
console.log('Godkjent. Kvalitet påvirker vekst og avling fra riktig dato. Dronningen følger med ved sammenslåing.')

import {homeId,squareId,places,stopId,route,roads,secondHand,localItem} from './dist/spill/mester/places.js'
import {checkout,travel,lengthFor,durationFor,allowedBasket,remainingSeconds} from './dist/spill/mester/trip.js'
import {terrain} from './dist/spill/mester/map-art.js'

assert.equal(places.filter(p=>p.type==='shop').length,2)
assert.equal(places.filter(p=>p.type==='used').length,3)
assert.equal(places.filter(p=>p.type==='bees').length,sellers.length)
assert.doesNotMatch(terrain(),/undefined|NaN/)
const itineraryTimes=[]
for(const a of places.keys()){
  for(const b of places.keys()){
    const origin=a===homeId?null:{...shelf,to:a,market:places[a].type!=='shop'}
    const leg=travel(origin,b)
    if(a===b){assert.equal(leg,null);continue}
    const {seconds,edges}=route(a,b)
    assert.equal(seconds,route(b,a).seconds)
    assert.ok(seconds===route(a,b).km*5&&seconds>0)
    if(a===homeId)itineraryTimes.push(seconds)
    let id=a
    for(const i of edges){
      const [x,y]=roads[i]
      assert.ok(x===id||y===id)
      id=x===id?y:x
    }
    assert.equal(id,b)
    assert.ok(validTrip({...june,trip:leg}))
    assert.equal(durationFor(leg),seconds)
    const meters=lengthFor(leg)
    let state={meters:0,lane:0,speed:0},frames=0
    assert.equal(remainingSeconds(leg,state),seconds)
    while(state.meters<meters && frames<seconds*60+10){
      state=driveStep(state,accel,1/60,b===homeId,leg)
      frames++
      if(frames%60===0 && frames<seconds*60)assert.equal(remainingSeconds(leg,state),seconds-frames/60)
    }
    assert.equal(remainingSeconds(leg,state),0)
    assert.equal(remainingSeconds(leg,{meters:meters-3,speed:0}),1)
    assert.ok(Math.abs(frames/60-seconds)<=.017)
    assert.equal(state.meters,meters)
    assert.equal(state.speed,0)
    if(b!==homeId){
      assert.equal(enterStore({...leg,meters:meters-1}).stage,'out')
      assert.equal(enterStore({...leg,meters}).stage,'store')
    }
  }
}
assert.equal(Math.min(...itineraryTimes),45)
assert.equal(Math.max(...itineraryTimes),175)
const usedStops=places.flatMap((p,id)=>p.type==='used'?[id]:[])
for(const index of usedStops){
  const {seller}=places[index]
  for(const offer of secondHand(june,seller)){
    assert.ok(offer.cost<C.price[offer.kind])
    assert.ok(offer.cost>C.price[offer.kind]*C.resale)
    assert.ok(localItem(index,offer))
    assert.ok(!localItem(9,offer))
    const {next}=cartFor(june,[{...offer,cost:0}])
    assert.equal(next.cash,june.cash-offer.cost)
    assert.ok(cartFor(june,[offer,offer]).error)
    if(offer.kind==='extractor'){
      assert.ok(next.extractor)
      assert.ok(cartFor(june,[offer,'extractor']).error)
      assert.match(vanArt([offer]),/url\(#van-metal\)/)
    }
  }
}
function stopAt(g,id){
  const trip=travel(g.trip,id)
  assert.ok(trip)
  const moving=tripSave({...g,trip:{...trip,meters:lengthFor(trip)-1}})
  const parked=enterStore({...moving.trip,meters:lengthFor(trip)})
  return tripSave({...moving,trip:parked})
}
const resell=usedStops.find(id=>secondHand(june,places[id].seller).some(a=>a.kind==='hive'))
const firstShop=stopAt(june,resell)
const usedHive=secondHand(june,places[resell].seller).find(a=>a.kind==='hive')
assert.ok(allowedBasket(firstShop.trip,[usedHive]))
assert.ok(!allowedBasket(firstShop.trip,['hive']))
const boughtUsed=tripSave({...firstShop,trip:{...firstShop.trip,basket:[usedHive]}})
const sellerId=places.findIndex(p=>p.type==='bees'&&p.seller===flock.seller)
const beeFarm=stopAt(boughtUsed,sellerId)
assert.ok(!allowedBasket(beeFarm.trip,[]))
assert.deepEqual(beeFarm.trip.basket,[usedHive])
const plusBees=[...beeFarm.trip.basket,{...flock,ids:[3]}]
assert.ok(allowedBasket(beeFarm.trip,plusBees))
assert.ok(!allowedBasket(beeFarm.trip,[usedHive,'hive']))
const equipped=stopAt({...beeFarm,trip:{...beeFarm.trip,basket:plusBees}},9)
assert.equal(equipped.trip.packed,2)
const combo=[...equipped.trip.basket,'box']
const lastLeg=leaveStore(checkout(project(equipped).next,{...equipped.trip,basket:combo}).trip)
const returningGoods=tripSave({...equipped,trip:{...lastLeg,meters:lengthFor(lastLeg)-1}})
assert.equal(deliver(returningGoods),returningGoods)
assert.equal(afterPlan(returningGoods).hives.total,2)
const atBase=tripSave(deliver({...returningGoods,trip:{...lastLeg,meters:lengthFor(lastLeg)}}))
assert.equal(atBase.plan.length,3)
assert.equal(afterPlan(atBase).hives.used,3)
assert.equal(afterPlan(atBase).supers.total,3)
assert.equal(remove(atBase,0).skipped.length,1)
assert.ok(!validTrip({...june,trip:{...lastLeg,to:119}}))
assert.equal(finish(atBase,atBase.turn).cash,cartFor(june,combo).next.cash)
console.log('Godkjent. Alle '+places.length*(places.length-1)+' ruter, 5 sekunder per km, bruktpriser, lager, flere stopp med samlet last og lagring før hjemkomst.')

// Markedsplassen har samme selgere som kartet og samme beholdning hver måned.
assert.equal(places[squareId].type,'square')
assert.equal(route(homeId,squareId).seconds,85)
assert.equal(stopId(queued.trip),squareId)
assert.ok(!localItem(squareId,'hive'))
assert.ok(!localItem(squareId,usedHive))
assert.ok(!localItem(squareId,{type:'market',seller:12}))
const onSquare=stopAt(boughtUsed,squareId)
assert.ok(allowedBasket(onSquare.trip,[...onSquare.trip.basket,fresh,virgin]))
assert.ok(!allowedBasket(onSquare.trip,[fresh]))
for(const seller of sellers.keys()){
  for(const a of offers(june,seller)){
    const order={type:'market',seller,kind:a.kind,ids:[wares[a.kind].empty?3:1]}
    const pending=[...onSquare.trip.basket,order]
    assert.ok(allowedBasket(onSquare.trip,pending))
    const {next}=cartFor(june,pending)
    assert.equal(next.plan.at(-1).cost,a.cost)
    const address=places.findIndex(p=>p.seller===seller)
    const atSeller=stopAt({...onSquare,trip:{...onSquare.trip,basket:pending}},address)
    assert.equal(atSeller.trip.packed,2)
    assert.equal(cartFor(june,[...atSeller.trip.basket,order]).error,'reserved')
    assert.ok(!allowedBasket(atSeller.trip,[usedHive]))
    const back=stopAt(atSeller,squareId)
    assert.equal(cartFor(june,[...back.trip.basket,order]).error,'reserved')
    const homeward=leaveStore(back.trip)
    const yard=tripSave(deliver({...back,trip:{...homeward,meters:lengthFor(homeward)}}))
    assert.equal(yard.plan.length,2)
    const line=yard.plan.at(-1)
    assert.equal(line.seller,seller)
    assert.equal(grade({...yard,turn:yard.turn+5},line),0)
    assert.ok(grade({...yard,turn:yard.turn+6},line)>0)
  }
}
console.log('Godkjent. Alle tolv boder, brukt kube, viderereise, felles varebeholdning, kjøpshistorikk og eldre markedsbesøk.')

import {maxZoom,startZoom,centerAt,zoomAt,bounds,mountMap} from './dist/spill/mester/map-pan.js'
assert.deepEqual(centerAt(1,.17,.85),{x:0,y:0,z:1})
const view=centerAt(startZoom,.5,.5)
const anchor={x:.3,y:.6}
const target={x:.44,y:.58}
const enlarged=zoomAt(view,1.8,anchor,target)
for(const axis of ['x','y']){
  assert.ok(Math.abs((anchor[axis]-view[axis])/view.z-(target[axis]-enlarged[axis])/enlarged.z)<1e-8)
}
assert.equal(zoomAt(view,999,anchor).z,maxZoom)
assert.deepEqual(zoomAt(view,.1,anchor),bounds(1,0,0))
for(const p of places){
  for(const z of [1,1.5,2,3,4]){
    const visible=centerAt(z,p.x/100,p.y/100)
    for(const axis of ['x','y']){
      const v=visible[axis]+z*p[axis]/100
      assert.ok(v>0&&v<1)
    }
  }
}
// Kontroller fingerbevegelser ved å kjøre kartets egne hendelsesfunksjoner.
const testFrame=Object.assign(new EventTarget(),{
  clientWidth:400,clientHeight:600,clientLeft:0,clientTop:0,
  getBoundingClientRect:()=>({left:0,top:0}),classList:{add(){},remove(){}},
  hasPointerCapture:()=>false,setPointerCapture(){}
})
const testWorld={style:{}}
const icons=Object.fromEntries(['out','plus','here','reset','level'].map(key=>[key,new EventTarget()]))
const camera=mountMap(testFrame,testWorld,icons,view,places[homeId])
function touch(type,id,x,y){
  testFrame.dispatchEvent(Object.assign(new Event('pointer'+type),{button:0,pointerId:id,clientX:x,clientY:y}))
}
touch('down',1,150,300)
touch('down',2,250,300)
touch('move',2,350,300)
assert.equal(icons.level.textContent,'300 %')
touch('move',2,250,300)
assert.equal(icons.level.textContent,'150 %')
touch('up',2,250,300)
touch('move',1,230,200)
assert.ok(parseFloat(testWorld.style.left)>-25 && parseFloat(testWorld.style.top)<-25)
touch('move',1,70,380)
assert.ok(parseFloat(testWorld.style.left)<-25 && parseFloat(testWorld.style.top)>-25)
touch('up',1,70,380)
icons.reset.dispatchEvent(new Event('click'))
assert.equal(icons.level.textContent,'100 %')
assert.equal(testWorld.style.left,'0%')
assert.equal(testWorld.style.top,'0%')
camera.dispose()
icons.plus.dispatchEvent(new Event('click'))
assert.equal(icons.level.textContent,'100 %')
console.log('Godkjent. Zoom med to fingre, flytting i alle retninger, plassering av markører og Vis alt.')

await import('./shop-check.mjs')
await import('./farm-check.mjs')
await import('./world-check.mjs')
await import('./comb-check.mjs')
