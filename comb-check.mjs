import assert from 'node:assert/strict'
import {start,project,plan,remove,finish} from './dist/spill/mester/engine.js'
import {unit,slots,strength,combView,needsWall} from './dist/spill/mester/comb.js'
import {inventoryOf} from './dist/spill/mester/inventory.js'
import {decode} from './dist/spill/mester/storage.js'

function sample(frames,boxes=0){
  const g=start(421)
  g.turn=5
  g.boxes=3
  Object.assign(g.hives[0],{power:frames*unit,boxes})
  return g
}
const projected=g=>project(g).next
const first=g=>projected(g).hives[0]
const reload=g=>decode(JSON.stringify({game:g,version:1,revision:1})).game
const add=(g,type,params={})=>{
  const r=plan(g,{type,ids:[1],...params})
  assert.ok(r.game,type+' '+r.error)
  return r.game
}
const ref=f=>({i:f.i,key:f.key})
for(const boxes of [0,1,2,3])for(let n=1;n<=14;n++){
  const raw=sample(n,boxes),saved=JSON.stringify(raw)
  const capacity=4+boxes*18
  for(const crop of [0,1,capacity-1,capacity]){
    const g=structuredClone(raw)
    Object.assign(g.hives[0],{summer:crop,heather:capacity-crop})
    const p=projected(g),h=p.hives[0]
    const frames=Array.from({length:boxes+1},(_,level)=>combView(p,h,level)).flat()
    assert.equal(frames.filter(f=>f.covered).length,Math.min(n,10*(1+boxes)))
    assert.equal(frames.filter(f=>f.queen>=0).length,1)
    assert.equal(frames.filter(f=>f.i<10).length,Math.min(n,10))
    assert.equal(needsWall(h),n<10)
    assert.equal(!!p.supplies.wall,n>=10)
    for(const k of ['summer','heather'])assert.equal(frames.reduce((s,f)=>s+f[k],0),h[k])
    assert.deepEqual(first(reload(g)),h)
  }
  assert.equal(JSON.stringify(raw),saved)
}
const five=sample(5),fiveSaved=JSON.stringify(five)
const six=add(five,'expand')
assert.equal(slots(first(six)),6)
assert.equal(strength(first(six)),5)
assert.equal(combView(six,first(six))[5].label,'Tom utbygd ramme')
assert.equal(inventoryOf(projected(five)).frames.free-inventoryOf(projected(six)).frames.free,1)
assert.equal(slots(first(add(six,'contract'))),5)
assert.equal(JSON.stringify(five),fiveSaved)
assert.equal(plan(sample(9),{type:'expand',ids:[1]}).error,'wall')
assert.equal(plan(sample(10),{type:'contract',ids:[1]}).error,'wall')
assert.equal(plan(five,{type:'contract',ids:[1]}).error,'wall')
const simple=add(five,'storeWall')
assert.equal(projected(simple).supplies.wall,1)
assert.equal(first(simple).insulated,false)
assert.equal(projected(add(simple,'insulate')).supplies.wall,0)
assert.equal(projected(add(simple,'goods',{kind:'wall',shop:9,ids:[]})).supplies.wall,2)
const cold=sample(5)
cold.calendar[5].actual=0
assert.equal(finish(cold,5).hives[0].food-finish(add(cold,'storeWall'),5).hives[0].food,1)
const waxStock=add(six,'goods',{kind:'ready',shop:9,ids:[]})
const waxRef=ref(combView(six,first(six))[5])
const wax=add(waxStock,'wax',waxRef)
assert.equal(first(wax).rack[5].wax,true)
assert.equal(projected(wax).supplies.ready,9)
assert.equal(projected(add(wax,'drawn',waxRef)).supplies.ready,10)
const big=sample(12,1)
big.hives[0].summer=7
big.hives[0].heather=4
const p=projected(big),h=p.hives[0]
assert.equal(strength(h),12)
const room=combView(p,h),superFrames=combView(p,h,1)
assert.ok(room.some(f=>f.brood&&f.pollen&&f.stores))
assert.equal(superFrames.filter(f=>f.covered).length,2)
const a=superFrames[0],b=superFrames[8]
const swap=add(big,'swap',{...ref(a),ids:[1,1],j:b.i,targetKey:b.key})
assert.equal(first(swap).rack[b.i].key,a.key)
const extraction=add(swap,'extract',{i:b.i,key:a.key})
assert.equal(first(reload(extraction)).rack[b.i].summer,0)
assert.equal(projected(extraction).stock.summer,2)
assert.equal(remove(extraction,0).skipped.length,1)
const total=add(extraction,'harvest')
assert.deepEqual(projected(total).stock,{summer:7,heather:4})
assert.equal(finish(total,5).harvest,11)
const drone=room.find(f=>f.drone)
assert.equal(first(add(big,'cut',ref(drone))).pressure,0)
const brood=room.find(f=>f.brood&&f.queen<0)
const other=combView(p,p.hives[1]).find(f=>!f.brood)
const x=add(big,'swap',{ids:[1,2],...ref(brood),j:other.i,targetKey:other.key})
assert.equal(projected(reload(x)).hives[1].rack[other.i].key,brood.key)
assert.deepEqual(first(remove(x,0).game),h)
const split=add(add(big,'hive',{ids:[]}),'split',ref(brood))
const daughter=projected(reload(split)).hives[2]
assert.ok(needsWall(daughter)&&daughter.rack.some(f=>f.key===brood.key))
const checked=add(big,'check',{physical:true})
assert.equal(projected(reload(checked)).plan[0].physical,true)
assert.equal(plan(checked,{type:'check',ids:[1]}).error,'duplicate')
const old=sample(5)
for(const b of old.hives)for(const k of ['insulated','expanded','rack','broodDelta'])delete b[k]
old.plan=[{type:'feed',ids:[1]}]
assert.equal(first(reload(old)).food,26)
assert.equal(slots(first(reload(old))),5)
console.log('Godkjent. Rammer, pakkevegg, lager, avlegger, bytte, droneyngel, rammehøsting, angre og eldre lagringer.')
