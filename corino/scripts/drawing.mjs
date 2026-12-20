/**
 * Prancha de construção em SVG. Rode com node scripts/drawing.mjs.
 * A frente usa as Béziers do gerador original. O perfil e as cotas usam a
 * projeção ortogonal dos vértices da pose de repouso, sem a camada de fios.
 */
import {readFile, writeFile} from 'node:fs/promises'
import {Vector3, Box3} from 'three'
import {createAvatar} from '../src/avatar.js'
import {PALETTE} from '../src/plush.js'

const src = await readFile(new URL('./shape.py', import.meta.url), 'utf8')
const control = [...src.split('outline = [')[1].split(']')[0].matchAll(/\((\d+),\s*(\d+)\)/g)]
  .map(([,x,y])=>[(+x-623)/493,(1143-y)/493])
if(control.length !== 46) throw Error('Verifique as 15 curvas de contorno em shape.py.')

const {root, update, dispose} = createAvatar({quality:'model'})
update(0, 'idle', null)
root.updateMatrixWorld(true)
const obj = name => root.getObjectByName(name)
const center = name => obj(name).getWorldPosition(new Vector3())
const bounds = new Box3()
const projected = new Map()
root.traverseVisible(mesh => {
  if(!mesh.isMesh) return
  const pos=mesh.geometry.attributes.position
  const pts=Array.from({length:pos.count}, (_,i)=>
    new Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld))
  projected.set(mesh.name, pts)
  pts.forEach(p=>bounds.expandByPoint(p))
})
const size = bounds.getSize(new Vector3())
const eye = center('Botao0'), gap = center('Botao1').x - eye.x
const fmt = (num,digits=3)=>num.toFixed(digits).replace('.',',')
const round = num=>+num.toFixed(2)
const s=232, y0=747, front=396, profile=936
const px=(n,x=front)=>round(x+n*s), py=n=>round(y0-s*n)
const top=py(bounds.max.y), base=py(bounds.min.y)
const left=px(bounds.min.x), right=px(bounds.max.x)
const back=px(bounds.min.z,profile), face=px(bounds.max.z,profile)
const p=PALETTE
const hex=name=>'#'+obj(name).material.color.getHexString()
const ink='#17293A', line='#28475D', dim='#216671', gray='#526675', rule='#C9D5D9'
const svg=[`<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1148" viewBox="0 0 1800 1148" role="img" aria-labelledby="title description">
<title id="title">Corino | Desenho técnico da KeyCore Tech Hub</title>
<desc id="description">Vista frontal e perfil da pelúcia na mesma escala. A altura é ${fmt(size.y)}, a largura é ${fmt(size.x)} e a profundidade total é ${fmt(size.z)} em unidades de cena. As cores de base aparecem na faixa inferior.</desc>
<defs>
<style>
text{font-family:Inter,Arial,sans-serif;fill:${ink}}
.mono{font-family:"SFMono-Regular","Liberation Mono",Consolas,monospace}
.sub{font-size:16px;letter-spacing:2px;font-weight:700;fill:${dim}}
.note{font-size:18px;fill:${gray}}
.value{font-size:20px;font-weight:700;fill:${dim}}
</style>
<pattern id="grid" width="23.2" height="23.2" patternUnits="userSpaceOnUse" x="${front}" y="${y0}"><path d="M23.2 0H0V23.2" fill="none" stroke="#DBE5E5" stroke-width=".86"/></pattern>
<linearGradient id="logo" x2="1" y2=".65"><stop stop-color="#E80CAB"/><stop offset=".51" stop-color="#7256D4"/><stop offset="1" stop-color="#00BBD1"/></linearGradient>
<linearGradient id="base" x1=".04" x2=".95" y1=".26" y2=".7">
<stop stop-color="${p.iris}"/><stop offset=".52" stop-color="${p.middle}"/><stop offset=".78" stop-color="${p.sky}"/><stop offset="1" stop-color="${p.ice}"/></linearGradient>
<radialGradient id="top" cx=".27" cy=".11" r=".51"><stop stop-color="${p.rose}"/><stop offset="1" stop-color="${p.rose}" stop-opacity="0"/></radialGradient>
<linearGradient id="side" x1=".2" y1=".13" x2=".8" y2=".9"><stop stop-color="${p.rose}"/><stop offset=".46" stop-color="${p.iris}"/><stop offset="1" stop-color="${p.middle}"/></linearGradient>
<radialGradient id="depth" cx=".5" cy=".42" r=".61">
<stop stop-color="white" stop-opacity=".13"/><stop offset=".68" stop-color="white" stop-opacity=".05"/><stop offset="1" stop-color="#334464" stop-opacity=".23"/></radialGradient>
<marker id="arrow" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto-start-reverse"><path d="M0 0L10 4L0 8Z" fill="${dim}"/></marker>
</defs>
<rect width="1800" height="1148" fill="#FCFDFB"/>
<g stroke-linejoin="round" stroke-linecap="round">`]
const put = (...items)=>svg.push(...items)
const path=(d,fill='none',stroke='none',w=1,extra='')=>put(`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`)
const text=(x,y,str,sz=18,weight=400,anchor='start',cls='',more='')=>
  put(`<text x="${x}" y="${y}" font-size="${sz}" font-weight="${weight}" text-anchor="${anchor}" class="${cls}" ${more}>${str}</text>`)
const guide=d=>path(d,'none','#849CA6',1.1)
const measure=(x,y,x2,y2,str,vertical=false)=>{
  path(`M${x} ${y}L${x2} ${y2}`,'none',dim,1.4,'marker-start="url(#arrow)" marker-end="url(#arrow)"')
  const a=(x+x2)/2,b=(y+y2)/2
  text(a,b-12,str,20,700,'middle','mono value',vertical?`transform="rotate(-90 ${a} ${b})"`:'')
}
const ellipse=(x,y,rx,ry,fill,stroke='none',w=1)=>put(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`)

// As interseções horizontais dos triângulos formam o perfil da malha.
// Usar os extremos de cada corte preserva a curvatura da ponta.
function silhouette(name, horizontal, x, step=0.0125) {
  const pts=projected.get(name)
  const idx=obj(name).geometry.index.array
  const b=new Box3().setFromPoints(pts)
  const n=Math.ceil((b.max.y-b.min.y)/step)
  const lo=Array(n+1).fill(Infinity),hi=Array(n+1).fill(-Infinity)
  const k=n/(b.max.y-b.min.y)
  function edge(a,b){
    if(a.y>b.y) return edge(b,a)
    if(a.y===b.y)return
    const y=(a.y-min)*k,z=(b.y-min)*k
    for(let j=Math.ceil(y-1e-8);j<=z+1e-8;j++){
      const v=a[horizontal]+(b[horizontal]-a[horizontal])*(j-y)/(z-y)
      lo[j]=Math.min(lo[j],v)
      hi[j]=Math.max(hi[j],v)
    }
  }
  const min=b.min.y
  for(let i=0;i<idx.length;i+=3){
    const [a,b,c]=[pts[idx[i]],pts[idx[i+1]],pts[idx[i+2]]]
    edge(a,b);edge(b,c);edge(c,a)
  }
  const coords=(v,j)=>[px(v,x),py(min+j/k)]
  return 'M'+lo.map(coords).concat(hi.map(coords).reverse()).join('L')+'Z'
}
function feature(name, side, fill, stroke=line, w=1.8){
  const d=silhouette(name,side?'z':'x',side?profile:front,.0035)
  path(d,fill,stroke,w)
}
const tubes={PeE:p.footL,PeD:p.footR,MaoE:p.left,MaoD:p.right,Barra:p.slash,BracoE:p.left}
const featureColor=(name,side)=>feature(name,side,tubes[name])
// A suavização da malha reduz levemente a ponta. Reenquadre as Béziers
// nos extremos efetivos do volume para alinhar com as linhas de cota.
const bodyBox=new Box3().setFromPoints(projected.get('Chama'))
const original=new Box3()
for(let i=0;i<control.length-1;i+=3){
  for(let j=0;j<=200;j++){
    const t=j/200, u=1-t
    const weights=[u**3,3*t*u*u,3*t*t*u,t**3]
    const interp=k=>weights.reduce((s,w,n)=>s+w*control[i+n][k],0)
    original.expandByPoint(new Vector3(interp(0),interp(1),0))
  }
}
const fit=(v,k)=>bodyBox.min[k]+(v-original.min[k])*
  (bodyBox.max[k]-bodyBox.min[k])/(original.max[k]-original.min[k])
const contour=control.map(([x,y])=>[px(fit(x,'x')),py(fit(y,'y'))])
const headFront='M'+contour[0]+'C'+contour.slice(1).join(' ')+'Z'
const headSide=silhouette('Chama','z',profile)
const baseEye=py(eye.y)
const deltaX=px(-eye.x)-px(eye.x)
text(65,87,'Corino',64,700,'start','','letter-spacing="-3"')
text(295,83,'Desenho técnico',35,500)
text(66,124,'Modelo 3D em repouso   /   Projeções ortogonais na mesma escala',20,400,'start','note')
path('M1551 51H1532L1514 80L1532 109H1551M1560 51H1578L1596 80L1578 109H1560','none','url(#logo)',8)
path('M1550 96L1561 64','none',ink,7)
text(1610,85,'KeyCore',32,700,'start','','letter-spacing="-1.5"')
text(1611,107,'TECH HUB',14,600,'start','','letter-spacing="3"')
path('M65 151H1735M65 850H1735','none',rule,1.6)
text(65,189,'01   VISTA FRONTAL',17,700,'start','sub')
text(756,189,'02   PERFIL',17,700,'start','sub')
text(1275,189,'03   PROPORÇÕES',17,700,'start','sub')
put('<rect x="65" y="211" width="1153" height="619" fill="url(#grid)"/>')
path('M1244 173V826','none',rule,1.25)
path(`M110 ${base}H1207 M155 ${baseEye}H1207 M${front} 219V780 M${profile} 219V780`,'none','#8DA4AD',1.1,'stroke-dasharray="8 6"')
guide(`M83 ${top}H${px(.665)}M83 ${base}H${px(-.33)}`)
measure(97,top,97,base,fmt(size.y)+' u',true)
guide(`M${left} 522V817M${right} 522V817M${back} 527V817M${face} 577V817`)
measure(left,806,right,806,fmt(size.x)+' u')
measure(back,806,face,806,fmt(size.z)+' u')
for(const side of [false,true]){
  const shape=side?headSide:headFront
  if(!side)featureColor('PeD',false)
  if(side) {
    featureColor('BracoE',true)
    feature('Sorriso',true,hex('Sorriso'),'none')
    feature('Botao0',true,hex('Botao0'),'#20171A',1.1)
  }
  featureColor('PeE',side)
  path(shape,side?'url(#side)':'url(#base)')
  if(!side)path(shape,'url(#top)')
  path(shape,'url(#depth)',line,2.4)
  featureColor('Barra',side)
  featureColor('MaoE',side)
  if(!side)featureColor('MaoD',false)
  for(const i of side?[]:[0,1]){
    feature('Botao'+i,side,hex('Botao0'),'#20171A',1.1)
    if(!side){
      feature('Reflexo'+i,false,'#FFFFFF','none')
      feature('Ponto'+i,false,'#FFFFFF','none')
    }
  }
}
const mouthY=py(center('Sorriso').y)
path(`M${front-20} ${mouthY-10.2}Q${front} ${mouthY+10.2} ${front+20} ${mouthY-10.2}`,'none',hex('Sorriso'),5)
guide(`M${front-deltaX/2} ${baseEye+22}v60 M${front+deltaX/2} ${baseEye+22}v60`)
measure(front-deltaX/2,baseEye+73,front+deltaX/2,baseEye+73,fmt(gap))
guide(`M${face-16} ${baseEye}H1192M${profile+4} ${base}H1192`)
measure(1177,baseEye,1177,base,fmt(eye.y-bounds.min.y)+' u',true)

const bodySize=bodyBox.getSize(new Vector3())
const eyeSize=new Box3().setFromPoints(projected.get('Botao0')).getSize(new Vector3())
const angle=Math.atan2(.412,.348)*180/Math.PI
const rows=[
  ['Altura total', fmt(size.y)+' u'],
  ['Largura máxima',fmt(size.x)+' u'],
  ['Profundidade com mãos',fmt(size.z)+' u'],
  ['Profundidade do corpo',fmt(bodySize.z)+' u'],
  ['Distância entre olhos',fmt(gap)+' u'],
  ['Largura do olho',fmt(eyeSize.x)+' u'],
  ['Inclinação da barra',fmt(angle,1)+'°'],
]
rows.forEach(([label,val],i)=>{
  const y=241+i*48
  text(1275,y,label,21,500)
  text(1735,y,val,20,700,'end','mono')
  path(`M1275 ${y+15}H1735`,'none',rule)
})
text(1275,611,'Orientação da barra',23,700)
path('M1277 742H1405M1286 742L1371 641','none','#8396A4',1.2)
path('M1286 742l85 -101','none',line,26)
path('M1286 742l85 -101','none',p.slash,22)
path('M1357 742 A71 71 0 0 0 1332 688','none',dim,1.5)
text(1370,713,fmt(angle,1)+'°',18,600,'start','mono value')
text(1459,653,'A barra sobe da esquerda',18,400,'start','note')
text(1459,680,'para a direita. Gire o modelo',18,400,'start','note')
text(1459,707,'para mudar o olhar sem',18,400,'start','note')
text(1459,734,'espelhar o símbolo.',18,400,'start','note')
text(1275,788,'As cotas usam unidades de cena (u) e excluem',18,400,'start','note')
text(1275,815,'os fios. Cada quadrícula representa 0,1 u.',18,400,'start','note')
text(65,893,'04   PALETA DO MODELO',17,700,'start','sub')
text(1735,893,'Cores de base em sRGB antes da iluminação',18,400,'end','note')
const swatches=[
  ['Coroa',p.rose],['Lilás',p.iris],['Centro',p.middle],['Azul',p.sky],['Ciano',p.ice],['Barra',p.slash],
  ['Mão E',p.left],['Mão D',p.right],['Pé E',p.footL],['Pé D',p.footR],
  ['Olhos',hex('Botao0')],['Boca',hex('Sorriso')],['Língua',hex('Lingua')]
]
swatches.forEach(([label,color],i)=>{
  const x=65+i*129.2
  put(`<rect x="${x}" y="920" width="119" height="59" rx="6" fill="${color}" stroke="#233749" stroke-opacity=".14"/>`)
  text(x,1008,label,19,600)
  text(x,1033,color.toUpperCase(),17,500,'start','mono')
})
path('M65 1060H1735','none',rule,1.5)
text(65,1105,'E indica a esquerda e D, a direita de quem vê o Corino de frente.',17,400,'start','note')
text(1735,1105,'A profundidade do perfil é uma interpretação da referência frontal.',17,400,'end','note')
put('</g></svg>')
const content=svg.join('\n')
if(/Infinity|NaN|undefined/.test(content)) throw Error('Reveja as cotas ou as curvas.')
await writeFile(new URL('../docs/desenho-tecnico.svg',import.meta.url), content)
dispose()
