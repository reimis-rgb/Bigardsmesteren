import assert from 'node:assert/strict'
import {start,plan,project,remove,finish,preview} from './dist/spill/mester/engine.js'
import {grade} from './dist/spill/mester/market.js'
import {yards,site,atSite,freeNucs,odds} from './dist/spill/mester/apiaries.js'
import {store} from './dist/spill/mester/storage.js'
const june=seed=>({...start(seed),turn:5,cash:50000})
const lease=site=>({type:'lease',site})
const move=(site,...ids)=>({type:'transfer',site,ids})
const buy=kind=>({type:'goods',kind,shop:9})
const graft={type:'graft',ids:[1]}
const place={type:'placeCell',batch:1,site:1}
const inspect={type:'inspectQueen',batch:1}
const sell={type:'sellQueen',batch:1}
const install={type:'installQueen',batch:1,ids:[2]}
function add(g,...orders){
  for(const o of orders){
    const {game,error}=plan(g,o)
    assert.ok(game,JSON.stringify(o)+' '+error)
    g=game
  }
  return g
}
function roundTrip(g){
  const local=new Map()
  const disk={getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v)}
  store(disk,'farm').save(g,null)
  const next=store(disk,'farm').load().game
  assert.ok(next)
  assert.equal(project(next).skipped.length,0)
  return next
}
const base=june(11)
for(const y of yards.slice(1)){
  assert.equal(plan(base,move(y.id,1)).error,'place')
  const active=add(base,lease(y.id),move(y.id,1))
  assert.equal(plan(active,lease(y.id)).error,'lease')
  const p=project(active).next
  assert.equal(p.cash,base.cash-y.rent-y.km*6)
  assert.equal(site(p.hives[0]),y.id)
  assert.equal(site(base.hives[0]),0)
  assert.equal(plan({...p,plan:[]},{type:'merge',ids:[1,2]}).error,'different')
  assert.equal(remove(active,0).skipped.length,1)
  const confirmed=finish(roundTrip(active),5)
  assert.equal(confirmed.leases[y.id],17)
  assert.equal(confirmed.totals[0]+confirmed.totals[y.id],confirmed.yield)
  let current=confirmed
  while(current.turn<16)current=finish(current,current.turn)
  assert.ok(current.report.news.length)
  const renewed=finish(add(current,lease(y.id)),16)
  assert.equal(renewed.leases[y.id],29)
  assert.equal(atSite(renewed,y.id).length,1)
  const expired=finish(current,16)
  assert.equal(atSite(expired,y.id).length,0)
  assert.equal(expired.leases[y.id],undefined)
}
const fleet=add({...june(4),hours:60},lease(1),...Array(14).fill(buy('hive')).map((a,i)=>({...a,shop:i<6?9:1})))
const load=[1,2,3,4,5,6,7,8,9,10,11,12]
assert.equal(plan(fleet,move(1,...load)).error,'van')
const full=add(fleet,{type:'goods',kind:'trailer',shop:1},move(1,...load),move(1,13,14,15))
assert.equal(plan(full,move(1,16)).error,'capacity')
assert.equal(plan({...base,turn:0},graft).error,'breedingSeason')
assert.equal(plan(base,graft).error,'needle')
assert.equal(plan(add(base,buy('needle')),graft).error,'noCup')
assert.equal(plan(add(base,buy('needle'),buy('cups')),graft).error,'noApidea')
const kit=[lease(1),move(1,1),buy('apidea'),buy('needle'),buy('cups'),graft,place]
let good=0,bad=0
for(let seed=1;seed<=40;seed++){
  const g=add(june(seed),...kit)
  const pending=project(roundTrip(g)).next
  assert.equal(pending.supplies.cups,19)
  assert.equal(freeNucs(pending),0)
  assert.equal(plan(g,graft).error,'noApidea')
  assert.equal(remove(g,2).skipped.length,2)
  assert.equal(plan(g,install).error,'stage')
  assert.ok(project(add(g,sell)).next.cash>pending.cash)
  assert.equal(freeNucs(project(add(g,sell)).next),1)
  const july=roundTrip(finish(g,5))
  assert.equal(july.brood[0].stage,'check')
  assert.equal(finish(july,6).brood.length,0)
  const checked=add(july,inspect)
  const queen=project(checked).next.brood[0]
  assert.equal(july.brood[0].stage,'check')
  if(!queen){
    bad++
    assert.equal(plan(checked,sell).error,'stage')
    assert.equal(freeNucs(project(checked).next),1)
  }else{
    good++
    const sale=add(checked,sell)
    assert.equal(plan(sale,sell).error,'stage')
    const sold=finish(roundTrip(sale),6)
    assert.equal(sold.cash-july.cash,sold.ledger.at(-1).change)
    assert.equal(sold.records[0].type,'sellQueen')
    const installed=finish(roundTrip(add(checked,install)),6)
    assert.equal(grade(installed,installed.hives[1].line),queen.stars)
    assert.equal(installed.hives[1].line.mother,1)
    assert.equal(freeNucs(installed),1)
    assert.equal(remove(add(checked,install),0).skipped.length,1)
  }
}
assert.ok(good&&bad)
const conditions={site:0,drones:0,quality:3,bonus:0}
for(const change of [{drones:3},{site:6},{quality:5},{bonus:7}])assert.ok(odds({...conditions,...change},1)>odds(conditions,1))
assert.ok(odds(conditions,0)<odds(conditions,2))
const lone=preview(base,{type:'sellColony',ids:[1]}).next
assert.equal(lone.hives[0].power,0)
assert.equal(preview(lone,{type:'sellColony',ids:[2]}).error,'colony')
console.log('Godkjent. Seks leieplasser, transport, kapasitet, utløp, fornyelse, 40 avlsforsøk ('+good+' paret, '+bad+' mislykket), salg, innsetting, lagring og angring.')
