(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const detail = $('detail'), film = $('film'), canvas = $('model');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const catalog = window.Corino?.catalog || [];
  const byID = new Map(catalog.map(item => [item.id,item]));
  const thumb = id => './thumbs/' + id + '.png';
  const code = id => "corino.setState('" + id + "');";
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const time = seconds => Number(seconds).toLocaleString('pt-BR',{maximumFractionDigits:2}) + ' s';
  const meta = item => item.group + (item.seconds ? ' · ' + time(item.seconds) : '');
  const changeIcon = (btn,name,label) => {
    btn.querySelector('use').setAttribute('href','#'+name);
    btn.title = label;
    btn.setAttribute('aria-label',label);
  };

  function menu(open) {
    $('nav').classList.toggle('visible', open);
    $('menuBtn').setAttribute('aria-expanded',String(open));
    changeIcon($('menuBtn'),open?'close':'menu',open?'Fechar menu':'Abrir menu');
  }
  $('menuBtn').onclick = () => menu(!$('nav').classList.contains('visible'));
  document.addEventListener('click', e => {
    if (!$('menuBtn').contains(e.target) && $('nav').classList.contains('visible')) menu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key==='Escape' && $('nav').classList.contains('visible')) {
      menu(false);
      $('menuBtn').focus();
    }
  });

  let toastTimer;
  function message(text) {
    const toast = $('toast');
    (detail.open ? detail : document.body).append(toast);
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; },2700);
  }
  async function copy(value, confirmation) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const input = document.createElement('textarea');
      input.style.cssText='position:fixed;inset:0 auto auto 0;opacity:0';
      input.value = value;
      const focused = document.activeElement;
      (detail.open ? detail : document.body).append(input);
      input.focus();
      input.select();
      let done = false;
      try {done = document.execCommand('copy');} catch {}
      input.remove();
      focused?.focus({preventScroll:true});
      if (!done) {
        window.prompt('Selecione e copie o conteúdo',value);
        return;
      }
    }
    message(confirmation);
  }

  let app, heroPaused = reduced, heroId = 'wave', turboTimer;
  let scenePaused = reduced, selected = null, filter = '', visible = catalog;
  function pause(value) {
    if (!app) return;
    if (detail.open) scenePaused = value;
    else heroPaused = value;
    app.setPaused(value);
    changeIcon(detail.open ? $('playScene') : $('toggle'),value?'play':'pause',
      value ? 'Reproduzir animação' : 'Pausar animação');
  }
  function show(id,paused) {
    if (!app) return;
    app.setView();
    app.setState(id);
    app.seek(id==='wave' ? 1.15 : paused ? byID.get(id)?.poster || 0 : 0);
    pause(paused);
  }
  function resetBoost() {
    clearTimeout(turboTimer);
    $('boost').setAttribute('aria-pressed','false');
    heroId = 'wave';
  }
  function fallback() {
    app?.dispose();
    app = null;
    canvas.hidden = true;
    $('heroPoster').hidden = false;
    document.querySelector('.heroTools').hidden = true;
    document.querySelector('.frameTools').hidden = true;
    $('staticWarning').hidden = false;
    if (selected) {
      $('scenePoster').src = thumb(selected.id);
      $('scenePoster').hidden = false;
    }
  }
  canvas.addEventListener('webglcontextlost',fallback,{once:true});
  canvas.addEventListener('keydown',e=>{
    if (!app) return;
    const view = app.getView();
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') app.setView(view.yaw+(e.key==='ArrowLeft'?-15:15),view.pitch,view.zoom);
    else if (e.key==='Home') app.setView();
    else if (e.key===' ') pause(!(detail.open ? scenePaused : heroPaused));
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  $('toggle').onclick = () => pause(!heroPaused);
  $('boost').onclick = () => {
    if (heroId==='turbo') {
      resetBoost();
      show('wave',reduced);
    } else {
      heroId='turbo';
      $('boost').setAttribute('aria-pressed','true');
      show('turbo',false);
      turboTimer = setTimeout(() => {
        resetBoost();
        if (!detail.open && !film.open) show('wave',heroPaused || reduced);
      },Math.max(3,byID.get('turbo')?.seconds || 4)*1000);
    }
  };
  $('playScene').onclick = () => pause(!scenePaused);
  $('replay').onclick = () => { app.seek(0);pause(false); };
  $('center').onclick = () => app.setView();
  document.addEventListener('visibilitychange',()=>{
    app?.setPaused(document.hidden || film.open || (detail.open ? scenePaused : heroPaused));
  });

  // Um único contexto WebGL acompanha a cena aberta e volta à capa ao fechar.
  function currentList() {
    return visible.some(s=>s.id===selected?.id) ? visible : catalog;
  }
  function display(item) {
    selected = item;
    const list = currentList();
    const index = list.findIndex(s=>s.id===item.id);
    $('position').textContent = (index+1)+' / '+list.length;
    $('sceneMeta').textContent = meta(item);
    $('sceneName').textContent = item.name;
    $('sceneText').textContent = item.description;
    $('snippet').textContent = code(item.id);
    $('openStudio').href = './Corino-Studio.html#'+item.id;
    $('prev').disabled = $('next').disabled = list.length===1;
    detail.querySelector('.frame').dataset.type = item.group;
    resetBoost();
    if (!detail.open) {
      if (film.open) film.close();
      detail.showModal();
    }
    if (app) {
      if (canvas.parentElement !== $('sceneDock')) $('sceneDock').append(canvas);
      show(item.id,reduced);
    } else {
      $('scenePoster').src = thumb(item.id);
      $('scenePoster').hidden = false;
    }
  }
  function closeScene() {
    if (!detail.open) return;
    detail.close();
    selected = null;
    $('toast').hidden = true;
    if (app) {
      $('heroDock').append(canvas);
      show('wave',heroPaused);
    }
  }
  function leave() {
    closeScene();
    if (history.state?.corinoScene) history.back();
    else history.replaceState(null,'',location.pathname+location.search);
  }
  function route() {
    const item = byID.get(location.hash.slice(1));
    if (item) display(item);
    else closeScene();
  }
  function step(amount) {
    if(!selected) return;
    const list = currentList();
    if (list.length<2) return;
    const i = list.findIndex(x=>x.id===selected.id);
    const next = list[(i+amount+list.length)%list.length];
    history.replaceState(history.state,'','#'+next.id);
    display(next);
  }
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  $('copy').onclick = () => copy(code(selected.id),'Código copiado');
  $('share').onclick = () => copy(location.href,'Link copiado');
  detail.querySelector('.close').onclick = leave;
  detail.addEventListener('cancel',e=>{ e.preventDefault();leave(); });
  detail.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault(); step(e.key==='ArrowLeft'?-1:1);
    }
  });
  window.addEventListener('hashchange',route);

  $('movie').onclick = e=>{
    if(!film.showModal) return;
    e.preventDefault();
    app?.setPaused(true);
    resetBoost();
    film.showModal();
    const player = $('player');
    if (!player.hasAttribute('src')) player.src = $('movie').href;
    player.play().catch(()=>{ /* Os controles nativos ficam disponíveis. */ });
  };
  film.querySelector('.close').onclick = ()=>film.close();
  film.addEventListener('close',()=>{
    $('player').pause();
    $('player').currentTime = 0;
    if(!detail.open) show('wave',heroPaused);
  });
  for (const dialog of [detail,film]) {
    dialog.addEventListener('click',e=>{
      if(e.target===dialog) dialog===detail ? leave() : film.close();
    });
  }

  // Cada miniatura é um PNG local. Nenhum cartão cria um segundo renderizador.
  const featured = [
    'thinking','joy','robot','launch','speaking','hug','coding','turbo',
    'listening','curious','drone','sprint','idle','wave','ai','brainstorm',
    'success','surprise','inspect','prototype','error','sleep','support','solved'
  ];
  const ordered = featured.map(id=>byID.get(id)).filter(Boolean)
    .concat(catalog.filter(item=>!featured.includes(item.id)));
  const entries = ordered.map((item,i)=>{
    const tile = $('card').content.firstElementChild.cloneNode(true);
    const open = tile.querySelector('.open');
    const img = tile.querySelector('img');
    const quick = tile.querySelector('.quick');
    tile.dataset.type = item.group;
    tile.dataset.id = item.id;
    open.href = '#'+item.id;
    open.setAttribute('aria-haspopup','dialog');
    open.setAttribute('aria-label','Ver animação '+item.name);
    img.src = thumb(item.id);
    if (i<4) img.loading='eager';
    tile.querySelector('h3').textContent = item.name;
    tile.querySelector('p').textContent = meta(item);
    quick.title = 'Copiar código de '+item.name;
    quick.setAttribute('aria-label',quick.title);
    quick.onclick = () => copy(code(item.id),'Código copiado');
    open.onclick = e=>{
      if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button!==0) return;
      e.preventDefault();
      history.pushState({corinoScene:true},'','#'+item.id);
      display(item);
    };
    $('grid').append(tile);
    const terms = normalize([item.id,item.name,item.description,item.event,item.group].join(' '));
    return {tile,item,terms};
  });
  function search() {
    const words = normalize($('query').value.trim()).split(/\s+/);
    visible = [];
    for (const {tile,item,terms} of entries) {
      const match = (!filter || item.group===filter) && words.every(word=>terms.includes(word));
      tile.hidden = !match;
      if (match) visible.push(item);
    }
    $('count').textContent = String(visible.length);
    $('results').textContent = visible.length===1 ? 'Uma animação' : visible.length+' animações';
    $('empty').hidden = visible.length>0;
    for(const btn of $('filters').children) btn.setAttribute('aria-pressed',String(btn.dataset.group===filter));
  }
  $('filters').onclick = e=>{
    const button = e.target.closest('[data-group]');
    if(button) { filter=button.dataset.group;search(); }
  };
  $('query').addEventListener('input',search);
  $('clear').onclick = ()=>{
    filter='';$('query').value='';search();$('query').focus();
  };
  search();

  if (!catalog.length) {
    fallback();
    $('empty').innerHTML = '<h3>A galeria não carregou.</h3><a href="./Corino-Preview.mp4">Assistir ao vídeo do Corino</a>';
    return;
  }
  try {
    app = Corino.mount(canvas,{state:'wave',quality:'auto',background:null,paused:true});
    show('wave',reduced);
    $('heroPoster').hidden = true;
  } catch(err) {
    console.warn('Prévia estática do Corino.',err);
    fallback();
  }
  route();
  window.addEventListener('pagehide',e=>{ if(!e.persisted) app?.dispose(); });
})();
