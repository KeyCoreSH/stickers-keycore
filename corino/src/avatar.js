import * as T from 'three';
import {bodyGeometry,surface,ellipsoid,badgeGeometry,furKit,PALETTE,colorAt} from './plush.js';
import {createTech} from './tech.js';
import {createSpeed} from './speed.js';
import {byId,states} from './catalog.js';
export {states};
const {sin,cos,PI,abs,pow,max,min}=Math, TAU=2*PI;
const clip=(x,lo=0,hi=1)=>max(lo,min(hi,x));
function add(parent,name,geo,mat,x=0,y=0,z=0){
  const obj=geo?new T.Mesh(geo,mat):new T.Group();
  obj.name=name;parent.add(obj);obj.position.set(x,y,z);return obj;
}
function makeFace(parent,z,model){
  const ink=new T.MeshStandardMaterial({color:0x221a23,roughness:.62});
  const iris=model?new T.MeshStandardMaterial({color:0x301f1c,roughness:.23,metalness:.14}):
    new T.ShaderMaterial({
      vertexShader:`varying vec3 normalEye;
        void main(){normalEye=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 normalEye;
        void main(){
          vec3 n=normalize(normalEye);
          float rim=pow(1.-max(0.,n.z),2.);
          float top=smoothstep(-.25,.8,n.y);
          float strip=pow(abs(n.x),1.6)*max(n.z,0.);
          vec3 rgb=vec3(.0125,.006,.0045)+vec3(.087,.061,.051)*(strip+top*.48);
          rgb+=vec3(.017,.013,.012)*(1.-smoothstep(-.21,-.06,n.y));
          rgb*=1.-.88*rim;
          vec2 g=n.xy-vec2(-.15,.46);
          rgb+=vec3(.98,.964,.922)*(1.-smoothstep(.083,.264,length(g))+.19*exp(-dot(g,g)*9.));
          gl_FragColor=vec4(rgb,1.);
          #include <colorspace_fragment>
        }`
    });
  const gleam=new T.MeshBasicMaterial({color:0xfffdf9});
  const rose=new T.MeshStandardMaterial({color:0xff8b9f});
  function arc(base,name,w,bend,r,mat,x,y,d){
    const points=Array.from({length:19},(_,i)=>{
      const j=i/9-1;return new T.Vector3(j*w,j*j*bend,-.36*w*w*j*j)
    });
    const m=add(base,name,new T.TubeGeometry(new T.CatmullRomCurve3(points),22,r,8,false),mat,x,y,d);
    for(const j of [0,18])add(m,name+'Tip'+j,ellipsoid(r,r,r,10,8),mat,...points[j].toArray());
    return m;
  }
  const eyes=[-1,1].map((s,i)=>{
    const x=s*.271,y=1.087,h=z(x,y,.034);
    const anchor=add(parent,i?'OlhoD':'OlhoE',null,null,x,y,h);
    const eye=add(anchor,'Botao'+i,ellipsoid(.064,.074,.059),iris);
    if(model)add(eye,'Reflexo'+i,ellipsoid(.014,.015,.008,16,12),gleam,-.014,.036,.051);
    if(model)add(eye,'Ponto'+i,ellipsoid(.005,.005,.003,12,10),gleam,.028,.016,.054);
    const happy=arc(anchor,'Pisca'+i,.061,-.039,.0107,ink,0,.022,.004);
    const shut=arc(anchor,'Sono'+i,.058,.028,.009,ink,0,-.011,.004);
    const brow=arc(anchor,'Sobrancelha'+i,.042,-.009,.007,ink,.003,.128,-.018);
    return {anchor,eye,happy,shut,brow};
  });
  const lips=add(parent,'Boca',null,null,0,1.02,z(0,1.02,.032));
  const smile=arc(lips,'Sorriso',.086,.044,.011,ink,0,-.021,0);
  const sad=arc(lips,'Preocupado',.064,-.029,.011,ink,0,.006,0);
  const oh=add(lips,'Surpresa',new T.TorusGeometry(.047,.010,10,32),ink);
  const open=add(lips,'Voz',ellipsoid(.081,.062,.016),ink,0,-.008,.004);
  add(open,'Lingua',ellipsoid(.053,.029,.007),rose,0,-.025,.013);
  const techTip=add(lips,'Concentrado',ellipsoid(.03,.035,.013),rose,.051,-.03,.002);
  return function(t,state,p,uniforms){
    const cycle=((t+.05)%4+4)%4;
    const moment=t%4;
    const spark=(state==='solved'&&moment>.81&&moment<1.55)||(state==='brainstorm'&&moment>1.32&&moment<1.91);
    const cheer=spark||(state==='turbo'&&moment>2.64&&moment<3.5)||(state==='launch'&&moment>1.3&&moment<3.14)||(state==='prototype'&&moment>2.7&&moment<3.5);
    const blink=1-.967*max(0,1-abs(cycle-2.92)/.098);
    for(let i=0;i<2;i++){
      const {eye,happy,shut,brow}=eyes[i];
      const isClosed=state==='sleep',isWinking=state==='wave'&&i===0&&t%2<.64;
      const isHappy=spark||state==='joy'||(state==='success'&&t%2<1.4)||isWinking;
      const diam=state==='surprise'?1.12:(state==='inspect'&&i===0?1.39:1);
      const gaze=state==='coding'?.84:1;
      eye.visible=!isClosed&&!isHappy;
      eye.scale.set(diam,diam*blink*gaze,diam*blink);
      happy.visible=isHappy;shut.visible=isClosed;
      uniforms.eyelids.value.setComponent(i,eye.visible?blink:.24);
      brow.visible=(i===0&&['curious','thinking','ai','listening'].includes(state))||(i===1&&state==='inspect')||state==='error'||state==='coding'||(state==='brainstorm'&&moment<1.32&&i===0)||state==='sprint';
      brow.rotation.z=(i?1:-1)*(state==='error'?-.44:.32);
      brow.position.y=(state==='error'||state==='coding'?.109:.13)+.008*sin(t*PI);
    }
    const speaking=state==='speaking'||state==='support';
    const aperture= speaking?p.voice:(cheer||state==='joy'||state==='success'||state==='drone')?.96:0;
    smile.visible=aperture<.085&&!['error','surprise','inspect'].includes(state);
    smile.scale.set(state==='thinking'?.56:state==='hug'?1.16:1,state==='coding'?.57:state==='thinking'?.47:1,1);
    sad.visible=state==='error'||state==='inspect';
    oh.visible=state==='surprise';open.visible=aperture>=.085;
    open.scale.set(.86+aperture*.27,.21+aperture*.91,1);
    techTip.visible=state==='robot'||(state==='prototype'&&moment<2.5);
    lips.rotation.z=state==='curious'?.12:state==='coding'?.21:0;
    lips.position.x=state==='thinking'?.025:0;
  }
}
// Cada pose é uma função do tempo local. A avaliação não depende da taxa de quadros.
function pose(t,state,amplitude){
  const a=t*PI,b=a*.5,u=sin(a),v=cos(b),k=sin(b),h=cos(a);
  const p={lift:.009*k,lean:.022*k,turn:.045*k,nod:-.023+.015*v,
    squash:1+.009*k,left:[-.565,.81+.017*u,.68],right:[.565,.78+.016*h,.67],
    fl:[-.30,.119,.05],fr:[.30,.119,.05],stride:0,
    voice:amplitude==null?clip((.52+.26*sin(a*6)+.28*sin(a*9)+.18*sin(a*3))*(.65+.35*cos(a))+.09):clip(amplitude)};
  switch(state){
    case 'wave':
      p.turn=.047*k;p.lean=.037*v;
      p.left=[-.578+.065*sin(3*a),1.056+.088*cos(3*a),.67];
      p.right=[.44,.64+.014*v,.672];p.fl=[-.444,.222+.035*u,.34];p.fr=[.249,.119,.04];p.stride=-.43;break;
    case 'joy':
    case 'success':{
      const f=(t+.62)%2/2, phase=clip((f-.11)/.46),jump=4*phase*(1-phase);
      const crouch= Math.exp(-(((f-.093)/.053)**2))+.76*Math.exp(-(((f-.593)/.062)**2));
      p.lift=.246*jump-.061*crouch;p.squash=1+.016*jump-.069*crouch;p.lean=.06*k;
      p.left=[-.67,.83+jump*.30,.589];p.right=[.67,.83+jump*.30,.589];
      p.fl=[-.36-.051*jump,.119+.108*jump,.14+.27*jump];p.fr=[.36+.056*jump,.119+.07*jump,.14+.25*jump];p.stride=-.48*jump;
      break;
    }
    case 'curious':
    case 'thinking':
      p.lean=(state==='curious'?-.21:.155)+.047*v;p.turn=(state==='curious'?.148:-.10)+.065*k;
      p.left=[-.329+.025*sin(2*a),.812+.016*u,.806];p.right=[.486,.645,.691];p.nod=-.055+.056*v;break;
    case 'surprise':
      p.lean=.037*v;p.nod=-.096;p.squash=1.026+.016*u;
      p.left=[-.469,.911+.016*u,.733];p.right=[.469,.911+.016*u,.733];p.fl[0]=-.42;p.fr[0]=.42;break;
    case 'hug':
      p.nod=.08+.02*h;p.left=[-.81+.078*u,.974,.59+.117*u];p.right=[.81-.078*u,.974,.59+.117*u];
      p.fl=[-.346,.175+.024*v,.37];p.stride=-.39;break;
    case 'sleep':
      p.lean=-.211+.020*k;p.turn=-.039*v;p.lift=-.044+.013*k;p.squash=.92+.021*k;p.nod=.088;
      p.left=[-.395,.807,.741];p.right=[-.093,.771,.818];
      p.fl=[-.396,.143,.475];p.fr=[.396,.143,.475];p.stride=-.86;break;
    case 'listening':
      p.left=[-.784+.025*k,1.106,.481];p.lean=.155+.022*u;p.nod=.025+.063*h;p.turn=.053*k;break;
    case 'speaking':
      p.right=[.643,.90+.098*u+.044*p.voice,.628];p.left=[-.495,.702+.054*k,.684];
      p.lean=.051*k;p.nod=.018+.039*u-.039*p.voice;break;
    case 'error':
      p.lean=.061*v;p.turn=.093*sin(2*a);p.nod=.115+.026*k;p.left=[-.146,.65,.782];p.right=[.146,.65,.782];break;
  }
  return p;
}
export function createAvatar({quality='medium'}={}){
  const model=quality==='model';
  const root=new T.Group();root.name='Corino';
  const {plush,uniforms}=furKit(quality);
  const pivot=add(root,'Respirar',null,null,0,1.06,0),frame=add(pivot,'Corpo',null,null,0,-1.06,0);
  const g=bodyGeometry(),z=surface(g);
  frame.add(plush('Chama',g,colorAt,212000,.052,385));
  frame.add(plush('Barra',badgeGeometry(z),PALETTE.slash,7300,.023,895));
  const face=makeFace(frame,z,model);
  const paws=[],feet=[],arms=[],legs=[];
  for(let i=0;i<2;i++){
    const hand=plush(i?'MaoD':'MaoE',ellipsoid(.174,.183,.162),i?PALETTE.right:PALETTE.left,10000,.036,43+i);
    frame.add(hand);paws.push(hand);
    const foot=plush(i?'PeD':'PeE',ellipsoid(.18,.120,.16),i?PALETTE.footR:PALETTE.footL,8100,.032,81+i);
    root.add(foot);feet.push(foot);
    const arm=plush(i?'BracoD':'BracoE',ellipsoid(.122,.135,.122,20,14),i?PALETTE.right:PALETTE.left,2400,.024,91+i);
    const leg=plush(i?'PernaD':'PernaE',ellipsoid(.115,.135,.112,20,14),i?PALETTE.footR:PALETTE.footL,2000,.023,103+i);
    frame.add(arm,leg);arms.push(arm);legs.push(leg);
  }
  const axis=new T.Vector3(0,1,0), start=new T.Vector3(),delta=new T.Vector3();
  function connect(part,end,x,y,z){
    start.set(x,y,z);
    delta.subVectors(end,start);
    part.position.copy(start).lerp(end,.5);
    part.scale.y=(delta.length()*.5+.057)/.135;
    part.quaternion.setFromUnitVectors(axis,delta.normalize());
  }
  let tech=null,speed=null;
  const tmp=new T.Matrix4();
  function update(t=0,state='idle',amplitude=null){
    if(!Object.hasOwn(byId,state))throw new RangeError('Estado desconhecido: '+state);
    const p=pose(t,state,amplitude);
    if(!model&&!tech&&byId[state]?.group==='Tech'){
      tech=createTech();tech.root.userData.noExport=true;root.add(tech.root);
    }
    if(!model&&!speed&&byId[state]?.group==='Velocidade'){
      speed=createSpeed();speed.root.userData.noExport=true;root.add(speed.root);
    }
    const detail=speed?.update(t,state);
    const prop=tech?.update(t,state)||detail;
    if(detail)Object.assign(p,detail);
    else if(prop){
      p.turn=state==='coding'?.066:state==='drone'?-.08:0;
      p.lean=state==='robot'?-.121:state==='drone'?.09:state==='inspect'?0:p.lean*.65;
      p.nod=state==='drone'?-.103:['robot','coding'].includes(state)?.097+.015*sin(t*6):0;
      p.lift*=.6;
    }
    pivot.position.y=1.06+p.lift;
    pivot.rotation.set(p.nod,p.turn,p.lean,'YXZ');
    pivot.scale.set(1/Math.sqrt(p.squash),p.squash,1);
    pivot.updateMatrix();frame.updateMatrix();
    tmp.multiplyMatrices(pivot.matrix,frame.matrix).invert();
    const flying=state==='joy'||state==='success';
    for(let i=0;i<2;i++){
      const hand=paws[i],foot=feet[i],key=i?'right':'left';
      if(prop)hand.position.fromArray(prop[key]).applyMatrix4(tmp);
      else hand.position.fromArray(p[key]);
      foot.position.fromArray(i?p.fr:p.fl);if(flying)foot.position.y+=max(0,p.lift);
      foot.rotation.x=i&&state!=='sleep'&&!flying?0:p.stride;
      foot.rotation.z=(i?-1:1)*p.stride*.52;
      uniforms[i?'pawR':'pawL'].value.copy(hand.position);
      const footLocal=uniforms[i?'footR':'footL'].value.copy(foot.position).applyMatrix4(tmp);
      connect(arms[i],hand.position,(i?1:-1)*.32,.88,.327);
      connect(legs[i],footLocal,(i?1:-1)*.265,.355,.084);
    }
    face(t,state,p,uniforms);
    return p;
  }
  function dispose(){
    const assets=new Set();
    root.traverse(o=>{
      if(o.geometry)assets.add(o.geometry);
      if(o.isInstancedMesh)assets.add(o);
      if(o.material)for(const m of [].concat(o.material)){assets.add(m);if(m.map)assets.add(m.map)}
    });
    assets.forEach(a=>a.dispose());root.removeFromParent();
  }
  update();
  return {root,update,dispose};
}
