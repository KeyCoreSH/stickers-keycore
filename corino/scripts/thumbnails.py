"""Renderizar as miniaturas da galeria pelo mesmo motor usado no estúdio."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, base64, sys
root=Path(__file__).resolve().parents[1]
folder=root/'site'/'thumbs'
folder.mkdir(exist_ok=True,parents=True)
with sync_playwright() as p:
    soft=['--use-angle=swiftshader','--enable-unsafe-swiftshader'] if '--software' in sys.argv else []
    b=p.chromium.launch(executable_path=os.getenv("CORINO_CHROMIUM"),args=soft)
    page=b.new_page(viewport={'width':432,'height':432})
    page.set_content('<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>')
    page.add_script_tag(path=str(root/'dist'/'corino.min.js'))
    page.evaluate("""()=>{
      const canvas=document.querySelector('canvas');
      const app=Corino.mount(canvas,{state:'idle',quality:'medium',background:null,paused:true});
      window.shot=({id,poster})=>{
        app.renderAt({state:id,time:poster,zoom:1.01});
        return canvas.toDataURL('image/png').split(',')[1];
      };
    }""")
    selected=[k for k in sys.argv[1:] if not k.startswith('-')]
    for item in page.evaluate('Corino.catalog'):
        if selected and item['id'] not in selected: continue
        (folder/(item['id']+'.png')).write_bytes(base64.b64decode(page.evaluate('window.shot',item)))
        print(item['id'],flush=True)
    b.close()
