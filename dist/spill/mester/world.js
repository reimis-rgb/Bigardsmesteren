// Faste, nummererte plasser. Nye områder kan legges til uten å endre ID-ene.
export const world={id:'fjordland-1',version:2,width:50,height:50,secondsPerKm:5}
export const yards=[
  ['Hjemme',0,Infinity,48,59,'Vanlig sommertrekk',[],1],
  ['Skogkanten',800,15,23,38,'Skog og bringebær · +35 % i juni og juli',[6,7],1.35],
  ['Blomsterenga',1200,20,72,37,'Sommerblomster · +30 % fra mai til juli',[5,6,7],1.3],
  ['Frukthagen',1500,25,24,79,'Frukttrær · tidlig trekk i april og +70 % i mai',[4,5],1.7],
  ['Rapsåkeren',2000,40,74,78,'Raps · +55 % i mai og juni',[5,6],1.55],
  ['Lyngheia',2500,50,24,12,'Lynghonning i august og september',[],1],
  ['Avlsbigården',3000,30,74,12,'God dronetilgang · +15 prosentpoeng ved paring',[],1]
].map(([name,rent,max,x,y,detail,months,gain],id)=>({id,name,rent,max,x,y,detail,months,gain,kind:id}))
const area=['Nord','Gran','Bjørke','Furu','Sol','Eike','Lunde','Vest','Sør','Fjord']
const suffix=['vollen','enga','bakken','skogen','dalen','lia','hagen','sætra','moen','åsen']
const wet=(x,y)=>(x<13&&y>43&&y<81)||(x>86&&y>30&&y<66)||(x>67&&y>50&&y<61)||(x>47&&x<68&&y>80&&y<89)
const slots=[]
for(let j=0;j<11;j++)for(let i=0;i<11;i++){
  const x=5+i*9,y=5+j*9
  if(wet(x,y)||yards.some(p=>Math.hypot(p.x-x,p.y-y)<6))continue
  slots.push({x,y})
}
for(let n=0;n<94;n++){
  const point=slots[Math.floor(n*slots.length/94)]
  const kind=1+((n*7+Math.floor(n/10)*3)%6)
  const type=yards[kind]
  yards.push({...type,...point,id:n+7,name:area[Math.floor(n/10)]+suffix[n%10],rent:type.rent+((n*13)%5-2)*50})
}
// Fest de seks opprinnelige merkene til de ledige rutene i samme område.
for(const y of yards.slice(1,7)){
  y.x=y.id===2?68:5+9*Math.round((y.x-5)/9)
  y.y=5+9*Math.round((y.y-5)/9)
}
export const yardAt=(g,id)=>yards[id||g?.homeLot||0]
export const claimIds=g=>!g||g.end?[]:[g.homeLot,...Object.keys(g.leases||{}).filter(id=>g.leases[id]>g.turn).map(Number)].filter(Boolean)
export const worldKey=p=>world.id+'-'+p.id
export const kmText=n=>n+' km'
export const clock=sec=>sec<60?sec+' sek':Math.floor(sec/60)+' min'+(sec%60?' '+sec%60+' sek':'')
