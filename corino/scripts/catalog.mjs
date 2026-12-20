import {catalog} from '../src/catalog.js'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const table=['| Evento | Estado | Permanência | Confirmação |','| --- | --- | --- | --- |',
  ...catalog.map(c=>'| `'+c.event+'` | [`'+c.id+'`](https://keycoresh.github.io/stickers-keycore/corino/#'+c.id+') | '+(c.hold?c.hold.toLocaleString('pt-BR')+' s':'Até o próximo sinal')+' | '+(c.confirmed?'Sim':'')+' |')].join('\n')
const md='docs/AGENTE.md'
const doc=fs.readFileSync(md,'utf8').replace(/<!-- EVENT_TABLE -->(?:[\s\S]*?<!-- END_EVENTS -->)?/,()=> '<!-- EVENT_TABLE -->\n'+table+'\n<!-- END_EVENTS -->')
fs.writeFileSync(md,doc)
fs.writeFileSync('skills/corino-animations/references/animations.json',JSON.stringify(catalog,null,2)+'\n')
