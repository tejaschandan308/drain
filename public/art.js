const $=s=>document.querySelector(s)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const lamps=Array.from({length:15},()=>$('#strip').appendChild(document.createElement('i')))
const flaps=Array.from({length:3},(_,i)=>{
  const f=document.createElement('div')
  f.className='flap'
  f.innerHTML='<b></b><b class="hold"></b><div class="leaf"></div><div class="leaf lower"></div><i></i>'
  if(i===2)f.insertAdjacentHTML('beforeend','<span>.</span><small>s</small>')
  $('#flaps').append(f)
  return f
})
let before='',lit=-1,release=0
function play(node,frames,ms){
  if(!reduced)node.animate(frames,{duration:ms,easing:'ease-out'})
}
export function frame(now,seconds){
  const label=(Math.ceil(seconds*10)/10).toFixed(1)
  const digits=label.replace('.','').padStart(3,' ')
  if(digits!==before){
    $('#timer').textContent=label+' seconds'
    $('#flaps').classList.toggle('short',digits.startsWith(' '))
    flaps.forEach((f,i)=>{
      if(before[i]===digits[i])return
      const [base,hold,top,bottom]=f.children
      base.textContent=digits[i]
      if(before&&!reduced){
        for(const leaf of [hold,top,bottom])leaf.getAnimations().forEach(a=>a.cancel())
        hold.textContent=top.textContent=before[i]
        bottom.textContent=digits[i]
        const duration=i===2?48:116
        play(hold,[{opacity:1},{opacity:1}],duration)
        play(top,[{filter:"brightness(1)",transform:'rotateX(0deg)'},{transform:'rotateX(-90deg)',filter:'brightness(.45)',offset:.5},{transform:'rotateX(-90deg)'}],duration)
        play(bottom,[{transform:'rotateX(90deg)'},{transform:'rotateX(90deg)',offset:.5},{transform:'rotateX(0deg)'}],duration)
      }
    })
    before=digits
  }
  const level=Math.ceil(seconds)
  if(level!==lit){
    lamps.forEach((lamp,i)=>{
      lamp.classList.toggle('on',i<level)
      if(i>=lit&&lit>=0&&i<level&&!reduced)
        lamp.animate([{filter:'brightness(.34)'},{filter:'brightness(1.9)'},{filter:'brightness(1)'}],{duration:210,delay:(i-lit)*29,fill:'backwards'})
    })
    lit=level
  }
  document.body.classList.toggle('low',now>=release&&seconds<=5&&seconds>0)
}
export function reset(){
  before='';lit=-1;release=0
  frame(0,15)
}
export function hit(clutch){
  release=performance.now()+645
  $('#alarm').getAnimations().forEach(a=>a.cancel())
  play($('#tank'),[{transform:'translateY(4px)'},{transform:'translateY(-2px)'},{transform:'none'}],180)
  play($('#strip'),[{filter:'brightness(2.3)'},{filter:'brightness(1)'}],clutch?510:220)
  if(clutch)play($('main'),[{filter:'brightness(1.34)'},{filter:'brightness(1)'}],330)
}
export function thump(){
  play($('#alarm'),[{opacity:.84},{opacity:.26,offset:.4},{opacity:.57,offset:.57},{opacity:0}],350)
  play($('#strip'),[{filter:'brightness(1.5)'},{filter:'brightness(.79)'}],270)
}
export function press(){
  play($('#enter'),[{transform:'translateY(4px)',filter:'brightness(.85)'},{transform:'translateY(0px)'}],145)
}
