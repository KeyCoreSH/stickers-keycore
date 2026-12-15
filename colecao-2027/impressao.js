// A prévia vive em outra aba para que o catálogo continue com os mesmos filtros.
(() => {
  const A4 = { width: 210, height: 297 };
  const card = { width: 63, height: 88, gapX: 8, gapY: 6 };
  const sticker = { width: 50, height: 50, gapX: 46, gapY: 42 };

  const template = `
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Impressão | KeyCore 2027</title>
      <style>
        * { box-sizing: border-box }
        body { margin: 0; background: #11161b; color: #f4f5f3; font: 16px/1.5 Manrope, system-ui, sans-serif }
        header { padding: 24px 16px; background: #070b0e }
        .tools, main { width: min(100%, 210mm); margin: auto }
        h1 { margin: 0; font-size: 24px; letter-spacing: -.04em }
        h1 span { color: #cbff2e }
        p { color: #c4c6c7; margin: 12px 0 }
        nav, .actions { display: flex; gap: 10px; flex-wrap: wrap; align-items: center }
        nav { margin-top: 16px }
        button { background: #151c25; border: 1px solid #454b55; color: inherit; border-radius: 32px; padding: 10px 16px; font: inherit; cursor: pointer }
        button[aria-pressed="true"] { border-color: #cbff2e; color: #cbff2e }
        button:focus-visible { outline: 3px solid #00c8f4; outline-offset: 3px }
        button:disabled { opacity: .5; cursor: wait }
        #print { background: #cbff2e; color: #070b0e; border: none; font-weight: 700 }
        #status { font-size: 14px }
        #status.error { color: #ffa9aa }
        h2 { font-size: 14px; margin: 18px 0 8px; text-align: center }
        article:last-child { margin-bottom: 24px }
        .sheet { position: relative; aspect-ratio: 210 / 297; background: white }
        .art { position: absolute; margin: 0 }
        img, svg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain }
        svg { overflow: visible }
        @page { size: A4 portrait; margin: 0 }
        @media print {
          header, h2 { display: none }
          body { background: white; print-color-adjust: exact; -webkit-print-color-adjust: exact }
          main { width: 210mm }
          /* A sobra de 1 mm evita páginas em branco por arredondamento do A4. */
          article { height: 296mm; overflow: hidden }
          article:last-child { margin: 0 }
          article + article { break-before: page }
          .sheet { width: 210mm; height: 297mm }
        }
      </style>
    </head>
    <body>
      <header>
        <div class="tools">
          <h1>KeyCore <span>2027</span> · Prévia de impressão</h1>
          <nav aria-label="Escolha o lote para imprimir"></nav>
          <p>Use papel A4 em retrato, escala de 100%, sem margens e sem cabeçalhos ou rodapés. <span id="guide"></span></p>
          <div class="actions">
            <button id="print" disabled>Imprimir</button>
            <button id="close">Fechar</button>
            <span id="status" role="status"></span>
          </div>
        </div>
      </header>
      <main></main>
    </body>`;

  // As marcas de 2 mm ficam 0,75 mm fora da arte, inclusive entre duas cartas.
  const marks = `<svg aria-hidden="true" viewBox="0 0 63 88" fill="none" stroke="#111" stroke-width=".16">
    <path d="M-2.75 0h2 M0 -2.75v2 M63 -2.75v2 M63.75 0h2 M-2.75 88h2 M0 88.75v2 M63 88.75v2 M63.75 88h2"/>
  </svg>`;

  function addArt(sheet, item, index, reverse) {
    const doc = sheet.ownerDocument;
    const format = item.kind === 'card' ? card : sticker;
    const { width, height, gapX, gapY } = format;
    // A virada na borda longa troca as colunas, nunca espelha a ilustração.
    const column = reverse ? 1 - index % 2 : index % 2;
    const row = Math.floor(index / 2);
    const x = (A4.width - 2 * width - gapX) / 2 + column * (width + gapX);
    const y = (A4.height - 3 * height - 2 * gapY) / 2 + row * (height + gapY);
    const frame = doc.createElement('div');
    frame.className = 'art';
    Object.assign(frame.style, {
      left: x / A4.width * 100 + '%', top: y / A4.height * 100 + '%',
      width: width / A4.width * 100 + '%', height: height / A4.height * 100 + '%'
    });
    if (format === card) frame.innerHTML = marks;
    const img = doc.createElement('img');
    img.alt = reverse ? 'Verso de ' + item.title : item.title;
    frame.append(img);
    sheet.append(frame);
    return new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error(img.alt));
      const src = reverse ? item.back : item.src;
      if (!src) return reject(new Error(img.alt));
      img.src = new URL(src, document.baseURI).href;
    });
  }

  window.imprimirColecao = function (items) {
    if (!Array.isArray(items) || !items.length || items.some(i => !['card', 'sticker'].includes(i?.kind))) {
      window.alert('Selecione cartas ou adesivos para imprimir.');
      return false;
    }
    let win;
    try {
      win = window.open('', '_blank');
    } catch {
      win = null;
    }
    if (!win || win.closed) {
      window.alert('Permita a abertura de pop-ups neste site e tente imprimir novamente.');
      return false;
    }
    win.opener = null;
    const doc = win.document;
    doc.open();
    doc.write('<!doctype html><html lang="pt-BR">' + template + '</html>');
    doc.close();
    const main = doc.querySelector('main');
    const nav = doc.querySelector('nav');
    const guide = doc.getElementById('guide');
    const print = doc.getElementById('print');
    const status = doc.getElementById('status');

    const batches = [
      { name: 'Cartas', items: items.filter(i => i.kind === 'card' && i.back), duplex: true },
      { name: 'Cartas sem verso', items: items.filter(i => i.kind === 'card' && !i.back) },
      { name: 'Adesivos', items: items.filter(i => i.kind === 'sticker') }
    ].filter(batch => batch.items.length);

    let revision = 0;
    async function preview(batch) {
      const current = ++revision;
      main.replaceChildren();
      print.disabled = true;
      status.className = '';
      status.textContent = 'Carregando artes…';
      for (const button of nav.children) button.setAttribute('aria-pressed', button.textContent === batch.name);
      guide.textContent = batch.duplex
        ? 'Ative a impressão frente e verso pela borda longa. Teste a primeira folha antes de cortar nas marcas. Cada carta mede 63 × 88 mm.'
        : 'Imprima em apenas um lado da folha.' + (batch.name === 'Adesivos' ? ' Use papel adesivo e recorte pelo contorno de cada peça. O maior lado mede até 50 mm.' : '');
      if (batches.length > 1) guide.textContent += ' Imprima cada lote separadamente.';

      const loading = [];
      for (let start = 0; start < batch.items.length; start += 6) {
        const group = batch.items.slice(start, start + 6);
        for (const reverse of batch.duplex ? [false, true] : [false]) {
          const page = doc.createElement('article');
          const heading = doc.createElement('h2');
          heading.textContent = batch.name + ' · Folha ' + (start / 6 + 1) +
            (batch.duplex ? (reverse ? ' · Verso' : ' · Frente') : '');
          const sheet = doc.createElement('div');
          sheet.className = 'sheet';
          page.append(heading, sheet);
          main.append(page);
          group.forEach((item, index) => loading.push(addArt(sheet, item, index, reverse)));
        }
      }
      try {
        await Promise.all(loading);
        if (current !== revision || win.closed) return;
        status.textContent = main.childElementCount === 1 ? '1 página pronta' : main.childElementCount + ' páginas prontas';
        print.disabled = false;
      } catch (error) {
        if (current !== revision || win.closed) return;
        status.className = 'error';
        status.textContent = 'Falha ao carregar ' + error.message + '. Feche a prévia e tente novamente.';
      }
    }

    if (batches.length > 1) {
      for (const batch of batches) {
        const button = doc.createElement('button');
        button.textContent = batch.name;
        button.onclick = () => preview(batch);
        nav.append(button);
      }
    } else {
      nav.remove();
    }
    doc.getElementById('close').onclick = () => win.close();
    print.onclick = () => {
      try {
        win.focus();
        win.print();
      } catch {
        status.textContent = 'Use a opção Imprimir do navegador para continuar.';
      }
    };
    preview(batches[0]);
    return true;
  };
})();
