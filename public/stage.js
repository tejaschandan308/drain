// Only the strip between the pistons repaints during play. The distant landscape
// is drawn once per viewport size, so typing doesn't invalidate the scenery.
const tau = 2 * Math.PI
function surface(canvas) {
  const c = canvas.getContext('2d')
  const w = canvas.clientWidth, h = canvas.clientHeight
  const scale = Math.min(devicePixelRatio || 1, 2)
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  c.scale(scale, scale)
  return {c, w, h}
}

function glow(c, x, y, radius, color) {
  const g = c.createRadialGradient(x,y,0,x,y,radius)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0,7) + '00')
  c.fillStyle = g
  c.fillRect(x-radius, y-radius, 2*radius, 2*radius)
}

function star(c,x,y,r) {
  c.beginPath()
  for (let i=0; i<8; i++) {
    const a = tau*i/8, d = i%2 ? r*.23 : r
    c.lineTo(x + Math.cos(a)*d*.76, y + Math.sin(a)*d)
  }
  c.closePath()
  c.fill()
}

function landscape(canvas) {
  const {c,w,h} = surface(canvas)
  if (!w || !h) return
  let seed = 179
  const random = () => (seed = seed*16807 % 2147483647) / 2147483647
  const horizon = h*.68
  const sky = c.createLinearGradient(0,0,0,h)
  for (const [offset,color] of [[0,'#0e0a26'],[.23,'#19103e'],[.46,'#362174'],[.6,'#763abc'],[.68,'#e969bc'],[.69,'#40257c'],[.82,'#1c1047'],[1,'#0b0920']]) {
    sky.addColorStop(offset,color)
  }
  c.fillStyle = sky
  c.fillRect(0,0,w,h)
  const dim = Math.min(w,h)
  glow(c,w*.22,h*.44,dim*.5,'#3631dc75')
  glow(c,w*.75,h*.55,dim*.46,'#c331ef48')
  glow(c,w*.5,h*.69,dim*.42,'#ff877d80')
  for (let i=0; i<w*h/1550; i++) {
    const x=random()*w, y=random()*h*.65, size=random()**3
    c.fillStyle = ['#faf5ff','#b5adff','#71e6ff'][i%3]
    c.globalAlpha = .18+random()*.73
    if (i%18===0) star(c,x,y,2+size*4)
    else c.fillRect(x,y,.55+size,.55+size)
  }
  c.globalAlpha = 1
  // Low-poly mountain ridges, with the lit faces pointing into the valley.
  for (let layer=0; layer<3; layer++) {
    for (const dir of [-1,1]) {
      const width = w*.5, step = Math.min(90,dim/9)
      let x=0, y=horizon
      while (x<width+step) {
        const u=x+step*(.22+random()), v=horizon-(.11+.22*random()) * dim * (u/width)**1.55 * (1-layer*.2)
        const a=width+dir*x, b=width+dir*u
        const base=horizon + layer*2
        c.fillStyle = ['#6236a8','#382075','#1a134a'][layer]
        c.beginPath()
        c.moveTo(a,base)
        c.lineTo(a,y)
        c.lineTo(b,v)
        c.lineTo(b,base)
        c.fill()
        c.fillStyle = ['#ae56cd','#733bb6','#43258b'][layer]
        c.beginPath()
        c.moveTo(a,y)
        c.lineTo(b,v)
        c.lineTo((v<y ? b : a)-dir*random()*step*.7,base)
        c.fill()
        x=u
        y=v
      }
    }
  }
  const shade=c.createLinearGradient(0,h*.48,0,h*.87)
  shade.addColorStop(0,'#12093400')
  shade.addColorStop(.55,'#14093799')
  shade.addColorStop(1,'#10082d00')
  c.fillStyle=shade
  c.fillRect(0,0,w,h)
  const floor=c.createLinearGradient(0,horizon,0,h)
  floor.addColorStop(0,'#d294ff66')
  floor.addColorStop(.35,'#986aff5c')
  floor.addColorStop(1,'#826bff16')
  c.strokeStyle=floor
  c.lineWidth=1
  c.beginPath()
  const spacing=Math.max(64,w/14)
  for (let i=-34;i<=34;i++) {
    c.moveTo(w/2+spacing*i*.18,horizon)
    c.lineTo(w/2+spacing*i,h)
  }
  for (let i=0;i<=10;i++) {
    const y=horizon+(h-horizon)*(i/10)**2
    c.moveTo(0,y)
    c.lineTo(w,y)
  }
  c.stroke()
}

export function createStage(sky, field, reduced) {
  const chamber = field.parentElement
  const jaw = chamber.querySelector('.jaw-left')
  let round=0, frame=0, previous=0, pulseAt=-2000, effect='', gap=0
  let view = surface(field)
  let keyAt = -1000
  const paint = now => {
    frame=0
    const {c,w,h}=view
    if (!w || !h || document.hidden) return
    if (!reduced.matches) {
      frame=requestAnimationFrame(paint)
      if (now-previous < 1000/40 && now-pulseAt>600) return
    }
    previous=now
    const t=reduced.matches ? 0 : now*.001
    const elapsed = reduced.matches ? 1 : Math.min(1, Math.max(0,(now-pulseAt)/650))
    const shock = (1-elapsed)**2
    const cyan = '#49f6ff'
    const tint = elapsed>=1 ? cyan : {bad:'#ff427a',ok:'#66ffb2',warn:'#ffcb3d',clamp:'#c093ff'}[effect]
    const r = Math.min(h*.385,w*.188)
    const charge = reduced.matches ? 1 : Math.max(0,Math.min(1,(now-keyAt)/320))
    const spin = t*(1+round*.16)
    const slim = h<144
    const rx = slim ? Math.min(75,w*.21) : r
    c.clearRect(0,0,w,h)
    c.save()
    c.translate(w/2,h/2)
    glow(c,0,0,r*1.29,tint+'88')
    // Two separate arcs connect the moving electrodes to the field.
    for (const sign of [-1,1]) {
      const end = Math.min(w/2,Math.max(rx+1,gap))
      glow(c,sign*end,0,Math.min(r*.92,end),tint+'80')
      if (charge < 1) {
        const x = sign * (end + (rx-end)*charge)
        glow(c,x,0,14,'#fff3aece')
        c.fillStyle='#fff9c9'
        star(c,x,0,6)
      }
      for (let k=0;k<2;k++) {
        c.beginPath()
        const n=Math.max(8,Math.round((end-rx)/4))
        for (let j=0;j<=n;j++) {
          const p=j/n, a=spin*4+sign+k*5
          const y = Math.sin(a+p*3)*.28 + Math.sin(Math.PI*p)*(.13*Math.sin(31*p+a*2)+.08*Math.sin(91*p+a*4))
          c.lineTo(sign*(rx*.95+(end-rx*.95)*p),r*y)
        }
        c.strokeStyle=tint+'45'
        c.lineWidth=5
        c.stroke()
        c.strokeStyle=k ? tint+'98' : '#edffff'
        c.lineWidth=k ? .9 : 1.35
        c.stroke()
      }
    }
    c.scale(1+.015*Math.sin(t*2.5)+.08*shock,1+.018*Math.sin(t*2.5)+.08*shock)
    const ring=(size,start,len,color,width) => {
      c.beginPath()
      c.ellipse(0,0,rx*size,r*size,0,start,start+len)
      c.lineWidth=width
      c.strokeStyle=color
      c.stroke()
    }
    if (!slim) {
      const plasma=c.createRadialGradient(0,-r*.1,0,0,0,r)
      plasma.addColorStop(0,'#241664')
      plasma.addColorStop(.61,'#252071')
      plasma.addColorStop(.86,'#3049b9')
      plasma.addColorStop(1,tint)
      c.fillStyle=plasma
      c.beginPath()
      c.arc(0,0,r,0,tau)
      c.fill()
      ring(1,0,tau,tint+'44',12)
      ring(1,0,tau,'#efffff',2.5)
      ring(.89,0,tau,'#78ecff99',1)
      ring(1.14,0,tau,tint+'65',1)
      for (let i=0;i<3;i++) {
        const angle=tau*i/3+spin*.45
        ring(1.08,angle,1.14,tint,2)
        ring(1.17,-angle,.48,'#d8faff',1.4)
        c.fillStyle='#fff'
        star(c,r*1.14*Math.cos(angle),r*1.14*Math.sin(angle),5)
      }
    } else {
      glow(c,0,0,h*.5,'#39196df0')
    }
    for(let i=0;i<36;i++) {
      const a=i*2.4 + spin*.27
      const p=(t*.36+i*.13)%1
      const dist=1.1+1.1*p
      c.globalAlpha=Math.sin(p*Math.PI)
      c.fillStyle=i%3===0 ? '#ffdf8b' : tint
      star(c,Math.cos(a)*rx*dist,Math.sin(a)*r*dist,1.3+(i%5))
    }
    c.globalAlpha=1
    if (shock>0) {
      c.globalAlpha=1-elapsed
      ring(1+elapsed*.8,0,tau,tint,3)
      for(let i=0;i<44;i++) {
        const a=i*2.4
        const d=1+(1-shock)*(.4+i%8*.22)
        const x=Math.cos(a)*rx,y=Math.sin(a)*r
        c.strokeStyle=i%2===0 ? tint : '#fff'
        c.beginPath()
        c.moveTo(x*d,y*d)
        c.lineTo(x*(d+.13),y*(d+.13))
        c.lineWidth=2
        c.stroke()
      }
    }
    c.restore()
  }
  function refresh() {
    cancelAnimationFrame(frame)
    paint(performance.now())
  }
  const observer=new ResizeObserver(entries=>{
    for (const {target,contentRect} of entries) {
      if(target===sky) landscape(sky)
      if(target===field) view=surface(field)
      if(target===jaw) gap=chamber.clientWidth/2-contentRect.width
    }
    refresh()
  })
  for (const el of [sky,field,jaw]) observer.observe(el)
  reduced.addEventListener('change', refresh)
  document.addEventListener('visibilitychange',refresh)
  function pulse(kind) {
    effect=kind
    pulseAt = reduced.matches ? -2000 : performance.now()
    refresh()
  }
  return {
    pulse,
    type() { keyAt = performance.now() },
    setRound(index) {
      round=index
      if (index) pulse('clamp')
      else pulseAt=-2000
    },
  }
}
