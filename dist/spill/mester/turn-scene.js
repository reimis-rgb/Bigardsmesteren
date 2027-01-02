// Veibanen ligger i x,z-planet. Kameraet følger bilen rundt en kvart sirkel.
// Det ligger litt etter bilens retning midt i svingen, slik at siden blir synlig.
export const turnSeconds=1.25
export const turnSide=turn=>turn==='venstre'?-1:turn==='høyre'?1:0
export function turnPose(side,t){
  const arc=t*Math.PI/2,swing=Math.sin(t*Math.PI)
  return {x:side*6*(1-Math.cos(arc)),z:6*(Math.sin(arc)-1),
    yaw:side*(arc-.23*swing),flank:side*swing,offset:side*.25*swing*swing}
}

export function turnScene(c,frame,exits,pose,art){
  const {w,horizon,base,width}=frame
  const {fir,village,ground,grass,shoulder,sign}=art
  const cos=Math.cos(pose.yaw),sin=Math.sin(pose.yaw)
  const center=w*.5+width*pose.offset
  const view=(x,z)=>[(x-pose.x)*cos-(z-pose.z)*sin,(z-pose.z)*cos+(x-pose.x)*sin]
  function project([x,z]){
    const k=7/(7+z)
    return [center+x*k*width/3.5,horizon+(base-horizon)*k,k]
  }
  // Klipp veikantene ved kameraets nærplan før projeksjon.
  function face(color,vertices){
    const path=vertices.map(([x,z])=>view(x,z))
    let a=path.at(-1)
    const near=-2
    function to(v){
      const [x,y]=project(v)
      c.lineTo(x,y)
    }
    c.beginPath()
    for(const b of path){
      if((a[1]<near)!==(b[1]<near))to([a[0]+(b[0]-a[0])*(near-a[1])/(b[1]-a[1]),near])
      if(b[1]>=near)to(b)
      a=b
    }
    c.closePath()
    c.fillStyle=color
    c.fill()
  }
  const has=turn=>exits.some(e=>e.turn===turn)
  const arms=[[0,-1]]
  if(has('rett'))arms.push([0,1])
  if(has('venstre'))arms.push([-1,0])
  if(has('høyre'))arms.push([1,0])
  c.fillStyle=ground
  c.fillRect(0,horizon,w,base*2)
  for(let i=-4;i<8;i++)face(grass,[[-120,i*8],[120,i*8],[120,i*8+4],[-120,i*8+4]])
  function road([dx,dz],a,b,start,end,color){
    const p=(u,v)=>[dx*v+dz*u,dz*v-dx*u]
    face(color,[p(a,start),p(a,end),p(b,end),p(b,start)])
  }
  for(const [r,color] of [[4,shoulder],[3.5,'#676e75']]){
    for(const arm of arms)road(arm,-r,r,-r,120,color)
  }
  const objects=[]
  for(const arm of arms){
    const [dx,dz]=arm
    for(const s of [-1,1]){
      road(arm,s*3.23,s*3.34,3.5,120,'#fffae9')
      for(let i=0;i<12;i++){
        const v=10+i*5.3,u=s*(6.5+1.8*Math.sin(i*4.5+s))
        objects.push({p:view(dx*v+dz*u,dz*v-dx*u),type:i===3&&s>0?'house':'fir',seed:i})
      }
    }
    for(let d=4.3;d<86;d+=6)road(arm,-.055,.055,d,d+3,'#ffdb68')
  }
  // Hvit kant langs sidene hvor veien slutter.
  for(const [x,z,turn] of [[-1,0,'venstre'],[1,0,'høyre'],[0,1,'rett']]){
    if(!has(turn))road([x,z],-3.5,3.5,3.23,3.34,'#fffae9')
  }
  objects.push({p:view(frame.signLeft?-5.3:5.3,5.1),type:'sign'})
  objects.sort((a,b)=>b.p[1]-a.p[1])
  for(const {p,type,seed} of objects){
    if(p[1]<-1.8)continue
    const [x,y,k]=project(p)
    const size=k*width/144
    if(x< -size*122||x>w+size*122)continue
    c.save()
    c.translate(x,y)
    c.scale(size,size)
    if(type==='sign'){
      c.scale(cos,1)
      sign()
    }else if(type==='house')village()
    else fir(seed)
    c.restore()
  }
}
