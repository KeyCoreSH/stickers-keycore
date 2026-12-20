import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {marked} from 'marked'
import {catalog} from '../src/catalog.js'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const out='public'
fs.mkdirSync(out,{recursive:true})
fs.cpSync('site',out,{recursive:true})
const repo='https://github.com/KeyCoreSH/stickers-keycore/'
const gh=repo+'blob/main/corino/'
for(const a of catalog)assert(fs.existsSync(out+'/thumbs/'+a.id+'.png'),a.id)
for(const file of ['dist/Corino.glb','dist/corino.min.js','dist/Corino-Studio.html','dist/THREE-LICENSE.txt','docs/desenho-tecnico.svg','docs/paleta.json','LICENSE','skills/corino-animations/references/animations.json'])fs.copyFileSync(file,out+'/'+path.basename(file))
fs.cpSync('assets',out+'/assets',{recursive:true,filter:p=>!p.endsWith('.glb')&&!p.endsWith('.blend')&&!p.includes('renders/')})
const skill=path.resolve(out,'corino-animations.zip')
fs.rmSync(skill,{force:true})
execFileSync('zip',['-q','-X','-r',skill,'corino-animations','-x','*/__pycache__/*'],{cwd:'skills'})
const sections=[
  ['inicio','Guia rápido','README.md'],['processo','Do papel ao 3D','docs/PROCESSO.md'],
  ['identidade','Desenho e paleta','docs/IDENTIDADE.md'],['voz','Personalidade','docs/PERSONALIDADE.md'],
  ['agente','Eventos e skill','docs/AGENTE.md'],['integracao','HTML e React','examples/README.md'],
  ['video','Vídeo e Blender','docs/VIDEO.md'],['contribuir','Novas animações','CONTRIBUTING.md'],
  ['licencas','Licenças','LICENCAS.md'],['downloads','Downloads',null]
]
function rewrite(url,file){
  if(/^https?:|^#/.test(url))return url
  const rel=path.posix.normalize(path.posix.join(path.posix.dirname(file),url))
  const topic=sections.find(s=>s[2]===rel)
  if(topic)return '#'+topic[0]
  if(rel==='docs/desenho-tecnico.svg')return './desenho-tecnico.svg'
  if(rel.startsWith('assets/')||rel==='LICENSE')return './'+rel
  if(rel==='dist/THREE-LICENSE.txt')return './THREE-LICENSE.txt'
  if(rel.endsWith('/animations.json'))return './animations.json'
  return gh+rel
}
const docs=sections.map(([id,title,file])=>{
  let body=''
  if(file){
    body=marked.parse(fs.readFileSync(file,'utf8')).replace(/(href|src)="([^"]+)"/g,(_,key,url)=>key+'="'+rewrite(url,file)+'"')
    body=body.replaceAll('<table>','<div class="table"><table>').replaceAll('</table>','</table></div>').replaceAll('<img ','<img loading="lazy" ')
    if(id==='identidade')body=body.replace('</h1>','</h1><a href="./desenho-tecnico.svg" target="_blank"><img src="./desenho-tecnico.svg" alt="Vistas frontal e lateral do Corino com as cotas da malha"></a>')
  }else{
    body=`<h1>Baixe o Corino</h1>
    <p>Abra o estúdio para animar o personagem ou use os arquivos no seu próprio projeto.</p>
    <div class="assets"><a href="Corino-Studio.html" download>Estúdio offline</a><a href="corino.min.js" download>SDK para web</a><a href="corino-animations.zip" download>Skill</a><a href="animations.json" download>Catálogo JSON</a><a href="Corino.glb" download>GLB leve</a><a href="desenho-tecnico.svg" download>Desenho técnico</a><a href="assets/Corino-Transparente.png" download>PNG transparente</a><a href="Corino-Preview.mp4" download>Vídeo MP4</a></div>
    <h2>Produção em 3D</h2><p>O pacote reúne a cena do Blender, o modelo com pelúcia geométrica, o GLB leve, o PNG transparente e as instruções de vídeo. Os dois modelos têm 12 clipes. Para acessar as 24 animações com objetos use o estúdio ou o SDK.</p>
    <div class="assets"><button id="production">Baixar pacote de produção · 64 MB</button></div><p role="status" id="progress"></p>
    <p>O navegador reúne as partes e verifica o arquivo antes de salvá-lo. A cena também pode ser gerada a partir dos <a href="#video">scripts de produção</a>.</p>
    <h2>Créditos</h2><p>O código usa MIT e o material criativo usa CC BY 4.0. Veja <a href="#licencas">como creditar a KeyCore</a>.</p>`
  }
  return '<article data-page="'+id+'"><span class="k">Corino / '+title+'</span>'+body+'</article>'
}).join('\n')
const nav=sections.map(([id,label])=>'<a href="#'+id+'">'+label+'</a>').join('')
const page=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Guia do Corino 3D | KeyCore</title><link rel="icon" href="./thumbs/wave.png"><link rel="stylesheet" href="./guia.css"></head><body>
<header><a href="./"><img src="./thumbs/wave.png" alt="">Corino</a><a href="./Corino-Studio.html">Abrir estúdio ↗</a></header>
<main><aside><nav aria-label="Seções do guia">${nav}<a href="./">← Galeria</a><a href="${repo}tree/main/corino">GitHub ↗</a></nav></aside><div style="min-width:0">${docs}</div></main>
<footer>KeyCore Tech Hub · Corino 3D</footer>
<script>function route(){
 const pages=[...document.querySelectorAll('article')];
 const page=pages.find(p=>p.dataset.page===location.hash.slice(1))||pages[0];
 pages.forEach(p=>p.hidden=p!==page);
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+page.dataset.page));
 document.title=page.querySelector('h1').textContent+' | KeyCore';
 window.scrollTo(0,0);
}addEventListener('hashchange',route);route()</script><script src="./production.js"></script></body></html>`
fs.writeFileSync(out+'/guia.html',page)
for(const a of [page,fs.readFileSync(out+'/index.html','utf8')]){
  for(const [,url] of a.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(!url.startsWith('http')&&!url.startsWith('#'))assert(fs.existsSync(path.join(out,url.split('#')[0])),url)
  }
}
console.log('Galeria pronta em public com',catalog.length,'cenas e',sections.length,'seções.')
