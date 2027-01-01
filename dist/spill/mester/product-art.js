// Små illustrasjoner til hyllene, med samme farger som rommene.
const gold='#ffc14e',wood='#c88347',steel='#a8c5c6',mint='#55bfaa',cream='#fff4c9',red='#e16842',dark='#57402c'
const rect=(x,y,w,h,f,r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"/>'
const line=(d,f='none',s=2.4)=>'<path d="'+d+'" fill="'+f+'" stroke-width="'+s+'"/>'
const oval=(x,y,w,h,f)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+f+'"/>'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const rotate=(angle,art)=>'<g transform="rotate('+angle+' 50 42)">'+art+'</g>'
const honey=()=>line('M50 28Q29 51 50 56Q71 51 50 28Z',gold)
const label=(s,y=55)=>'<text x="50" y="'+y+'" text-anchor="middle" fill="#382712" stroke="none" font-family="system-ui" font-size="13" font-weight="850">'+s+'</text>'
const frame=f=>rect(19,17,62,47,wood)+rect(25,23,50,35,f,1)+rect(13,13,74,7,gold,1)
const mesh=frame(cream)+repeat(6,i=>line('M'+(30+i*8)+' 24v33','none',1.5))
const box=body=>line('M15 25 36 13 87 18V58L67 71 15 64Z',wood)+line('M15 25 67 31V71L15 64Z',body)+line('M15 25 35 13 87 18 67 31Z',cream)+line('M24 24 37 18 77 21 65 27Z',dark)+line('M30 39l22 3','none',4)
const tank=(color=steel)=>rect(24,18,52,47,color,8)+oval(50,19,26,8,cream)+oval(50,16,19,5,steel)+line('M31 28v25M34 65l-2 8M66 65l2 8')+rect(60,47,10,15,gold)
const art={
  wall:rotate(-9,frame('#77c2b3')+line('M29 29h42M29 35h42M29 41h42M29 47h42','none',1.1)),
  apidea:box('#ed7a39')+line('M12 21 34 9 89 15V22L67 36 12 29Z','#bd5630')+line('M12 21 67 28 89 15M67 28V36')+rect(27,46,23,15,cream,1)+oval(38,54,5,5,dark)+line('M26 65h26',mint,5),
  incubator:rect(19,10,62,59,steel)+rect(24,26,52,38,cream)+rect(25,14,24,8,mint)+oval(67,18,3,3,red)+repeat(2,i=>rect(28,31+i*16,43,6,gold)+repeat(4,j=>rect(30+j*11,37+i*16,7,7,wood))),
  trailer:line('M7 48H94M14 48V27H76V48Z',steel,4)+line('M15 29 26 19H85L76 29M76 48 85 39V19',cream)+oval(47,53,12,12,dark)+oval(47,53,6,6,steel)+rect(12,35,8,7,red),
  body:box(gold),mating:box(mint)+oval(42,56,6,6,dark),
  feeder:box(steel)+line('M25 25 38 19 75 22 64 28Z',gold),
  base:line('M8 41 35 24 93 29 66 49 8 41V53L66 61 93 41V29L66 49V61',wood)+line('M19 39 38 29 82 32 64 44Z',gold)+line('M29 51l20 3','none',4),
  roof:line('M9 34 36 16 92 26V43L65 61 9 52Z',steel)+line('M9 34 65 43 92 26 36 16Z','#d4e5e5')+line('M65 43v18M10 45l55 9 26-18'),
  wood:rotate(-8,frame(cream)+line('M26 31h48M26 41h48M26 50h48','none',1)),
  frames:rotate(6,frame(gold)+line('M36 29h9l5 8-5 8h-9l-5-8zM50 37h9l5 8-5 8h-9l-5-8z','none',1.3)),
  wax:rotate(-9,rect(17,18,66,50,gold)+repeat(4,i=>repeat(3,j=>line('M'+(25+i*14)+' '+(21+j*14)+'h8l4 6-4 6h-8l-4-6z','#ffda64',1.2)))),
  grid:rotate(-12,mesh),tray:rotate(9,frame('#fdedcc')+line('M25 36h50M25 47h50M42 24v33M59 24v33','none',1.2)),
  smoker:line('M25 35 10 29V64L25 61',wood)+rect(24,29,44,40,steel,7)+line('M23 31 39 13 66 9 61 18 69 31Z',steel)+line('M32 36v26m9-26v26m9-26v26m9-26v26M25 43h42M25 54h42','none',1.7)+line('M70 18q16 4 11-9','none',3),
  suit:line('M37 23 23 30 12 54 24 60 33 45 30 72H71L67 45 76 60 88 54 77 30 63 23Z',cream)+rect(32,9,36,25,steel,10)+rect(26,12,48,6,gold)+line('M50 35v35M36 50h9v10h-9zM55 50h9v10h-9z'),
  gloves:repeat(2,i=>'<g transform="translate('+(i*32-13)+' 0)">'+rotate(i*14-7,line('M32 66 33 50 23 36Q21 27 30 31L35 35V16Q39 10 43 18V12Q47 6 51 14V17Q56 11 59 20V38L56 52V66Z',gold)+rect(30,50,30,18,cream))+'</g>'),
  brush:rotate(34,rect(26,17,47,27,gold)+repeat(6,i=>line('M'+(31+i*7)+' 18v19','none',1.2))+rect(24,36,51,9,wood)+rect(45,45,11,30,wood)),
  strap:oval(46,39,29,26,red)+oval(46,39,19,16,gold)+oval(46,39,10,8,cream)+rect(52,42,32,17,steel)+rect(64,46,15,9,dark),
  lift:line('M25 12h12l13 51h34M34 17l-7 1','none',6)+rect(43,27,30,30,gold)+oval(43,65,10,10,dark)+oval(43,65,4,4,steel),
  grip:rotate(20,line('M23 63V46L67 14M77 63V46L33 14','none',6)+oval(50,33,5,5,gold)+line('M23 63h7M77 63h-7','none',4)),
  table:line('M18 45v26M82 45v26M62 43v21M39 43v21','none',5)+rect(12,22,76,25,steel)+line('M12 22 31 12 83 12 88 22Z',cream)+line('M21 33h58M50 33v10'),
  filter:line('M17 28Q23 70 50 69Q77 70 83 28Z',steel)+oval(50,26,34,10,cream)+oval(50,26,25,6,steel)+line('M17 26H5M83 26H95M33 40l12 18M46 41l11 16M61 41l5 8'),
  tap:line('M17 30H77Q87 30 87 42V54H65V45H17Z',steel)+rect(14,22,11,33,steel)+rect(44,15,10,16,steel)+rect(31,11,38,9,red)+line('M76 58q-12 15 0 15t0-15',gold),
  scale:rect(20,30,60,37,mint,9)+rect(14,17,72,16,steel)+rect(32,40,36,19,cream)+label('kg'),
  labels:rotate(-8,rect(24,10,52,61,cream)+rect(30,17,40,46,gold)+rect(34,21,32,38,cream)+honey()),
  cups:repeat(3,i=>'<g transform="translate('+i*24+' 0)">'+line('M13 25H39L34 52Q26 65 18 52Z',gold)+oval(26,25,13,5,cream)+'</g>'),
  cage:rotate(12,mesh+rect(38,7,24,10,red)),
  health:rect(27,18,46,51,cream,8)+rect(32,10,36,13,mint)+line('M44 31h12v10h10v11H56v10H44V52H34V41h10Z',mint),
  meter:rect(29,12,42,57,steel,8)+rect(26,10,48,12,mint)+line('M30 43h40v19H30Z',gold)+line('M30 29h12M30 36h8M30 46h12M30 53h8'),
  protein:rect(19,16,62,50,cream)+rect(22,23,56,36,'#d19448')+honey()
}
for(const type of ['knife','fork','needle','pen'])art[type]=rotate(37,rect(44,39,12,37,type==='pen'?mint:red)+
 (type==='fork'?rect(34,25,32,15,steel)+repeat(7,i=>line('M'+(35+i*5)+' 25V9','none',2)):
 type==='needle'?line('M50 39V13l5-4','none',3):type==='pen'?rect(44,12,12,30,cream)+rect(43,6,14,13,mint):line('M44 39 36 14 54 5 56 39Z',steel)))
export function illustration(item){
  let drawing=art[item.art]
  if(item.art==='tank')drawing=tank()+label(item.capacity||'Fôr',46)
  if(item.art==='feed')drawing=line('M23 12H77L72 22Q89 52 77 70H23Q11 52 28 22Z',cream)+line('M24 20h52M22 61h56','none',4)+rect(26,28,48,28,item.id.startsWith('winter')?mint:gold)+label(item.units+' kg',47)
  if(item.art==='jar')drawing=rect(27,18,46,52,'#ffb72d',10)+rect(28,11,44,12,wood)+rect(27,32,46,28,cream)+label(item.units+' kg',50)
  if(item.art==='extractor')drawing=tank()+line('M33 20h34','none',4)+(item.electric?rect(36,4,28,14,mint):line('M50 17V6h20v6','none',4))+label(item.frames,47)
  return '<svg viewBox="0 0 100 82" aria-hidden="true"><ellipse cx="50" cy="72" rx="38" ry="5" fill="#68390922"/><g stroke="#53351e" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3">'+drawing+'</g></svg>'
}
