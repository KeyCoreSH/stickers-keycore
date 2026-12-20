# Vídeos com o Corino

## Gravar no estúdio

1. Abra `dist/Corino-Studio.html` em um navegador com WebGL 2. O estúdio funciona offline.
2. No seletor **Livre**, escolha **1:1** para 1080 × 1080, **9:16** para 1080 × 1920 ou **16:9** para 1920 × 1080. Livre acompanha o tamanho da prévia.
3. Selecione a pose e o fundo. Arraste para girar. Com o canvas em foco, as setas alteram o ângulo, as teclas de mais e menos ajustam o zoom e Home restaura o enquadramento.
4. Para um clipe falado, clique em **Escolher áudio** e selecione a gravação. O Corino assume a expressão de fala. **Gravar com voz** volta ao começo do arquivo e salva ao final. Para um clipe sem voz, remova o áudio, clique em **Gravar clipe** e depois em **Parar**.
5. Para uma imagem, pause e use **Salvar PNG**. O lado maior terá 2048 pixels. O fundo transparente retira a sombra. Para recortar um vídeo, prefira chroma key ou a sequência de PNGs abaixo.

A boca reage à intensidade do som. Uma locução isolada funciona melhor que áudio com música. A função não identifica fonemas. Áudio, quadros e vídeo são processados no dispositivo. Mantenha a aba visível ao gravar. WebM ou MP4 depende do MediaRecorder disponível. A fluidez da captura em tempo real varia com a GPU. Para padronizar resolução e taxa de quadros, use o renderizador.

## MP4 e frames com câmera programável

Requer Python 3.12, Playwright, Chromium e FFmpeg com libx264. A renderização é feita pelo Three.js compilado em `dist`. Os comandos a seguir partem da pasta `Corino` em macOS ou Linux.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r scripts/requirements-video.txt
python -m playwright install chromium
ffmpeg -version
```

### Reproduzir a primeira demonstração quadrada

```sh
python scripts/render.py demo.mp4 --scenes examples/showcase.json
```

São 366 quadros a 24 fps, com cortes entre as ações. A prévia entregue recebeu uma segunda compressão para diminuir o tamanho do arquivo. Os parâmetros padrão geram o vídeo em alta qualidade. Para uma prévia rápida, adicione `--quality low --width 540 --height 540`.

A demonstração atual da galeria usa o roteiro da série de velocidade. Você pode renderizá-la em alta qualidade com o comando abaixo.

~~~sh
python scripts/render.py corino-velocidade.mp4 --scenes examples/velocidade.json
~~~

### Produzir um vídeo vertical com a sua narração

```sh
python scripts/render.py fala.mp4 --audio locucao.wav --width 1080 --height 1920 --fps 30
```

O modo de fala acompanha o arquivo até o final. Para uma cena de atendimento com headset, acrescente `--state support`. Uma duração explícita ou um roteiro prevalece sobre a duração do áudio. O renderizador corta o excesso ou preenche o final com silêncio. Use apenas arquivos locais de confiança.

### Criar uma sequência com transparência

```sh
python scripts/render.py aceno --frames --state wave --seconds 4 --fps 30
python scripts/render.py capa --frames --scenes examples/poster.json --fps 1 --width 2048 --height 2048
```

A primeira chamada gera 120 PNGs RGBA. Importe a pasta como sequência de imagens a 30 fps. A segunda gera um único quadro na pose de referência. Para adicionar um fundo, use `--bg '#fcf3ec'`. A saída precisa ter um nome novo para preservar trabalhos anteriores.

### Dirigir a cena

Salve uma lista como `cenas.json` e passe `--scenes cenas.json`. Os nomes de estados constam em `IDENTIDADE.md`.

```json
[
  {"state":"wave", "seconds":1.5, "start":0.82, "yaw":[-8,5], "zoom":[0.96,1.0]},
  {"state":"coding", "seconds":2, "pitch":[9,3], "yaw":[-30,0]},
  {"state":"success", "seconds":2, "start":1.5}
]
```

`seconds` é a duração e `start` é o ponto de entrada na animação em segundos. `yaw` e `pitch` são ângulos em graus. `zoom` é o fator de aproximação. Para a câmera, use um valor fixo ou um par de valores inicial e final com aceleração e desaceleração. Deixe folga para as pontas e a aterrissagem. O fundo é comum a todas as cenas.

Use `--browser /caminho/do/chromium` para apontar um binário local. Se a máquina não tiver aceleração gráfica, `--software` seleciona o SwiftShader para o renderizador local. Esse modo pode demorar.

## Trabalhar no Blender

Abra `assets/Corino.blend`, preparado no Blender 4.3.2, com câmera ortográfica, três luzes, Cycles, fundo transparente e PNG RGBA. A visualização sólida serve para posicionamento. Use F12 para conferir o material com luz. A câmera foi preparada para um quadro quadrado. Se mudar para paisagem, aumente a escala ortográfica para manter o personagem inteiro.

| Quadros a 24 fps | Ação | Quadros a 24 fps | Ação |
| --- | --- | --- | --- |
| 1 a 96 | Aceno | 577 a 672 | Erro |
| 97 a 192 | Disponível | 673 a 768 | Alegria |
| 193 a 288 | Escuta | 769 a 864 | Curiosidade |
| 289 a 384 | Pensamento | 865 a 960 | Surpresa |
| 385 a 480 | Fala | 961 a 1056 | Abraço |
| 481 a 576 | Sucesso | 1057 a 1152 | Sono |

Cada marcador inicia uma ação de quatro segundos. Selecione o intervalo no painel de saída. Os nós de olhos, boca e membros têm faixas NLA com transformações locais. Para editar o gesto, abra o editor de animação não linear na peça correspondente. As fibras são malhas filhas da peça. As falas do Blender usam a animação de exemplo. Use o estúdio ou o renderizador para seguir uma gravação real.

`dist/Corino.glb` é leve. `assets/Corino-Pelucia.glb` inclui os fios geométricos. Ambos têm 12 clipes com transformação por objeto e cores de vértice. O visual varia entre motores de iluminação. Os acessórios de tecnologia e velocidade são gerados pelo módulo Three.js. Para obter o mesmo acabamento do estúdio, renderize com `scripts/render.py`.

Para reconstruir a cena a partir de um novo GLB detalhado, mova o arquivo `assets/Corino.blend` anterior para uma cópia de segurança. Execute em uma instância separada do Blender.

```sh
npm run export:fur
blender --background --factory-startup --python-exit-code 1 --python scripts/blender_scene.py
```
