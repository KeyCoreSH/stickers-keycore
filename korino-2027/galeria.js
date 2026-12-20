(() => {
  const art = Array.from(document.querySelectorAll('.art'));
  // Os lançamentos aparecem primeiro na página. As setas seguem a numeração da coleção.
  const sequence = item => Number(item.href.split('/').pop().split('-')[0]);
  art.sort((a,b) => sequence(a) - sequence(b));
  const modal = document.querySelector('dialog');
  if (!modal || typeof modal.showModal !== 'function') return;

  const picture = modal.querySelector('#picture');
  const title = modal.querySelector('#current');
  const number = modal.querySelector('#counter');
  const download = modal.querySelector('#download');
  let index = 0;

  function select(next) {
    index = (next + art.length) % art.length;
    const item = art[index];
    picture.src = download.href = item.href;
    picture.alt = item.querySelector('img').alt;
    title.textContent = item.closest('article').querySelector('h3').textContent;
    number.textContent = 'Korino 2027  /  ' + String(index + 1).padStart(2, '0') + ' de ' + art.length;
  }

  art.forEach((item, i) => {
    item.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(i);
      modal.showModal();
    });
  });
  modal.querySelector('#prev').addEventListener('click', () => select(index - 1));
  modal.querySelector('#next').addEventListener('click', () => select(index + 1));
  modal.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') select(index - 1);
    if (event.key === 'ArrowRight') select(index + 1);
  });
  modal.addEventListener('click', event => {
    if (event.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) modal.close();
  });
})();
