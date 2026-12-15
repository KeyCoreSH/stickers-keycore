// Executar com "node scripts/check-2027.cjs" na raiz do projeto.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { runInNewContext } = require('node:vm');
const data = {};
for (const file of ['stickers_data.js', 'colecao-2027/catalogo.js']) {
  runInNewContext(fs.readFileSync(file, 'utf8'), {window: data});
}
const items = data.KEYCORE_2027;
const archive = data.KEYCORE_STICKERS_DATA.stickers;
assert.equal(archive.length, 146);
assert.equal(items.length, 36);
assert.equal(new Set(items.map(i => i.id)).size, 36);
assert.equal(new Set(items.flatMap(i => [i.src, i.back].filter(Boolean))).size, 48);
const groups = { sticker: new Map(), card: new Map() };
for (const item of items) {
  const group = groups[item.kind];
  group.set(item.group, (group.get(item.group) ?? 0) + 1);
  assert.ok(item.title && item.alt, item.id);
  if (item.kind === 'card') {
    assert.ok(item.tech && item.story && item.rarity, item.id);
    for (const file of [item.src, item.back]) {
      const buf = fs.readFileSync(file);
      assert.equal(buf.toString('ascii', 8, 12), 'WEBP', file);
      assert.equal(buf.toString('ascii', 12, 16), 'VP8 ', file);
      assert.equal(buf.readUInt16LE(26) & 0x3fff, 1008);
      assert.equal(buf.readUInt16LE(28) & 0x3fff, 1408);
    }
  } else if (item.src.endsWith('.svg')) {
    const svg = fs.readFileSync(item.src, 'utf8');
    assert.match(svg, /<svg.*viewBox=/);
    assert.match(svg, /<path/);
    assert.doesNotMatch(svg, /<(?:script|image|text)\b/i);
  } else {
    const buf = fs.readFileSync(item.src);
    assert.equal(buf.toString('ascii', 1, 4), 'PNG');
    assert.ok(buf[25] === 6 || buf.includes('tRNS'), item.src);
  }
}
assert.deepEqual([...groups.sticker.values()], [6,6,6,6]);
assert.deepEqual([...groups.card.values()], [4,4,4]);
assert.equal(items.filter(i => i.src.endsWith('.svg')).length, 12);
assert.equal(items.filter(i => i.src.endsWith('.png')).length, 12);
for (const [, file] of fs.readFileSync('index.html', 'utf8').matchAll(/(?:href|src)="(colecao-2027\/[^"]+)"/g)) {
  assert.ok(fs.existsSync(file), file);
}
console.log('OK · 24 adesivos, 12 cartas com verso, 146 registros no acervo e recursos locais.');
