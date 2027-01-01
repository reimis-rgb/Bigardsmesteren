export function el(tag, attrs={}, ...children) {
  const e=document.createElement(tag);
  for(const [key,v]of Object.entries(attrs)) {
    if(v==null)continue;
    if(key.startsWith('on')&&typeof v==='function')e.addEventListener(key.slice(2),v);
    else if(key==='text')e.textContent=v;
    else if(key==='class')e.className=v;
    else if(key in e)e[key]=v;
    else e.setAttribute(key,String(v));
  }
  for(const c of children.flat(Infinity))if(c!=null)e.append(c instanceof Node?c:document.createTextNode(String(c)));
  return e;
}
