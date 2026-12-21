// Загрузчик и шейдер адаптированы из авторского просмотрщика Safety-Pin.html
;(() => {
'use strict'
const canvas = document.getElementById('pin')
const toggle = document.getElementById('toggle')
const reset = document.getElementById('reset')
const stage = document.querySelector('.model')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let value = 0, target = 0, motion, draw = () => {}
const clamp = (n,lo,hi) => Math.min(hi,Math.max(lo,n))

// Поворот остаётся прямым манипулированием даже в покадровом режиме
const revolve=document.getElementById('revolve')
let manual=0,sceneAngle=0,rotateFrame=0,manualWeight=1
const turnForScene=()=>manualWeight===1?manual:((((manual+180)%360+360)%360)-180)*manualWeight
function stopSpin() { cancelAnimationFrame(rotateFrame);rotateFrame=0 }
function rotateOnce() {
  stopSpin()
  if(reduced.matches) { manual+=45;draw();return }
  const begin=performance.now(),from=manual
  function rotate(now){
    const t=clamp((now-begin)/2200,0,1)
    manual=from+360*(t*t*(3-2*t))
    draw()
    if(t<1)rotateFrame=requestAnimationFrame(rotate)
    else {manual%=360;rotateFrame=0}
  }
  rotateFrame=requestAnimationFrame(rotate)
}
document.addEventListener('orbit',e=>{
  if(Math.abs(e.detail.pitch-sceneAngle)<.005&&Math.abs(e.detail.manualWeight-manualWeight)<.005)return
  sceneAngle=e.detail.pitch
  manualWeight=e.detail.manualWeight??1
  draw()
})
revolve.addEventListener('click',rotateOnce)
function resetRotation(){stopSpin();manual=0;draw()}
reset.addEventListener('click',resetRotation)


function operate(external=false) {
  resetRotation()
  target=1-target
  if(external!==true) document.dispatchEvent(new CustomEvent("pin-model",{detail:!target}))
  stage.classList.toggle('open',target===1)
  toggle.querySelector('span').textContent=target?'Застегнуть':'Расстегнуть'
  toggle.querySelector('use').setAttribute('href',target?'#pin-logo':'#unlock')
  cancelAnimationFrame(motion)
  const from=value, begin=performance.now()
  const duration=reduced.matches ? 0 : 1250*Math.abs(from-target)
  function step(now) {
    const t=duration ? clamp((now-begin)/duration,0,1) : 1
    value=from+(target-from)*t*t*(3-2*t)
    draw()
    if(t<1) motion=requestAnimationFrame(step)
  }
  motion=requestAnimationFrame(step)
}
toggle.addEventListener('click',operate)
document.addEventListener('pin-state',e=>{
  if(e.detail!==!target) operate(true)
})
function readModel(bytes) {
  const length=new DataView(bytes.buffer).getUint32(12,true);
  const model=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+length)));
  function read(index){
    const a=model.accessors[index],v=model.bufferViews[a.bufferView];
    const Type=a.componentType===5123?Uint16Array:Float32Array;
    return new Type(bytes.buffer,28+length+v.byteOffset,v.byteLength/Type.BYTES_PER_ELEMENT);
  }
  const parts=model.meshes.map(mesh=>{
    const p=mesh.primitives[0], attr=p.attributes;
    const pos=read(attr.POSITION),norm=read(attr.NORMAL);
    const target=(key)=>p.targets?[new Float32Array(pos.length),...p.targets.map(t=>read(t[key]))]:[];
    return {pos,norm,index:read(p.indices),color:read(attr.COLOR_0),dp:target('POSITION'),dn:target('NORMAL')};
  });
  return {parts,stops:model.meshes[0].extras.fractions};
}
const rad=Math.PI/180;
function matrix(x,y,z){
  const a=Math.cos(x*rad),b=Math.sin(x*rad),c=Math.cos(y*rad),d=Math.sin(y*rad),e=Math.cos(z*rad),f=Math.sin(z*rad);
  return [e*c-f*b*d,f*c+e*b*d,-a*d, -f*a,e*a,b, e*d+f*b*c,f*d-e*b*c,a*c];
}
function viewer(bytes){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
  if(!gl)throw Error('WebGL 2');
  const program=gl.createProgram();
  function shader(type,src){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 occlusion;
layout(location=3) in vec3 rest;
uniform mat3 turn;
uniform vec3 center;
uniform vec2 size;
uniform vec2 pan;
out vec3 vN;
out vec3 vP;
out vec3 vTex;
out float ao;
out vec3 localPos;
void main(){
    localPos=position*1000.;
    vP=turn*(localPos-center);
    vN=turn*normal;
    vTex=rest*1000.;
    ao=occlusion.r;
    float w=1.-vP.z/168.;
    gl_Position=vec4((2.*vP.xy/size)+pan*w,-vP.z/60.,w);
}
`);
  shader(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;
in vec3 vN;
in vec3 vP;
in vec3 vTex;
in vec3 localPos;
in float ao;
uniform int part;
out vec4 outColor;
float hash(vec3 p) {
    p=fract(p*.1031);p+=dot(p,p.zyx+33.33);
    return fract((p.x+p.y)*p.z);
}
float noise(vec3 p) {
    vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    vec3 d=vec3(1.,0.,0.);
    return mix(mix(mix(hash(i),hash(i+d.xyy),f.x),mix(hash(i+d.yxy),hash(i+d.xxy),f.x),f.y),
        mix(mix(hash(i+d.yyx),hash(i+d.xyx),f.x),mix(hash(i+d.yxx),hash(i+d.xxx),f.x),f.y),f.z)-.5;
}
float panel(vec3 r,vec3 dir,vec3 up,vec2 sz,float blur) {
    vec3 c=normalize(dir);
    vec3 u=normalize(cross(c,up));
    vec3 v=cross(u,c);
    float h=dot(r,c);
    vec2 p=vec2(dot(r,u),dot(r,v))/sz/max(.01,h);
    vec2 mask=1.-smoothstep(vec2(1.)-vec2(blur*.58,blur),vec2(1.)+vec2(blur*.45,blur*.55),abs(p));
    return mask.x*mask.y*(.90-p.y*.16+p.x*.09)*(.25+.75*exp(-2.8*p.y*p.y-.37*p.x*p.x))*step(.0,h);
}
vec3 environment(vec3 r,float blur) {
    float base=.046+.105*smoothstep(-.4,.74,r.y)+.038*smoothstep(-.1,.42,.6-r.z);
    vec3 s=vec3(.99,1.,1.02)*base;
    vec3 Z=vec3(0,0,1), Y=vec3(0,1,0);
    s+=vec3(3.8,3.81,3.84)*panel(r,vec3(-.14,.65,.79),Z,vec2(2.35,.48),blur);
    s+=vec3(.29,.284,.272)*panel(r,vec3(.32,.33,.94),Y,vec2(1.7,.74),blur+.32);
    s+=vec3(.21,.22,.23)*panel(r,vec3(.05,-.89,-.58),Z,vec2(2.,.61),blur+.20);
    s+=vec3(.48,.467,.462)*panel(r,vec3(-.34,.83,-.65),Z,vec2(1.8,.41),blur+.15);
    s+=vec3(.46,.473,.489)*panel(r,vec3(-.61,-1.,.18),Z,vec2(1.8,.27),blur+.21);
    s+=vec3(.38,.37,.352)*panel(r,vec3(-.17,-.23,-1),Y,vec2(1.4,.28),blur+.15);
    s+=vec3(2.69,2.52,2.42)*panel(r,vec3(-.92,.1,.33),Z,vec2(.31,1.56),blur+.2);
    s+=vec3(1.72,1.82,1.98)*panel(r,vec3(.91,.03,.35),Z,vec2(.27,1.92),blur+.17);
    return s;
}
void main() {
    bool wire=part==0;
    vec3 pp=(vTex+vec3(22.13,7.3,1.49));
    vec3 axis=wire?vec3(.21,1.,1.):vec3(1.);
    float hair=noise(pp*axis*36.5);
    float dots=noise(pp*axis*56.1+vec3(13.71));
    float form=noise(pp*vec3(2.5,2.6,2.81));
    float fine=hash(floor(pp*89.4))-.5;
    float br=wire?.419:(part==2?.75:.608);
    vec3 irregular=vec3(hair,dots,form*.41+fine);
    float textureStrength=wire?.021:.081;
    vec3 n=normalize(vN+irregular*textureStrength+vec3(form)*.018);
    vec3 V=normalize(vec3(0.,0.,168.)-vP);
    vec3 r=reflect(-V,n);
    float f=pow(clamp(1.-dot(n,V),0.,1.),4.);
    float interior=pow(ao,1.58);
    if(wire) {
        float depth=smoothstep(9.86,12.5,localPos.x)*(1.-smoothstep(.2,1.8,abs(localPos.z)))*(1.-smoothstep(3.44,4.14,localPos.y));
        interior*=1.-.78*depth;
    }
    vec3 metal=vec3(.71,.775,.90);
    vec3 rgb=environment(r,br+(wire?.06:.21)*hair)*mix(metal,vec3(.97,.98,1.),f);
    rgb+=vec3(.018,.021,.029);
    rgb*=interior*(1.+(fine*.46+dots*.21+hair*.12)*(wire?.28:1.));
    rgb=mix(rgb,vec3(.058,.064,.071),f*.27);
    rgb*=.94;
    rgb=(rgb*(2.51*rgb+.03))/(rgb*(2.43*rgb+.59)+.14);
    outColor=vec4(pow(clamp(rgb,0.,1.),vec3(.4545)),1.);
}
`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
  const uni={};
  for(const name of ['turn','center','size','pan','part'])uni[name]=gl.getUniformLocation(program,name);
  const {parts,stops}=readModel(bytes);
  function buffer(kind,data,mode){
    const b=gl.createBuffer();gl.bindBuffer(kind,b);gl.bufferData(kind,data,mode);return b;
  }
  parts.forEach((p,i)=>{
    p.vao=gl.createVertexArray();gl.bindVertexArray(p.vao);
    p.buffers=[p.pos,p.norm,p.color,p.pos].map((data,n)=>{
      const b=buffer(gl.ARRAY_BUFFER,data,i===0&&n<2?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
      gl.enableVertexAttribArray(n);gl.vertexAttribPointer(n,3,gl.FLOAT,false,0,0);
      return b;
    });
    buffer(gl.ELEMENT_ARRAY_BUFFER,p.index,gl.STATIC_DRAW);
  });
  const wire=parts[0],pos=new Float32Array(wire.pos.length),norm=new Float32Array(pos.length);
  let pose=-1;
  function setPose(t){
    if(pose===t)return;
    let j=0;
    while(j<stops.length-2&&t>stops[j+1])j++;
    const b=(t-stops[j])/(stops[j+1]-stops[j]),a=1-b;
    const p0=wire.dp[j],p1=wire.dp[j+1],n0=wire.dn[j],n1=wire.dn[j+1];
    for(let i=0;i<pos.length;i++){
      pos[i]=wire.pos[i]+a*p0[i]+b*p1[i];
      norm[i]=wire.norm[i]+a*n0[i]+b*n1[i];
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,wire.buffers[0]);gl.bufferSubData(gl.ARRAY_BUFFER,0,pos);
    gl.bindBuffer(gl.ARRAY_BUFFER,wire.buffers[1]);gl.bufferSubData(gl.ARRAY_BUFFER,0,norm);
    pose=t;
  }

  let pitch=-23, yaw=4, angle=17
  function paint() {
    const ratio=canvas.width/canvas.height
    setPose(value)
    const open=clamp((value-.54)/.46,0,1)
    const width=Math.max(55,ratio*(23+7*open))
    gl.uniformMatrix3fv(uni.turn,false,matrix(-23+(pitch+23)*manualWeight+turnForScene()+sceneAngle,yaw,angle))
    gl.uniform3f(uni.center,0,3.8*open,0)
    gl.uniform2f(uni.size,width,width/ratio)
    gl.uniform2f(uni.pan,0,0)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    parts.forEach((part,i)=>{
      gl.bindVertexArray(part.vao)
      gl.uniform1i(uni.part,i)
      gl.drawElements(gl.TRIANGLES,part.index.length,gl.UNSIGNED_SHORT,0)
    })
  }
  draw=paint
  function resize() {
    const density=Math.min(window.devicePixelRatio || 1,2)
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*density))
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*density))
    gl.viewport(0,0,canvas.width,canvas.height)
    paint()
  }
  function initialPose() {resetRotation();pitch=-23; yaw=4; angle=17; paint()}
  function spin(dx,dy) {
    stopSpin();manual+=dx; pitch+=dy
    paint()
  }
  let drag
  canvas.addEventListener('pointerdown', e=>{
    if(e.button!==0) return
    drag={x:e.clientX,y:e.clientY,moved:false}
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', e=>{
    if(!drag) return
    const x=e.clientX-drag.x, y=e.clientY-drag.y
    if(!drag.moved && Math.abs(x)+Math.abs(y)<5) return
    drag.moved=true
    const k=260/canvas.clientWidth
    spin(x*k,y*k)
    drag.x=e.clientX;drag.y=e.clientY
  })
  canvas.addEventListener('pointerup',()=>{
    if(drag && !drag.moved) operate()
    drag=null
  })
  canvas.addEventListener('lostpointercapture',()=>drag=null)
  canvas.addEventListener('keydown',e=>{
    const shifts={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}
    if (shifts[e.key]) spin(...shifts[e.key])
    else if(e.key==='Escape') initialPose()
    else if(e.key===' ' || e.key==='Enter') { if(!e.repeat) operate() }
    else return
    e.preventDefault()
  })
  reset.addEventListener('click',initialPose)
  canvas.addEventListener('webglcontextlost',staticView)
  canvas.hidden=false
  reset.hidden=false
  resize()
  if('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas)
  else window.addEventListener('resize',resize)
  stage.classList.add('ready')
}
// Запасной вариант. 25 фаз того же движения, отрендеренные из Safety-Pin.blend
function staticView() {
  draw=()=>{}
  stage.classList.remove('ready')
  reset.hidden=false
  canvas.hidden=true
  const frames=document.getElementById('animation')
  const context=frames.getContext('2d')
  if(!context) {revolve.hidden=true;return}
  const atlas=new Image()
  const strips=[
    ['assets/turn-0-0.webp','assets/turn-0-1.webp','assets/turn-0-2.webp','assets/turn-0-3.webp'],
    ['assets/turn-1-0.webp','assets/turn-1-1.webp','assets/turn-1-2.webp','assets/turn-1-3.webp']
  ]
  const cache=[[],[]]
  function loadRow(row) {
    if(cache[row].length)return
    for(const src of strips[row]){
      const pic=new Image()
      pic.onload=()=>draw()
      pic.src=src
      cache[row].push(pic)
    }
  }
  const w=frames.width,h=frames.height
  let previous=''
  draw=()=>{
    let n=clamp(Math.round(value*24),0,24),cols=5,sw=w,sh=h,image=atlas
    const row=value>.98?1:0
    const index=(Math.round((turnForScene()+sceneAngle)/9)%40+40)%40
    loadRow(target)
    let key='angle'+n
    if(index && (n===0||n===24)){
      const strip=cache[row][Math.floor(index/10)]
      if(strip?.naturalWidth){
        image=strip;cols=2;sw=952;sh=516;n=index%10
        key='roll'+row+'-'+index
      }
    }
    if(!image.naturalWidth || previous===key)return
    previous=key
    context.clearRect(0,0,w,h)
    context.drawImage(image,n%cols*sw,Math.floor(n/cols)*sh,sw,sh,0,0,w,h)
    frames.hidden=false
    stage.classList.add('ready')
  }
  let drag
  frames.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    stopSpin()
    drag={x:e.clientX,from:manual,moved:false}
    frames.setPointerCapture(e.pointerId)
  })
  frames.addEventListener('pointermove',e=>{
    if(!drag)return
    const dx=e.clientX-drag.x
    if(!drag.moved && Math.abs(dx)<4)return
    drag.moved=true
    manual=drag.from+420*dx/frames.clientWidth
    draw()
  })
  frames.addEventListener('pointerup',()=>{if(drag&&!drag.moved)operate();drag=null})
  frames.addEventListener('lostpointercapture',()=>drag=null)
  frames.setAttribute('tabindex','0')
  frames.removeAttribute('aria-hidden')
  frames.setAttribute('aria-label',canvas.getAttribute('aria-label'))
  frames.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowUp')manual+=9
    else if(e.key==='ArrowLeft'||e.key==='ArrowDown')manual-=9
    else if(e.key==='Escape')resetRotation()
    else if(e.key==='Enter'||e.key===' '){if(!e.repeat)operate()}
    else return
    e.preventDefault();draw()
  })
  atlas.onload=()=>draw()
  atlas.src='assets/sequence.webp'
  loadRow(0)
}

async function loadPin() {
  try {
    if (!canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})) {
      staticView()
      return
    }
    const response=await fetch('assets/pin.glb')
    if(!response.ok) throw Error('GLB')
    viewer(new Uint8Array(await response.arrayBuffer()))
  } catch (error) {
    console.warn('Открываю отрендерированную анимацию.',error.message)
    staticView()
  }
}
if('IntersectionObserver' in window) {
  const view=new IntersectionObserver(entries=>{
    if(entries[0].isIntersecting) {
      view.disconnect()
      loadPin()
    }
  },{rootMargin:'800px'})
  view.observe(stage)
} else loadPin()
})()
