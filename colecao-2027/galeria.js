(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const paths = {
    save:'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z',
    down:'M12 3v17m-7-7 7 7 7-7', up:'M12 21V4m-7 7 7-7 7 7',
    download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
    left:'M20 12H4m7-7-7 7 7 7', right:'M4 12h16m-7-7 7 7-7 7',
    search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 5.5 5.5',
    print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
    sticker:'M21 12a9 9 0 1 0-9 9q4-1 9-9ZM12 21v-5a4 4 0 0 1 4-4h5',
    card:'M9 5h11v16H9zM9 17l-4 1L2 4l12-2 .5 3M14.5 10l2.3 3-2.3 3-2.3-3z',
    close:'M6 6l12 12M6 18 18 6', external:'M6 18 18 6M7 6h11v11',
    flip:'M3 8a10 10 0 0 1 17-1l1 2m0-6v6h-6M21 16A10 10 0 0 1 4 17l-1-2m0 6v-6h6',
    all:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    check:'M5 13l4 4L20 6'
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
  document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML=icon(el.dataset.icon));
  const escape = s => String(s).replace(/[&<>"']/g, v => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const current = window.KEYCORE_2027;
  const deck = current.filter(i=>i.kind==='card');
  const legacy = window.KEYCORE_STICKERS_DATA.stickers.map(i=>({
    ...i,kind:'legacy',title:i.titulo,group:i.colecaoNome,src:i.thumb,alt:i.titulo
  }));
  const raw = 'https://raw.githubusercontent.com/KeyCoreSH/stickers-keycore/main/';
  const key = 'keycore:album:2027';
  let album = new Set();
  let storageOK=true;
  try {
    const ids = JSON.parse(localStorage.getItem(key)||'[]');
    if (Array.isArray(ids)) album=new Set(ids.filter(id=>current.some(i=>i.id===id)));
  } catch { storageOK=false; }
  let page='edition', type='sticker', group='', shown=[], feature=0;
  let detailList=[], index=0, busy=false, toastTimer;
  const dialog=$('#detail'), grid=$('#grid'), search=$('#search');
  const counts = list=>list.length+' '+(list.length===1?'peça':'peças');
  const toggleLabel = item => (album.has(item.id)?'Remover do álbum':'Guardar no álbum')+' · '+item.title;
  const saveButton = item => `<button class="save icon" data-save="${item.id}" aria-pressed="${album.has(item.id)}" aria-label="${escape(toggleLabel(item))}" title="${escape(toggleLabel(item))}">${icon('save')}</button>`;
  const albumItems = ()=>current.filter(i=>album.has(i.id));
  function notice(message,hold=false) {
    clearTimeout(toastTimer);
    const target=dialog.open?$('#detail-status'):$('#status');
    target.hidden=false;
    target.textContent=message;
    if (!hold) toastTimer=setTimeout(()=>{target.hidden=true;target.textContent=''},3300);
  }

  // Cada destaque navega pelo baralho inteiro.
  const features=[[10,3,1],[2,5,8],[9,7,6],[4,11,12]];
  function rotate(n) {
    feature=(n+features.length)%features.length;
    $('#fan').innerHTML=features[feature].map(num=>{
      const item=deck[num-1];
      return `<button class="feature" data-card="${num}" aria-label="Ver carta ${item.title}"><img src="${item.src}" width="252" height="352" alt="${item.alt}"></button>`;
    }).join('');
    $('#dots').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===feature));
  }
  $('#dots').innerHTML=features.map((_,i)=>`<button data-dot="${i}" aria-label="Destaque ${i+1}"></button>`).join('');
  $('#dots').onclick=e=>{if(e.target.matches('button')) rotate(+e.target.dataset.dot)};
  $('#next-feature').onclick=()=>rotate(feature+1);
  $('#prev-feature').onclick=()=>rotate(feature-1);
  $('#fan').onclick=e=>{
    const el=e.target.closest('[data-card]');
    if(el) showItem(deck,+el.dataset.card-1);
  };
  const waves=Array.from({length:43},(_,i)=>
    `<path d="M ${i*14-150} 820 C ${610-i*11} ${320+i*13} ${-5+i*15} ${30+i*11} ${460+i*9} ${122+i*8} S ${965-i*6} ${-215+i*22} ${1230+i*9} ${i*12-240}"/>`).join('');
  $('.contours').innerHTML=`<svg viewBox="0 0 1100 740" fill="none" stroke="#68787d" stroke-width="1" preserveAspectRatio="none">${waves}</svg>`;
  rotate(0);

  function scope() {
    return page==='album'?albumItems():page==='legacy'?legacy:current;
  }
  function updateHeader() {
    $('#saved-count').textContent=album.size;
    for(const [node,p] of [['#home-link','edition'],['#legacy-link','legacy'],['#album-link','album']]){
      if(p===page) $(node).setAttribute('aria-current','page');
      else $(node).removeAttribute('aria-current');
    }
    $('#hero').hidden=page!=='edition';
    const intro=$('#section-intro');
    intro.hidden=page==='edition';
    if(page==='album') intro.innerHTML=`<div class="eyebrow">Coleção 2027</div><h1>Meu álbum</h1><p>${album.size} de 36 peças. ${storageOK?'Sua seleção fica salva neste navegador.':'A seleção só ficará disponível nesta aba.'}</p>`;
    if(page==='legacy') intro.innerHTML=`<div class="eyebrow">Acervo 2026</div><h1>Adesivos originais</h1><p>Explore as 146 artes das dez coleções anteriores. Abra uma peça para comparar o original e a restauração em alta resolução.</p>`;
  }
  function buildTabs(){
    const items=scope();
    const tabs=page==='album'?[['all','Tudo'],['sticker','Adesivos'],['card','Cartas']]:[['sticker','Adesivos'],['card','Cartas colecionáveis']];
    $('#types').innerHTML=page==='legacy'?'':tabs.map(([k,label])=>`<button class="type" data-type="${k}" aria-pressed="${k===type}">${icon(k)}${label}<span>${items.filter(i=>k==='all'||i.kind===k).length}</span></button>`).join('');
    search.placeholder=type==='card'?'Buscar cartas':type==='sticker'?'Buscar adesivos':type==='legacy'?'Buscar no acervo':'Buscar no álbum';
    $('#download').hidden=$('#print').hidden=page==='legacy';
    const groups=[...new Set(items.filter(i=>type==='all'||i.kind===type).map(i=>i.group))];
    if(!groups.includes(group)) group='';
    $('#filters').innerHTML=groups.length<2?'':['',...groups].map((g,i)=>
      `<button class="pill" data-group="${escape(g)}" aria-pressed="${group===g}">${escape(g || (type==='card'||type==='all'?'Todas':'Todos'))}</button>`).join('');
    drawGrid();
  }
  function tile(item,n) {
    const {id,title,kind,src,alt}=item;
    const open=`<button class="open" data-open="${n}" aria-label="Ver ${escape(title)}"><img loading="lazy" src="${src}" alt="${escape(alt)}"></button>`;
    if(kind==='card') return `<article class="card-art">${open}<div class="meta">
      <span class="tag" style="--tint:${item.color}">${item.rarity}</span>${saveButton(item)}</div></article>`;
    const old=kind==='legacy';
    const download=old?`<a href="${raw+item.after}" class="icon" target="_blank" rel="noopener" aria-label="Abrir PNG em alta resolução de ${id}">${icon('external')}</a>`:
      `<button class="icon" data-png="${n}" title="Baixar PNG" aria-label="Baixar PNG de ${escape(title)}">${icon('download')}</button>`;
    return `<article class="tile"><span class="tile-id">${old?id:'#'+id.slice(1)}</span>${open}${old?'':saveButton(item)}
      <div class="meta"><button class="name" data-open="${n}">${escape(title)}<small>${escape(item.group)}</small></button>${download}</div></article>`;
  }
  function drawGrid(){
    const terms=norm(search.value.trim()).split(/\s+/);
    shown=scope().filter(item=>{
      if(type!=='all' && item.kind!==type || group && item.group!==group) return false;
      const contents=norm([item.id,item.group,item.title,item.alt,item.tags,item.tech,item.rarity,item.story].join(' '));
      return terms.every(t=>contents.includes(t));
    });
    $('#summary').textContent=counts(shown);
    grid.innerHTML=shown.map(tile).join('');
    $('#empty').hidden=!!shown.length;
    $('#print').disabled=$('#download').disabled=!shown.length;
    if(!shown.length) $('#empty').innerHTML=page==='album'&&!album.size?
      '<h2>Seu álbum está vazio</h2><p>Use o marcador nas peças da coleção 2027 para guardá-las aqui.</p><a class="primary" href="#adesivos">Explorar coleção</a>':
      '<h2>Nenhuma peça encontrada</h2><p>Tente buscar pelo nome ou número da peça.</p><button class="primary" id="clear">Limpar filtros</button>';
  }
  function route(scroll=true) {
    if(dialog.open) dialog.close();
    const hash=location.hash;
    page=hash==='#album'?'album':hash==='#acervo'?'legacy':'edition';
    type=page==='legacy'?'legacy':page==='album'?'all':hash==='#cartas'?'card':'sticker';
    group='';search.value='';
    updateHeader();buildTabs();
    if(scroll) {
      if(['#adesivos','#cartas','#catalogo'].includes(hash)) $('#catalogo').scrollIntoView();
      else window.scrollTo(0,0);
    }
  }
  window.addEventListener('hashchange',()=>route());
  for(const link of document.querySelectorAll('a[href^="#"]')){
    link.onclick=e=>{if(location.hash===link.hash){e.preventDefault();route()}};
  }
  $('#types').onclick=e=>{
    const b=e.target.closest('[data-type]');
    if(!b || type===b.dataset.type)return;
    type=b.dataset.type;
    if(page==='edition') history.replaceState(null,'',type==='card'?'#cartas':'#adesivos');
    group='';search.value='';buildTabs();
  };
  $('#filters').onclick=e=>{
    const b=e.target.closest('[data-group]');
    if(!b)return;
    group=b.dataset.group;
    for(const t of $('#filters').children) t.setAttribute('aria-pressed',t===b);
    drawGrid();
  };
  search.oninput=drawGrid;
  $('#empty').onclick=e=>{
    if(e.target.id==='clear'){group='';search.value='';if(page==='album')type='all';buildTabs();search.focus()}
  };
  function mark(id){
    if(album.has(id)) album.delete(id); else album.add(id);
    try {localStorage.setItem(key,JSON.stringify([...album]));storageOK=true}
    catch {storageOK=false;notice('Sem acesso ao armazenamento. A seleção ficará só nesta aba.')}
    updateHeader();
    if(page==='album')buildTabs();
    else grid.querySelectorAll('[data-save]').forEach(b=>{
      if(b.dataset.save!==id)return;
      b.setAttribute('aria-pressed',album.has(id));
      b.title=toggleLabel(current.find(i=>i.id===id));b.setAttribute('aria-label',b.title);
    });
    if(dialog.open) {
      const b=$('.mark'); b.setAttribute('aria-pressed',album.has(id));
      b.innerHTML=icon('save')+(album.has(id)?'No álbum':'Guardar');
      b.title=album.has(id)?'Remover do álbum':'Guardar no álbum';
    }
  }
  grid.onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.dataset.save) mark(btn.dataset.save);
    if('open' in btn.dataset) showItem(shown,+btn.dataset.open);
    if('png' in btn.dataset) png(shown[+btn.dataset.png]);
  };

  function compare(item) {
    return `<div class="legend"><span>Original</span><span>Restaurado</span></div>
      <div class="compare" style="--position:50%">
        <img alt="Restauração de ${escape(item.title)}" src="${raw+item.after}">
        <img alt="Original de ${escape(item.title)}" src="${raw+item.before}">
      </div>
      <input type="range" min="0" max="100" value="50" aria-label="Comparar original e restauração">
      <button id="contrast" class="flip">Usar fundo claro</button>`;
  }
  function showItem(list,pos){
    detailList=list;
    index=(pos+list.length)%list.length;
    const item=list[index], {id,kind,src,back,title,alt}=item;
    const card=kind==='card', old=kind==='legacy', svg=src.endsWith('.svg');
    const art=old?compare(item):card?
      `<button class="flipper" aria-label="Virar carta" aria-pressed="false"><img class="front" src="${src}" alt="${escape(alt)}"><img class="reverse" src="${back}" alt="Verso de ${title}"></button>
       <button class="flip" id="flip">${icon('flip')}Ver verso</button>`:
      `<img src="${src}" alt="${escape(alt)}">`;
    const info=card?
      `<div class="tag" style="--tint:${item.color}">${item.rarity} · 63 × 88 mm</div><h3>${item.tech}</h3><p>${item.story}</p>`:
      old?`<p>Original · ${item.origW} × ${item.origH} px<br>Restaurado · ${item.enhW} × ${item.enhH} px</p>`:
      `<p>${escape(alt)}</p><h3>${svg?'Vetor SVG e PNG':'PNG transparente'}</h3><p>Impressão de até 50 mm na cartela A4.</p>`;
    const links=old?
      `<a class="primary" target="_blank" rel="noopener" href="${raw+item.after}">Abrir PNG HD${icon('external')}</a>
       <a class="secondary" target="_blank" rel="noopener" href="${raw+item.before}">Original${icon('external')}</a>`:
      `<button class="primary" id="item-download">${icon('download')}${card?'Frente e verso':'Baixar PNG'}</button>
      ${svg?`<a class="secondary" href="${src}" download="KeyCore-2027-${id}.svg">Baixar SVG</a>`:''}
      <button class="secondary mark" title="${album.has(id)?'Remover do álbum':'Guardar no álbum'}" aria-pressed="${album.has(id)}">${icon('save')}${album.has(id)?'No álbum':'Guardar'}</button>
      <button class="secondary" id="item-print">${icon('print')}Imprimir</button>`;
    const previous=document.activeElement?.id;
    $('#viewer').innerHTML=`<div class="art-panel">${art}</div>
      <div class="details"><div class="eyebrow">${id} · ${escape(item.group)}</div>
        <h2 id="detail-name">${escape(title)}</h2>${info}<div class="actions">${links}</div>
        <div class="detail-nav"><span>${index+1} de ${list.length}</span>
        ${list.length>1?`<button class="round" id="prev" aria-label="Peça anterior">${icon('left')}</button>
        <button class="round" id="next" aria-label="Próxima peça">${icon('right')}</button>`:''}</div>
      </div>`;
    if(list.length>1){
      $('#prev').onclick=()=>showItem(list,index-1);
      $('#next').onclick=()=>showItem(list,index+1);
    }
    if(old){
      $('.art-panel input').oninput=e=>$('.compare').style.setProperty('--position',e.target.value+'%');
      $('#contrast').onclick=e=>e.currentTarget.textContent=$('.compare').classList.toggle('light')?'Usar fundo escuro':'Usar fundo claro';
      document.querySelectorAll('.compare img').forEach(img=>img.onerror=()=>notice('Não foi possível carregar a imagem do GitHub. Tente abrir o PNG pelo link.'));
    } else {
      $('.mark').onclick=()=>mark(id);
      $('#item-download').onclick=()=>card?zip([item],id):png(item);
      $('#item-print').onclick=()=>window.imprimirColecao([item]);
    }
    if(card){
      $('.flipper').onclick=$('#flip').onclick=()=>{
        const turned=$('.flipper').classList.toggle('turned');
        $('.flipper').setAttribute('aria-pressed',turned);
        $('#flip').innerHTML=icon('flip')+(turned?'Ver frente':'Ver verso');
      };
    }
    if(!dialog.open) dialog.showModal();
    else if(previous==='prev'||previous==='next') $('#'+previous)?.focus();
    dialog.scrollTop=0;
  }
  $('#close').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog) dialog.close()};
  dialog.onkeydown=e=>{
    if(e.target.matches('input'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      showItem(detailList,index+(e.key==='ArrowLeft'?-1:1));
    }
  };
  const failed=()=>notice(location.protocol==='file:'?'Use a galeria online para baixar os arquivos.':'Falha ao preparar o arquivo. Confira a conexão e tente novamente.');
  async function png(item){
    try{await window.baixarPNG(item.src,'KeyCore-2027-'+item.id)}
    catch{failed()}
  }
  async function zip(items,name) {
    if(busy)return notice('Já existe um download em preparação.');
    busy=true;
    try{
      await window.baixarColecao(items,'KeyCore-2027-'+name,(n,total)=>notice('Preparando ZIP · '+n+' de '+total,true));
      notice('ZIP pronto · '+counts(items));
    }catch{failed()}
    finally{busy=false}
  }
  $('#pack').onclick=()=>zip(current,'Recife-em-Codigo');
  $('#download').onclick=()=>zip(shown,page==='album'?'Album':type==='sticker'?'Adesivos':'Cartas');
  $('#print').onclick=()=>window.imprimirColecao(shown);
  route(!!location.hash);
})();
