// Застёжка одна для крупного плана, двух разговоров и 3D-просмотра
let fastened=true
const macro=$('.macro'), macroSound=$('.operate'), lockButtons=$$('[data-lock]')
const statusLine=$('.law'), initialLaw=statusLine.innerHTML
const compareButtons=$$('[data-comparison]')
const initialScenes=scenes.map(panel=>panel.querySelector('.reaction').innerHTML)
const openScenes=[
  '<p>Начальник кричит уже полчаса. Руки так дрожат, что пришлось поставить чашку на&nbsp;стол</p><blockquote>Хочу попросить его остановиться. Боюсь, что расплачусь на&nbsp;первом слове</blockquote>',
  '<p>«Скажи ещё раз»,&nbsp;— прошу я. Он повторяет те&nbsp;же слова, и&nbsp;теперь я&nbsp;улыбаюсь. Хочется его обнять</p><blockquote>Когда замок открыт, следующая фраза трогает меня как обычно</blockquote>'
]
function ease(t) { return t*t*(3-2*t) }
function nextTo(el,setup,offset='720px') {
  if(!('IntersectionObserver' in window)) return setup()
  const io=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)) {
      io.disconnect()
      setup()
    }
  },{rootMargin:offset})
  io.observe(el)
}
function sprite(url) {
  const img=new Image()
  img.src=url
  return img
}
function appear(el) {
  if(reducedMotion.matches || !el.animate) return
  el.animate([{opacity:.46,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'})
}
function catchLight(el) {
  if (!el || reducedMotion.matches || !el.animate) return
  el.animate([{opacity:.2},{opacity:1,filter:'brightness(3)'},{opacity:.72,filter:'none'}],{duration:780})
}

// Шесть листов из 36 кадров Blender. Координаты блика взяты из камеры
const lensFrames=['assets/latch-0.webp','assets/latch-1.webp','assets/latch-2.webp',
  'assets/latch-3.webp','assets/latch-4.webp','assets/latch-5.webp']
const iris=$('.plates'), cover=$('.macro-still'), reflection=$('.macro .spark')
const irisCtx=iris.getContext('2d')
const focusPoints=[[0.40852, 0.40485], [0.40888, 0.40516], [0.40993, 0.40607], [0.41161, 0.40755], [0.41387, 0.40957], [0.41664, 0.4121], [0.41985, 0.41511], [0.42343, 0.41859], [0.42733, 0.42249], [0.43146, 0.42679], [0.43576, 0.43146], [0.44017, 0.43645], [0.44462, 0.44174], [0.44906, 0.44728], [0.45344, 0.45303], [0.45772, 0.45894], [0.46184, 0.46498], [0.46578, 0.47109], [0.46952, 0.47723], [0.47302, 0.48335], [0.47627, 0.48941], [0.47926, 0.49535], [0.48198, 0.50115], [0.48444, 0.50674], [0.48664, 0.5121], [0.48858, 0.51718], [0.49028, 0.52194], [0.49174, 0.52634], [0.49299, 0.53035], [0.49404, 0.53394], [0.49489, 0.53707], [0.49557, 0.5397], [0.49609, 0.54181], [0.49646, 0.54336], [0.49668, 0.54431], [0.49675, 0.54464]]
const plates=[]
let motionId=0,phase=0,painted=-1,platesReady=false
nextTo(macro,()=>{
  if (!reducedMotion.matches) {
    const loads=lensFrames.map(name=>{const im=new Image();plates.push(im);return decode(im,name)})
    Promise.all(loads).then(()=>{platesReady=true},()=>{})
  }
  const still=new Image();decode(still,'assets/needle.webp').catch(()=>{})
})
function aim(p) {
  phase=p
  const i=Math.round(p*35)
  if(i===painted) return
  painted=i
  const film=plates[Math.floor(i/6)]
  if(!platesReady || !film?.naturalWidth || !irisCtx || p===0 || p===1) {
    cover.src=p>.5?'assets/needle.webp':'assets/latch.webp'
    cover.hidden=false
    iris.hidden=true
  }else{
    const w=iris.width,h=iris.height
    irisCtx.clearRect(0,0,w,h)
    irisCtx.drawImage(film,i%3*w,Math.floor(i%6/3)*h,w,h,0,0,w,h)
    cover.hidden=true
    iris.hidden=false
  }
  document.dispatchEvent(new CustomEvent('latch-focus',{detail:focusPoints[i]}))
  reflection.style.left=focusPoints[i][0]*100+'%'
  reflection.style.top=(.5+(focusPoints[i][1]-.5)*(smallScreen.matches?1.165:1))*100+'%'
  reflection.style.opacity=String(Math.max(0,.82-p*2.7))
}
function runMacro(to) {
  cancelAnimationFrame(motionId)
  const start=performance.now(),from=phase
  const bounds=macro.getBoundingClientRect()
  const animate=platesReady&&!reducedMotion.matches && bounds.bottom>0 && bounds.top<innerHeight
  const duration=animate ? Math.abs(to-from)*1240 : 0
  function move(now) {
    const t=duration?clampTo((now-start)/duration,0,1):1
    aim(from+(to-from)*(.43*t+.57*ease(t)))
    if(t<1) motionId=requestAnimationFrame(move)
    else if(!to && animate) catchLight(reflection)
  }
  move(start)
}
let chosenLock=false
function changeLock(closed,origin) {
  if(origin) chosenLock=true
  fastened=closed
  document.body.classList.toggle('fastened',closed)
  $('#emotion-state').textContent=closed?'Слабее':'Обычная'
  const label=closed?'Расстегнуть':'Застегнуть'
  for(const trigger of lockButtons) {
    trigger.setAttribute('aria-pressed',String(closed))
    if(trigger===macro) trigger.setAttribute('aria-label',label+' булавку')
    else trigger.lastElementChild.textContent=label+(trigger===macroSound?'':' булавку')
  }
  compareButtons.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.comparison==='closed')===closed)))
  if(origin?.closest('.shot') && !reducedMotion.matches){
    const frame=origin.closest('.shot')
    const curtain=$('.exposure .film-light')
    for(const light of [curtain,frame.querySelector('.film-light')]) {
      if(!light?.animate)continue
      light.getAnimations().forEach(a=>a.cancel())
      light.animate([
        {opacity:0,transform:'scale(.64)'},
        {opacity:closed?.46:.25,offset:.32},
        {opacity:0,transform:'scale(1.25)'}
      ],{duration:950,easing:'cubic-bezier(.2,.75,.25,1)'})
    }
  }
  macroSound.querySelector('use').setAttribute('href',closed?'#unlock':'#pin-logo')
  statusLine.innerHTML=closed?initialLaw:'Теперь замок открыт. Уже на&nbsp;следующую фразу вы отреагируете как обычно. Голос звучит так&nbsp;же громко'
  scenes.forEach((s,i)=>{
    const text=s.querySelector('.reaction')
    text.innerHTML=closed?initialScenes[i]:openScenes[i]
    if(origin?.closest('.shot')===s && !reducedMotion.matches && text.animate)text.animate([{transform:'translateY(5px)'},{transform:'none'}],{duration:440,easing:'ease-out'})
  })
  if(origin===macroSound || origin===macro) appear(statusLine)
  $('.how-copy em').textContent=closed?'закрыт':'открыт'
  $('.law + p').innerHTML=closed?'И&nbsp;упрёк, и&nbsp;признание в&nbsp;любви тронут вас меньше. Выбрать что-то одно нельзя':'Чтобы снова смягчить первую реакцию, застегните булавку до&nbsp;того, как собеседник продолжит'
  runMacro(closed?0:1)
  document.dispatchEvent(new CustomEvent('pin-state',{detail:closed}))
  document.dispatchEvent(new CustomEvent('temper-state',{detail:closed}))
}
document.addEventListener('pin-model',e=>{chosenLock=true;changeLock(e.detail,null)})
lockButtons.forEach(b=>b.addEventListener('click',()=>changeLock(!fastened,b)))
compareButtons.forEach(b=>b.addEventListener('click',()=>{const closed=b.dataset.comparison==='closed';chosenLock=true;if(closed!==fastened)changeLock(closed,b)}))

// Первое совещание начинается без артефакта, если посетитель не выбрал состояние сам
if('IntersectionObserver' in window){
  const firstMeeting=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return
    firstMeeting.disconnect()
    if(!chosenLock)changeLock(false,null)
  },{threshold:.25})
  firstMeeting.observe($('#meeting'))
}

// Перетащить или просто нажать. Вертикальная прокрутка на телефоне свободна
function dragSurface(el,read,preview,finish,sign,vertical=false) {
  let drag=null,ignore=false
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary) return
    ignore=false
    drag={x:e.clientX,y:e.clientY,start:read(),id:e.pointerId}
    el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId) return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    const dist=vertical && Math.abs(dy)>Math.abs(dx) && e.pointerType!=='touch'?-dy:dx*sign
    if(!drag.moved && Math.abs(dist)<6) return
    drag.moved=true
    drag.value=clampTo(drag.start+dist/(el.clientWidth*(vertical?.32:.72)),0,1)
    preview(drag.value)
  })
  el.addEventListener('pointerup',e=>{
    if(!drag || drag.id!==e.pointerId) return
    if(drag.moved) {
      ignore=true
      finish(Math.abs(drag.value-drag.start)>.14 ? drag.value>drag.start : drag.start>.5)
    }
    drag=null
  })
  el.addEventListener('lostpointercapture',()=>{
    if(drag?.moved) finish(drag.start>.5)
    drag=null
  })
  el.addEventListener('click',e=>{
    if(ignore && e.detail!==0){e.stopImmediatePropagation();e.preventDefault()}
    ignore=false
  },true)
  el.addEventListener('dragstart',e=>e.preventDefault())
}
dragSurface(macro,()=>phase,p=>{cancelAnimationFrame(motionId);aim(p)},open=>changeLock(!open,macro),-1,true)

// Один разговор: состояние замка фиксируется в момент реплики.
const lab=$('#moment'), trialPin=$('.thread-pin'), stamp=trialPin.querySelector('img')
const motion=trialPin.querySelector('canvas'), ctxTrial=motion.getContext('2d')
const trialLock=$('#trial-lock'), trialNext=$('#trial-next'), resetTrial=$('#replay'), finishTrial=$('#trial-finish'), skipTrial=$('#trial-skip')
const response=$('.experiment-copy'), remark=$('#decision'), photoFrames=$$('.reaction-shot')
const initialQuestion=response.innerHTML
let sequence,sequenceReady=false,turn=0,trialClosed=fastened,prior=false,heardWithPin=false,trialPhase=1,traceId
nextTo(lab,()=>{sequence=new Image();decode(sequence,'assets/sequence.webp').then(()=>{sequenceReady=true},()=>{})})
const remarks=[
  ['«Этот разворот <em>придётся переделать»</em>',
   'Замечание не обескуражило вас. Вы спокойно уточняете, что именно исправить',
   'Щёки горят. Хочется закрыть ноутбук, пока никто не заметил, как тяжело вам далось замечание'],
  ['«А обложку мы берём <em>на выставку»</em>',
   'Вы так мечтали об этом, но сейчас только киваете и говорите «спасибо»',
   'Вы не сдерживаете улыбку. Наконец хочется позвонить друзьям и рассказать хорошую новость']
]
function trialFrame(closed) {
  cancelAnimationFrame(traceId)
  const t0=performance.now(),from=trialPhase,to=closed?0:1
  const duration=reducedMotion.matches||!sequenceReady||!ctxTrial?0:Math.abs(to-from)*710
  trialPin.classList.toggle('open',!closed)
  function step(now) {
    const t=duration?clampTo((now-t0)/duration,0,1):1
    trialPhase=from+(to-from)*ease(t)
    const n=Math.round(trialPhase*24)
    if(t===1) {
      stamp.src=closed?'assets/closed.webp':'assets/open.webp'
      stamp.hidden=false;motion.hidden=true
      if(closed) catchLight(trialPin.querySelector('.spark'))
      return
    }
    motion.hidden=false;stamp.hidden=true
    const w=motion.width,h=motion.height
    ctxTrial.clearRect(0,0,w,h)
    ctxTrial.drawImage(sequence,n%5*w,Math.floor(n/5)*h,w,h,0,0,w,h)
    traceId=requestAnimationFrame(step)
  }
  step(t0)
}
// Optical comparison uses the same moment in the two possible states.
// It is inspection only: the actual choice and recorded history are never changed.
const optical=$('.optical-comparison'), opticalTools=$('.optical-tools')
const opticalToggle=$('#optical-toggle'), opticalRange=$('#optical-range')
const opticalHint=$('#optical-hint'), opticalCaption=$('#reaction-caption')
function setOptical(open){
  optical.hidden=!open
  opticalHint.hidden=!open
  opticalCaption.hidden=open
  opticalToggle.setAttribute('aria-pressed',String(open))
  opticalToggle.textContent=open?'Вернуться к своей реакции':'Сравнить эту реплику'
  if(open){
    optical.querySelector('.optical-full').src=photoFrames[turn===1?0:2].src
    optical.querySelector('.optical-soft').src=photoFrames[turn===1?1:3].src
    opticalRange.value=50
    moveOptical()
    const r=optical.getBoundingClientRect()
    if(r.top<90 || r.bottom>innerHeight)opticalTools.scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'})
  }
}
function moveOptical(){
  const v=Number(opticalRange.value)
  optical.style.setProperty('--split',v+'%')
  optical.dataset.edge=v===0?'open':v===100?'full':'middle'
  opticalRange.setAttribute('aria-valuetext',v===0?'Без булавки':v===100?'С булавкой':'Сравнение двух реакций')
}
opticalToggle.addEventListener('click',()=>setOptical(optical.hidden))
opticalRange.addEventListener('input',moveOptical)
const reactionHistory=$$('.reaction-progress li')
function recordReaction(index,frame){
  reactionHistory.forEach((item,i)=>item.classList.toggle('active',i===index))
  const thumb=reactionHistory[index].querySelector('img')
  thumb.src=photoFrames[frame].getAttribute('src');thumb.hidden=false
  reactionHistory[index].classList.add('recorded')
  const state=reactionHistory[index].querySelector('strong')
  if(state){state.textContent=trialClosed?'С булавкой':'Без булавки';state.hidden=false}
  if(!reducedMotion.matches)appear(reactionHistory[index])
}
function setTrialStage(f) {
  photoFrames.forEach((img,i)=>{img.classList.toggle('current',i===f);img.setAttribute('aria-hidden',String(i!==f))})
}
function updateTrialLock() {
  trialLock.setAttribute('aria-pressed',String(trialClosed))
  $('#trial-status').textContent=trialClosed?'Замок закрыт':'Замок открыт'
  $('#trial-action').textContent=trialClosed?'Расстегнуть':'Застегнуть'
  trialFrame(trialClosed)
  if(turn===0) remark.textContent=trialClosed?'Первая реакция на слова будет слабее':'Без булавки первая реакция будет обычной'
  else if(turn===1) remark.textContent=trialClosed!==heardWithPin?
    'Первая реакция уже произошла. Новое положение замка изменит только следующую реплику':
    (trialClosed?'Замечание смягчилось. Если не открыть замок, хорошая новость тоже тронет меньше':'Вы почувствовали замечание как обычно. Перед следующей репликой ещё можно застегнуть булавку')
  // После завершения сохраняем итог двух уже случившихся реакций.
}
trialLock.addEventListener('click',()=>changeLock(!fastened,trialLock))
dragSurface(trialLock,()=>trialPhase,p=>{
  cancelAnimationFrame(traceId);trialPhase=p
  if(!sequenceReady||!ctxTrial)return
  const n=Math.round(p*24),w=motion.width,h=motion.height
  motion.hidden=false;stamp.hidden=true
  ctxTrial.clearRect(0,0,w,h)
  ctxTrial.drawImage(sequence,n%5*w,Math.floor(n/5)*h,w,h,0,0,w,h)
},open=>{
  changeLock(!open,trialLock)
},-1,true)
trialNext.addEventListener('click',()=>{
  if(turn>=2)return
  heardWithPin=trialClosed
  if(turn===0)prior=trialClosed
  turn++
  setOptical(false);opticalTools.hidden=false
  const row=remarks[turn-1]
  response.innerHTML='<h3>'+row[0]+'</h3><p>'+row[trialClosed?1:2]+'</p>'
  const frame=turn===1?(trialClosed?1:0):(trialClosed?3:2)
  setTrialStage(frame)
  recordReaction(turn,frame)
  lab.dataset.reaction=trialClosed?'soft':'full'
  $('#reaction-caption').textContent=trialClosed?'Первая реакция слабее':'Обычная первая реакция'
  appear(response)
  if(matchMedia('(max-width:760px)').matches)lab.querySelector('.reaction-stage').scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'})
  if(turn===1){
    trialNext.textContent='Следующая реплика';skipTrial.textContent='Выйти из пробы'
    updateTrialLock()
  }else{
    trialNext.hidden=true;resetTrial.hidden=false;finishTrial.hidden=false;skipTrial.hidden=true
    remark.textContent=trialClosed?(prior?'Булавка смягчила и обиду, и радость':'Вы пережили замечание как обычно, а радость ослабила булавка'):(prior?'Вы открыли замок вовремя — радость вернулась со следующей репликой':'Обе реплики вы восприняли без ослабления первой реакции')
    resetTrial.focus({preventScroll:true})
  }
})
function clearTrial(focus=false){
  turn=0;trialClosed=fastened;prior=false;heardWithPin=false
  setOptical(false);opticalTools.hidden=true
  response.innerHTML=initialQuestion;setTrialStage(1)
  lab.dataset.reaction='waiting'
  $('#reaction-caption').textContent='До первой реплики'
  reactionHistory.slice(1).forEach(item=>{item.classList.remove('recorded','active');item.querySelector('img').hidden=true;item.querySelector('strong').hidden=true})
  recordReaction(0,1)
  trialNext.textContent='Начать разговор';trialNext.hidden=false;resetTrial.hidden=true;finishTrial.hidden=true;skipTrial.hidden=false;skipTrial.textContent='Пропустить пробу'
  updateTrialLock();if(focus)trialLock.focus({preventScroll:true})
}
resetTrial.addEventListener('click',()=>clearTrial(true))
skipTrial.addEventListener('click',()=>clearTrial())
document.addEventListener('temper-state',e=>{
  trialClosed=e.detail
  updateTrialLock()
})
updateTrialLock()

// Возвращаем управление замком в каждой сцене, не заставляя идти назад.
const claspDock=$('#clasp-dock')
function syncDock(){
  claspDock.setAttribute('aria-pressed',String(fastened))
  claspDock.querySelector('img').src=fastened?'assets/closed.webp':'assets/open.webp'
  claspDock.querySelector('strong').textContent=fastened?'Замок закрыт':'Замок открыт'
  claspDock.querySelector('small').textContent=fastened?'Расстегнуть':'Застегнуть'
}
claspDock.addEventListener('click',()=>changeLock(!fastened,claspDock))
document.addEventListener('temper-state',syncDock)
syncDock()
let dockPending=false
function placeDock(){
  if(dockPending)return
  dockPending=true
  requestAnimationFrame(()=>{
    dockPending=false
    const start=$('#meeting').getBoundingClientRect()
    const end=$('#wear').getBoundingClientRect()
    const trial=lab.getBoundingClientRect()
    const visible=start.top<innerHeight*.45 && end.top>innerHeight*.7
    // В интерактивной пробе уже есть собственная доступная кнопка.
    const inTrial=trial.top<innerHeight*.65 && trial.bottom>innerHeight*.45
    claspDock.hidden=!visible||inTrial
  })
}
addEventListener('scroll',placeDock,{passive:true})
addEventListener('resize',placeDock)
placeDock()

// A photograph of the garment is mapped onto a curved fabric surface.
// A separate lining remains fixed under the folded outer material.
const cloth=$('.cloth'), fold=$('#turn'), instruction=$('.dressing')
const outside=instruction.innerHTML
const fabricCanvas=$('.fabric-curl'), fabricCtx=fabricCanvas.getContext('2d')
const fabricPhoto=cloth.querySelector('.wool img')
let reversed=false,crease=0,foldId
function positionFold(value) {
  crease=value
  cloth.style.setProperty('--fold-x',(109-118*value)+'%')
  cloth.style.setProperty('--crease',String(value))
  drawFabric()
}
function drawFabric(){
  if(!fabricCtx||!fabricPhoto.complete||!fabricPhoto.naturalWidth)return
  const r=cloth.getBoundingClientRect()
  if(!r.width||!r.height)return
  const d=Math.min(devicePixelRatio||1,1.8),w=Math.round(r.width*d),h=Math.round(r.height*d)
  if(fabricCanvas.width!==w||fabricCanvas.height!==h){fabricCanvas.width=w;fabricCanvas.height=h}
  const ctx=fabricCtx,sw=fabricPhoto.naturalWidth/2,sh=fabricPhoto.naturalHeight
  const cropH=Math.min(sh,sw*h/w),cropW=Math.min(sw,sh*w/h)
  const sy=(sh-cropH)*.50,sx=(sw-cropW)*.5
  const p=crease
  ctx.clearRect(0,0,w,h)
  function material(inside){
    ctx.drawImage(fabricPhoto,(inside?0:sw)+sx,sy,cropW,cropH,0,0,w,h)
  }
  material(true)
  if(p<.002){material(false)}
  else if(p<.998){
    // Visible front is a flat surface that flows smoothly into an arc.
    // The rolling edge tapers at both endpoints; a convex highlight follows it.
    const curl=Math.min(w*.23,w*p*.92,w*(1-p)*.76)
    const flat=Math.max(0,w*(1-p)-curl*.32)
    const foldLength=Math.min(w-flat,curl*1.50)
    const radius=foldLength/Math.PI
    ctx.save()
    ctx.beginPath();ctx.rect(0,0,flat+.8,h);ctx.clip();material(false);ctx.restore()
    const shadow=ctx.createLinearGradient(flat,0,Math.min(w,flat+curl*1.9+1),0)
    shadow.addColorStop(0,'rgba(0,4,10,.64)');shadow.addColorStop(.28,'rgba(0,4,10,.35)');shadow.addColorStop(1,'rgba(0,4,10,0)')
    ctx.fillStyle=shadow;ctx.fillRect(flat,0,curl*1.9,h)
    const count=Math.max(14,Math.ceil(foldLength/3))
    // Each strip is mapped with its changing projected width and depth.
    for(let i=0;i<count;i++){
      const ta=Math.PI*i/count,tb=Math.PI*(i+1)/count,mid=(ta+tb)*.5
      const x0=flat+radius*Math.sin(ta),x1=flat+radius*Math.sin(tb)
      const u0=flat+foldLength*i/count,u1=flat+foldLength*(i+1)/count
      const width=Math.abs(x1-x0)+1.2
      const depth=radius*(1-Math.cos(mid)),inset=depth*.065
      const dx=Math.min(x0,x1)
      ctx.save()
      ctx.beginPath();ctx.rect(dx,-inset,width,h+2*inset);ctx.clip()
      // The visible face is wool; the reversed face uses an unpinned satin patch.
      if(mid<Math.PI*.5){
        ctx.drawImage(fabricPhoto,sw+sx+u0/w*cropW,sy,Math.max(1,(u1-u0)/w*cropW),cropH,dx,-inset,width,h+inset*2)
      }else{
        const patchX=sw*.12+(1-i/count)*sw*.16
        ctx.drawImage(fabricPhoto,patchX,sh*.04,Math.max(1,sw*.16/count),sh*.7,dx,-inset,width,h+2*inset)
      }
      const light=Math.max(0,Math.cos(mid-Math.PI*.29))
      ctx.fillStyle='rgba(190,210,231,'+(light*.16)+')'
      ctx.fillRect(dx,-inset,width,h+2*inset)
      ctx.fillStyle='rgba(1,7,15,'+(.10+Math.abs(Math.sin(mid))*.24)+')'
      ctx.fillRect(dx,-inset,width,h+2*inset)
      ctx.restore()
    }
    const edge=flat+radius
    const shine=ctx.createLinearGradient(Math.max(0,edge-10*d),0,edge+3*d,0)
    shine.addColorStop(0,'rgba(205,226,240,0)');shine.addColorStop(.7,'rgba(205,226,240,.29)');shine.addColorStop(1,'rgba(2,7,15,.45)')
    ctx.fillStyle=shine;ctx.fillRect(Math.max(0,edge-10*d),0,13*d,h)
  }
  fabricCanvas.classList.add('ready')
}
fabricPhoto.addEventListener('load',drawFabric)
if('ResizeObserver' in window)new ResizeObserver(drawFabric).observe(cloth)
positionFold(0)
function showFabric(inside) {
  reversed=inside
  cancelAnimationFrame(foldId)
  const start=performance.now(),from=crease,to=inside?1:0
  const d=reducedMotion.matches?0:Math.max(160,750*Math.abs(from-to))
  function move(now) {
    const t=d?clampTo((now-start)/d,0,1):1
    positionFold(from+(to-from)*ease(t))
    if(t<1)foldId=requestAnimationFrame(move)
  }
  move(start)
  fold.textContent=inside?'Показать лацкан':'Показать изнанку'
  fold.setAttribute('aria-pressed',String(inside))
  cloth.setAttribute('aria-pressed',String(inside))
  cloth.setAttribute('aria-label',inside?'Вернуть лицевую сторону ткани':'Отогнуть ткань и показать изнанку')
  $('#fabric-label').textContent=inside?'Изнанка · подкладка':'Лицевая сторона'
  $('.fabric-gesture').textContent=inside?'Потяните вправо, чтобы вернуть':'Потяните за край ткани'
  instruction.innerHTML=inside?
    '<h3>На подкладке</h3><p>Захватите складку рядом со&nbsp;швом. Убедитесь, что игла не&nbsp;вышла на&nbsp;лицевую сторону и&nbsp;остриё спрятано в&nbsp;замке</p>':outside
  appear(instruction)
}
for(const button of [cloth,fold])button.addEventListener('click',()=>showFabric(!reversed))
dragSurface(cloth,()=>crease,p=>{cancelAnimationFrame(foldId);positionFold(p)},showFabric,-1)

// У каждого вопроса свой кадр
const questions=$$('.qa-list details'), memories=$$('.memory img')
questions.forEach((item,index)=>item.addEventListener('toggle',()=>{
  if(!item.open) return
  questions.forEach(other=>{if(item!==other) other.open=false})
  memories.forEach((img,i)=>img.classList.toggle('current',i===index))
  // Closing a tall previous mobile answer can move the selected heading offscreen.
  if(matchMedia('(max-width:760px)').matches)requestAnimationFrame(()=>{
    if(!item.open)return
    const title=item.querySelector('summary')
    if(title.getBoundingClientRect().top < header.getBoundingClientRect().bottom + 8)title.scrollIntoView({block:'start',behavior:'instant'})
  })
}))


// Распаковка. Движение крышки отрендерено на настоящей петле в Blender
// Непрерывная предметная сцена, 90 кадров из одной анимированной сцены Blender.
const openCase=$('#unbox'), caseButton=$('#inside'), pack=$('.pack-stage')
const packTabs=$$('.pack-tab'), shot=$('#pack-poster'), motionCanvas=$('#pack-motion')
const motionContext=motionCanvas.getContext('2d')
// Restore the original full-density 3D sequence for opening the kit.
const reel=new Image()
let ready=null,packStage=0,frame=1,ticket=0,generation=0,sideBack=false
const packFrames=[1,20,42,66]
const packPosts=['assets/package-closed.webp','assets/package-open.webp','assets/case-open.webp','assets/package-pin.webp']
const backPost='assets/package-pin-back.webp'
const packLabels=['Снять крышку','Открыть футляр','Достать булавку','Повернуть булавку']
const packAlts=['Коробка TEMPER с лентой и тиснением','Открытая коробка с ложементом и футляром','Открытый футляр TEMPER с булавкой на минеральной пластине','Булавка извлечена из футляра и видна целиком']
const descriptions=[
  'Откройте коробку: внутри зарядный футляр, булавка и конверт с паспортом',
  'Футляр лежит в формованном ложементе. В конверте — паспорт булавки. Откройте футляр, чтобы увидеть минеральную пластину',
  'Булавка лежит на матовой пластине. Достаньте её, чтобы рассмотреть форму замка и пружины',
  'Булавка из матового титана, 40 мм. Поверните её, чтобы увидеть пружину, иглу и замок с обратной стороны'
]
const posterCache=new Map()
function decode(img,src){
  img.src=src
  return img.decode?img.decode():new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject})
}
function loadCase(){
  if(ready)return ready
  const loads=[decode(reel,'assets/temper-unbox.webp').then(()=>true,()=>false)]
  for(const src of [...packPosts,backPost]){
    const im=new Image();posterCache.set(src,im);loads.push(decode(im,src).then(()=>true,()=>false))
  }
  ready=Promise.all(loads)
  return ready
}
// Start downloading in idle time, not when the visitor is already clicking.
if('requestIdleCallback' in window)requestIdleCallback(loadCase,{timeout:1600})
else setTimeout(loadCase,900)
nextTo(caseButton,loadCase,'2400px')
function drawPack(f){
  const w=motionCanvas.width,h=motionCanvas.height
  if(!reel.naturalWidth)return
  const i=Math.round(clampTo(f,1,90))-1
  motionContext.clearRect(0,0,w,h)
  motionContext.imageSmoothingEnabled=true
  motionContext.imageSmoothingQuality='high'
  motionContext.drawImage(reel,(i%7)*512,Math.floor(i/7)*448,512,448,0,0,w,h)
}
function showPackPoster(n,back=false){
  shot.src=back?backPost:packPosts[n]
  shot.alt=back?'Булавка с обратной стороны':packAlts[n]
  shot.hidden=false;motionCanvas.hidden=true
  pack.classList.remove('moving')
}
async function movePack(n,spin=false){
  cancelAnimationFrame(ticket)
  const serial=++generation
  const from=frame,target=spin?(sideBack?78:66):packFrames[n]
  const jump=Math.abs(target-from)
  const settle=()=>{
    if(serial!==generation)return
    frame=target;showPackPoster(n,spin&&sideBack)
    pack.removeAttribute('aria-busy')
  }
  if(!motionContext||reducedMotion.matches||!jump){settle();return}
  pack.setAttribute('aria-busy','true')
  await loadCase()
  if(serial!==generation)return
  if(!reel.naturalWidth){settle();return}
  pack.classList.add('moving')
  drawPack(from);motionCanvas.hidden=false;shot.hidden=true
  const start=performance.now()
  // The full 3D sequence moves at approximately 30 source frames per second.
  const duration=Math.max(360,jump*33)
  let last=-1
  function go(now){
    if(serial!==generation)return
    const t=clampTo((now-start)/duration,0,1)
    frame=Math.round(from+(target-from)*(.72*t+.28*ease(t)))
    if(frame!==last){drawPack(frame);last=frame}
    if(t<1)ticket=requestAnimationFrame(go);else settle()
  }
  ticket=requestAnimationFrame(go)
}
function setPack(n){
  if(n===packStage)return
  sideBack=false
  packStage=n;pack.dataset.stage=String(n)
  packTabs.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.pack)===n)))
  $('#pack-copy').textContent=descriptions[n]
  openCase.textContent=packLabels[n]
  $('#pack-return').disabled=n===0
  caseButton.setAttribute('aria-label',packLabels[n])
  movePack(n)
}
function advancePack(){
  if(packStage===3){
    sideBack=!sideBack
    openCase.textContent=sideBack?'Показать лицевую сторону':'Повернуть булавку'
    caseButton.setAttribute('aria-label',openCase.textContent)
    $('#pack-copy').textContent=sideBack?'С обратной стороны видны игла, пружина и закрывающий её замок':descriptions[3]
    movePack(3,true);return
  }
  setPack(packStage+1)
}
openCase.addEventListener('click',advancePack)
caseButton.addEventListener('click',advancePack)
$('#pack-return').addEventListener('click',()=>setPack(0))
packTabs.forEach(b=>b.addEventListener('click',()=>setPack(Number(b.dataset.pack))))
$('#pack-paper-link').addEventListener('click',event=>{
  event.preventDefault()
  history.pushState(null,'','#papers')
  $('#papers').scrollIntoView({block:'start',behavior:'instant'})
  requestAnimationFrame(()=>{if(!letter.classList.contains('opened'))readLetter()})
})

// Ускоренная демонстрация: энергия передаётся пластиной, а не измеряется устройством.
const chargeBtn=$('#charge-button'),chargeObject=$('#charge-object'), chargeVisual=$('.charge-visual'), chargeTrack=$('.charge-track')
let chargeRAF, chargePhase='ready'
const mineralHero=$('.mineral-hero'), chargeTitle=$('#charge-title'), chargeDescription=$('#charge-description')
function mineralLight(v){
  mineralHero.style.setProperty('--mineral-energy',String(v))
  chargeVisual.style.setProperty('--stored-light',String(v))
  chargeVisual.style.setProperty('--delivered-light',String(1-v))
}
const chargeShots=$$('.charge-shot'), restore=$('.charge-restore')
let chargeIndex=0, chargeFade=0,chargeAnimation=null
chargeShots[0].classList.add('active')
function showShot(i){
  if(i===chargeIndex)return
  const old=chargeIndex;chargeIndex=i;clearTimeout(chargeFade)
  chargeAnimation?.cancel()
  const fade=old>=1&&old<=4&&i>=1&&i<=4&&!reducedMotion.matches
  chargeShots.forEach((img,j)=>{
    img.hidden=j!==i&&!(fade&&j===old);img.classList.toggle('active',j===i||(fade&&j===old))
    img.style.zIndex=j===i?'2':'1'
  })
  if(fade){
    chargeAnimation=chargeShots[i].animate([{opacity:0},{opacity:1}],{duration:280,easing:'ease-out'})
    chargeFade=setTimeout(()=>{chargeShots.forEach((img,j)=>{img.hidden=j!==chargeIndex;img.classList.toggle('active',j===chargeIndex)})},290)
  }
}
function showCharge(percent){
  chargeTrack.setAttribute('aria-valuenow',String(percent))
  chargeTrack.firstElementChild.style.width=percent+'%'
  $('#charge-value').textContent=percent+'%'
}
function runCharge(label,duration,onProgress,onDone){
  chargeBtn.disabled=true;chargeObject.disabled=true;$('#charge-label').textContent=label
  const start=performance.now()
  function move(now){
    const progress=reducedMotion.matches?1:clampTo((now-start)/duration,0,1)
    const percent=Math.round(progress*100)
    showCharge(percent);onProgress(progress,percent)
    if(progress<1){chargeRAF=requestAnimationFrame(move);return}
    chargeBtn.disabled=false;onDone();syncChargeObject()
  }
  chargeRAF=requestAnimationFrame(move)
}
const playfield=$('.charge-playfield'),chargePin=$('.charge-token')
const homePin={x:.83,y:.28},dockPin={x:.375,y:.67}
let pinXY={...homePin},pinDrag=null,ignorePinClick=false,placementTimer
function pinPosition(x,y){
  pinXY={x,y};chargePin.style.left=x*100+'%';chargePin.style.top=y*100+'%'
}
function resetPin(){pinPosition(homePin.x,homePin.y)}
resetPin()
function syncChargeObject(){
  chargeObject.disabled=chargeBtn.disabled
  chargeObject.setAttribute('aria-label',chargeBtn.textContent)
  chargePin.disabled=chargePhase!=='ready'
  chargePin.hidden=chargePhase==='charging'||chargePhase==='full'
}
function transferLight(){
  chargePhase='charging';chargeBtn.textContent='Заряжается'
  chargeTrack.setAttribute('aria-label','Заряд булавки')
  chargeVisual.classList.add('charging');chargeTitle.textContent='Минерал отдаёт свет';chargeDescription.textContent='Голубое свечение пластины угасает, а на кромке футляра загораются деления заряда'
  showCharge(0);showShot(1);syncChargeObject()
  runCharge('Передача света · демонстрация',3200,(t,p)=>{showShot(1+Math.min(3,Math.floor(p/33.333)));mineralLight(1-t)},()=>{
    chargePhase='full';showShot(4);chargeTitle.textContent='Булавка снова работает';chargeDescription.textContent='Три деления горят — запас действия восстановлен на срок до 12 часов';chargeBtn.textContent='Достать булавку'
    chargeVisual.classList.remove('charging');chargeVisual.classList.add('charged')
    $('#charge-label').textContent='Булавка заряжена · 12 часов'
  })
}
function placeChargePin(){
  if(chargePhase!=='ready')return
  chargePhase='placing';chargeBtn.disabled=true;chargeObject.disabled=true;chargePin.disabled=true
  playfield.classList.add('pin-placing')
  pinPosition(dockPin.x,dockPin.y)
  chargeBtn.textContent='Укладываем булавку'
  clearTimeout(placementTimer)
  placementTimer=setTimeout(()=>{playfield.classList.remove('pin-placing');transferLight()},reducedMotion.matches?0:450)
}
chargePin.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||chargePhase!=='ready')return
  const r=playfield.getBoundingClientRect()
  pinDrag={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...pinXY},w:r.width,h:r.height,moved:false}
  chargePin.setPointerCapture(e.pointerId);playfield.classList.add('pin-dragging')
})
chargePin.addEventListener('pointermove',e=>{
  if(!pinDrag||e.pointerId!==pinDrag.id)return
  const dx=e.clientX-pinDrag.x,dy=e.clientY-pinDrag.y
  if(Math.abs(dx)+Math.abs(dy)>5)pinDrag.moved=true
  if(!pinDrag.moved)return
  pinPosition(clampTo(pinDrag.start.x+dx/pinDrag.w,.14,.86),clampTo(pinDrag.start.y+dy/pinDrag.h,.13,.86))
  playfield.classList.toggle('pin-near',Math.abs(pinXY.x-dockPin.x)<.17&&Math.abs(pinXY.y-dockPin.y)<.22)
})
function endPinDrag(e,cancel=false){
  if(!pinDrag||e.pointerId!==pinDrag.id)return
  const moved=pinDrag.moved;pinDrag=null
  playfield.classList.remove('pin-dragging')
  if(moved){
    ignorePinClick=true
    const near=playfield.classList.contains('pin-near')
    playfield.classList.remove('pin-near')
    if(near&&!cancel)placeChargePin();else resetPin()
  }
}
chargePin.addEventListener('pointerup',e=>endPinDrag(e))
chargePin.addEventListener('pointercancel',e=>endPinDrag(e,true))
chargePin.addEventListener('lostpointercapture',e=>endPinDrag(e,true))
chargePin.addEventListener('click',e=>{
  if(ignorePinClick&&e.detail){ignorePinClick=false;return}
  ignorePinClick=false;placeChargePin()
})
chargePin.addEventListener('dragstart',e=>e.preventDefault())
chargeObject.addEventListener('click',()=>chargeBtn.click())
chargeBtn.addEventListener('click',()=>{
  if(chargePhase==='ready'){
    placeChargePin();return
  }else if(chargePhase==='full'){
    chargePhase='spent';showShot(5);resetPin();chargeTitle.textContent='Футляр отдал запас света';chargeDescription.textContent='Оставьте открытый пустой футляр у окна на два часа';showCharge(0);chargeVisual.classList.remove('charged')
    $('#charge-label').textContent='Минерал отдал запас света';chargeTrack.setAttribute('aria-label','Запас света футляра')
    chargeBtn.textContent='Оставить на свету'
  }else if(chargePhase==='spent'){
    chargePhase='restoring';chargeBtn.textContent='Накапливает свет';restore.hidden=false;restore.style.opacity=0
    chargeVisual.classList.add('restoring');chargeTitle.textContent='Минерал собирает дневной свет';chargeDescription.textContent='Свет возвращается в пластину. Провода и сменные батарейки не нужны'
    runCharge('Накопление света · демонстрация',2600,(t)=>{restore.style.opacity=t;mineralLight(t)},()=>{
      chargePhase='ready';showShot(0);resetPin();chargeTitle.textContent='Футляр снова готов';chargeDescription.textContent='Пластина накопила свет, можно положить булавку для следующей зарядки';restore.hidden=true;chargeVisual.classList.remove('restoring')
      $('#charge-label').textContent='Футляр готов · запас света';chargeBtn.textContent='Положить в футляр';showCharge(100)
    })
  }
  syncChargeObject()
})

// Данные используются только в браузере в пределах демонстрационного оформления
const basket=$('#basket'), checkout=$('#checkout'), gift=$('#gift'), giftFields=$('#gift-fields')
function giftState(){
  giftFields.hidden=!gift.checked
  $('#message').disabled=!gift.checked
}
gift.addEventListener('change',giftState)
$('#message').addEventListener('input',e=>{$('#card-preview').textContent=e.target.value.trim()||'Для тебя'})
const giftNote=$('#gift-note'),giftNotePreview=$('#gift-note-preview')
giftNote.addEventListener('input',()=>{const value=giftNote.value.trim();giftNotePreview.textContent=value||'Для тебя';giftNotePreview.classList.toggle('long-note',value.length>60)})
$$('[data-gift-start]').forEach(b=>b.addEventListener('click',()=>{
  gift.checked=true;giftState()
  $('#message').value=giftNote.value
  $('#card-preview').textContent=giftNote.value.trim()||'Для тебя'
}))
giftState()
checkout.addEventListener('submit',e=>{
  e.preventDefault()
  if(!checkout.reportValidity())return
  checkout.reset();$('.details-recipient').open=false;giftState();$('#card-preview').textContent='Для тебя'
  $('#confirm').hidden=true
  $('#receipt').hidden=false
  basket.setAttribute('aria-labelledby','ready-title')
  $('#ready-title').focus({preventScroll:true})
  basket.scrollTop=0
})
basket.addEventListener('close',()=>{
  checkout.reset();$('.details-recipient').open=false;giftState();$('#card-preview').textContent='Для тебя'
  $('#confirm').hidden=false
  $('#receipt').hidden=true
  basket.setAttribute('aria-labelledby','basket-title')
})

// Одним нажатием достаём листы, следующим открываем полноразмерный паспорт
const letter=$('.envelope'), unseal=$('#unseal')
function readLetter(){
  if(letter.classList.contains('opened')){
    paperPage(1)
    reader.showModal()
  } else {
    letter.classList.add('opened')
    letter.setAttribute('aria-expanded','true')
    unseal.setAttribute('aria-expanded','true')
    unseal.textContent='Читать паспорт'
    letter.setAttribute('aria-label','Читать паспорт')
  }
}
letter.addEventListener('click',readLetter)
unseal.addEventListener('click',readLetter)
reader.addEventListener('close',()=>{
  if (!letter.classList.contains('opened'))return
  letter.classList.remove('opened')
  for(const b of [letter,unseal]) b.setAttribute('aria-expanded','false')
  unseal.textContent='Достать паспорт'
  letter.setAttribute('aria-label','Достать паспорт')
})

// A softbox reflection follows the camera through the material chapters.
// It never hides text and does not add another independently moving object.
;(()=>{
  const panels=$$('.set,.charge,.letters,.order')
  let pending=false
  function reflect(){
    pending=false
    if(reducedMotion.matches)return
    panels.forEach(panel=>{
      const r=panel.getBoundingClientRect()
      if(r.bottom<0||r.top>innerHeight)return
      const t=clampTo((innerHeight-r.top)/(innerHeight+r.height),0,1)
      panel.style.setProperty('--reflection-x',Math.round(20+t*65)+'%')
      panel.style.setProperty('--reflection-a',(.18+.45*Math.sin(Math.PI*t)).toFixed(2))
    })
  }
  function queue(){if(!pending){pending=true;requestAnimationFrame(reflect)}}
  window.addEventListener('scroll',queue,{passive:true})
  window.addEventListener('resize',queue,{passive:true})
  queue()
})()

// A local softbox moves on the mount, never on readable text or the photo itself.
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
  $$('.material-surface').forEach(surface=>{
    surface.addEventListener('pointermove',event=>{
      if(reducedMotion.matches)return
      const rect=surface.getBoundingClientRect()
      surface.style.setProperty('--surface-x',Math.round((event.clientX-rect.left)/rect.width*100)+'%')
      surface.style.setProperty('--surface-y',Math.round((event.clientY-rect.top)/rect.height*100)+'%')
    },{passive:true})
    surface.addEventListener('pointerleave',()=>{
      surface.style.removeProperty('--surface-x')
      surface.style.removeProperty('--surface-y')
    })
  })
}

// A small shift in the photographed backdrop connects the dressing and unpacking scenes.
;(()=>{
  const stages = document.querySelectorAll('.wear,.set')
  let pending = false
  function moveMaterial(){
    pending = false
    if(reducedMotion.matches)return
    stages.forEach(stage=>{
      const rect=stage.getBoundingClientRect()
      if(rect.bottom<0 || rect.top>innerHeight)return
      const position=Math.max(0,Math.min(1,(innerHeight-rect.top)/(innerHeight+rect.height)))
      stage.style.setProperty('--material-y',(32+36*position)+'%')
    })
  }
  addEventListener('scroll',()=>{
    if(!pending){pending=true;requestAnimationFrame(moveMaterial)}
  },{passive:true})
  moveMaterial()
})()

// A reversible exploded view of the existing mesh. It is an illustration, not a way to disassemble the artifact.
const atlas=$('.pin-atlas'),atlasObject=$('#atlas-object'),atlasToggle=$('#atlas-toggle')
let atlasPhase=0,atlasSeparated=false
function atlasPreview(p){atlasPhase=p;atlas.style.setProperty('--separation',p)}
function atlasSet(open){
  atlasSeparated=open;atlas.classList.remove('atlas-drag');atlasPreview(open?1:0)
  atlas.dataset.separated=String(open)
  atlasObject.setAttribute('aria-pressed',String(open));atlasToggle.setAttribute('aria-pressed',String(open))
  atlasObject.setAttribute('aria-label',open?'Собрать схему застёжки':'Рассмотреть устройство застёжки')
  atlasToggle.innerHTML=open?'Собрать схему <span aria-hidden="true">−</span>':'Рассмотреть детали <span aria-hidden="true">+</span>'
  $('#atlas-instruction').textContent=open?'На схеме видно, как остриё входит под металлический кожух. В обычном использовании разбирать замок не нужно':'Матовый титан. Сдвиньте замок на схеме, чтобы увидеть, как он закрывает остриё'
}
atlasToggle.addEventListener('click',()=>atlasSet(!atlasSeparated));atlasObject.addEventListener('click',()=>atlasSet(!atlasSeparated))
dragSurface(atlasObject,()=>atlasPhase,p=>{atlas.classList.add('atlas-drag');atlasPreview(p)},atlasSet,1)
