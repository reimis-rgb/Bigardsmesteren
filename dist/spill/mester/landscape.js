// The SVG is decorative. The hives in front are ordinary, focusable buttons.
const palettes = {
  winter:['#90cbea','#fff2dd','#849fbd','#477789','#295568','#d8ecf8','#f8fbff','#bddcea'],
  spring:['#8bd6ef','#ffefd9','#79a6c2','#5a957b','#226761','#b0d775','#f7ffe6','#8ac56b'],
  summer:['#6ecbf2','#ffeac1','#608eb7','#42866f','#145c55','#93c753','#ffe174','#6eb556'],
  autumn:['#9ec9e2','#ffe1b6','#827fa0','#a77a4a','#385f56','#e5b356','#f49752','#c28e49']
}
export function season(m) {
  return m<=3 || m===12 ? 'winter' : m<6 ? 'spring' : m<9 ? 'summer' : 'autumn'
}

export function landscape(m) {
  const name=season(m), snow=name==='winter'
  const [sky,haze,mountain,hills,fir,grass,petals,shadow]=palettes[name]
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const trees=(n,x,step,y,height)=>repeat(n,i=>
    `<use href="#fir" transform="translate(${x+i*step} ${y+6*Math.sin(i)}) scale(${height*(0.78+0.22*Math.cos(i*13.4))})"/>`)
  const flower=(x,y,i)=>`<g transform="translate(${x} ${y}) scale(${.55+(i%6)/10})">
    <path d="M0 0v15q-6-2-8-10 5 0 8 7 3-8 9-9-2 9-9 12" fill="${fir}" stroke="${fir}"/>
    <g fill="${i%3===0?'#fff':i%3===1?petals:'#bc7abc'}">
    ${repeat(5,j=>`<ellipse cy="-4" rx="2.8" ry="4" transform="rotate(${j*72})"/>`)}</g>
    <circle r="2.8" fill="#ef9a14"/></g>`
  return `<svg class="mountains" aria-hidden="true" viewBox="0 0 720 320" preserveAspectRatio="xMidYMax slice">
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient>
    <g id="fir">
      <path fill="#815942" d="M-3-50h6V0h-6Z"/>
      <path fill="${fir}" d="M0-102-16-64l8-2-15 26 11-2-18 29 30-4 30 4-18-29 11 2L8-66l8 2Z"/>
      <path fill="${snow?'#fff':'#fff9b2'}" opacity="${snow?.9:.2}" d="M0-102-16-64l16-9-5 5-18 28L0-51l-11 13-19 25L0-27Z"/>
    </g>
  </defs>
  <rect width="720" height="230" fill="url(#sky)"/>
  <circle cx="494" cy="68" r="52" fill="#fff4ba" opacity=".32"/>
  <circle cx="494" cy="68" r="36" fill="#fff6c1"/>
  <g fill="#fff" opacity=".8"><path d="M92 59q5-16 30-14 12-36 56-8 29-8 43 15l60 7Z"/>
    <path d="M422 81q12-12 34-8 13-28 47-3l47 11Z"/></g>
  <path fill="${mountain}" opacity=".72" d="m0 147 74-56 81 48 84-56 25 14 67-56 83 66 24-11 34 31 98-59 150 88v61H0Z"/>
  <path fill="#fff" opacity=".86" d="m264 97 67-56 83 66-48-25 7 13-35-23-8 20-12-17-33 24 11-14Z"/>
  <path fill="${mountain}" d="m0 69 70 24 45-39 49 23 85 60 42-13 68 29 55-12 63 14 75-44 76-61 92 44v109H0Z"/>
  <path fill="#fff" opacity=".8" d="m70 93 45-39 49 23 37 26-51-17-8 8-24-19-24 20 3-11Zm485 16 73-59 92 44-62-14-26-16-12 24-5-9Z"/>
  <path fill="${hills}" d="M0 94q130 15 240 59t235 7Q610 98 720 124v89H0Z"/>
  <path fill="#86c8dd" d="M0 172h720v61H0Z"/>
  <path stroke="#fff" stroke-width="2" opacity=".6" d="M115 182h213m18-5h32m13 7h65m34-4h110M145 191h368"/>
  ${trees(24,0,9,183,.55)}${trees(22,479,13,179,.55)}
  <path fill="${shadow}" d="M0 153q103 0 211 47 110 16 267-9 121-30 242-19v148H0Z"/>
  <g transform="translate(530 130)">
    <path fill="#a33b2f" d="M0 21 24 0l23 18h38v38H0Z"/>
    <path fill="#752f2b" d="M47 22h39v34H47Z"/>
    <path fill="#6b4c42" d="M64 5v-15h10V9Z"/>
    <path fill="${snow?'#fff':'#423e4a'}" d="M-6 22 22-4h45l24 26H44L22 4 2 25Z"/>
    <path fill="#ffe196" stroke="#fff" stroke-width="3" d="M9 29h10v13H9Zm47 0h9v12h-9Zm15 0h9v12h-9Z"/>
    <path fill="#563836" stroke="white" stroke-width="3" d="M26 56V28h12v28"/>
  </g>
  ${trees(5,15,32,214,1.66)}${trees(4,620,28,211,1.4)}
  <path d="M0 196Q200 212 354 211T720 196V320H0Z" fill="${grass}"/>
  <g fill="${shadow}">${repeat(80,i=>`<ellipse cx="${i*197%720}" cy="${221+i*37%100}" rx="${2+i%8}" ry="1.5"/>`)}</g>
  <path fill="${shadow}" d="M0 259Q120 303 284 309Q62 306 0 295Zm720 0Q585 309 450 312Q590 312 720 290Z"/>
  ${snow ? repeat(34,i=>`<circle cx="${i*79%720}" cy="${i*47%230}" r="${i%3+1}" fill="#fff" opacity=".8"/>`) :
    repeat(48,i=>flower(i%2?i*67%181:720-i*67%181,260+i*19%62,i))}
  </svg>`
}
