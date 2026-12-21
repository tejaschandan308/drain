document.fonts.load('168px Anton');document.fonts.load('46px Plex')
import qr from './qr.js'
import {prompts} from './data.js'
const $=s=>document.querySelector(s)
const logo=new Image()
logo.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent($('#logo').outerHTML)
export const offline=!/^https?:$/.test(location.protocol)
export function linkFor(run){
  if(offline)return 'DRAIN-'+run.index+'-'+run.answers.length+'-'+Math.round(run.time*10)
  return location.href.split('#')[0]+'#duel='+run.index+'-'+run.answers.length+'-'+Math.round(run.time*10)
}
export function caption(run){
  return (run.daily?'Daily #'+run.daily:'Practice')+' / '+prompts[run.index][0]
}
export function plot(canvas,run){
  const p=canvas.getContext('2d')
  const {time,answers,closest,peak,samples}=run
  const ink='#251f1a'
  p.fillStyle='#fff6e6';p.fillRect(0,0,840,1170)
  p.fillStyle=p.strokeStyle=ink
  p.textAlign='center'
  function write(text,x,y,font,width=745){
    p.font=font
    p.fillText(text,x,y,width)
  }
  if(logo.naturalWidth)p.drawImage(logo,236,58,368,70)
  else write('DRAIN',420,130,'900 90px Inter')
  write(caption(run).toUpperCase(),420,194,'800 40px Inter')
  const rule=y=>{
    p.setLineDash([14,9]);p.lineWidth=3;p.beginPath();p.moveTo(53,y);p.lineTo(787,y);p.stroke();p.setLineDash([])
  }
  rule(231)
  write(String(answers.length).padStart(2,'0')+' ANSWERS',420,397,'168px Anton',733)
  rule(432)
  const rows=[['SURVIVED',time.toFixed(1)+'s'],['PEAK DRAIN',peak+'×'],['CLOSEST SAVE',closest?Math.max(.1,closest.left).toFixed(1)+'s':'—']]
  rows.forEach(([label,value],i)=>{
    const y=497+i*88
    p.textAlign='left';write(label,54,y,'46px Plex')
    p.textAlign='right';write(value,782,y,'46px Plex')
    rule(y+22)
  })
  // Integrate the same accelerating drain used in play, between refill events.
  const point=(t,s)=>[59+721*t/time,886-s*10]
  p.lineWidth=2;p.beginPath();p.moveTo(59,723);p.lineTo(59,886);p.lineTo(783,886)
  for(let i=0;i<=10;i++){
    const x=59+i*72.1;p.moveTo(x,886);p.lineTo(x,897)
  }
  p.stroke();p.beginPath();p.moveTo(...point(0,15))
  let t0=0,level=15
  for(const [t,before,after] of [...samples,[time,0,0]]){
    for(let k=1;k<8;k++){
      const step=(t-t0)*k/8
      p.lineTo(...point(t0+step,Math.max(0,level-step*(1+(2*t0+step)/100))))
    }
    p.lineTo(...point(t,before));p.lineTo(...point(t,after))
    t0=t;level=after
  }
  p.lineJoin='round';p.lineWidth=6;p.stroke()
  p.textAlign='left'
  p.save();p.translate(75,1020);p.transform(1,0,-.18,1,0,0)
  write(run.verdict||'Beat that.',0,0,'900 83px Inter',430);p.restore()
  write(offline?linkFor(run):'SCAN TO PLAY  →',78,1090,'32px Plex',420)
  const code=qr(0,'M');code.addData(linkFor(run));code.make()
  const n=code.getModuleCount(),size=Math.floor(211/(n+8))
  const x0=671-Math.floor(n*size/2),y0=1016-Math.floor(n*size/2)
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(code.isDark(i,j))p.fillRect(x0+j*size,y0+i*size,size,size)
  if(run.record){
    p.save();p.translate(580,404);p.rotate(-.13);p.strokeStyle=p.fillStyle='#bd2d0b'
    p.lineWidth=5;p.strokeRect(-170,-29,340,58);p.textAlign='center'
    write('PERSONAL BEST',0,15,'900 40px Inter',320);p.restore()
  }
  const shade=p.createLinearGradient(0,0,840,0)
  for(const [o,color] of [[0,'#9246001c'],[.12,'#fff2'],[.48,'#c27b2205'],[.9,'#fff3'],[1,'#69411422']])shade.addColorStop(o,color)
  p.fillStyle=shade;p.fillRect(0,0,840,1170)
  const data=p.getImageData(0,0,840,1170)
  for(let i=0;i<data.data.length;i+=4){
    const v=(Math.random()-.5)*18
    for(let j=0;j<3;j++)data.data[i+j]+=v
  }
  p.putImageData(data,0,0)
  canvas.setAttribute('aria-label',caption(run)+', '+answers.length+' answers, '+rows.flat().join(' '))
}
export function reverse(run){
  const [,list,,common]=prompts[run.index]
  const misses=[...new Set([...common.split('|'),...list.map(([s])=>s)])].filter(s=>!run.answers.includes(s)).slice(0,4)
  const node=$('#back')
  node.replaceChildren()
  function add(tag,text,style=''){
    const entry=document.createElement(tag)
    entry.textContent=text;entry.className=style;node.append(entry)
  }
  add('h3','Your chain · '+run.answers.length)
  add('p',run.answers.join(' → ')||'A moment of silence.')
  if(run.closest){
    add('h3','Closest save')
    add('p',run.closest.name+' with '+Math.max(.1,run.closest.left).toFixed(1)+'s left')
  }
  if(run.partial)add('p','“'+run.partial+'…” died mid-keystroke.')
  if(misses.length){
    add('h3','You forgot…','miss')
    add('p',misses.join(' · '))
  }
  node.scrollTop=0
}
export async function png(){
  return new Promise(resolve=>$('#paper').toBlob(resolve,'image/png'))
}
