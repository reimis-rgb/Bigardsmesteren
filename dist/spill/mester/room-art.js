import {openSuper} from './super-art.js'
import {season} from './landscape.js'
import {C} from './config.js'

// Spillets rom tegnes i et felles koordinatsystem med gulvet i forgrunnen.
// Bare tall fra lageret styrer antallet gjenstander som vises.
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const at=(x,y,inside,scale=1)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+inside+'</g>'
const r=(x,y,w,h,fill,rad=0,stroke='none',sw=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rad+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>'
const p=(d,fill='none',stroke='none',sw=2)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>'
const oval=(x,y,rx,ry,c,edge='none',sw=2)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" stroke="'+edge+'" stroke-width="'+sw+'"/>'
const dark='#513520',metal='#324952'
const line=(d,c=dark,width=2)=>p(d,'none',c,width)
const fill=id=>'url(#room-'+id+')'
const gradient=(id,colors,side=false)=>'<linearGradient id="room-'+id+'" x2="'+(side?1:0)+'" y2="'+(side?0:1)+'">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
const defs='<defs>'+
  gradient('wood',['#b77140','#edac65','#ffd998','#d98949'])+
  gradient('side',['#643522','#b86532','#e39950'],true)+
  gradient('beam',['#cb7c3d','#ab5929','#82391e'])+
  gradient('floor',['#a8562e','#d88844','#edae65'])+
  gradient('sky',['#74d3ee','#fff1b1'])+
  gradient('steel',['#6e8994','#d8e6e9','#fffef7','#b8ced5','#8cabb5','#526c7c','#b3cbd2'],true)+
  gradient('door',['#477e72','#21584e'])+
  gradient('jar',['#ffbd23','#f08b08','#c35905'])+
  gradient('darkHoney',['#e77d20','#b84c09','#773408'])+
  gradient('light',['#fffce0b8','#fff5a606'])+
  '<radialGradient id="room-glow"><stop stop-color="#fffdd5" stop-opacity=".85"/><stop offset="1" stop-color="#ffdc71" stop-opacity="0"/></radialGradient>'+
  '<clipPath id="room-sky-clip">'+r(0,0,226,137,'white',4)+'</clipPath></defs>'

function timber(){
  const grain=repeat(17,i=>at(42+i*49,0,
    r(0,0,48,425,i%3===0?'#ab47141a':i%3===1?'#ffe89a1a':'#d6842312')+
    line('M0 0V425','#8c46277a',2)+line('M3 0V425','#ffe5aa88')+
    line('M11 45q9 48 2 105t3 130M37 241q-7 58-2 98','#9e4e292d',1.8)+
    oval(18,75+(i*137)%291,4,10,'#95462341')+
    oval(18,75+(i*137)%291,9,17,'none','#a2592a38',1.8)))
  return r(0,0,900,450,fill('wood'))+grain+
    p('M0 0H63V400L0 475Z',fill('side'))+p('M900 0H837V400L900 475Z','#ac6035')+
    repeat(8,i=>line('M0 '+(28+57*i)+'L64 '+(54+46*i)+'M900 '+(28+57*i)+'L836 '+(54+46*i),'#743b25',3))+
    r(51,0,28,420,fill('beam'),0,dark,3)+r(821,0,28,420,fill('beam'),0,dark,3)+
    r(64,381,773,32,fill('beam'),0,dark,3)+r(64,382,773,5,'#ffb769')
}
function tiles(){
  return r(0,0,900,421,'#e1f3eb')+
    repeat(10,i=>repeat(13,j=>r(-40+79*j+(i%2)*39,i*42,76,39,i<6?['#f5fff8','#f2fbf6','#e9f8f6'][(j+i)%3]:['#7dbdb3','#94cfc2','#80c6b8'][(j+i)%3],3)))+
    r(0,245,900,14,'#287e78')+r(0,247,900,6,'#ffbf2c')+
    p('M0 0H70V410L0 465ZM900 0H830V410L900 465Z','#2e716438')+
    r(0,388,900,25,'#427e79')+r(0,388,900,5,'#77c1b4')
}
function floor(wash){
  const tone=wash?'#84b3b0':'#914e2b'
  const floorboard=wash?'#c3dcd5':fill('floor')
  return p('M0 473 65 406H835L900 473V560H0Z',floorboard)+
    repeat(15,i=>{
      const a=65+i*55,b=450+(a-450)*1.84
      if(wash&&i%2===0)return p('M'+a+' 406l55 0L'+(b+101.2)+' 560H'+b+'Z','#98c7c224')
      return ''
    })+
    repeat(15,i=>{
      const a=65+i*55,b=450+(a-450)*1.84
      return line('M'+a+' 406L'+b+' 560',tone,2)+line('M'+(a+3)+' 406L'+(b+4)+' 560','#fff8dc65')
    })+
    (wash?[432,471,527].map(y=>line('M0 '+y+'H900',tone,2)).join(''):
      repeat(12,i=>at(90+i*66,434+(i*43)%109,line('M-28 0h54m-18 7h30','#8c3d1c55',2)+oval(3,14,9,2,'#76341250'))))+
    p('M0 470 63 402H841L900 470V499L826 435H78L0 495Z','#421d1628')+
    p('M373 415 577 415 749 560H402Z','#fff2ab55')+
    p('M487 415 494 415 584 560H570Z','#76462332')
}
function windowView(m,wash){
  const snow=season(m)==='winter',fall=season(m)==='autumn'
  const trim=wash?'#427774':'#713d21'
  return at(383,86,
    r(-17,-15,262,172,'#44231144',6)+r(-12,-12,250,161,trim,5,dark,3)+
    '<g clip-path="url(#room-sky-clip)">'+r(0,0,226,140,fill('sky'))+
    oval(166,28,22,22,'#fff6b8')+oval(35,25,26,8,'#fff6d5')+oval(47,20,19,10,'#fff9e0')+
    p('M-12 104 47 39 85 67 146 12 224 87 234 125Z','#78a2bc')+
    p('M101 52 146 12 186 51 149 34 154 44 131 34Z M25 63 47 39 73 58 51 53 54 60 41 52Z','#feffef')+
    p('M0 63 52 95 153 65 196 80 226 66V153H0Z','#468574')+
    r(0,98,226,46,'#8bdada')+
    p('M0 92Q61 112 108 116T226 88V146H0Z',snow?'#fff':fall?'#daa046':'#9bc547')+
    repeat(10,i=>at(i<5?i*14:226-(i-5)*12,117-9*Math.cos(i),p('M0-57 -12-28 -7-31 -18-10 -9-14 -20 0H20L8-15 17-11 7-30 12-27Z','#205951')+p('M0-57-12-28-1-36-15-13 0-22Z',snow?'white':'#579575'),.55+.45*Math.cos(i*1.35)))+
    p('M73 0 0 87V115L94 0ZM124 0 19 137H37L141 0Z','#ffffff31')+'</g>'+
    r(-4,-4,234,145,'none',0,'#ffedc5',8)+
    line('M113 0V137M0 64H226','#56381f',11)+line('M113 0V137M0 64H226','#fff1c8',7)+
    r(-21,144,268,16,'#874323',3,dark,2)+r(-21,144,268,7,'#ffd899',2)+
    (!wash?at(192,139,
      repeat(7,i=>'<g transform="rotate('+(i*22-66)+')">'+line('M0 0V-35','#427448',3)+oval(0,-29,7,17,i%2?'#7b9b36':'#358155','#275d3d',1.5)+'</g>')+
      oval(-9,-42,8,8,'#fff0ab')+oval(-9,-42,4,4,'#ff9220')+
      p('M-17-20H17L13 5H-13Z','#cd582c',dark)+r(-20,-24,40,9,'#fe9757',2,dark)):''))
}
function door(wash){
  const frame=wash?'#3b7269':'#743b22'
  return at(654,117,
    r(-18,-16,177,319,'#2c180e4a',5)+r(-13,-12,163,310,frame,4,dark,3)+
    r(-10,-8,158,5,'#ffcd79')+r(0,0,137,296,fill('door'),2,dark,4)+
    repeat(6,i=>line('M'+(13+i*22)+' 2v284','#17463f',2)+line('M'+(16+i*22)+' 2v284','#82b69766',2))+
    r(16,14,105,63,'#153e39',4,dark,2)+r(22,20,93,51,'#ffeda1',2)+
    line('M53 19V72M84 19V72','#21554d',5)+p('M22 60 49 21H74L35 70H22Z','#fffbe666')+
    r(13,147,111,130,'none',3,'#163d38',6)+line('M18 275H122V151','#7fb3a0',2)+
    r(108,150,18,38,'#183937',6,dark)+oval(117,161,8,8,'#ffbf3e',dark)+
    r(92,156,25,8,'#ffd157',4,dark)+oval(117,178,2,4,'#fff1c1')+
    r(-17,292,171,13,'#e7b276',2,dark,3)+
    p('M-11 317H164L203 354H-1Z','#854825',dark,2)+
    p('M-8 319H161L192 348H0Z',wash?'#22766d':'#bb662d')+
    repeat(6,i=>line('M'+(i*28+6)+' 321l'+(i*3+9)+' 25','#ffcf81',3)))
}
function header(wash){
  return r(0,0,900,51,'#31180c22')+
    r(0,0,900,29,wash?'#36776e':fill('beam'),0,dark,4)+
    r(0,4,900,5,wash?'#93c4b8':'#da8746')+
    repeat(3,i=>at(143+i*303,11,oval(0,0,7,7,'#472e1c')+oval(-1,-1,4,4,'#b9915d')))+
    at(205,0,line('M0 0V49',dark,6)+oval(0,74,110,91,fill('glow'))+
      oval(0,77,17,15,'#fffac7','#b87523')+r(-12,39,24,17,metal,4,dark)+
      p('M-48 73Q-45 54-12 50H12Q45 54 48 73Z',wash?'#29796e':'#f9a129',dark,3)+
      line('M-36 66q10-10 23-10','#fff5b0',4)+r(-50,71,100,8,wash?'#69b69f':'#ffce60',4,dark))+
    p('M166 78H244L343 335H50Z',fill('light'))
}
function shell(m,wash) {
  return (wash?tiles():timber())+floor(wash)+windowView(m,wash)+door(wash)+header(wash)
}

// Skattekassene og kubene har samme farger som ute i bigården.
function superBox(){
  return '<g data-prop="super" transform="scale(1.2 .94) translate(-9 -10)">'+openSuper('box')+'</g>'
}
const frame=()=>'<g data-prop="frame">'+r(4,3,82,63,'#efaa43',1,dark,2)+r(11,10,68,49,'#ffdb81',0,'#885324',2)+
  repeat(4,i=>repeat(5,j=>at(18+j*13+(i%2)*3,17+i*11,p('M0-6 6-3V3L0 6-6 3V-3Z',j%3?'#ffc54d':'#ffb938','#dc8729',1))))+
  r(-2,0,94,7,'#ffdf87',1,dark,2)+line('M6 4H82','#fff2c7',2)+'</g>'
function frameRack(n) {
  const size=C.frames
  const pack=j=>at(j*123,0,repeat(Math.min(size,n-j*size),i=>at(28-i*3,i*2.35,frame(),.88)))
  return '<g data-qty="'+n+'">'+
    (n?pack(0)+(n>size?pack(1):''):
      '<g stroke-dasharray="7 6" opacity=".8">'+r(73,5,94,70,'none',1,'#ffdf9b',3)+r(82,15,76,51,'none',0,'#ffdf9b',2)+line('M67 5H173','#ffde98',4)+'</g>')+
    r(-3,75,242,12,'#c58148',2,dark)+r(-4,75,243,4,'#ffcf80')+
    repeat(3,i=>r(-5+i*117,68,10,24,fill('steel'),2,dark))+'</g>'
}
function boxes(n){
  return n?repeat(Math.min(6,n),i=>at(8+(i%2)*121+(n>4?8:0),n>4?106-38*Math.floor(i/2):99-44*Math.floor(i/2),superBox(),n>4?.86:1)):
    '<g stroke-dasharray="7 6">'+r(76,92,97,47,'none',2,'#ffdf9b',3)+line('M106 115H143','#ffdf9b',6)+'</g>'
}
function shelf(stock){
  const top=boxes(stock.supers.free)
  const board=y=>at(-15,y,p('M0 0 16-14H265L281 0Z','#f5b96f',dark,3)+
    r(0,0,281,24,fill('beam'),2,dark,3)+r(2,1,277,4,'#ffc177')+
    line('M10 15h53m150-2h51','#783c1d',3))
  return at(75,107,
    oval(122,357,165,23,'#562e1f4d')+
    r(-27,4,307,336,'#66301255',6)+
    r(-5,5,261,321,'#724126',3,dark,3)+
    repeat(6,i=>r(3+i*41,10,39,311,i%2?'#8f532f':'#9e6235'))+
    r(0,8,251,35,'#542c1666')+r(0,184,251,33,'#542c1666')+
    repeat(2,i=>at(i*267-22,0,r(0,0,28,351,'#b86730',3,dark,3)+r(4,5,6,340,'#e69041')+
      [31,193,288,337].map(y=>oval(15,y,4,4,'#664126')).join('')))+
    board(0)+board(159)+board(309)+at(0,0,top)+at(7,208,frameRack(stock.frames.free)))
}
function spareHive(){
  return '<g data-prop="hive">'+
    r(2,84,108,14,'#88522b',2,dark)+r(5,22,93,65,'#ffbf35',2,dark,3)+
    p('M98 22 119 11V77L98 87Z','#d88722',dark,3)+
    repeat(2,i=>at(0,i*20,line('M6 46H98l20-10','#935011')+line('M9 49H95','#ffeb98',3)+r(37,34,32,6,'#93551e',3)))+
    r(24,78,43,9,'#432f22',1)+p('M0 16 24 0H126L102 16Z','#7d9ca3',metal,3)+
    p('M0 16H102L126 0V15L102 30H0Z','#405d68',dark,3)+line('M4 19H98','#9ec5c8',3)+
    line('M3 26H101l20-13','#fff5d5',4)+'</g>'
}
function storedHives(n){
  return n?repeat(Math.min(n,4),i=>at(9+i%2*124,-73-86*Math.floor(i/2),spareHive(),.96)):
    '<g stroke-dasharray="8 7">'+r(79,-54,95,74,'#6f35103b',2,'#fff0c4',3)+
    line('M72-55H182V-40H72ZM85-13H166M115 13H140','#fff0c4',3)+'</g>'
}
function pallet(n){
  const hives=storedHives(n)
  return at(350,437,
    oval(120,58,162,20,'#5a341849')+
    p('M-18 33 12-10H245L268 33V52H-18Z','#713d22',dark,3)+
    repeat(3,i=>r(-9+i*116,35,38,26,'#bd682e',2,dark))+
    repeat(6,i=>at(i*46,0,p('M-12 33 '+(12-i*7)+'-10H'+(46-i*7)+'L29 33Z','#ffbc65',dark)))+
    r(-18,33,286,14,'#d9813d',2,dark,3)+r(-15,35,280,4,'#ffce87')+hives)
}
function tools(){
  // Røykpuster, birøkterhatt og kubeskrape på knagger.
  return at(369,266,
    r(0,0,253,26,'#9b542b',4,dark)+r(3,3,247,5,'#e6944a')+
    repeat(5,i=>oval(27+49*i,13,6,6,'#f1ba60',dark))+
    at(5,24,
      p('M20 20Q20-25 34-7V23','#b6c8c0',metal,3)+p('M4 41 22 18 2 0 20 4 51 40Z','#8099a0',metal,3)+
      p('M55 47 74 35 81 90 55 84Z','#ba632d',dark,3)+line('M61 49l9 35M67 45l8 40','#703520',3)+
      r(1,38,55,59,fill('steel'),6,metal,3)+repeat(4,i=>r(0,45+i*13,57,3,metal))+
      line('M10 41v50m32 0V41',metal,3))+
    at(135,32,oval(0,37,48,44,'#89512f55')+r(-31,13,63,64,'#435953',14,dark,3)+
      repeat(6,i=>line('M-26 '+(26+i*7)+'h51','#9fb7a955'))+
      oval(0,14,53,13,'#ffcf7e',dark,3)+p('M-33 10Q-35-27 0-27T33 10Q5 23-33 10Z','#fff2b5',dark,3)+
      line('M-31 6Q0 15 31 6','#ac6039',8))+
    at(221,9,r(-6,0,12,68,'#cf4e2a',3,dark)+oval(0,5,3,3,'#fbe7a7')+
      p('M-5 60H5L13 97H-13Z',fill('steel'),metal)))
}
function ware(stock) {
  return tools()+shelf(stock)+pallet(stock.hives.free)
}

function jar(type){
  return '<g data-prop="'+type+'">'+oval(20,54,22,4,'#743d2344')+
    p('M6 4H34V11Q40 14 40 22V47Q40 54 34 54H6Q0 54 0 47V22Q0 15 6 11Z',
      fill(type==='summer'?'jar':'darkHoney'),dark,2.4)+
    r(2,0,36,9,type==='summer'?'#ffcd48':'#a48abc',2,dark,2)+r(0,23,40,19,'#fff7cd',4,dark,1)+
    p('M20 24 28 28V37L20 41 12 37V28Z',type==='summer'?'#ffb416':'#98426d')+
    line('M7 17v21','#fffef5ac',4)+line('M6 3H33','#fff7cc',2)+'</g>'
}
function jarRow(type,n){
  const count=Math.min(5,n)
  return count?repeat(count,i=>at(120-(count-1)*23+46*i,0,jar(type))):type==='summer'?'':
    '<g stroke-dasharray="6 6">'+r(119,4,43,49,'none',8,'#508681',3)+line('M118 1H164','#508681',4)+'</g>'
}
function cupboard(honey){
  return at(358,272,
    oval(136,192,157,24,'#34535433')+
    r(-7,-3,280,198,'#275e59',5,metal,4)+r(-4,-2,273,102,'#b3d3cc',2,metal)+
    r(4,4,258,84,'#d7e9dd')+r(5,5,256,11,'#1256422b')+
    repeat(2,i=>at(1+i*134,109,r(0,0,127,72,'#68b3a5',4,metal,3)+r(5,4,117,6,'#a1dac2')+
      r(41,15,43,7,'#285855',4)+r(44,14,37,3,'#ecffff',2)))+
    r(-18,-16,303,20,fill('steel'),3,metal,3)+line('M-16-12H281','#fcfeff',3)+
    r(-14,90,296,15,fill('steel'),2,metal,3)+
    at(-7,-71,jarRow('summer',honey.summer))+at(-7,33,jarRow('heather',honey.heather)))
}
function extractor(){
  return at(58,110,
    oval(142,367,151,23,'#33595842')+
    line('M49 221 30 359M202 227 221 360M130 230 127 306',metal,17)+
    line('M49 221 30 359M202 227 221 360','#8ca3a9',8)+
    r(16,354,31,10,'#223b42',3)+r(204,354,31,10,'#223b42',3)+
    p('M13 75H244V240C244 297 13 297 13 240Z',fill('steel'),metal,4)+
    p('M15 225C15 278 243 278 243 225V239C243 293 15 293 15 239Z','#536c77',metal,3)+
    p('M15 108C15 166 243 166 243 108V124C243 182 15 182 15 124Z','#298777',metal,3)+
    line('M54 162v73','#f6ffff',8)+line('M64 166v71','#f6ffff',2)+
    oval(128,75,116,43,'#99b3b7',metal,5)+oval(128,73,109,35,'#385867',metal,2)+
    '<g class="spinner-wheel">'+
    repeat(6,i=>'<g transform="translate(128 73) scale(1 .32) rotate('+i*60+')">'+
      r(-40,-83,80,31,'#ffb326',3,dark,5)+r(-30,-76,60,15,'#ed7829',2)+line('M0 0V-50','#b3ccce',8)+'</g>')+'</g>'+
    p('M16 62 71 42 182 43 234 64 193 74 75 82Z','#ffffff21')+
    r(9,65,240,16,'#47aa8a',6,metal,3)+line('M20 69H230','#fffcdaaa',3)+
    r(103,27,51,55,fill('steel'),7,metal,4)+r(118,11,20,23,'#617986',3,metal,3)+
    '<g class="spinner-arm">'+r(119,5,86,13,'#c7d7d4',5,metal,3)+r(188,-24,24,43,'#ab3a24',7,dark,3)+r(193,-18,6,26,'#fa8654',2)+'</g>'+
    oval(128,198,33,30,'#214c4c',dark,2)+oval(128,198,27,24,'#ffda56',dark)+
    '<image href="./bee.svg" x="104" y="178" width="48" height="41"/>'+
    r(141,250,42,19,'#718f95',6,metal,4)+r(152,252,18,31,fill('steel'),2,metal,3)+
    line('M164 257 185 238','#904331',7)+oval(187,236,10,7,'#fe6941',dark)+
    oval(162,392,67,13,'#214f4c38')+
    p('M108 311H216L205 389Q161 406 119 389Z','#f1f3eb',metal,3)+
    p('M115 344Q161 360 211 344L208 370Q163 385 117 370Z','#f2ae2e')+
    oval(162,314,55,15,'#d1e5e3',metal,3)+oval(162,315,47,10,'#628989')+
    '<g class="pour">'+oval(162,317,44,8,'#ffb11a')+line('M161 281v35','#d46c03',12)+line('M160 281v35','#ffcd38',7)+'</g>'+
    line('M110 319Q92 392 154 388','#3c5555',3))
}
// Utleie skjer utenfor bigården. Den tomme plassen får ingen maskin
// før en kjøpt slynge er levert og inngår i valgt lagerbeholdning.
function emptyBay(){
  return '<g data-prop="vacant">'+
    line('M79 441H320L299 408H98Z','#fffcef',5)+
    line('M85 444H314M111 413H287','#48756a',2)+
    at(121,155,
      r(-9,-7,181,70,'#1d45452b',5)+r(-12,-12,181,70,'#146259',6,metal,4)+
      r(-6,-6,169,58,'none',4,'#ffecb6',2)+
      '<image href="./bee.svg" x="48" y="-2" width="60" height="51"/>'+
      line('M10 24H36M120 24H145','#ffcc44',4)+
      oval(5,2,2,2,'#fbfff7')+oval(150,2,2,2,'#fbfff7'))+
    '</g>'
}
function honeyRoom(stock){
  return cupboard(stock.honey)+(stock.extractor?'<g data-prop="extractor">'+extractor()+'</g>':emptyBay())
}

// En nærvisning om gangen, slik at store lagre kan telles uten å fylle skjermen.
export function sectionOf(type,quantity,index=0){
  const capacity={supers:6,frames:C.frames*2,hives:4}[type]
  const pages=Math.max(1,Math.ceil(quantity/capacity))
  const page=Math.min(pages-1,Math.max(0,index))
  const n=Math.min(capacity,quantity-page*capacity)
  const transform=type==='supers'?at(35,-21,boxes(n)):
    type==='frames'?at(40,42,frameRack(n)):at(n>2?69:55,n>2?119:115,storedHives(n),n>2?.7:.84)
  const svg='<svg aria-hidden="true" viewBox="0 0 320 158">'+
    r(0,0,320,158,'#774529')+repeat(8,i=>r(2+i*40,0,38,151,i%2?'#a56538':'#9b5b32'))+
    r(0,0,320,24,'#57271233')+r(0,130,320,28,'#ffc075')+
    r(0,141,320,17,'#a34f24',1,dark)+r(0,143,320,4,'#e7974c')+transform+'</svg>'
  return {svg,page,pages,n}
}

export function drawRoom(stock,month,wash){
  return '<svg class="room-scene" viewBox="0 0 900 560" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">'+
    defs+shell(month,wash)+(wash?honeyRoom(stock):ware(stock))+'</svg>'
}
