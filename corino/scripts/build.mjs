import {build} from 'esbuild';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const license=await fs.readFile('node_modules/three/LICENSE','utf8');
const opts={entryPoints:['src/index.js'],bundle:true,banner:{js:"/* "+license+" */"},minify:true,target:'es2020',legalComments:'inline'};
await Promise.all([
  build({...opts,outfile:'dist/corino.min.js',format:'iife',globalName:'Corino'}),
  build({...opts,outfile:'dist/corino.mjs',format:'esm',external:['three','three/*']}),
  build({...opts,outfile:'dist/corino.cjs',format:'cjs',platform:'node',external:['three','three/*']})
]);
const file=await fs.readFile('src/studio.html','utf8').catch(()=>null);
if(file){
  const js=await fs.readFile('dist/corino.min.js','utf8');
  const inline=file.replace(/<script src=["']\.\/corino\.min\.js["']><\/script>/,()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>');
  if(inline===file)throw Error('Script do estúdio não encontrado');
  await fs.writeFile('dist/Corino-Studio.html',inline);
}
await fs.copyFile('node_modules/three/LICENSE','dist/THREE-LICENSE.txt');
await fs.copyFile('src/corino.d.ts','dist/corino.d.ts');
