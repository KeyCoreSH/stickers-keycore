import * as T from 'three';
import {createAvatar,states} from './avatar.js';
import {byId} from './catalog.js';
import {PALETTE} from './plush.js';
export {createAvatar,states,PALETTE};
export const VERSION='2.0.0';
export {catalog} from './catalog.js';
export {selectAnimation,createDirector} from './director.js';
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
function contact(){
  const mat=new T.ShaderMaterial({
    vertexShader:`varying vec2 pt;void main(){pt=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 pt;uniform float depth;void main(){float r=dot(pt,pt);gl_FragColor=vec4(.095,.054,.061,depth*(.14*exp(-r*18.)+.195*exp(-r*59.)));
      #include <colorspace_fragment>
    }`,
    uniforms:{depth:{value:1}},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  return new T.Mesh(new T.PlaneGeometry(1,1),mat);
}
/** Cria um palco independente. state é uma chave estável, independente da tradução. */
export function mount(canvas,options={}){
  if(!canvas?.getContext)throw TypeError('Informe um elemento canvas.');
  let {state='idle',background=null,quality='auto',paused=false,interactive=true}=options;
  if(!states.includes(state))throw new RangeError('Estado desconhecido: '+state);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(quality==='auto')quality=matchMedia('(pointer: coarse)').matches||canvas.clientWidth<400?'low':'medium';
  if(!['low','medium','high'].includes(quality))throw new RangeError('Qualidade deve ser auto, low, medium ou high.');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.4,1.4,2.6,-.2,.1,100);
  const avatar=createAvatar({quality});
  scene.add(avatar.root);
  const light=new T.DirectionalLight(0xfff5ee,2.1);light.position.set(-3,5,4);
  const fill=new T.DirectionalLight(0xcce5ff,.87);fill.position.set(3,2,1);
  scene.add(new T.HemisphereLight(0xffffff,0xece1ea,1.8),light,fill);
  const shadows=Array.from({length:3},contact);scene.add(...shadows);
  let yaw=0,pitch=0,zoom=1,t=0,amplitude=null,handle=0,closed=false,
      last=0,hidden=false,recorder=null,drag=null,width=0,height=0;
  const limits=quality==='high'?2.5:quality==='medium'?2:1.65;
  function setSize(){
    const r=canvas.getBoundingClientRect(), w=Math.max(2,Math.round(r.width)||640),
          h=Math.max(2,Math.round(r.height)||640);
    const ratio=options.pixelRatio??Math.min(limits,devicePixelRatio||1);
    width=Math.round(w*ratio);height=Math.round(h*ratio);
    renderer.setSize(width,height,false);
  }
  function frame(){
    if(closed)return;
    const p=avatar.update(t,state,amplitude);
    const rad=Math.PI/180;
    const asp=width/height, tech=['Tech','Velocidade'].includes(byId[state].group), radius=(tech?1.55:1.235);
    const half=Math.max((state==='success'||state==='joy'?1.38:1.305),radius/asp)/zoom;
    camera.left=-half*asp;camera.right=half*asp;camera.top=half;camera.bottom=-half;
    const y0=(state==='joy'||state==='success')?1.20:1.115;
    const dy= Math.sin(pitch*rad),dz=Math.cos(pitch*rad);
    camera.position.set(Math.sin(yaw*rad)*dz*7,y0+7*dy,Math.cos(yaw*rad)*dz*7);
    camera.lookAt(0,y0,0);camera.updateProjectionMatrix();

    shadows.forEach((s,i)=>{
      let point=i===0?[0,0,.03]:i===1?p.fl:p.fr;
      const depth=Math.max(0,p.lift)*(i===0?1:.91)+Math.max(0,point[1]-.12);
      s.position.set(point[0],.008,point[2]);
      s.quaternion.copy(camera.quaternion);
      s.scale.set(i===0?2.79:.88,i===0?.281+.74*Math.abs(dy):.128+.3*Math.abs(dy),1);
      s.material.uniforms.depth.value=(i===0?1.08:1.16)*Math.exp(-depth*5);
      s.visible=background!==null&&pitch>=-5&&options.shadow!==false;
    });
    renderer.render(scene,camera);
  }
  const rate=options.fps??(reduce?24:60);
  function schedule(){
    if(!handle&&!closed&&!paused&&!hidden)handle=requestAnimationFrame(loop);
  }
  function loop(now){
    handle=0;
    if(closed||paused||hidden)return;
    const dt=last?(now-last)/1000:0;
    if(!last||dt*rate>=.974){
      t+=Math.min(.25,dt);last=now;frame();
    }
    schedule();
  }
  function request(){
    if(paused||hidden||!handle)frame();
    schedule();
  }
  function setBackground(value){
    background=value??null;renderer.setClearColor(value??0x000000,value==null?0:1);request();
  }
  function setState(value){
    if(!states.includes(value))throw new RangeError('Estado desconhecido: '+value);
    state=value;t=0;last=0;request();
  }
  function setPaused(value){
    paused=Boolean(value);last=0;
    if(paused){cancelAnimationFrame(handle);handle=0;frame()}else schedule();
  }
  function setView(y=0,p=0,z=1){
    yaw=y%360;pitch=clamp(p,-32,43);zoom=clamp(z,.6,1.7);request();
  }
  function down(e){if(!interactive)return;drag=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture?.(e.pointerId)}
  function move(e){if(drag)setView(drag[2]-(e.clientX-drag[0])*.5,drag[3]+(e.clientY-drag[1])*.315,zoom)}
  function up(){drag=null}
  const listeners={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up};
  for(let [name,fn] of Object.entries(listeners))canvas.addEventListener(name,fn);
  const onresize=new ResizeObserver(()=>{
    if(!recorder&&!closed){setSize();request()}
  });
  const onvisible=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    hidden=!entries[0].isIntersecting&&!recorder;last=0;
    if(!hidden)schedule();
  }):null;
  function renderAt({state:key=state,time=t,yaw:y=yaw,pitch:p=pitch,zoom:z=zoom,amplitude:level=null}={}){
    if(!states.includes(key))throw new RangeError('Estado desconhecido: '+key);
    state=key;t=Math.max(0,time);yaw=y%360;pitch=clamp(p,-32,43);zoom=clamp(z,.6,1.7);
    amplitude=level==null?null:clamp(level,0,1);last=0;frame();
  }
  function png(maxEdge=0,format=null){
    const w=width,h=height;
    const [baseW,baseH]=format||[w,h];
    const ratio=recorder||!maxEdge?1:clamp(maxEdge,64,4096)/Math.max(baseW,baseH);
    const resize=!recorder&&maxEdge&&(ratio!==1||format);
    try{
      if(resize){
        width=Math.round(baseW*ratio);height=Math.round(baseH*ratio);
        renderer.setSize(width,height,false);
      }
      frame();
      return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Erro na imagem')),'image/png'));
    }finally{
      if(resize){
        width=w;height=h;renderer.setSize(w,h,false);frame();
      }
    }
  }
  function record({audio=null,size=null}={}){
    if(recorder)throw Error('Gravação em andamento.');
    if(!window.MediaRecorder||!canvas.captureStream)throw Error('Use um navegador com MediaRecorder.');
    const track=audio?.getAudioTracks().find(t=>t.readyState==='live');
    if(audio&&!track)throw Error('A trilha de áudio está inativa.');
    const withAudio=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/mp4','video/webm'];
    const type=(track?withAudio:['video/webm;codecs=vp8','video/webm;codecs=vp9','video/mp4','video/webm']).find(x=>MediaRecorder.isTypeSupported(x));
    if(!type)throw Error('Gravação não compatível neste navegador.');
    if(size){
      if(size.length!==2||!size.every(v=>Number.isInteger(v)&&v>=2&&v<=4096))throw RangeError('Resolução inválida.');
      [width,height]=size;renderer.setSize(width,height,false);
    }
    frame();
    // Concluir o primeiro quadro antes de iniciar a trilha de voz.
    renderer.getContext().finish();
    const stream=canvas.captureStream(30),chunks=[];
    if(track)stream.addTrack(track.clone());
    let rec;
    function finish(){
      stream.getTracks().forEach(track=>track.stop());recorder=null;
      if(!closed){setSize();request()}
    }
    try{
      rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:8500000});
      rec.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
      rec.start(350);recorder=rec;hidden=false;
      stream.getVideoTracks()[0].requestFrame?.();frame();schedule();
    }catch(e){finish();throw e}
    const done=new Promise((resolve,reject)=>{
      rec.onstop=()=>{finish();resolve(new Blob(chunks,{type:rec.mimeType||type}))};
      rec.onerror=e=>{finish();reject(e.error||Error('Falha ao gravar.'))};
    });
    return ()=>{if(rec.state!=='inactive')rec.stop();return done};
  }
  function dispose(){
    closed=true;cancelAnimationFrame(handle);
    if(recorder&&recorder.state!=='inactive')recorder.stop();
    onresize.disconnect();onvisible?.disconnect();
    for(const [name,fn] of Object.entries(listeners))canvas.removeEventListener(name,fn);
    avatar.dispose();shadows.forEach(s=>{s.geometry.dispose();s.material.dispose()});renderer.dispose();
  }
  setSize();setBackground(background);onresize.observe(canvas);onvisible?.observe(canvas);
  return {canvas,avatar,renderer,camera,scene,setBackground,setState,getState:()=>state,renderAt,
    setAmplitude(v){amplitude=v==null?null:clamp(v,0,1);if(paused)frame()},setPaused,setView,getView:()=>({yaw,pitch,zoom}),
    seek(seconds){t=Math.max(0,seconds);frame()},png,record,dispose};
}
