"""Renderiza o modelo 3D em um navegador local, quadro a quadro, sem servidor."""
import argparse
import array
import base64
import json
import math
import os
from pathlib import Path
import subprocess
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

def arguments():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("output",type=Path,help="MP4 ou diretório novo de PNGs com --frames")
    group=p.add_mutually_exclusive_group()
    group.add_argument("--state",help="Uma pose, por exemplo speaking")
    group.add_argument("--scenes",type=Path,help="Roteiro JSON. Padrão em examples/showcase.json")
    p.add_argument("--seconds",type=float,default=None,help="Duração para uma única pose")
    p.add_argument("--audio",type=Path,help="Gravação local. A energia da voz controla a boca.")
    p.add_argument("--frames",action="store_true",help="Exporta quadros PNG com canal alfa")
    p.add_argument("--width",type=int,default=1080)
    p.add_argument("--height",type=int,default=1080)
    p.add_argument("--fps",type=int,default=24)
    p.add_argument("--quality",choices=["low","medium","high"],default="high")
    p.add_argument("--bg",help="Fundo em hexadecimal. Padrão creme no MP4 e transparente no PNG")
    p.add_argument("--browser",help="Executável local do Chromium",default=os.getenv("CORINO_CHROMIUM"))
    p.add_argument("--software",action="store_true",help="Renderizar via SwiftShader em máquina sem GPU")
    args=p.parse_args()
    if min(args.width,args.height)<2 or args.fps<1 or args.seconds is not None and args.seconds<=0:
        p.error("Informe dimensões, taxa de quadros e duração positivas.")
    if not args.frames and (args.width%2 or args.height%2 or args.output.suffix.lower()!='.mp4'):
        p.error("Use a extensão .mp4 e dimensões pares.")
    if args.scenes and args.seconds is not None:
        p.error("Para roteiros defina a duração em cada cena do JSON.")
    if args.output.exists():
        p.error("Escolha outro nome de saída. O destino já existe.")
    return args

def signal(audio,fps):
    if not audio:
        return []
    buf=subprocess.check_output(['ffmpeg','-v','error','-i',str(audio),'-vn','-ar','16000','-ac','1','-f','f32le','pipe:1'])
    wav=array.array("f",buf)
    if sys.byteorder!='little':
        wav.byteswap()
    levels=[]
    for i in range(math.ceil(len(wav)*fps/16000)):
        samples=wav[i*16000//fps:(i+1)*16000//fps]
        rms=math.sqrt(sum(v*v for v in samples)/max(1,len(samples)))
        target=min(1,max(0,(rms-.009)*6.3)**.65)
        old=levels[-1] if levels else 0.
        levels.append(old+(target-old)*(.84 if target>old else .49))
    return levels

def timeline(args,levels):
    if args.state or args.seconds is not None or args.audio and not args.scenes:
        return [{'state':args.state or 'speaking','seconds':args.seconds or (len(levels)/args.fps if levels else 4)}]
    return json.loads((args.scenes or ROOT/'examples/showcase.json').read_text(encoding='utf8'))

def frames(args,scenes,levels):
    i=0
    for shot in scenes:
        n=round(args.fps*float(shot['seconds']))
        if n<1:
            raise ValueError("Cena curta demais")
        for j in range(n):
            x=j/n
            u=x*x*(3-2*x)
            def value(key,default):
                v=shot.get(key,default)
                return v[0]*(1-u)+v[1]*u if isinstance(v,list) else v
            yield dict(state=shot['state'],time=shot.get('start',0)+j/args.fps,
                       yaw=value('yaw',0),pitch=value('pitch',0),zoom=value('zoom',1),
                       amplitude=levels[i] if i<len(levels) else (0 if args.audio else None))
            i+=1

def encoder(args):
    if args.frames:
        args.output.mkdir(parents=True,exist_ok=False)
        return None
    args.output.parent.mkdir(parents=True,exist_ok=True)
    cmd=['ffmpeg','-v','error','-n','-f','image2pipe','-framerate',str(args.fps),'-c:v','mjpeg','-i','pipe:0']
    if args.audio:
        cmd+=['-i',str(args.audio),'-map','0:v:0','-map','1:a:0','-af','apad','-c:a','aac','-b:a','192k','-shortest']
    cmd+=['-vf','scale=out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p',
          '-c:v','libx264','-threads','3','-preset','fast','-crf','15','-colorspace','bt709',
          '-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',str(args.output)]
    return subprocess.Popen(cmd,stdin=subprocess.PIPE)

def main():
    a=arguments()
    levels=signal(a.audio,a.fps)
    scenes=timeline(a,levels)
    script=ROOT/'dist/corino.min.js'
    opts=dict(quality=a.quality,paused=True,pixelRatio=1,interactive=False,
              background=a.bg or (None if a.frames else '#fcf3ec'))
    flags=['--use-angle=swiftshader','--enable-unsafe-swiftshader'] if a.software else []
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=a.browser,args=flags)
        page=browser.new_page(viewport={'width':a.width,'height':a.height})
        page.on('pageerror',lambda ex:print(ex,file=sys.stderr))
        page.set_content('<style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>')
        page.add_script_tag(path=str(script))
        page.evaluate("""options=>{
          const canvas=document.querySelector("canvas");
          const app=Corino.mount(canvas,options);
          window.capture=([pose,png])=>{
            app.renderAt(pose);
            return canvas.toDataURL(png?"image/png":"image/jpeg",0.984).split(",")[1];
          }
        }""",opts)
        known=page.evaluate("Corino.states")
        if not scenes or any(s.get('state') not in known for s in scenes):
            raise ValueError("Use um roteiro com estados válidos. "+", ".join(known))
        total=sum(round(a.fps*float(s['seconds'])) for s in scenes)
        movie=encoder(a)
        try:
            for i,pose in enumerate(frames(a,scenes,levels)):
                if i%a.fps==0:
                    print(f"{i+1}/{total}   {pose['state']}",flush=True)
                frame=base64.b64decode(page.evaluate('v=>window.capture(v)',[pose,a.frames]))
                if movie is None:
                    (a.output/f'Corino-{i:06}.png').write_bytes(frame)
                else:
                    movie.stdin.write(frame)
        finally:
            browser.close()
            if movie is not None:
                movie.stdin.close()
                if movie.wait()!=0:
                    raise RuntimeError("O FFmpeg não conseguiu concluir a codificação.")
    print(a.output)

if __name__=='__main__':
    main()
