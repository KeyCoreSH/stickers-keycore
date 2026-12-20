// Testes locais. Executar depois de npm run build e npm run export.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { runInNewContext, Script } from 'node:vm'
import { AnimationMixer, Scene } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createAvatar, states } from '../src/avatar.js'
import { VERSION, PALETTE, catalog, selectAnimation, createDirector } from '../src/index.js'

const load = (name, encoding) => readFile(new URL('../dist/' + name, import.meta.url), encoding)
const actions = ['coding', 'robot', 'ai', 'drone', 'inspect', 'support']
const speed = ['brainstorm','solved','turbo','launch','sprint','prototype']
const clips = ['idle','listening','thinking','speaking','success','error','wave','joy','curious','surprise','hug','sleep']
const parts = ['Chama', 'Barra', 'MaoE', 'MaoD', 'PeE', 'PeD']
function part(parent, name) {
  const obj = parent.getObjectByName(name)
  assert(obj, 'Parte ausente: ' + name)
  return obj
}

test('24 estados, adereços exclusivos e posições reproduzíveis em qualquer ordem', () => {
  assert.deepEqual([...states].sort(), [...clips, ...actions, ...speed].sort())
  const {root, update, dispose} = createAvatar({quality:'low'})
  const scene = new Scene()
  scene.add(root)
  const snapshot = (t, state) => {
    update(t, state)
    root.updateMatrixWorld(true)
    const visible = []
    root.traverseVisible(obj => {
      assert(obj.matrixWorld.elements.every(Number.isFinite), state + ' / ' + obj.name)
      if (obj.isMesh) visible.push([obj.id, ...obj.matrixWorld.elements])
    })
    const tech = root.getObjectByName('Corino_Tech')
    const props = tech?.children.filter(x => x.visible).map(x => x.name) || []
    assert.deepEqual(props, actions.includes(state) ? ['Corino_' + state] : [])
    const speedGroup = root.getObjectByName('Corino_Speed')
    const extra = speedGroup?.children.filter(x => x.visible).map(x => x.name) || []
    assert.deepEqual(extra, speed.includes(state) ? ['Corino_' + state] : [])
    return visible
  }
  const baseline = new Map()
  for (const key of states) {
    baseline.set(key, snapshot(0.375, key))
    assert.notDeepEqual(snapshot(0.9, key), baseline.get(key), 'Pose estática: ' + key)
  }
  for (const key of [...states].reverse()) {
    assert.deepEqual(snapshot(0.375, key), baseline.get(key), 'Resíduo do estado anterior: ' + key)
  }
  for (const name of parts) {
    const mesh = part(root, name)
    const attrs = mesh.geometry.attributes
    assert.equal(attrs.position.count, attrs.color.count)
    assert(attrs.position.array.every(Number.isFinite))
    assert(attrs.color.array.every(Number.isFinite))
  }
  const fur = part(root, 'Chama_Fibras').geometry
  assert(fur.attributes.position.count > 0 && fur.attributes.position.array.every(Number.isFinite))
  let released = false
  fur.addEventListener('dispose', () => { released = true })
  dispose()
  assert(released && root.parent === null, 'Limpeza de recursos incompleta')
})

test('Expressões, piscada, sono e abertura da boca por áudio', () => {
  const {root, update, dispose} = createAvatar({quality:'model'})
  const shown = name => part(root, name).visible
  update(0, 'wave')
  assert(shown('Pisca0') && shown('Botao1') && !shown('Botao0'))
  update(0, 'sleep')
  assert(shown('Sono0') && shown('Sono1') && !shown('Botao0') && !shown('Botao1'))
  update(0, 'surprise')
  assert(shown('Surpresa') && !shown('Sorriso'))
  update(0, 'error')
  assert(shown('Preocupado') && !shown('Surpresa'))
  update(0.5, 'speaking', 0)
  assert(shown('Sorriso') && !shown('Voz'))
  update(0.5, 'speaking', 0.3)
  assert(shown('Voz') && !shown('Sorriso'))
  const small = part(root, 'Voz').scale.y
  update(0.5, 'speaking', 1)
  assert(part(root, 'Voz').scale.y > small)
  dispose()
})

test('SDK em ESM, CommonJS e script clássico, estúdio sem dependências externas', async () => {
  const js = await load('corino.min.js', 'utf8')
  const browser = runInNewContext(js + '\n;Corino', {AbortController, atob, console})
  const esm = await import('../dist/corino.mjs')
  const cjs = createRequire(import.meta.url)('../dist/corino.cjs')
  for (const sdk of [esm, cjs, browser]) {
    assert.equal(sdk.VERSION, VERSION)
    assert.deepEqual([...sdk.states], [...states])
    assert.deepEqual({...sdk.PALETTE}, {...PALETTE})
    assert.equal(typeof sdk.mount, 'function')
    const avatar = sdk.createAvatar({quality:'model'})
    avatar.update(0.25, 'speaking', 0.8)
    assert(part(avatar.root, 'Voz').visible)
    avatar.dispose()
  }
  const html = await load('Corino-Studio.html', 'utf8')
  assert(html.includes(js.replaceAll('</script', '<\\/script')), 'SDK embutido desatualizado')
  assert(html.includes('Corino.mount(') && /<canvas\b/.test(html))
  assert(!/<script\s+[^>]*src\s*=|<link\s+[^>]*href\s*=/i.test(html))
  for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/gi)) new Script(match[1])
})

test('GLB importável com cores e 12 animações sincronizadas com o controlador', async () => {
  const file = await load('Corino.glb')
  assert.equal(file.toString('ascii', 0, 4), 'glTF')
  assert.equal(file.readUInt32LE(4), 2)
  assert.equal(file.readUInt32LE(8), file.byteLength)
  const doc = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)))
  assert(doc.buffers.every(b => !b.uri) && !doc.images?.some(i => i.uri))
  assert(!doc.nodes.some(n => n.name?.includes('_Fibras') || n.name === 'Corino_Tech'))
  const data = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)
  const {scene, animations} = await new GLTFLoader().parseAsync(data, '')
  assert.deepEqual(animations.map(a => a.name).sort(), [...clips].sort())
  const avatar = createAvatar({quality:'model'})
  for (const name of parts) {
    const model = part(scene, name).geometry.attributes
    const source = part(avatar.root, name).geometry.attributes
    for (const key of ['position', 'color']) {
      const values = source[key].array
      assert.equal(model[key].array.length, values.length)
      assert(values.every((v, i) => Math.abs(v - model[key].array[i]) < 1e-5), name + ' / ' + key)
    }
  }
  const mixer = new AnimationMixer(scene)
  for (const clip of animations) {
    assert(clip.validate() && clip.duration > 0, clip.name)
    assert(clip.tracks.every(track => track.values.every(Number.isFinite)), clip.name)
    mixer.clipAction(clip).play()
    for (const t of [0.25, 1.5, 2.75]) {
      mixer.setTime(t)
      avatar.update(t, clip.name)
      for (const name of [...parts, 'Respirar', 'Botao0', 'Botao1', 'Voz', 'Sorriso']) {
        const live = part(avatar.root, name)
        const baked = part(scene, name)
        if (!live.visible) assert(baked.scale.length() < 0.001, clip.name + ' / ' + name)
        else {
          live.updateMatrix()
          baked.updateMatrix()
          assert(live.matrix.elements.every((v,i) => Math.abs(v - baked.matrix.elements[i]) < 1e-5),
            'Divergência de pose: ' + clip.name + ' / ' + name + ' / ' + t)
        }
      }
    }
    mixer.stopAllAction()
  }
  avatar.dispose()
})

test('Catálogo, SDK e skill concordam e exigem resultados confirmados', async () => {
  const json=JSON.parse(await readFile(new URL('../skills/corino-animations/references/animations.json',import.meta.url),'utf8'))
  assert.deepEqual(json,catalog)
  assert.equal(new Set(catalog.map(e=>e.event)).size,24)
  assert.equal(new Set(catalog.map(e=>e.id)).size,24)
  for(const a of catalog){
    assert.equal(selectAnimation(a.event),a.confirmed?null:a.id)
    assert.equal(selectAnimation(a.event,{confirmed:true}),a.id)
    if(a.confirmed)assert.equal(selectAnimation(a.event,{confirmed:'true'}),null)
    assert(a.poster>=0&&a.poster<a.seconds)
    assert(a.group)
  }
  assert.equal(selectAnimation('talvez'),null)
})
test('Director ignora callbacks antigos e distingue voz, sucesso e erro',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  let current='idle',level,paused=false,frame
  const ctrl={getState:()=>current,setState:s=>{current=s},setAmplitude:v=>{level=v},
      setPaused:v=>{paused=v},seek:f=>{frame=f}}
  const d=createDirector(ctrl,{reducedMotion:false})
  const a=d.begin()
  a('request.started');assert.equal(current,'thinking')
  assert.equal(a('release.published'),false);assert.equal(current,'thinking')
  a('release.published',{confirmed:true});assert.equal(current,'launch')
  const b=d.begin()
  b('voice.playing');b('voice.level',{amplitude:.62});assert.equal(level,.62)
  assert.equal(a('task.failed'),false)
  t.mock.timers.tick(4100)
  assert.equal(current,'speaking')
  b('voice.ended');assert.equal(current,'idle')
  b('check.passed',{confirmed:true});assert.equal(current,'solved')
  t.mock.timers.tick(2750);assert.equal(current,'idle')
  b('task.failed');assert.equal(current,'error')
  assert.equal(b('task.completed',{confirmed:true}),false)
  d.cancel();assert.equal(current,'idle')
  d.dispose();assert.equal(d.dispatch('session.opened'),false)
  const still=createDirector(ctrl,{reducedMotion:true})
  still.dispatch('work.accelerating')
  assert.equal(paused,true);assert.equal(frame,catalog.find(c=>c.id==='turbo').poster)
  still.dispose()
})
