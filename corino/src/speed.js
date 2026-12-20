// Ideia, solução, velocidade e entrega. Toda pose é reprodutível em ciclos de 4 s.
// Não há timers, sorteios, imagens, fontes externas ou dependência de DOM.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { PI, sin, cos, pow, min, max, abs } = Math;
const TAU = PI * 2;
const phase = x => x - Math.floor(x);
const clamp = x => min(1, max(0, x));
const ease = (v, a, b) => T.MathUtils.smoothstep(v, a, b);
const envelope = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));

function add(parent, name, geom, mat, x = 0, y = 0, z = 0) {
  const item = geom ? new T.Mesh(geom, mat) : new T.Group();
  item.name = name;
  item.position.set(x, y, z);
  parent.add(item);
  return item;
}
const group = (p, name, x, y, z) => add(p, name, null, null, x, y, z);
const ball = (p, m, r, x, y, z) => add(p, 'Esfera', new T.SphereGeometry(r, 24, 16), m, x,y,z);
const box = (p, m, w, h, d, x, y, z, r = 0) => add(p, 'Bloco',
  r ? new RoundedBoxGeometry(w,h,d,2,r) : new T.BoxGeometry(w,h,d), m, x,y,z);
function cylinder(p, m, rt, rb, h, x, y, z, front = false) {
  const geo = new T.CylinderGeometry(rt,rb,h,48);
  if (front) geo.rotateX(PI/2);
  return add(p, 'Aro', geo,m,x,y,z);
}
function cable(p, m, r, ...points) {
  const curve = new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)));
  return add(p, 'Fio',new T.TubeGeometry(curve,24,r,8),m);
}
function stroke(p,m,x,y,z,x2,y2,w,d = w) {
  const b = box(p,m,Math.hypot(x2-x,y2-y)+w*0.47,w,d,(x2+x)*0.5,(y2+y)*0.5,z,min(w,d)*0.44);
  b.rotation.z = Math.atan2(y2-y,x2-x);
  return b;
}
function matSet() {
  const metal = (color,metalness=0.09,roughness=0.34) => new T.MeshStandardMaterial({color,metalness,roughness});
  const led = color => new T.MeshBasicMaterial({color});
  return {
    night:metal(0x273349), steel:metal(0xafbdce,0.31), white:metal(0xf6f7ff),
    blue:metal(0x2d73e5), indigo:metal(0x7852d5), mint:metal(0x14c3be),
    teal:metal(0x008d96), mango:metal(0xff9844), red:metal(0xee586b),
    snow:led(0xf9feff), light:led(0xacf5fb), cyan:led(0x08bace),
    amber:led(0xffb52b), orange:led(0xff723b), coral:led(0xf54d73),
    purple:led(0x9360df), violet:led(0xc5aaff)
  };
}

// Confetes com trajetórias balísticas. Cada um nasce e se recolhe sem saltos na emenda.
function confetti(root,m,delay) {
  const palette=[m.cyan,m.amber,m.purple,m.coral,m.mint];
  const bits=Array.from({length:22}, (_,i) =>
    box(root,palette[i%5],0.038,0.082,0.022,0,0,0,0.009));
  return t => {
    bits.forEach((bit,i)=>{
      const f = clamp((t-delay-(i%4)*0.057)/(1.86+0.36*sin(i*11)));
      const s = envelope(f,0,0.08,0.72,1);
      bit.visible = s>0.01;
      bit.scale.setScalar(s);
      const side = i%2 ? 1 : -1;
      const a=phase(i*0.618);
      bit.position.set(side*(0.54+(0.5+a*0.46)*f + 0.08*sin(f*8+i*2)),
        0.96+4*f*(1-f)*(0.91+a*0.75)-f*0.84, 0.19+0.54*cos(i));
      bit.rotation.set(i+f*11,i*5+f*8,i+f*7);
    });
  };
}

function brainstorm(root,m) {
  const lamp=group(root,'Ideia');
  const bulb=new T.MeshStandardMaterial({color:0xffda76,emissive:0xffbc34,roughness:0.23});
  ball(lamp,bulb,0.199,0,0.102,0).scale.y=1.035;
  cylinder(lamp,bulb,0.171,0.098,0.166,0,-0.079,0);
  cylinder(lamp,m.night,0.108,0.068,0.136,0,-0.206,0);
  for(let i=0;i<3;i++)cylinder(lamp,m.steel,0.108-i*0.009,0.106-i*0.009,0.021,0,-0.159-i*0.036,0);
  const filament = new T.MeshBasicMaterial({color:0xffffff});
  cable(lamp,filament,0.012,[-0.035,-0.124,0.125],[-0.068,0.048,0.201],[0,0.018,0.197],
    [0.068,0.048,0.201],[0.035,-0.124,0.125]);
  ball(lamp,m.snow,0.025,-0.099,0.205,0.145).scale.set(0.68,1.41,0.62);
  const rays = Array.from({length:7},(_,i)=>{
    const a=PI*(i*0.198-0.094);
    const ray=box(lamp,m.amber,0.094,0.029,0.033,0.309*cos(a),0.102+0.309*sin(a),0,0.014);
    ray.rotation.z=a;
    return ray;
  });
  return t=>{
    const on=envelope(t,1.13,1.36,3.28,3.79);
    const jump=pow(sin(PI*clamp((t-1.19)/0.6)),2);
    const mov=sin(PI*t);
    const y=1.105+0.167*on+0.041*mov+0.055*jump;
    lamp.position.set(0.967,y,0.616);
    lamp.rotation.z=-0.091+0.05*cos(PI*t);
    bulb.color.setRGB(0.43+0.56*on,0.465+0.19*on,0.58-0.5*on);
    bulb.emissiveIntensity=on*(0.47+0.07*cos(PI*t*4));
    filament.color.setRGB(0.13+0.87*on,0.22+0.78*on,0.32+0.6*on);
    rays.forEach((ray,i)=>{
      ray.visible=on>0.01;
      ray.scale.setScalar(on*(1.03+0.17*cos(3*PI*t+i)));
    });
    return {left:[-0.231-0.405*on,0.778+0.133*on+0.022*mov,0.741],right:[0.936,y-0.409,0.573],
      lean:0.122-0.16*on+0.012*mov,turn:0.113+0.078*on,lift:0.065*jump,nod:0.02-0.092*on};
  };
}

function solved(root,m) {
  const medal=group(root,'Aprovado');
  cylinder(medal,m.teal,0.355,0.339,0.128,0,0,0,true);
  cylinder(medal,m.mint,0.333,0.34,0.077,0,0,0.056,true);
  add(medal,'Borda',new T.TorusGeometry(0.313,0.009,8,48),m.light,0,0,0.096);
  const check=group(medal,'Check',0,0,0.125);
  const mark = [[-0.18,-0.004],[-0.055,-0.132],[0.195,0.131]];
  for(let i=0;i<2;i++)stroke(check,m.snow,...mark[i],0,...mark[i+1],0.072,0.054);
  for(const [x,y] of mark)ball(check,m.snow,0.035,x,y,0).scale.z=0.75;
  const burst=confetti(root,m,0.43);
  return t=>{
    const f=envelope(t,0.1,0.8,3.08,3.9);
    const bounce=sin(PI*clamp((t-0.42)/0.74));
    const pulse=sin(PI*t*2);
    const scale=0.57+0.43*f+0.098*bounce+0.012*pulse;
    const y=0.827+0.447*f+0.027*pulse;
    medal.position.set(0.883,y,0.693);
    medal.rotation.set(0.04*sin(PI*t),0.21*cos(PI*t),0.11*sin(PI*t)-0.20*(1-f));
    medal.scale.setScalar(scale);
    check.scale.setScalar(0.85+0.15*f+0.2*bounce);
    burst(t);
    return {left:[-0.628-0.073*f,0.739+0.364*f+0.097*f*pulse,0.63],
      right:[0.879,y-0.334*scale-0.115,0.638],lift:0.072*bounce,
      lean:0.061*f+0.031*pulse,nod:-0.039-0.065*bounce,turn:0.039*sin(PI*t),
      fl:[-0.324,0.119+bounce*0.133,0.111+bounce*0.19],stride:-0.24*bounce};
  };
}

// Mostrador de sete segmentos construído no próprio modelo. Não precisa de fontes.
function display(g,m) {
  const mask=[0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f];
  const digits=Array.from({length:3},(_,i)=>{
    const digit=group(g,'Digito_'+i,0,-0.196,0.11);
    const parts=[[0,1,0],[1,0.5,1],[1,-0.5,1],[0,-1,0],[-1,-0.5,1],[-1,0.5,1],[0,0,0]]
      .map(([x,y,vertical])=>box(digit,m.snow,vertical?0.016:0.059,vertical?0.058:0.016,
        0.011,x*0.035,y*0.067,0,0.004));
    return {digit,parts};
  });
  return value=>{
    const txt=String(value);
    digits.forEach(({digit,parts},i)=>{
      digit.visible=i<txt.length;
      digit.position.x=(i-(txt.length-1)/2)*0.102;
      parts.forEach((part,j)=>{part.visible=!!(mask[Number(txt[i])]&(1<<j));});
    });
  };
}
function turbo(root,m) {
  const dial=group(root,'Velocimetro',0.836,0.717,0.81);
  cylinder(dial,m.steel,0.469,0.459,0.119,0,0,0,true);
  cylinder(dial,m.night,0.445,0.445,0.028,0,0,0.067,true);
  add(dial,'Friso',new T.TorusGeometry(0.445,0.01,8,56),m.white,0,0,0.081);
  const start=PI*1.215,sweep=PI*1.43;
  const ticks=Array.from({length:21},(_,i)=>{
    const a=start-sweep*i/20;
    const tick=box(dial,m.steel,i%2?0.047:0.074,0.026,0.013,0.367*cos(a),0.367*sin(a),0.096,0.006);
    tick.rotation.z=a;
    return tick;
  });
  const pointer=group(dial,'Ponteiro',0,0,0.135);
  cylinder(pointer,m.orange,0.003,0.036,0.387,0.119,0,0).rotation.z=-PI/2;
  cylinder(pointer,m.steel,0.063,0.063,0.048,0,0,0,true);
  cylinder(pointer,m.white,0.039,0.039,0.024,0,0,0.028,true);
  const write=display(dial,m);
  return t=>{
    const gas=clamp((t-0.24)/2.5);
    const strength=pow(gas,1.68)*(1-ease(t,3.32,3.97));
    const rev=strength*(0.008*sin(t*PI*16)+0.009*sin(t*PI*10));
    pointer.rotation.z=start-sweep*strength;
    ticks.forEach((tick,i)=>{
      tick.material=i>strength*20?m.steel:i<11?m.cyan:i<16?m.amber:i<19?m.orange:m.coral;
    });
    write(Math.round(100*strength));
    dial.position.y=0.717+0.019*sin(PI*t)+rev*0.27;
    return {left:[-0.523-0.126*strength,0.682+0.318*strength+rev,0.671],
      right:[0.788,dial.position.y-0.439,0.623],lean:0.042+0.037*strength,
      nod:0.08-0.13*strength,turn:0.113,lift:0.032*strength+rev,
      fl:[-0.307,0.119+0.085*strength,0.071+0.19*strength],stride:-0.32*strength};
  };
}

function launch(root,m) {
  const rocket=group(root,'Foguete');
  const shell=new T.LatheGeometry([[0.106,-0.21],[0.142,-0.13],[0.149,0.056],[0.125,0.159],[0.096,0.219]]
    .map(([r,y])=>new T.Vector2(r,y)),36);
  add(rocket,'Fuselagem',shell,m.white);
  add(rocket,'Cone',new T.LatheGeometry([[0.128,0.156],[0.114,0.204],[0.079,0.268],[0.04,0.307],[0,0.339]]
    .map(([r,y])=>new T.Vector2(r,y)),36),m.coral);
  cylinder(rocket,m.steel,0.089,0.089,0.029,0,0.034,0.144,true);
  cylinder(rocket,m.blue,0.071,0.071,0.022,0,0.034,0.16,true);
  ball(rocket,m.light,0.019,-0.025,0.061,0.171);
  cylinder(rocket,m.night,0.109,0.086,0.095,0,-0.226,0);
  for (const side of [-1,1])box(rocket,m.red,0.099,0.236,0.107,side*0.151,-0.138,0,0.044).rotation.z=side*0.411;
  const fire=group(rocket,'Chama',0,-0.266,0);
  cylinder(fire,m.orange,0.087,0,0.31,0,-0.154,0);
  cylinder(fire,m.amber,0.05,0,0.205,0,-0.103,0.052);
  const vapor=new T.MeshBasicMaterial({color:0xb5cfe5,transparent:true,opacity:0.49,depthWrite:false});
  const smoke=Array.from({length:7},()=>ball(root,vapor,0.075,0,0,0));
  return t=>{
    const ignition=envelope(t,0.86,1.37,2.49,2.77);
    const rise=pow(ease(t,1.22,2.65),1.31);
    const returns=ease(t,2.94,3.94);
    const phaseY=rise*(1-returns);
    const spring=sin(PI*clamp((t-1.31)/0.59));
    const y=1.078+0.014*sin(PI*t);
    rocket.position.set(0.941+0.198*phaseY+0.008*ignition*sin(PI*t*24),y+0.974*phaseY,0.606);
    rocket.rotation.z=-0.084-0.167*phaseY;
    rocket.scale.setScalar(1-0.336*phaseY);
    fire.visible=ignition>0.01;
    fire.scale.set(1,ignition*(0.86+0.13*sin(PI*t*18)),1);
    smoke.forEach((p,i)=>{
      const f=clamp((t-1.405-i*0.116)/0.868);
      const s=sin(f*PI);
      p.visible=s>0.005;
      p.scale.setScalar(s*(1.41+0.19*cos(i)));
      p.position.set(1.043+(i%2?1:-1)*(0.052+0.064*f)*s,
        0.853+(i*0.141)+0.19*f,0.33+0.043*cos(i));
    });
    return {left:[-0.401-0.253*phaseY,0.63+0.4*phaseY,0.71],right:[0.91-0.148*phaseY,y-0.417-0.153*ignition,0.53],
      lean:0.079*phaseY,turn:0.178,nod:-0.184*phaseY,lift:0.046*spring,
      fr:[0.331,0.119+0.097*spring,0.109+0.191*spring]};
  };
}

function sprint(root,m) {
  const dashes=Array.from({length:11},(_,i)=>{
    const line=box(root,[m.cyan,m.violet,m.purple,m.light][i%4],0.394,0.02+(i%3)*0.008,0.027,0,0,0,0.009);
    line.rotation.z=0.063;
    return line;
  });
  const haze=new T.MeshBasicMaterial({color:0x84b9df,transparent:true,opacity:0.46,depthWrite:false});
  const dust=Array.from({length:7},()=>ball(root,haze,0.054));
  return t=>{
    const beat=TAU*2*t;
    const swing=sin(beat), bounce=sin(beat*2-PI/2);
    dashes.forEach((d,i)=>{
      const f=phase(t*(i%2?2.25:2.75)+i*0.619);
      d.position.set(-0.522-0.872*f,0.35+1.465*((i*7)%11)/10-0.044*f,-0.05+0.179*sin(i*2));
      d.scale.x=(0.67+0.44*abs(sin(i)))*sin(f*PI);
      d.visible=d.scale.x>0.01;
    });
    dust.forEach((d,i)=>{
      const f=phase(t*2+i/7);
      d.scale.setScalar(1.056*sin(PI*f));
      d.position.set(-0.32-0.987*f,0.039+0.131*sin(PI*f)+0.026*cos(i),0.03*cos(i));
    });
    const p=0.119+0.059*(1+bounce);
    return {left:[-0.446-0.39*swing,0.707-0.059*swing,0.745-0.127*swing],
      right:[0.747+0.153*swing,0.665+0.068*swing,0.38+0.266*swing],
      fl:[-0.127+0.486*swing,p+0.096*max(0,cos(beat)),0.257+0.29*swing],
      fr:[0.122-0.478*swing,p+0.114*max(0,-cos(beat)),-0.047-0.22*swing],
      stride:-0.466*swing,lean:-0.159+0.025*cos(beat),turn:0.422+0.099*swing,
      nod:0.081+0.019*bounce,lift:0.031+0.043*bounce,squash:1+0.015*bounce};
  };
}

function prototype(root,m) {
  const sheet=group(root,'Projeto',0.349,0.588,0.804);
  sheet.rotation.set(-0.06,-0.24,0.157);
  box(sheet,m.white,0.584,0.427,0.022,0,0,0,0.01);
  box(sheet,m.blue,0.54,0.387,0.01,0,0,0.014);
  for(const i of [-1,1])cylinder(sheet,m.white,0.034,0.034,0.449,i*0.279,0,0.019);
  const paperLines=[
    [-0.133,0.071,0,0.148],[0,0.148,0.133,0.071],[0.133,0.071,0,-0.005],[0,-0.005,-0.133,0.071],
    [-0.133,0.071,-0.133,-0.075],[-0.133,-0.075,0,-0.151],[0,-0.151,0.133,-0.075],
    [0.133,-0.075,0.133,0.071],[0,-0.005,0,-0.151],
    [-0.212,-0.16,-0.212,0.16],[-0.233,0.128,-0.184,0.128],[-0.233,-0.129,-0.184,-0.129],
    [0.172,-0.116,0.232,-0.116],[0.172,-0.153,0.232,-0.153]
  ];
  for(const [x,y,a,b] of paperLines)stroke(sheet,m.light,x,y,0.024,a,b,0.009,0.006);
  const cube=group(root,'Prototipo',0.937,1.45,0.569);
  const palette=[m.blue,m.indigo,m.mint,m.white,m.indigo,m.mint,m.white,m.blue];
  const blocks=[];
  for(let i=0;i<8;i++){
    const slot=new T.Vector3(i%2 ? 0.126:-0.126,i>3?0.126:-0.126,i%4>=2?0.126:-0.126);
    const piece=box(root,palette[i],0.236,0.236,0.236,0,0,0,0.041);
    const from=new T.Vector3(0.425,0.661,0.868);
    blocks.push({piece,slot,from,to:new T.Vector3(),spinning:new T.Quaternion()});
  }
  const axis = new T.Vector3(0,1,0);
  return t=>{
    const show=envelope(t,0.04,0.61,3.54,3.98);
    const ready=envelope(t,2.57,2.93,3.37,3.87);
    sheet.position.y=0.588+0.032*sin(PI*t);
    cube.position.y=1.403+0.037*sin(PI*t)+0.085*ready;
    cube.rotation.set(0.394,0.459+0.36*sin(PI*t*0.5)+0.78*ready,0.033);
    blocks.forEach(({piece,slot,from,to,spinning},i)=>{
      const f=ease(t,0.08+i*0.278,0.08+i*0.278+0.711);
      const out=ease(t,3.28+(7-i)*0.04,3.65+(7-i)*0.04);
      const travel=f*(1-out);
      const arc=sin(PI*travel);
      from.y=sheet.position.y+0.056;
      to.copy(slot).applyQuaternion(cube.quaternion).add(cube.position);
      piece.position.lerpVectors(from,to,travel);
      piece.position.y+=0.16*arc;
      piece.position.z+=0.227*arc;
      piece.quaternion.copy(cube.quaternion).multiply(spinning.setFromAxisAngle(axis,2.5*arc));
      piece.scale.setScalar(min(1,travel*1.73)+0.05*arc);
      piece.visible=travel>0.014;
    });
    return {left:[-0.229-0.237*show,0.733+0.172*ready,0.758],
      right:[0.697,sheet.position.y-0.017,0.857],turn:0.097+0.104*show,nod:0.07-0.113*show,
      lean:0.057*show,lift:0.04*ready};
  };
}

export function createSpeed() {
  const root=new T.Group();
  root.name='Corino_Speed';
  const materials=matSet();
  const entries=new Map();
  for (const [name,factory] of Object.entries({brainstorm,solved,turbo,launch,sprint,prototype})) {
    const node=group(root,'Corino_'+name);
    node.visible=false;
    entries.set(name,{node,animate:factory(node,materials)});
  }
  let active;
  function update(t,state) {
    const next=entries.get(state);
    if (active!==next) {
      if(active) active.node.visible=false;
      active=next;
      if(active) active.node.visible=true;
    }
    return active ? active.animate(4*phase(t/4)) : null;
  }
  return {root,update};
}
