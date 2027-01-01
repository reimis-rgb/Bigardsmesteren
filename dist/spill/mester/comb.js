// Seven internal growth units cover one frame. Keep fractional growth across
// months, including in old saves. Count only frames the bees can actually occupy.
import {C} from './config.js'
export const unit=7
export const coverage=(power,boxes=3)=>power>0?Math.min(10*(1+boxes),Math.max(1,Math.floor(power/unit))):0
export const strength=h=>coverage(h.power,h.boxes)
export const strengthText=h=>strength(h)+(strength(h)===1?' ramme':' rammer')+' med bier'
export const needsWall=h=>h.power>0&&strength(h)<10
export const slots=h=>!h.power?0:needsWall(h)?Math.min(9,Math.max(strength(h),h.expanded||0)):10
export const wallName=h=>h.insulated?'Isolert pakkevegg':'Enkel pakkevegg'
export const frameKg=f=>f.summer+f.heather
export const levelTitle=n=>n?'Skattekasse '+n:'Yngelrom'
export const frameTitle=i=>levelTitle(Math.floor(i/10))+' · Ramme '+(i%10+1)
const center=n=>Math.floor((n-1)/2)
const broodLevel=[0,.12,.35,.56,.72,.78,.67,.49,.29,.1,0,0]
const fresh=(g,h,i)=>({key:g.turn+'-'+h.id+'-'+i,summer:0,heather:0,brood:0})
const visible=(h,i)=>i<slots(h)||i>=10&&i<(1+h.boxes)*10
const orderFor=n=>Array.from({length:n},(_,i)=>i).sort((a,b)=>Math.abs(a-(n-1)/2)-Math.abs(b-(n-1)/2))
const crops=['summer','heather']

// Reconcile the two honey accounts after production, removal of a super,
// extraction or a change of nest size. Keep untouched frames in place.
function distribute(h){
  const rack=h.rack,n=slots(h)
  const order=[...rack.slice(10).map((_,i)=>i+10),...orderFor(n).reverse()].sort((a,b)=>Number(!!rack[a].wax)-Number(!!rack[b].wax))
  for(let i=n;i<10;i++)for(const crop of crops)rack[i][crop]=0
  for(const crop of crops){
    let missing=h[crop]-rack.reduce((s,f)=>s+f[crop],0)
    for(const i of order){
      if(!missing)break
      const f=rack[i]
      const start=i-i%10
      const used=rack.slice(start,start+10).reduce((s,a)=>s+frameKg(a),0)
      const limit=i<10?C.baseKg:C.boxKg
      const room=Math.min(limit-used,(i<10?Math.max(2,Math.ceil(4/n)):2)-frameKg(f))
      const diff=missing<0?Math.max(-f[crop],missing):Math.max(0,Math.min(room,missing))
      if(diff>0)delete f.wax
      f[crop]+=diff
      missing-=diff
    }
  }
}

export function maintain(g,h){
  if(!needsWall(h)){
    if(h.insulated)g.supplies.wall=(g.supplies.wall||0)+1
    h.insulated=false
    h.expanded=0
  }else if(h.expanded<=strength(h))h.expanded=0
  if(!h.power){h.rack=null;return}
  const init=!h.rack
  const size=10*(h.boxes+1),n=slots(h)
  h.rack??=[]
  h.rack.length=Math.min(size,h.rack.length)
  while(h.rack.length<size)h.rack.push(fresh(g,h,h.rack.length))
  if(init||h.combTurn!==g.turn){
    const m=g.turn%12
    const count=Math.min(n,Math.round(Math.min(10,strength(h))*broodLevel[m]))
    const order=orderFor(Math.min(10,strength(h)))
    // Monthly cohorts. Established comb is favoured for the next laying cycle.
    order.sort((a,b)=>Number(!!h.rack[b].brood)-Number(!!h.rack[a].brood))
    for(const [i,f] of h.rack.entries()){
      const rank=order.indexOf(i)
      const laying=rank>=0&&rank<count&&(!f.wax||m>=3&&m<9)
      f.brood=laying?Math.max(25,78-rank*6):0
      f.drone=laying&&rank===count-1&&count>=4&&m>=3&&m<=6
      f.pollen=rank>=0&&m>0&&m<10&&(laying||rank===count&&!f.wax)
      if(i<n&&rank>=0&&m>=3&&m<9)delete f.wax
    }
    h.queenKey=h.rack[order[0]].key
    h.combTurn=g.turn
  }
  for(let i=n;i<10;i++){
    const f=h.rack[i]
    f.brood=0;f.drone=f.pollen=false
  }
  if(!h.rack.slice(0,Math.min(n,strength(h))).some(f=>f.key===h.queenKey))
    h.queenKey=h.rack[center(Math.min(n,strength(h)))].key
  distribute(h)
}

export function combView(g,h,level=0){
  const count=level?10:slots(h), bees=Math.max(0,Math.min(10,strength(h)-level*10))
  const first=level?Math.floor((10-bees)/2):0
  return h.rack.slice(level*10,level*10+count).map((f,pos)=>{
    const i=level*10+pos
    const covered=pos>=first&&pos<first+bees
    const edge=pos===0||pos===bees-1
    const reserve=!level&&covered&&!f.wax&&h.food>0
      ? Math.min(1,h.food/Math.max(1,bees))*(f.brood ? .24 : edge ? .92 : .45) : 0
    const queen=f.key===h.queenKey?(g.turn+h.id)%2:-1
    const honey=frameKg(f)
    const stores=f.wax?0:Math.max(reserve,Math.min(1,honey/2))
    const brood=f.brood>0
    const label=f.wax?'Byggevoks':f.drone?'Dronetavle':brood?(stores?'Yngel og honning':'Yngeltavle'):
      f.pollen?(stores?'Pollen og honning':'Pollentavle'):stores?(honey?'Honningramme':'Fôrramme'):'Tom utbygd ramme'
    return {...f,i,pos,covered,queen,stores,honey,label,
      mites:covered&&h.pressure>=C.highPressure&&pos===first+Math.floor(bees/2),
      cells:brood&&queen>=0&&g.turn%12>=4&&g.turn%12<=6&&h.power>=C.swarmPower&&!h.checked}
  })
}

export const operations={
  expand:'Sett inn ramme',contract:'Ta ut ramme',insulate:'Sett inn isolert pakkevegg',
  storeWall:'Bytt til enkel pakkevegg',swap:'Bytt rammer',cut:'Skjær ut droneyngel',
  extract:'Høst ramme',wax:'Sett inn byggevoks',drawn:'Sett tilbake utbygd ramme'
}
export const combErrors={
  wall:'Pakkeveggen må stå mellom biene og det ledige rommet.',
  noWall:'Du trenger en isolert pakkevegg fra lageret.',badFrame:'Rammen er flyttet eller ikke tilgjengelig.',
  fullFrame:'Velg en tom utbygd ramme uten dronning.',cross:'Velg to yngelrom på samme sted. Høst salgshonningen på rammene først.',
  noWax:'Du mangler en ramme med voks på lageret.'
}
export function workComb(g,order,e){
  const {type,ids=[],i,j,key,targetKey}=order
  const h=g.hives[ids[0]-1]
  if(!h?.power||ids.length!==(type==='swap'?2:1))return 'living'
  e.time=5/60
  if(type==='expand'||type==='contract'){
    const n=slots(h)+(type==='expand'?1:-1)
    if(!needsWall(h)||n<strength(h)||n>9)return 'wall'
    if(type==='contract'){
      const f=h.rack[n]
      if(frameKg(f)||f.brood||f.pollen||f.key===h.queenKey)return 'fullFrame'
    }
    h.expanded=n
    e.notes=['Pakkevegg etter ramme '+n]
  }else if(type==='insulate'||type==='storeWall'){
    if(!needsWall(h)||!!h.insulated===(type==='insulate'))return 'wall'
    if(type==='insulate'&&!g.supplies.wall)return 'noWall'
    h.insulated=type==='insulate'
    g.supplies.wall=(g.supplies.wall||0)+(h.insulated?-1:1)
  }else{
    if(!Number.isInteger(i)||i<0||!visible(h,i)||h.rack[i].key!==key)return 'badFrame'
    const f=h.rack[i]
    Object.assign(e,{i,key,notes:[frameTitle(i)]})
    if(type==='swap'){
      const b=g.hives[ids[1]-1]
      if(!b?.power||!Number.isInteger(j)||j<0||!visible(b,j)||b.rack[j].key!==targetKey||key===targetKey)return 'badFrame'
      const other=b.rack[j]
      if(h!==b){
        if(i>=10||j>=10||(h.site||0)!==(b.site||0)||h.away!==b.away||frameKg(f)||frameKg(other))return 'cross'
        if(h.queenKey===key)h.queenKey=targetKey
        if(b.queenKey===targetKey)b.queenKey=key
        const delta=Number(!!other.brood)-Number(!!f.brood)
        h.broodDelta=(h.broodDelta||0)+delta
        b.broodDelta=(b.broodDelta||0)-delta
      }else if(Math.floor(i/10)!==Math.floor(j/10))return 'badFrame'
      h.rack[i]=other;b.rack[j]=f
      Object.assign(e,{j,targetKey,notes:[frameTitle(i)+' og '+frameTitle(j)]})
    }else if(type==='drawn'){
      if(!f.wax||!g.supplies.drawn)return 'badFrame'
      delete f.wax
      g.supplies.drawn--
      g.supplies.ready=(g.supplies.ready||0)+1
    }else if(type==='wax'){
      if(f.brood||frameKg(f)||f.pollen||f.wax||i>=10||h.queenKey===key||combView(g,h)[i].stores)return 'fullFrame'
      if(!g.supplies.ready)return 'noWax'
      g.supplies.ready--
      g.supplies.drawn=(g.supplies.drawn||0)+1
      f.wax=true
    }else if(type==='cut'){
      if(!f.drone)return 'badFrame'
      f.drone=false;f.brood=0
      h.pressure=Math.max(0,h.pressure-10)
    }else if(type==='extract'){
      if(f.brood||!frameKg(f))return 'noHoney'
      e.time=.25;e.amount=frameKg(f)
      if(!g.extractor||g.machine&&!g.gear[g.machine]?.left)e.cost=e.amount*C.price.rent
      for(const k of crops){g.stock[k]+=f[k];h[k]-=f[k];f[k]=0}
      e.notes.push(e.amount+' kg til lager')
    }
  }
}
