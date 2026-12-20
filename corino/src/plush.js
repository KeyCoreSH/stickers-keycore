// Geometria, paleta e fibras do Corino. Não depende de imagens nem de serviços.
import * as T from 'three';
import {positions,indices} from './shape.js';

export const PALETTE = {
  rose:'#da84b1', iris:'#aa94c4', middle:'#a7b0d9', sky:'#9ac6dd',
  ice:'#90cfdb', slash:'#fffaf6', left:'#c2b4da', right:'#afd3eb',
  footL:'#afa6cb', footR:'#9ac6dc'
};
const V=T.Vector3, C=T.Color;
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
function unpack(s,Type){
  const str=atob(s), bytes=new Uint8Array(str.length);
  for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
  return new Type(bytes.buffer);
}
export function bodyGeometry(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(Float32Array.from(unpack(positions,Int16Array),v=>v/10000),3));
  g.setIndex(new T.BufferAttribute(unpack(indices,Uint16Array),1));
  g.computeVertexNormals();
  return g;
}
export function colorAt(x,y,z) {
  const p=PALETTE;
  const u=x-.53*(y-1.18);
  const c=new C(p.iris).lerp(new C(p.middle),smooth(-.62,.1,u));
  c.lerp(new C(p.sky),smooth(0,.86,u));
  c.lerp(new C(p.ice),smooth(.52,1.24,u)*.86);
  c.lerp(new C(p.rose),smooth(-.40,.29,-x*.71+(y-1.49)*1.34-.31)*smooth(.80,1.7,y)*(1-.97*smooth(-.33,.41,x)));
  return c;
}
export function surface(geometry){
  const temp=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const ray=new T.Raycaster(), dir=new V(0,0,-1);
  return (x,y,offset=0)=>{
    ray.set(new V(x,y,1.8),dir);
    let hit=ray.intersectObject(temp,false)[0];
    if(!hit) throw new Error('Coordenada fora da superfície do Corino: '+x+' '+y);
    return hit.point.z+offset;
  };
}
export function ellipsoid(a,b,c,w=36,h=26){
  return new T.SphereGeometry(1,w,h).scale(a,b,c);
}
export function badgeGeometry(z){
  const path=[];
  for(let j=0;j<=18;j++){
    const t=j/18, x=-.174+.348*t,y=1.364+.412*t;
    path.push(new V(x,y,z(x,y,.035)));
  }
  // Perfil elíptico com duas extremidades arredondadas.
  const c=new T.CatmullRomCurve3(path);
  const rings=36,sides=24,m=c.computeFrenetFrames(rings,false);
  let v=[],f=[],R=.0625;
  for(let i=-6;i<=rings+6;i++){
    const k=Math.max(0,Math.min(i,rings)),a=(i-k)/6*1.562;
    const q=c.getPointAt(k/rings).addScaledVector(m.tangents[k],R*Math.sin(a));
    for(let j=0;j<sides;j++){
      const w=j/sides*Math.PI*2,r=R*Math.cos(a);
      const p=q.clone().addScaledVector(m.normals[k],r*Math.cos(w)).addScaledVector(m.binormals[k],r*Math.sin(w));
      v.push(...p.toArray());
      if(i<rings+6){
        const n=(i+6)*sides+j,l=(i+6)*sides+(j+1)%sides;
        f.push(n,l,n+sides,l,l+sides,n+sides);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(f);
  g.computeVertexNormals();return g;
}
function randGen(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
}
// Amostragem pela área real da superfície. Cada fibra é uma fita afilada.
// A direção dos fios acompanha as duas pontas da chama.
function fibers(geom,count,length,width,seed,isBody){
  const rand=randGen(seed);
  const idx=geom.index.array, {position:pos,normal:nor,color:col}=geom.attributes;
  const cdf=new Float32Array(idx.length/3);
  const a=new V(),b=new V(),c=new V(),p=new V(),n=new V(),d=new V(),edge=new V(),side=new V(),tint=new V();
  let sum=0;
  for(let i=0;i<idx.length;i+=3){
    a.fromBufferAttribute(pos,idx[i]);b.fromBufferAttribute(pos,idx[i+1]);c.fromBufferAttribute(pos,idx[i+2]);
    sum+=b.sub(a).cross(c.sub(a)).length();cdf[i/3]=sum;
  }
  function bary(q,attr,i,u,v,w){
    return q.fromBufferAttribute(attr,idx[i]).multiplyScalar(u)
      .addScaledVector(b.fromBufferAttribute(attr,idx[i+1]),v)
      .addScaledVector(c.fromBufferAttribute(attr,idx[i+2]),w);
  }
  const bent=count>160000, stride=bent?15:9;
  const xyz=new Float32Array(count*stride),rgb=new Float32Array(count*stride),norm=new Float32Array(count*stride);
  const faces=bent?new Uint32Array(count*9):null;
  for(let i=0;i<count;i++){
    const target=rand()*sum;
    let lo=0,hi=cdf.length-1;
    while(lo<hi){let mid=(lo+hi)>>1;if(cdf[mid]<target)lo=mid+1;else hi=mid}
    const k=lo*3, r=Math.sqrt(rand()),u=1-r,v=rand()*r,w=r-v;
    bary(p,pos,k,u,v,w);bary(n,nor,k,u,v,w).normalize();bary(tint,col,k,u,v,w);
    const sweep=isBody?smooth(1.35,1.98,p.y):0;
    const swirl=.25*Math.sin(p.y*37+p.z*57)+.19*Math.sin((p.x+p.y)*104)+.11*Math.sin(p.x*185-n.y*22);
    d.set(n.x*.32+sweep*1.25+swirl+rand()*.56-.28, -.94+sweep*1.48+rand()*.64-.32, n.z*.14+rand()*.65-.325);
    d.addScaledVector(n,-n.dot(d)).normalize();
    side.crossVectors(n,d).normalize();
    const len=length*(.55+rand()*.83+rand()**10*.41), wid=width*(.53+rand()*.83);
    const vary=.62+rand()*.73;
    const l=i*stride;
    edge.copy(p).addScaledVector(n,-.0006).addScaledVector(side,-wid);edge.toArray(xyz,l);
    edge.addScaledVector(side,wid*2).toArray(xyz,l+3);
    edge.copy(p).addScaledVector(n,len*(.17+rand()*.45)).addScaledVector(d,len).toArray(xyz,l+6);
    tint.multiplyScalar(vary*.81);tint.toArray(rgb,l);tint.toArray(rgb,l+3);
    tint.multiplyScalar(1.62).toArray(rgb,l+6);
    n.toArray(norm,l);n.toArray(norm,l+3);n.toArray(norm,l+6);
    if(bent){
      // Duas seções e uma ponta com curvatura própria para cada fio.
      edge.lerp(p,.48).addScaledVector(n,len*.13).addScaledVector(side,len*(rand()-.5)*.25-wid*.61);
      edge.toArray(xyz,l+9);edge.addScaledVector(side,wid*1.22);edge.toArray(xyz,l+12);
      tint.multiplyScalar(.83);tint.toArray(rgb,l+9);tint.toArray(rgb,l+12);
      n.toArray(norm,l+9);n.toArray(norm,l+12);
      const j=i*5;
      faces.set([j,j+1,j+3,j+3,j+1,j+4,j+3,j+4,j+2],i*9);
    }
  }
  const g=new T.BufferGeometry();
  if(bent)g.setIndex(new T.BufferAttribute(faces,1));
  for(const [s,arr] of Object.entries({position:xyz,normal:norm,color:rgb}))g.setAttribute(s,new T.BufferAttribute(arr,3));
  return g;
}
const vertexShader=`
varying vec3 vTint;
uniform vec3 pawL, pawR, footL, footR;
uniform vec2 eyelids;
float spot(vec3 pt, vec3 c, float s) {
  vec3 w=pt-c;
  return exp(-dot(w,w)*s);
}
void main(){
  vec3 n=normalize(normalMatrix*normal);
  float key=max(0.,dot(n,normalize(vec3(-.42,.80,.59)))*.77+.23);
  float back=max(0.,dot(n,normalize(vec3(.52,.72,-.44))));
  float rim=pow(max(0.,1.-abs(n.z)),3.);
  vec3 light=mix(vec3(.34,.342,.399),vec3(1.08,1.03,1.),key);
  light+=vec3(.37,.427,.47)*pow(back,2.);
  light+=vec3(.32,.30,.29)*rim;
  vec3 base=color;
  #ifdef CORE
    float s=0.;
    s+=.88*spot(position,pawL+vec3(.01,-.035,-.143),31.);
    s+=.88*spot(position,pawR+vec3(.01,-.035,-.143),31.);
    s+=.48*spot(position,footL,24.)+.48*spot(position,footR,24.);
    if(position.z>0.){
      vec2 xy=position.xy;
      vec2 a=vec2(-.262,1.069),b=vec2(.272,1.069);
      s+=.87*exp(-dot(xy-a,xy-a)*139.)*eyelids.x+.87*exp(-dot(xy-b,xy-b)*139.)*eyelids.y;
      vec2 h=xy-vec2(-.161,1.337),v=vec2(.348,.412);
      h-=v*clamp(dot(h,v)/dot(v,v),0.,1.);
      s+=.80*exp(-dot(h,h)*131.);
    }
    light*=max(.22,1.-s);
  #endif
  vTint=light*base+rim*vec3(.064,.060,.054);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader=`
varying vec3 vTint;
void main(){
  gl_FragColor=vec4(vTint,1.);
  #include <colorspace_fragment>
}`;
export function furKit(quality){
  const isModel=quality==='model', uniforms={};
  for(let name of ['pawL','pawR','footL','footR']) uniforms[name]={value:new V()};
  uniforms.eyelids={value:new T.Vector2(1,1)};
  const scale={high:1,medium:.52,low:.19,model:0}[quality]??.52;
  const materials=new Map();
  function material(mode,isBody){
    const key=mode+(isBody?'C':'P');
    if(!materials.has(key))materials.set(key, isModel?
      new T.MeshStandardMaterial({vertexColors:true,roughness:.91}):
      new T.ShaderMaterial({uniforms,vertexColors:true,defines:isBody?{CORE:1}:{},
        side:mode==='hair'?T.DoubleSide:T.FrontSide,vertexShader,fragmentShader}));
    return materials.get(key);
  }
  function plush(name,geom,palette,amount,length,seed=12){
    const isBody=typeof palette==='function',v=geom.attributes.position,co=new Float32Array(v.count*3);
    const tint=isBody?null:new C(palette);
    for(let i=0;i<v.count;i++){
      let color=isBody?palette(v.getX(i),v.getY(i),v.getZ(i)):tint;
      color.toArray(co,i*3);
    }
    geom.setAttribute('color',new T.BufferAttribute(co,3));
    const o=new T.Mesh(geom,material('base',isBody));o.name=name;
    if(scale){
      const strands=fibers(geom,Math.floor(amount*scale),length,.00215/Math.sqrt(scale),seed,isBody);
      const hairs=new T.Mesh(strands,material('hair',isBody));hairs.name=name+'_Fibras';hairs.userData.noExport=true;o.add(hairs);
    }
    return o;
  }
  return {plush,uniforms};
}
