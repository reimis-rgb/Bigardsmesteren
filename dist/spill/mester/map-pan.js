// Utsnitt i andeler av vinduet. Zoom rundt punktet under fingrene eller musepekeren.
export const maxZoom=4
export const startZoom=1.5
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
export function bounds(z,x,y){
  z=clamp(z,1,maxZoom)
  return {z,x:clamp(x,1-z,0),y:clamp(y,1-z,0)}
}
export function centerAt(z,x,y){
  return bounds(z,.5-z*x,.5-z*y)
}
export function zoomAt(view,factor,point,target=point){
  const z=clamp(view.z*factor,1,maxZoom)
  return bounds(z,target.x-(point.x-view.x)*z/view.z,target.y-(point.y-view.y)*z/view.z)
}
export function mountMap(frame,world,controls,start,here,options=null){
  let view=start,dragged=false,anchor=null
  const fingers=new Map()
  const abort=new AbortController()
  const listen=(el,name,fn,options={})=>el.addEventListener(name,fn,{...options,signal:abort.signal})
  const mid={x:.5,y:.5}
  let width,height,unit,limit
  function measure(){
    width=Math.max(1,frame.clientWidth);height=Math.max(1,frame.clientHeight)
    unit=Math.min(width,height)
    limit=options?Math.max(4,4200/unit):maxZoom
  }
  measure()
  const span=z=>options?{x:unit*z/width,y:unit*z/height}:{x:z,y:z}
  const project=(p,z,anchor=mid)=>{
    z=clamp(z,1,limit)
    const s=span(z)
    return {z,x:anchor.x-s.x*p.x,y:anchor.y-s.y*p.y}
  }
  function location(v,anchor=mid){
    const s=span(v.z)
    return {x:(anchor.x-v.x)/s.x,y:(anchor.y-v.y)/s.y}
  }
  const around=(v,factor,p,target=p)=>project(location(v,p),v.z*factor,target)
  function paint(next){
    const z=next.z,s=span(z)
    // Gi plass til knapper ved kantene når kartet er forstørret.
    const bound=(offset,size,pixels)=>{
      const margin=options&&z>1?Math.min(.25,65/pixels):0
      return size<=1?(1-size)/2:clamp(offset,1-size-margin,margin)
    }
    const x=bound(next.x,s.x,width),y=bound(next.y,s.y,height)
    view={x,y,z}
    world.style.width=s.x*100+'%';world.style.height=s.y*100+'%'
    world.style.left=x*100+'%';world.style.top=y*100+'%'
    controls.level.textContent=Math.round(z*100)+' %'
    controls.out.disabled=z<=1
    controls.plus.disabled=z>=limit
    if(options)options.change({side:unit*z,x:-x/s.x,y:-y/s.y,w:1/s.x,h:1/s.y,z})
  }
  const detail=()=>Math.max(1.4,Math.min(2600,Math.max(1530,width*1.9,height*1.85))/unit)
  function focus(p,z=options?Math.max(view.z,detail()):view.z){
    paint(project({x:p.x/100,y:p.y/100},z))
  }
  function fit(points){
    const x=points.map(p=>p.x/100),y=points.map(p=>p.y/100)
    const delta=values=>Math.max(...values)-Math.min(...values)
    const center=values=>(Math.max(...values)+Math.min(...values))/2
    const factor=Math.min((width-116)/Math.max(.001,delta(x)),(height-154)/Math.max(.001,delta(y)))/unit
    paint(project({x:center(x),y:center(y)},Math.min(detail(),factor),{x:.47,y:.455}))
  }
  function reveal(p){
    const s=span(view.z),x=view.x+s.x*p.x/100,y=view.y+s.y*p.y/100
    const padX=Math.min(.35,60/width),padY=Math.min(.35,55/height)
    if(x<padX||x>1-padX||y<padY||y>1-padY)focus(p)
  }
  const zoom=factor=>paint(around(view,factor,mid))
  const reset=()=>paint(project(mid,1))
  listen(controls.out,'click',()=>zoom(.8))
  listen(controls.plus,'click',()=>zoom(1.25))
  listen(controls.reset,'click',reset)
  listen(controls.here,'click',()=>focus(typeof here==='function'?here():here,options?detail():Math.max(startZoom,view.z)))
  function relative(x,y){
    const r=frame.getBoundingClientRect()
    return {x:(x-r.left-frame.clientLeft)/frame.clientWidth,y:(y-r.top-frame.clientTop)/frame.clientHeight}
  }
  function point(){
    const [a,b]=fingers.values()
    if(!b)return {x:a.x,y:a.y,d:0}
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
  }
  function track(){
    const p=point()
    anchor={p,origin:relative(p.x,p.y),view}
  }
  function capture(){
    dragged=true
    frame.classList.add('panning')
    for(const id of fingers.keys())if(!frame.hasPointerCapture(id))frame.setPointerCapture(id)
  }
  listen(frame,'pointerdown',e=>{
    if(e.button!==0||fingers.size>=2)return
    if(!fingers.size)dragged=false
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    track()
    if(fingers.size>1)capture()
  })
  listen(frame,'pointermove',e=>{
    if(!fingers.has(e.pointerId))return
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    const p=point()
    if(!dragged){
      if(Math.hypot(p.x-anchor.p.x,p.y-anchor.p.y)<6)return
      capture()
    }
    const ratio=anchor.p.d?p.d/anchor.p.d:1
    paint(around(anchor.view,ratio,anchor.origin,relative(p.x,p.y)))
  })
  function end(e){
    if(!fingers.delete(e.pointerId))return
    if(fingers.size)track()
    else frame.classList.remove('panning')
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(frame,name,e=>{
    // En knapp slipper sin automatiske berøringsfangst når kartet tar over.
    if(name!=='lostpointercapture'||e.target===frame)end(e)
  })
  listen(frame,'click',e=>{
    if(dragged&&e.detail!==0){e.stopPropagation();e.preventDefault()}
  },{capture:true})
  listen(frame,'wheel',e=>{
    if(e.metaKey||!e.deltaY||fingers.size)return
    e.preventDefault()
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?frame.clientHeight:1)
    paint(around(view,Math.exp(-clamp(delta,-200,200)*.0024),relative(e.clientX,e.clientY)))
  },{passive:false})
  listen(frame,'keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const step=.15
    const keys={ArrowUp:[0,step],ArrowDown:[0,-step],ArrowLeft:[step,0],ArrowRight:[-step,0]}
    const delta=keys[e.key]
    if(delta)paint({z:view.z,x:view.x+delta[0],y:view.y+delta[1]})
    else if(e.key==='+'||e.key==='=')zoom(1.25)
    else if(e.key==='-')zoom(.8)
    else if(e.key==='Home'||e.key==='0')reset()
    else return
    e.preventDefault()
  })
  let observer
  if(options){
    focus(start,detail())
    const zoomHere=e=>{
      if(dragged||e.target.closest('button'))return
      const pos=location(view,relative(e.clientX,e.clientY))
      paint(project(pos,Math.max(detail(),view.z*1.55)))
    }
    listen(frame,'dblclick',zoomHere)
    listen(frame,'click',e=>{if(view.z<=1.01||unit*view.z<610)zoomHere(e)})
    if(typeof ResizeObserver!=='undefined'){
      observer=new ResizeObserver(()=>{
        if(!frame.clientHeight||width===frame.clientWidth&&height===frame.clientHeight)return
        const center=location(view),size=unit*view.z
        measure()
        paint(project(center,view.z===1?1:size/unit))
      })
      observer.observe(frame)
    }
  }else paint(start)
  return {reveal,reset,fit,focus,dispose:()=>{observer?.disconnect();abort.abort()}}
}
