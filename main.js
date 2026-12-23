const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const smallScreen = matchMedia('(max-width: 760px)')
const header = $('#header')
const menu = $('.menu')
const intro = $('.intro')
const lens = $('.lens')
const photo = $('.photo')
const duet=$('.duet'), evening=$('#evening')
const scenes=$$('.shot')
const navigation = $$('#navigation a')
const anchors = navigation.map(a => $(a.hash))
const clampTo = (x,min,max) => Math.min(max,Math.max(min,x))
let camera, pending = false
let cameraScroll, lastFrame = 0

function toggleMenu(show) {
  header.classList.toggle('expanded',show)
  menu.setAttribute('aria-expanded',String(show))
  menu.setAttribute('aria-label',show ? 'Закрыть меню' : 'Открыть меню')
}
menu.addEventListener('click', () => toggleMenu(!header.classList.contains('expanded')))
document.addEventListener('click',e => {
  if (!menu.contains(e.target)) toggleMenu(false)
})
document.addEventListener('focusin',e => {
  if (!header.contains(e.target)) toggleMenu(false)
})
document.addEventListener('keydown',e => {
  if (e.key==='Escape' && header.classList.contains('expanded')) {
    toggleMenu(false)
    menu.focus()
  }
})

// Геометрия застёжки измерена на исходнике 1672 × 941.
// На этапе смены носителя фотография и модель используют общую точку и масштаб.
const dock=$('.dock'), study=$('.study'), livePin=$('.model'), objectCut=$('.macro')
const ramp=t=>{t=clampTo(t,0,1);return t*t*(3-2*t)}
const mixPosition=(from,to,n)=>from+(to-from)*n
function measure() {
  const W=lens.clientWidth,H=lens.clientHeight,phone=smallScreen.matches
  const w=Math.max(W,(phone?.62:1)*H*1672/941)
  const h=w*941/1672
  const x=clampTo(W*(phone?.63:.75)-.736*w,W-w,0)+.736*w
  const y=phone?H*.35:clampTo(H*.72-.743*h,H-h,0)+.743*h
  const d=dock.getBoundingClientRect(),m=objectCut.getBoundingClientRect()
  const b=study.getBoundingClientRect(),c=$('#action').getBoundingClientRect()
  photo.style.width=w+'px'
  photo.style.height=h+'px'
  camera={W,H,w,h,x,y,hero:b.top+scrollY,span:b.height,
    dw:d.width,dx:d.left+d.width*.5,dy:d.top+d.height*.5-b.top,
    mx:m.left+.65*m.width,my:m.top+.49*m.height-c.top,mw:m.width}
  if(!phone)toggleMenu(false)
  cameraScroll=scrollY
  lastFrame=performance.now()
  render(lastFrame)
}
function render(now=performance.now()) {
  pending=false
  const y=scrollY,middle=innerHeight*.54
  const a=camera, still=reducedMotion.matches
  // Dampen wheel/trackpad steps only inside the camera sequence; actual page
  // scroll and navigation stay native. Stop the loop as soon as it settles.
  const endCamera=a.hero+a.span
  const goal=Math.min(y,endCamera)
  const dt=clampTo(now-lastFrame,1,50)
  lastFrame=now
  if(still || cameraScroll==null || Math.abs(goal-cameraScroll)>innerHeight*1.6 || y>endCamera+innerHeight*.6) cameraScroll=goal
  else cameraScroll+=(goal-cameraScroll)*(1-Math.exp(-dt/90))
  if(Math.abs(goal-cameraScroll)<.45)cameraScroll=goal
  else queueRender()
  const p=clampTo(cameraScroll/a.hero,0,1),q=clampTo((cameraScroll-a.hero)/a.span,0,1)
  const t=ramp((p-.015)/.985), swap=still?Number(p>.5):ramp((p-.4)/.50)
  // Hold the product at inspection scale before the second close-up.
  const u=ramp((q-.27)/.73), detail=still?Number(q>.52):ramp((q-.56)/.44)
  const w=mixPosition(a.w,a.dw*4.86,t)
  // Opacity and transform are composited; no changing full-screen blur.
  $('.hero-copy').style.opacity=still?'1':String(1-ramp((p-.18)/.40))
  const px=mixPosition(a.x,a.dx,t),py=mixPosition(a.y,a.dy,t)
  photo.style.transform=still?'none':'translate3d('+(px-.736*w)+'px,'+(py-.743*w*941/1672)+'px,0) scale('+w/a.w+')'
  if(still) photo.style.transform='translate3d('+(a.x-.736*a.w)+'px,'+(a.y-.743*a.h)+'px,0)'
  lens.style.setProperty('--shade',.48*t)
  // Local reflection follows exactly the same clasp position as the camera.
  lens.style.setProperty('--cut-x',px+'px')
  lens.style.setProperty('--cut-y',py+'px')
  lens.style.setProperty('--cut-light',still?0:Math.pow(Math.sin(Math.PI*ramp((p-.27)/.64)),2))
  lens.style.opacity=still?1:1-swap
  const closed=!livePin.classList.contains('open')
  const scale=mixPosition(w/(4.86*a.dw),a.mw*1.65/a.dw,u)
  const fx=mixPosition(px,a.mx-a.dw*scale*.267,u)
  const fy=mixPosition(py,a.my+a.dw*scale*(closed?.09:.059),u)
  const deltaY=a.hero-y+a.dy
  const orbit=ramp((p-.66)/.34)
  // The hand-off is a fixed view; rotation belongs to deliberate inspection.
  document.dispatchEvent(new CustomEvent('orbit',{detail:{pitch:0,amount:0,manualWeight:still?1:ramp((p-.80)/.20)*(1-ramp((q-.27)/.43))}}))
  const live=still||p>.92 && q<.43
  livePin.style.pointerEvents=live?'auto':'none'
  livePin.style.opacity=still?'1':String(swap*(1-detail))
  livePin.style.transform=still?'none':'translate3d('+(fx-a.dx)+'px,'+(fy-deltaY)+'px,0) rotate('+(-6*(1-orbit))+'deg) scale('+scale+')'
  intro.style.setProperty('--study-alpha',still?1:ramp((p-.62)/.38)*(1-ramp((q-.25)/.35)))
  intro.style.setProperty('--study-bg',still?1:ramp((p-.38)/.52)*(1-ramp((q-.53)/.47)))
  intro.style.setProperty('--reveal',still?1:detail)
  header.classList.toggle('compact', y>35)
  if(!duet)return

  let activeSection = -1
  anchors.forEach((el,i)=>{ if(el.getBoundingClientRect().top<=middle) activeSection=i })
  const end = $('#order').getBoundingClientRect().top<=middle
  navigation.forEach((a,i)=>{
    if (i===activeSection && !end) a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  })
  // Совпадающие лица в двух комнатах. Склейку можно прокрутить в обе стороны
  if(!smallScreen.matches && !reducedMotion.matches) {
    const mix=clampTo((innerHeight*.72-evening.getBoundingClientRect().top)/(.44*innerHeight),0,1)
    duet.style.setProperty('--evening',mix*mix*(3-2*mix))
    duet.style.setProperty('--dusk',Math.sin(Math.PI*mix))
  }
}
function queueRender() {
  if (!pending) {pending=true;requestAnimationFrame(render)}
}
measure()
window.addEventListener('scroll',queueRender,{passive:true})
window.addEventListener('resize',measure)
window.addEventListener('pageshow',measure)
document.fonts.ready.then(measure)
reducedMotion.addEventListener('change',measure)
if ('ResizeObserver' in window) new ResizeObserver(measure).observe(intro)

// Чтение документа и сведения о проекте
const reader = $('#reader')
function paperPage(n) {
  $$('.preview > img').forEach((img,i)=>img.hidden=i!==n-1)
  $$('.page-copy').forEach((copy,i)=>copy.hidden=i!==n-1)
  $('.preview').scrollTop=0
  $$('.pages button').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.page)===n)))
}
$$('[data-modal]').forEach(trigger => {
  trigger.addEventListener('click',()=>{
    const modal = document.getElementById(trigger.dataset.modal)
    if(modal===reader) paperPage(1)
    modal.showModal()
  })
})
$$('.dismiss').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()))
$$('dialog').forEach(dialog=>dialog.addEventListener('click',e=>{
  if(e.target===dialog) dialog.close()
}))
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>paperPage(Number(b.dataset.page))))
reader.addEventListener('keydown',e=>{
  if (e.key==='ArrowRight') paperPage(2)
  if (e.key==='ArrowLeft') paperPage(1)
})

// Слова произносит один и тот же установленный на устройстве русский голос
// Появляется только при наличии локального голоса, без сетевого синтеза
function spokenLines() {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return
  const speech = window.speechSynthesis
  let voice, active
  function stop() {
    if (active) {
      active.setAttribute('aria-pressed','false')
      active.querySelector('span').textContent=active.dataset.label
      active=null
      speech.cancel()
    }
  }
  function loadVoice() {
    voice = speech.getVoices().find(v=>v.localService && /^ru([-_]|$)/i.test(v.lang))
    if (!voice || $('.listen:not([hidden])')) return
    const lines={
      meeting:'Вы совершенно бездарны!',
      evening:'Я так по тебе скучал'
    }
    scenes.forEach(scene=>{
      if (!lines[scene.id]) return
      const button=scene.querySelector('.listen')
      button.hidden=false
      button.dataset.label='Послушать'
      button.setAttribute('aria-pressed','false')
      button.addEventListener('click',()=>{
        const same = active===button
        stop()
        if (same || !voice) return
        const msg = new SpeechSynthesisUtterance(lines[scene.id])
        msg.voice=voice
        msg.lang=voice.lang
        msg.volume=1
        msg.rate=.98
        active=button
        button.setAttribute('aria-pressed','true')
        button.querySelector('span').textContent='Остановить'
        msg.onend=()=>{if (active===button) stop()}
        msg.onerror=()=>{if (active===button) stop()}
        speech.speak(msg)
      })
    })
  }
  loadVoice()
  speech.addEventListener('voiceschanged',loadVoice)
  window.addEventListener('pagehide',stop)
}
spokenLines()
