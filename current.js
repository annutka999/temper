// Свет в глубине кадра взят из оптической сцены MUTE. На переднем
// плане тонкие нити сходятся у замка и пружины именно этой булавки
;(()=>{
  const fields=$$('.light')
  const texture=new Image()
  texture.src='assets/flow.jpg'
  const {min,max,sin,cos,abs,exp,PI}=Math
  const tau=PI*2
  const fade=x=>min(1,max(0,x))
  const lerp=(a,b,t)=>a+(b-a)*t
  let seed=32
  const noise=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const colors=['#08111d','#142a43','#c9dce1','#f0eee3','#627e96','#b5a29b','#27364c']
  const lights=Array.from({length:64},(_,i)=>({x:noise(),y:noise(),z:noise(),k:noise(),s:noise(),col:colors[i%colors.length]}))

  function field(canvas){
    const type=canvas.dataset.field
    const latch=type==='latch', trial=type==='trial', final=type==='last', footer=type==='footer'
    const panel=canvas.closest('section') || canvas.parentElement
    const surface=latch?$('.how'):panel
    const target=latch?$('.macro'):trial?$('.thread-pin'):footer?$('.footer-brand'):$('.arrangement')
    const g=canvas.getContext('2d',{alpha:true})
    if(!g||!target)return
    const z=document.createElement('canvas'),fog=z.getContext('2d')
    const pinGlow=trial?target.querySelector('.spark'):null
    let visible=false,width=0,height=0,px=0,py=0,bx=0,by=0,depth=.5,tilt=0
    let tx=.74,ty=.55,mx=tx,my=ty,hover=0,strength=0,omega=0
    let goal=trial?.64:(final||footer)?.68:.17,amplitude=goal,warm=0,warmTarget=0,beat=0
    let focus=[.40852,.40485]
    let raf=0,last=0,moved=0,clock=0

    function layout(){
      const b=canvas.getBoundingClientRect(),a=target.getBoundingClientRect()
      if(!b.width||!b.height)return
      const d=min(1.5,devicePixelRatio||1,1750/b.width)
      width=Math.round(b.width*d);height=Math.round(b.height*d)
      if(canvas.width!==width||canvas.height!==height){
        canvas.width=width;canvas.height=height
        z.width=Math.round(width*.21);z.height=Math.round(height*.21)
      }
      px=(a.left-b.left)/b.width;py=(a.top-b.top)/b.height;bx=a.width/b.width;by=a.height/b.height
      measureDepth()
      start()
    }
    function measureDepth(){
      const b=canvas.getBoundingClientRect()
      if(b.bottom<0 || b.top>innerHeight)return
      depth=(innerHeight-b.top)/(innerHeight+b.height)
    }
    const schedule=()=>{if(!raf)raf=requestAnimationFrame(draw)}
    function start(){if(visible && !document.hidden)schedule()}
    function handle(e){
      if(reducedMotion.matches || !visible)return
      const b=canvas.getBoundingClientRect()
      tx=fade((e.clientX-b.left)/b.width);ty=fade((e.clientY-b.top)/b.height)
      moved=performance.now()
      hover=1
      start()
    }
    surface.addEventListener('pointermove',handle,{passive:true})
    surface.addEventListener('pointerdown',handle,{passive:true})
    surface.addEventListener('pointerleave',()=>{hover=0},{passive:true})
    if(latch)document.addEventListener('latch-focus',e=>{focus=e.detail;start()})
    if(latch) document.addEventListener('pin-state',e=>{
      goal=e.detail?.17:1
      beat=1;start()
    })
    if(trial) document.addEventListener('cue',e=>{
      goal=e.detail.turn?(e.detail.closed?.12:1):.64
      warmTarget=e.detail.turn===2?1:0
      beat=1;start()
    })

    // Проекция мягких бликов движется по глубине и отзывается на прокрутку
    function atmosphere(t,amp){
      const w=z.width,h=z.height
      const cx=w*(.5+.11*sin(t*.74)+.045*sin(t*1.6)+.19*(mx-.5)*strength)
      const cy=h*(.5+.10*sin(t*.92+.7)+.09*(my-.5)*strength)
      fog.fillStyle='#192c43'
      fog.fillRect(0,0,w,h)
      if(texture.naturalWidth){
        const scale=1.28+.18*sin(t*.9)+.12*sin(t*.43)
        fog.globalAlpha=.6
        fog.drawImage(texture,(w-w*scale)/2+(cx-w/2)*.55,(h-h*scale)/2+(cy-h/2)*.55,w*scale,h*scale)
        fog.globalAlpha=1
      }
      const projected=lights.map(a=>[a,1-(a.z+t*(.15+a.k*.12))%1]).sort((a,b)=>b[1]-a[1])
      for(const [a,d] of projected){
        const dep=.18+d*1.8
        const angle=a.x*tau+.23*sin(t*.68+a.k*7)
        const dx=cos(angle)*(.22+a.y*.8),dy=sin(angle)*(.20+a.y*.7)
        const x=cx+dx*w*.48/dep+sin(t*.85+a.k*5)*w*.09
        const y=cy+dy*h*.55/dep+sin(t*1.1+a.x*5)*h*.07
        const r=h*(.035+a.s*.17)/Math.sqrt(dep)
        const alpha=fade(d/.13)*fade((1-d)/.15)
        fog.save()
        fog.translate(x,y)
        fog.rotate(Math.atan2(dy*h,dx*w)*.65+.38*sin(t*.9+a.x*9))
        fog.scale(1.8+a.k*1.65,.65+a.s*.55)
        const c=fog.createRadialGradient(0,0,0,0,0,r)
        c.addColorStop(0,a.col);c.addColorStop(.15,a.col+'ae');c.addColorStop(.55,a.col+'38');c.addColorStop(1,a.col+'00')
        fog.globalAlpha=alpha*(.23+a.k*.52)*(.5+amp*.5)
        fog.fillStyle=c;fog.fillRect(-r,-r,r*2,r*2);fog.restore()
      }
      g.save()
      g.globalAlpha=(trial?.58:final?.46:footer?.36:.38)+amp*.16
      g.filter='blur('+Math.round(min(32,height*.03))+'px)'
      g.drawImage(z,-width*.04,-height*.06,width*1.08,height*1.12)
      g.restore()
      const v=g.createRadialGradient(width*.51,height*.54,0,width*.5,height*.5,Math.hypot(width,height)*.53)
      v.addColorStop(0,'rgba(6,14,30,.4)')
      v.addColorStop(.58,'rgba(8,19,33,.2)')
      v.addColorStop(1,'#080f1b')
      g.fillStyle=v;g.fillRect(0,0,width,height)
    }
    function aura(x,y,r,col,a){
      g.save();g.translate(x*width,y*height);g.scale(width*r,height*r)
      const s=g.createRadialGradient(0,0,0,0,0,1)
      s.addColorStop(0,'rgba('+col+','+a+')')
      s.addColorStop(.44,'rgba('+col+','+(a*.26)+')')
      s.addColorStop(1,'rgba('+col+',0)')
      g.fillStyle=s;g.fillRect(-1,-1,2,2);g.restore()
    }
    // Освещение меняется только вокруг металла и при выборе состояния.
    // Никаких линий, волн и расходящихся колец.
    function contact(ax,ay,amp,t) {
      if(latch||trial) {
        const closed=1-amp
        aura(ax,ay,.22,'120,183,235',.13+closed*.11+beat*.18)
        aura(ax,ay,.075,'190,225,255',closed*.23+beat*.22)
      }
      // Contact flash: two small, opposing reflections meet at the physical clasp.
      // No detached wave or particle effect. The light falls away once the lock settles.
      if((latch||trial)&&beat>.015&&!reducedMotion.matches){
        aura(ax-.018,ay+.006,.032,'175,223,255',beat*.58)
        aura(ax+.018,ay-.006,.032,'175,223,255',beat*.58)
        aura(ax,ay,.014,'235,249,255',beat*.64)
      }
      if(footer||final) {
        aura(mx,my,.47,'145,184,228',strength*.18)
      }
    }
    function draw(now){
      raf=0
      if(!visible||document.hidden||!width||!height)return
      const still=reducedMotion.matches
      if(!still&&now-last<30){schedule();return}
      const dt=min(.055,max(.001,(now-last)*.001));last=now
      if(now-moved>1750)hover=0
      if(!still)clock+=dt
      const delta=still?1:1-exp(-dt*5.7)
      const previousX=mx
      mx=lerp(mx,tx,delta);my=lerp(my,ty,delta)
      strength=lerp(strength,still?0:hover,delta)
      beat=still?0:beat*Math.exp(-dt*2.35)
      amplitude=lerp(amplitude,goal,delta*.9)
      warm=lerp(warm,warmTarget,delta*.7)
      const amp=still?goal:amplitude
      if(!still)omega+=dt*(.19+amp*.21+beat*.55)+abs(mx-previousX)*.12
      const t=still?2.4:omega+depth*4.1
      g.clearRect(0,0,width,height)
      atmosphere(t,amp)
      const ax=max(.02,min(.98,px+bx*(trial?.83:latch?focus[0]:.7)))
      const ay=fade(py+by*(trial?.30:latch?(.5+(focus[1]-.5)*(smallScreen.matches?1.165:1)):.45))
      contact(ax,ay,amp,t)
      if(footer){
        const emblem=target.querySelector('.footer-emblem')
        if(emblem){
          const ex=fade((mx-px)/max(.001,bx)),ey=fade((my-py)/max(.001,by))
          emblem.style.setProperty('--emblem-x',(ex*100)+'%')
          emblem.style.setProperty('--emblem-y',(ey*100)+'%')
          emblem.style.setProperty('--emblem-light',String(.12+strength*.8))
        }
      }
      if(final){
        target.style.transform='perspective(1100px) rotateY('+((mx-.54)*strength*9)+'deg) rotateX('+((.53-my)*strength*7)+'deg)'
      }
      if(!still)schedule()
    }
    if('IntersectionObserver' in window) {
      const io=new IntersectionObserver(entries=>{
        visible=entries[0].isIntersecting
        if(visible)layout()
      })
      io.observe(canvas)
    }else{visible=true;layout()}
    if('ResizeObserver' in window) {
      const ro=new ResizeObserver(layout)
      ro.observe(target);ro.observe(surface)
    }
    addEventListener('resize',layout)
    addEventListener('scroll',measureDepth,{passive:true})
    document.addEventListener('visibilitychange',start)
    reducedMotion.addEventListener('change',layout)
    texture.addEventListener('load',start)
    document.fonts.ready.then(layout)
  }
  fields.forEach(field)
})()

