(() => {
  'use strict';

  const encoder = new TextEncoder();
  const crcTable = new Uint32Array(256);
  for (let i = 0; i < crcTable.length; i++) {
    let c = i;
    for (let bit = 0; bit < 8; bit++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
    crcTable[i] = c;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    return (crc ^ 0xffffffff) >>> 0;
  }

  // ZIP clássico, método STORE. Cada arquivo mantém os bytes da arte exportada.
  function createZip() {
    const files = [];
    const directory = [];
    const now = new Date();
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    let offset = 0;
    let directorySize = 0;

    async function add(path, blob) {
      const name = encoder.encode(path);
      const checksum = crc32(new Uint8Array(await blob.arrayBuffer()));
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true); // Nomes em UTF-8
      local.setUint16(10, time, true);
      local.setUint16(12, date, true);
      local.setUint32(14, checksum, true);
      local.setUint32(18, blob.size, true);
      local.setUint32(22, blob.size, true);
      local.setUint16(26, name.length, true);
      files.push(local, name, blob);

      const entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014b50, true);
      entry.setUint16(4, 20, true);
      // Versão mínima, flags, método, horário, CRC e tamanhos são idênticos.
      new Uint8Array(entry.buffer).set(new Uint8Array(local.buffer, 4), 6);
      entry.setUint32(42, offset, true);
      directory.push(entry, name);
      offset += local.byteLength + name.length + blob.size;
      directorySize += entry.byteLength + name.length;
    }

    function finish() {
      const end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true);
      end.setUint16(8, directory.length / 2, true);
      end.setUint16(10, directory.length / 2, true);
      end.setUint32(12, directorySize, true);
      end.setUint32(16, offset, true);
      return new Blob([...files, ...directory, end], { type: 'application/zip' });
    }

    return { add, finish };
  }

  async function fetchArt(url) {
    const response = await fetch(url, { mode: 'same-origin' });
    if (!response.ok) throw new Error('Não foi possível carregar ' + url);
    const blob = await response.blob();
    if (!blob.size || !/^image\/(png|webp|svg\+xml)(;|$)/i.test(blob.type)) {
      throw new Error('Formato de imagem inválido em ' + url);
    }
    return blob;
  }

  async function asPng(blob) {
    if (blob.type.startsWith('image/png')) return blob;
    const url = URL.createObjectURL(blob);
    const canvas = document.createElement('canvas');
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const { naturalWidth: w, naturalHeight: h } = image;
      const scale = blob.type.startsWith('image/svg') ? 2048 / Math.max(w, h) : 1;
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve, reject) => {
        canvas.toBlob(png => png ? resolve(png) : reject(new Error('Falha ao gerar o PNG.')), 'image/png');
      });
    } finally {
      // Libera a memória da superfície antes de converter a próxima peça.
      canvas.width = canvas.height = 0;
      URL.revokeObjectURL(url);
    }
  }

  function download(blob, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }

  window.baixarPNG = async (url, name) => {
    download(await asPng(await fetchArt(url)), name + '.png');
  };

  window.baixarColecao = async (items, name, onProgress) => {
    if (!items.length) throw new Error('Selecione pelo menos uma peça para baixar.');
    const zip = createZip();
    onProgress?.(0, items.length);
    for (const [index, item] of items.entries()) {
      const base = [item.id, item.title].filter(Boolean).join('-')
        .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
      const front = await fetchArt(item.src);
      if (item.kind === 'card') {
        if (!item.back) throw new Error('Verso ausente em ' + item.id);
        await zip.add('Cartas/' + base + '-frente.png', await asPng(front));
        await zip.add('Cartas/' + base + '-verso.png', await asPng(await fetchArt(item.back)));
      } else {
        if (front.type.startsWith('image/svg')) await zip.add('Adesivos/SVG/' + base + '.svg', front);
        await zip.add('Adesivos/PNG/' + base + '.png', await asPng(front));
      }
      onProgress?.(index + 1, items.length);
    }
    download(zip.finish(), name + '.zip');
  };
})();
