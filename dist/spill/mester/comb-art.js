// Paint the two faces from the same comb, with a stable pattern on each side.
const tau=2*Math.PI
function stream(id){
  let s=78
  for(const c of id)s=Math.imul(s^c.charCodeAt(0),16777619)
  return ()=>((s=Math.imul(1664525,s)+1013904223)>>>0)/4294967296
}
function surface(w,h){
  const el=document.createElement('canvas')
  el.width=w*1.5;el.height=h*1.5
  el.setAttribute('aria-hidden','true')
  const ctx=el.getContext('2d')
  ctx.scale(1.5,1.5)
  return ctx
}
function oval(c,x,y,w,h,color,rot=0){
  c.beginPath();c.ellipse(x,y,w,h,rot,0,tau)
  c.fillStyle=color;c.fill()
}
function wood(c,x,y,w,h,r){
  c.save();c.translate(x,y)
  if(h>w){
    c.translate(w,0);c.rotate(Math.PI/2)
    ;[w,h]=[h,w]
  }
  const grad=c.createLinearGradient(0,0,0,h)
  for(const [p,col] of [[0,'#ffe6a1'],[.12,'#f5ce88'],[.65,'#d99850'],[.9,'#c57b3a'],[1,'#703c1b']])grad.addColorStop(p,col)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  c.strokeStyle='#5e351a';c.lineWidth=2;c.strokeRect(0,0,w,h)
  for(let i=0;i<h/3;i++){
    const u=r()*w,v=3+r()*(h-6)
    c.lineWidth=r()*1.7+.5;c.strokeStyle=i%2?'#8a491344':'#fff4c644'
    c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u*.45,v+6,r()*u,v-1);c.stroke()
  }
  c.restore()
}
function bee(c,x,y,a,s,queen=false,mite=false){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
  oval(c,2,3,8,15,'#29120265')
  const ink='#271b13'
  c.strokeStyle=ink;c.lineWidth=1.3
  for(const side of [-1,1]){
    for(const k of [-1,0,1]){
      c.beginPath();c.moveTo(0,-3);c.lineTo(8*side,k*5);c.lineTo(10*side,k*8+1);c.stroke()
    }
    c.beginPath();c.moveTo(0,-10);c.lineTo(side*5,-16);c.stroke()
  }
  oval(c,0,queen?8:5,6.6,queen?15:10,ink)
  for(let i=0;i<3;i++)oval(c,0,2+4*i,6-i*.65,queen?2.5:1.45,'#ffb32c')
  if(queen)oval(c,0,15,4.2,6,'#c07127')
  oval(c,0,-10,4.6,4.3,ink)
  oval(c,0,-4,6.8,6.4,'#442817')
  oval(c,-1,-5,4.7,4.5,'#96632c')
  for(const side of [-1,1]){
    oval(c,side*6,2,3.9,9,'#f6fcf6bc',-.56*side)
    c.strokeStyle='#745d4388';c.lineWidth=.7;c.stroke()
  }
  if(queen||mite)oval(c,0,-5,queen?4:3,queen?4:2.6,queen?'#2cdace':'#cf3117')
  c.restore()
}
export function topArt(frames,wall,insulated,seen,grid=false){
  const c=surface(720,720),r=stream('birch')
  c.fillStyle='#392316';c.fillRect(0,0,720,720)
  wood(c,2,2,716,41,r);wood(c,2,677,716,41,r)
  wood(c,2,43,37,634,r);wood(c,681,43,37,634,r)
  for(const x of [21,699])for(const y of [21,699]){
    oval(c,x,y,7,7,'#7e4c32');oval(c,x,y-1,5,5,'#e5cfac');oval(c,x,y,4,1,'#462f22',.6)
  }
  for(const f of frames){
    const x=40+64*f.pos
    wood(c,x+5,48,54,624,r)
    for(const y of [65,655])oval(c,x+31,y,3.5,3.5,'#71401f')
    c.fillStyle=seen.has(f.key+':0')&&seen.has(f.key+':1')?'#215b46':'#ffedb7'
    c.beginPath();c.roundRect(x+9,310,46,64,10);c.fill()
    c.font='bold 32px system-ui';c.textAlign='center'
    c.fillStyle=c.fillStyle==='#215b46'?'#fff':'#4b2b13'
    c.fillText(f.pos+1,x+32,354)
    const b=stream(f.key)
    if(f.covered)for(let i=0;i<30;i++){
      const y=86+i*18+b()*15
      if(y>290&&y<395)continue
      bee(c,x+7+b()*51,y,b()*tau,.78+b()*.37)
    }
  }
  if(wall){
    const x=40+64*frames.length
    c.fillStyle=insulated?'#65bdae':'#f4ecdc';c.fillRect(x+4,46,56,628)
    c.strokeStyle='#275247';c.lineWidth=3;c.strokeRect(x+10,54,44,612)
    c.save();c.translate(x+32,360);c.rotate(-Math.PI/2)
    c.font='bold 29px system-ui';c.textAlign='center';c.fillStyle='#153c32';c.fillText('PAKKEVEGG',0,10);c.restore()
  }
  if(grid){
    for(let i=45;i<680;i+=12){
      c.fillStyle='#a4b4b7';c.fillRect(i,44,5,632)
      c.fillStyle='#334447';c.fillRect(i+4,44,2,632)
    }
    for(let y=45;y<680;y+=78){c.fillStyle='#758f91';c.fillRect(40,y,640,9)}
  }
  return c.canvas
}

export function frameArt(f,side,brushed){
  const c=surface(880,588),r=stream(f.key+':'+side)
  wood(c,42,28,796,542,r)
  wood(c,12,10,856,42,r)
  wood(c,42,50,33,518,r);wood(c,805,50,33,518,r)
  wood(c,75,538,730,30,r)
  for(const x of [57,822])oval(c,x,30,4,4,'#674126')
  c.save();c.beginPath();c.rect(75,52,730,486);c.clip()
  c.fillStyle=f.wax?'#e9ac34':'#c6822e';c.fillRect(75,52,730,486)
  const hex=new Path2D()
  for(let i=0;i<6;i++)hex.lineTo(Math.sin(i*tau/6)*10,Math.cos(i*tau/6)*10)
  hex.closePath()
  const shift=r()*.13-.06
  const kinds=new Set()
  const choose=colors=>colors[Math.floor(r()*colors.length)]
  for(let j=0;j<34;j++)for(let i=0;i<44;i++){
    const x=75+17.32*(i+.5*(j%2)),y=53+15*j
    const u=(x-440)/365+shift,v=(y-317)/243
    const d=Math.hypot(u,v)+.055*Math.sin(9*u+side)+.08*(r()-.5)
    const ratio=Math.sqrt(f.brood/100)*(side?.92:1)
    let color,kind
    if(f.wax){color='#ffdc6f';kind='Byggevoks'}
    else if(f.brood&&d<ratio&&r()>.055){
      if(f.drone){color=choose(['#f6ce91','#dfa666']);kind='Droneyngel'}
      else if(d<ratio*.37&&r()<.26){kind='Egg';color='#562c12'}
      else if(d<ratio*.52||r()<.09){kind='Larver';color='#7c4218'}
      else{kind='Lukket yngel';color=choose(['#bd7136','#d78e49','#cb803c','#e59f52'])}
    }else if(f.pollen&&d>ratio&&d<ratio+.15&&r()<.84){
      kind='Pollen';color=choose(['#ed6c14','#fdbe0b','#a54116','#f9960f','#85602a'])
    }else if(f.stores&&v<(-1.08+2.3*f.stores+.35*u*u+.15*r())){
      const sealed=r()>.3
      kind=f.honey||f.brood?(sealed?'Forseglet honning':'Åpen honning'):'Fôr'
      color=sealed?choose(['#f5d99d','#ffebbe','#ffe5ad','#f8dba2']):'#c76b09'
    }else{color=choose(['#5d300f','#753f14','#884618','#6c3912']);kind='Ledig celle'}
    kinds.add(kind)
    c.save();c.translate(x,y);c.fillStyle=color;c.fill(hex)
    c.strokeStyle=f.wax?'#edb33c':'#9c541e';c.lineWidth=1.2;c.stroke(hex)
    if(kind==='Egg')oval(c,0,0,1.6,5,'#fffbe0',r())
    if(kind==='Larver'){
      c.beginPath();c.arc(0,0,4,.18,5.3);c.lineWidth=4.4;c.strokeStyle='#fff3d0';c.stroke()
    }
    if(kind==='Droneyngel'||kind==='Lukket yngel')oval(c,-2,-3,5,3,'#ffedb54d')
    if(color==='#c76b09')oval(c,-3,-4,3,1.8,'#fff9bc',-.4)
    c.restore()
  }
  if(f.cells&&side){
    for(let i=0;i<2;i++){
      const x=285+i*57
      oval(c,x,491,19,44,'#7b411c')
      for(let j=0;j<7;j++)oval(c,x,461+j*10,16-j*.8,7,'#e09642')
    }
  }
  if(f.covered&&!brushed)for(let i=0;i<88;i++){
    const x=90+r()*700,y=70+r()*452
    bee(c,x,y,r()*tau,.9+.45*r(),false,f.mites&&i%8===0)
  }
  if(f.queen===side)bee(c,420+shift*600,260+side*90,-.5,1.9,true)
  c.restore()
  return {image:c.canvas,kinds:[...kinds]}
}
