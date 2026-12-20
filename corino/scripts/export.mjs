/**
 * Exporta a edição portátil do Corino para Blender, engines e editores glTF.
 * Usa o mesmo controlador do navegador e grava transformações locais a 20 Hz.
 * Execução com Node 24 e as dependências do projeto instaladas.
 */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack, Scene, MeshStandardMaterial, DoubleSide, Uint8BufferAttribute } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { createAvatar } from '../src/avatar.js'

// O caminho binário do exportador do Three lê dois blobs pelo FileReader.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}

const fps = 20
const seconds = 4
const states = [
  'idle', 'wave', 'joy', 'curious', 'surprise', 'hug', 'sleep',
  'listening', 'thinking', 'speaking', 'success', 'error'
]
const times = Float32Array.from({ length: fps * seconds + 1 }, (_, i) => i / fps)
const avatar = createAvatar({ quality: 'model' })
const detailed = process.argv.includes('--fur')
const filename = detailed ? 'Corino-Pelucia.glb' : 'Corino.glb'
if (detailed) {
  // As fitas acompanham as peças animadas. Para DCC, trocar o shader WebGL por
  // PBR com cor de vértice em RGB normalizado e manter as duas faces visíveis.
  const source = createAvatar({ quality: 'high' })
  const material = new MeshStandardMaterial({vertexColors:true,roughness:.92,side:DoubleSide})
  material.name='Corino_Fios'
  source.root.traverse(o=>{
    if(!o.isMesh||!o.name.endsWith('_Fibras'))return
    const part = avatar.root.getObjectByName(o.parent.name)
    assert(part && part.isMesh)
    const child=o.clone(false)
    child.userData={}
    child.material=material
    const g=child.geometry
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    const idx=g.index.array
    for(let i=0;i<idx.length;i+=3){const tmp=idx[i];idx[i]=idx[i+1];idx[i+1]=tmp}
    const values=child.geometry.getAttribute('color').array
    const rgb=Uint8Array.from(values,c=>Math.round(255*Math.max(0,Math.min(1,c))))
    child.geometry.setAttribute('color',new Uint8BufferAttribute(rgb,3,true))
    part.add(child)
  })
}
avatar.update(0, 'idle', null)
const scene = new Scene()
scene.name = 'Corino'
const names = new Set()
const channels = []

// O glTF 2.0 não possui trilha de visibilidade. Encolher o nó local preserva
// os filhos e evita matrizes singulares. O original permanece intacto.
function copyNode(source) {
  if (source.userData.noExport === true) return null
  const node = source.clone(false)
  if (node.isMesh) node.geometry.deleteAttribute("uv")
  const base = (source.name || (source === avatar.root ? 'Corino_Root' : source.type))
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9_-]/g, '_')
  node.name = base
  for (let suffix = 2; names.has(node.name); suffix++) node.name = base + '_' + suffix
  names.add(node.name)
  node.visible = true
  if (!source.visible) node.scale.setScalar(0.0001)
  for (const prop of ['position', 'quaternion', 'scale']) {
    channels.push({ node, source, prop, rest: node[prop].toArray(), active: false })
  }
  for (const child of source.children) {
    const clone = copyNode(child)
    if (clone) node.add(clone)
  }
  return node
}

scene.add(copyNode(avatar.root))

// Incluir o mesmo conjunto de canais em todos os clipes permite alternar
// expressões sem deixar um olho ou uma boca ativa no clipe seguinte.
const frames = states.map(state => {
  const data = channels.map(({rest}) => new Float32Array(times.length * rest.length))
  for (const [i, t] of times.entries()) {
    avatar.update(t, state, null)
    channels.forEach((c, index) => {
      const out = data[index]
      const n = c.rest.length
      const offset = i * n
      if (c.prop === 'scale' && !c.source.visible) out.fill(0.0001, offset, offset + n)
      else c.source[c.prop].toArray(out, offset)
      for (let j = 0; j < n; j++) {
        const value = out[offset + j]
        if (!Number.isFinite(value)) throw Error([state, t, c.node.name, c.prop, value].join(' '))
        if (Math.abs(value - c.rest[j]) > 1e-6) c.active = true
      }
    })
  }
  return data
})

const animations = states.map((state, s) => {
  const tracks = []
  channels.forEach((c, index) => {
    if (!c.active) return
    const values = frames[s][index]
    const n = c.rest.length
    const fixed = values.every((v, i) => v === values[i % n])
    const Track = c.prop === 'quaternion' ? QuaternionKeyframeTrack : VectorKeyframeTrack
    const track = new Track(
      c.node.uuid + '.' + c.prop,
      fixed ? [0, seconds] : times,
      fixed ? values.slice(0, 2 * n) : values
    )
    tracks.push(track)
  })
  return new AnimationClip(state, seconds, tracks)
})

const binary = Buffer.from(await new GLTFExporter().parseAsync(scene, {
  binary: true, trs: true, onlyVisible: false, animations
}))

// Validar blocos, referências e canais antes de substituir o modelo no disco.
assert.equal(binary.toString('ascii', 0, 4), 'glTF')
assert.equal(binary.readUInt32LE(4), 2)
assert.equal(binary.readUInt32LE(8), binary.length)
assert.equal(binary.toString('ascii', 16, 20), 'JSON')
const end = 20 + binary.readUInt32LE(12)
const doc = JSON.parse(binary.toString('utf8', 20, end))
assert.equal(binary.readUInt32LE(end + 4), 0x004e4942)
assert.equal(end + 8 + binary.readUInt32LE(end), binary.length)
assert(doc.meshes.length > 0 && doc.nodes.length === names.size)
assert.equal(new Set(doc.nodes.map(n => n.name)).size, doc.nodes.length)
assert.deepEqual(doc.animations.map(a => a.name), states)
for (const clip of doc.animations) {
  assert(clip.channels.length > 0 && clip.channels.length === clip.samplers.length)
  for (const { sampler, target } of clip.channels) {
    assert(doc.nodes[target.node])
    const { input, output } = clip.samplers[sampler]
    const time = doc.accessors[input]
    assert.equal(time.count, doc.accessors[output].count)
    assert.equal(time.min[0], 0)
    assert.equal(time.max[0], seconds)
  }
}
const dist = new URL(detailed ? '../assets/' : '../dist/', import.meta.url)
await mkdir(dist, { recursive: true })
await writeFile(new URL(filename, dist), binary)
console.log(`${filename} | ${doc.meshes.length} malhas | ${doc.animations.length} clipes | ${seconds}s a ${fps} Hz | ${binary.length} bytes`)
