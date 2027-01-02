import {turnScene,turnSide,turnPose} from './turn-scene.js'
import {remainingDistance,lengthFor,bend,mapped} from './trip.js'
import {placeFor,stopId,homeId} from './places.js'
import {season} from './landscape.js'

// Perspektivtegning av veien i sanntid, fra bilen mot horisonten.
export function renderer(canvas,month,home,positionVan,trip,signs) {
  const market=trip.market
  const destination=placeFor(stopId(trip))
  const distance=lengthFor(trip)
  const variant=mapped(trip)?Math.abs(trip.to-trip.from)%7:0
  const curve=x=>bend(x,home,distance,variant)
  const c=canvas.getContext('2d')
  const winter=season(month)==='winter',autumn=season(month)==='autumn'
  const ground=winter?'#f0f9ff':autumn?'#dfb15d':'#9dcb56'
  const grass=winter?'#dceef7':autumn?'#d8a555':'#8fc34e'
  const shadow=winter?'#b8d5e9':autumn?'#b48841':'#6da843'
  const dark='#342b24'
  const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  function oval(color,x,y,w,h) {
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  function poly(color,...points) {
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.closePath();c.fillStyle=color;c.fill()
  }
  function tile(color,x,y,w,h,r=3,stroke=null,width=2) {
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function text(label,x,y,size,color) {
    c.fillStyle=color;c.font='900 '+size+'px system-ui, sans-serif';c.textAlign='center'
    c.fillText(label,x,y)
  }
  function fir(seed) {
    const green=seed%2?'#266458':'#17564e'
    oval(shadow,8,1,29,5)
    rect('#76472a',-3,-31,6,33)
    for(let i=0;i<3;i++) {
      const w=30-i*5,y=-12-i*21
      poly(green,-w,y,0,y-48,w,y,5,y-3,0,y+1,-9,y-4)
      poly(winter?'#fbfeff':'#499064',-w,y,0,y-48,-4,y-15,4,y-9,-14,y-11)
      if(winter) poly('#d2eafb',0,y-48,w-6,y-11,6,y-18,3,y-15,-4,y-15)
    }
  }
  function hive(x,y,k) {
    c.save();c.translate(x,y);c.scale(k,k)
    oval('#26372e3d',0,0,27,5)
    rect(dark,-16,-11,5,11);rect(dark,11,-11,5,11)
    tile('#ffc345',-20,-45,40,38,1,dark)
    for(let i=0;i<3;i++){
      rect('#8c521f',-19,-20-i*11,38,1.6);rect('#935422',-6,-15-i*11,12,2.4)
    }
    tile(winter?'#f8fbff':'#598194',-24,-51,48,8,1,dark)
    c.restore()
  }
  function shopfront(){
    oval('#19302735',0,1,144,12)
    rect('#8b342b',-113,-113,226,113)
    for(let x=-110;x<112;x+=9)rect('#b84833',x,-109,7,108)
    rect('#ffefce',-113,-114,7,114);rect('#ffefce',106,-114,7,114)
    rect('#414c4b',-119,-117,238,9)
    poly(winter?'#f6fcff':'#3e5a5d',-125,-115,-99,-148,94,-148,125,-115)
    tile('#fff1bd',-94,-136,188,36,6,dark,3)
    text(destination.name.toUpperCase(),0,-110,23,dark)
    for(const x of [-92,37]) {
      tile('#ffe688',x,-76,55,49,1,'#fff6de',5)
      rect('#fff6de',x+26,-75,3,47);rect('#fff6de',x,-53,55,3)
      poly('#fff6cc',x+3,-73,x+13,-73,x+3,-56)
    }
    tile('#215548',-22,-77,44,77,1,'#fffae8',4)
    tile('#acd8d8',-16,-71,32,41,2)
    oval('#ffc350',14,-21,3,3)
    rect('#f6f1db',-28,-5,56,5)
    for(let i=0;i<15;i++)tile(i%2?'#fff5cd':'#ed9a2c',-105+i*14,-91,14,20,[0,0,6,6])
    hive(89,5,.7)
  }
  function fair(){
    oval('#19302735',0,1,145,12)
    for(const side of [-1,1,0]){
      c.save()
      c.translate(side*89,side?-13:0)
      tile('#99542b',-42,-89,84,86,2,dark,2)
      tile('#57392a',-37,-71,74,45,2)
      oval('#fee2ae',0,-51,12,13)
      tile('#ffe887',-16,-37,32,14,7)
      tile('#e49b4d',-46,-26,92,23,2,dark,2)
      for(let j=0;j<7;j++){
        const color=j%2?'#fff9e6':side<0?'#279e96':side?'#f4af1a':'#d85138'
        const x=-49+j*14
        poly(color,x,-80,x*.86,-101,(x+14)*.86,-101,x+14,-80)
        tile(color,x,-81,14,12,[0,0,6,6])
      }
      c.restore()
    }
    tile('#fff1bd',-75,-142,150,37,5,dark,3)
    text(destination.short||destination.name,0,-116,21,dark)
  }
  function sign(label) {
    rect('#645646',-3,-52,6,54)
    tile('#ffcf50',-52,-79,104,39,4,dark,3)
    c.font='900 '+(label.length>8?13:15)+'px system-ui, sans-serif'
    c.textAlign='center';c.fillStyle=dark;c.fillText(label,0,-54,98)
  }
  function village() {
    rect('#97372c',-48,-65,96,65)
    rect('#be4733',-47,-62,61,62)
    rect('#76493a',18,-90,12,32)
    poly(winter?'#fff':'#3c4b5c',-57,-60,-22,-99,25,-99,58,-60)
    poly('#c24b30',-44,-61,-20,-91,7,-61)
    tile('#57543b',-24,-33,17,33,1,'#fff9e0')
    for(const x of [-39,18])tile('#fff1a0',x,-49,14,16,1,'#fff9e0',3)
  }
  // Piler tegnes som veimerker slik at de ser like ut på PC og mobil.
  function junctionSign(legs=32){
    const rows=signs.rows
    if(!rows?.length)return
    const height=38*rows.length+10
    const top=-legs-height
    const paper='#fffbe8',green='#164f3b'
    for(const x of [-84,78]){
      rect('#504532',x,-legs-2,7,legs+4)
      rect('#a49270',x,-legs-2,2,legs+4)
    }
    tile('#123e32',-125,top,250,height,8)
    tile(paper,-122,top+3,244,height-6,6)
    c.textBaseline='middle'
    for(const [i,row] of rows.entries()){
      const y=top+6+38*i
      rect(row.home?'#175284':green,-119,y,238,36)
      c.save()
      c.translate(-97,y+18)
      c.rotate(turnSide(row.turn)*Math.PI/2)
      poly(paper,0,-13,13,0,9,4,3,-2,3,12,-3,12,-3,-2,-9,4,-13,0)
      c.restore()
      c.fillStyle=paper
      c.font='800 25px system-ui, sans-serif'
      c.textAlign='left'
      c.fillText(row.label,-73,y+19,183)
      if(row.home){
        poly(paper,75,y+17,90,y+4,105,y+17,102,y+20,90,y+10,78,y+20)
        poly(paper,80,y+20,90,y+12,100,y+20,100,y+30,93,y+30,93,y+22,87,y+22,87,y+30,80,y+30)
      }
    }
  }
  return function paint({meters,speed,lane},steer=0,brake=false,phase=null,turnChoice=signs?.turn) {
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const ratio=Math.min(1.7,window.devicePixelRatio||1)
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    }
    c.setTransform(ratio,0,0,ratio,0,0)
    c.clearRect(0,0,w,h)
    const horizon=h*.34,base=h*.875
    const width=Math.min(w*.405,h*.665)
    const left=distance-meters
    const cross=signs?.current
    const signLeft=w>=520&&h<390
    const turn=turnSide(turnChoice)
    const remaining=cross?Math.max(0,cross.meters-meters):Infinity
    const approach=turn?Math.max(0,1-remaining/24):0
    const ahead=remaining+(turn?6*approach**2:0)
    const showCross=ahead<80 && (ahead>0||signs?.turn!=='mål')
    const has=turn=>cross?.exits.some(e=>e.turn===turn)
    const stopping=signs?.turn==='mål'
    const scale=Math.min(w/434,h/468)*(turn?1:1-.13*Math.max(0,1-left/24))
    if(phase!=null&&turn){
      const pose=turnPose(turn,phase)
      turnScene(c,{w,horizon,base,width,signLeft},cross.exits,pose,
        {fir,village,ground,grass,shoulder:winter?'#bfd6db':'#c5ad84',sign:junctionSign})
      positionVan({x:w/2+width*pose.offset,y:base,scale,tilt:pose.flank*.045,brake,
        flank:pose.flank,signal:turn})
      return
    }
    lane*=1-approach
    const here=curve(meters)
    function point(z) {
      const k=7/(7+z)
      return {k,y:horizon+(base-horizon)*k,
        x:w*.5+(curve(meters+z)-here)*k*width*.26*(1-approach)-lane*k*width*.24,r:width*k}
    }
    const things=[]
    rect(ground,0,horizon,w,h-horizon)
    const near=-1.6,far=showCross&&!has('rett')?ahead+4:Math.min(80,left+(turn||signs?.turn==='rett'?80:8))
    const points=[]
    for(let z=far;z>near;z-=1.5)points.push(point(z))
    points.push(point(near))
    function ribbon(path,low,high,color) {
      c.beginPath()
      for(const p of path)c.lineTo(p.x+p.r*low,p.y)
      for(let j=path.length-1;j>=0;j--){
        const p=path[j]
        c.lineTo(p.x+p.r*high,p.y)
      }
      c.closePath();c.fillStyle=color;c.fill()
    }
    for(let d=Math.floor((meters+near)/8)*8+4-meters;d<far;d+=8){
      if(d+4<near)continue
      const y=point(Math.min(far,d+4)).y
      rect(grass,0,y,w,point(Math.max(d,near)).y-y)
    }
    ribbon(points,-1.14,1.14,winter?'#bfd6db':'#c5ad84')
    ribbon(points,-1,1,'#676e75')
    for(const side of [-.94,.94])ribbon(points,side-.014,side+.014,'#fffae9')
    for(let d=Math.floor((meters+near)/6)*6-meters;d<far;d+=6){
      const a=Math.max(near,d),b=Math.min(far,d+3)
      if(b>a)ribbon([point(a),point((a+b)/2),point(b)],-.014,.014,'#ffdb68')
    }
    // Projiser sideveiene på samme bakkeplan som hovedveien.
    if(showCross){
      const middle=point(ahead)
      const from=has('venstre')?0:middle.x-middle.r
      const to=has('høyre')?w:middle.x+middle.r
      function band(depth,color){
        const y=point(ahead+depth).y
        rect(color,from,y,to-from,point(Math.max(near,ahead-depth)).y-y)
      }
      band(4,'#c5ad84')
      band(3.65,'#fff9e8')
      band(3.45,'#676e75')
      const upper=point(ahead+4),lower=point(Math.max(near,ahead-4))
      const top=has('rett')?upper:middle
      poly('#676e75',top.x-top.r*.93,top.y,top.x+top.r*.93,top.y,
        lower.x+lower.r*.93,lower.y,lower.x-lower.r*.93,lower.y)
      for(const side of [-1,1]){
        if(!has(side<0?'venstre':'høyre'))continue
        for(let x=1.25*middle.r;x<w;x+=middle.r*.96)
          rect('#ffdb68',middle.x+side*x,middle.y,side*middle.r*.47,Math.max(1,middle.k*3))
      }
      if(signs.turn!=='vent'&&!stopping&&ahead<52){
        c.save()
        c.translate(middle.x,middle.y)
        c.scale(middle.r*.53,middle.r*.22)
        c.rotate(turn*Math.PI/2)
        poly('#ffcd44',0,-1.1,.85,-.15,.33,-.15,.33,.92,-.33,.92,-.33,-.15,-.85,-.15)
        c.restore()
      }

    }
    for(let i=Math.max(-1,Math.floor((meters-2)/2)*2-1);i<=Math.min(distance+1,meters+far);i+=2) {
      const z=i-meters
      if(z< -1.55 || z>far || i>distance-7 || Math.abs(z-ahead)<10)continue
      for(const side of [-1,1]){
        const noise=Math.sin(i*53.6+side*1.8)
        if((i+1)%8===0)things.push([z,side*1.2,.53,'post',i])
        if((i+side)%6===0 && !(side===1 && [6,64,125].some(pos=>Math.abs(i-pos)<5)))things.push([z,side*(1.9+noise*.45),.8+.2*noise,'fir',i+side])
        if((i+side)%4===0)things.push([z,side*(3.25+noise),1.1+.36*noise,'fir',i])
        if((i+side)%36===0)things.push([z,side*2.7,.85,'house',i])
        if(z<29)things.push([z,side*(1.48+noise*.28),.75,'tuft',i])
      }
    }
    // Ikke bygg en liste over hele turen for hvert bilde.
    const post=pos=>{
      const z=pos-meters
      if(z>=near&&z<far&&Math.abs(z-ahead)>14)things.push([z,1.5,.87,'sign',pos])
    }
    post(6)
    for(let pos=Math.max(64,Math.ceil((meters+near)/64)*64);pos<meters+far&&pos<=distance-18;pos+=64)post(pos)
    if(!home && !trip.diverted && (!mapped(trip)||trip.from===homeId))for(const pos of [2,6,10]){
      const z=pos-meters
      if(z>=-1.6&&z<far)things.push([z,-1.56,1.28,'hive',pos])
    }
    if(left<73&&(!signs||stopping))things.push([left+7,0,1.95*Math.min(1,h*.49/width),'end',0])
    things.sort((a,b)=>b[0]-a[0])
    for(const [z,offset,scale,type,seed] of things){
      const p=point(z),x=p.x+p.r*offset,u=scale*p.r/144
      if(type!=='end'&&(x< -100*u || x>w+100*u))continue
      c.save();c.translate(x,p.y);c.scale(u,u)
      if(type==='fir' && z>40)poly(seed%2?'#266458':'#17564e',-30,0,0,-96,30,0)
      else if(type==='fir')fir(seed)
      if(type==='house')village()
      if(type==='post'){
        tile('#fffcdf',-3,-34,6,35,1,'#6c6857',.8)
        rect('#323b42',-3,-30,6,9);rect('#ffce3c',-2,-28,4,4)
      }
      if(type==='tuft'){
        oval(shadow,0,0,12,3)
        if(!winter){
          for(let j=0;j<3;j++){
            rect('#559641',j*5-5,-8-j*2,2,10)
            oval(j===0?'#fed34c':'#fff4ef',j*5-5,-8-j*2,3,3)
          }
        }
      }
      if(type==='sign')sign(seed===6?(home?'Bigård':destination.short||signs?.destination||destination.name):remainingDistance(trip,seed))
      if(type==='hive')hive(0,0,1)
      if(type==='end'){
        if(!home && market && ['bees','yard'].includes(destination.type)){
          c.save();c.translate(-52,-3);c.scale(1.46,1.46);village();c.restore()
          hive(22,0,1.32);hive(87,0,1.32)
          c.translate(10,-76);sign(signs?.destination||destination.name)
        }
        else if(!home && market)fair()
        else if(!home)shopfront()
        else{
          c.save();c.translate(-47,-9);c.scale(1.38,1.38);village();c.restore()
          hive(22,0,1.32);hive(87,0,1.32)
          c.translate(-97,10);sign('Bigården')
        }
      }
      c.restore()
    }
    if(showCross&&ahead>2&&signs.rows?.length){
      // Hold skiltet lesbart ved veikanten uten at trær dekker det.
      const foot=point(ahead+4.8)
      const compact=w<520&&h<275
      const size=Math.min(w*(compact ? .32 : .36),Math.max(120,h*.5),Math.max(122,foot.r*2.5))
      const unit=size/250,boardH=(38*signs.rows.length+10)*unit
      const x=signLeft?Math.max(144+size/2,foot.x-foot.r-size*.52):
        Math.min(w-size/2-6,compact?w:foot.x+foot.r+size*.52)
      const minY=signLeft?6:(signs.sign?.offsetHeight||80)+15
      const maxY=w<520?Math.max(146,h*.67-30):h*.54-42
      const bottom=Math.max(minY+boardH,Math.min(maxY,foot.y-32*unit))
      const y=Math.max(foot.y,bottom+8)
      c.save()
      c.translate(x,y)
      c.scale(unit,unit)
      junctionSign((y-bottom)/unit)
      c.restore()
    }
    const x=Math.min(w-91*scale,Math.max(91*scale,w/2+lane*width*.76))
    positionVan({x,y:base+Math.sin(meters*1.1)*Math.min(1,speed/7),scale,brake,tilt:steer*.027*(1-approach),signal:turn})
  }
}
