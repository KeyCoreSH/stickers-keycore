# Corino 3D | KeyCore Tech Hub

> “O lápis ainda tá quente e eu já quero testar esse botão.”

**[Explorar as 24 animações](https://keycoresh.github.io/stickers-keycore/corino/)** · [Estúdio 3D](https://keycoresh.github.io/stickers-keycore/corino/Corino-Studio.html) · [Documentação](https://keycoresh.github.io/stickers-keycore/corino/guia.html) · [Arquivos de produção](https://keycoresh.github.io/stickers-keycore/corino/guia.html#downloads)

Corino é o assistente da KeyCore que adora descobrir como tirar uma ideia do papel. Acompanhe os [30 estudos e o processo de criação](docs/PROCESSO.md), examine a [prancha técnica](docs/desenho-tecnico.svg) e conheça a [personalidade do Corino](docs/PERSONALIDADE.md). A galeria e o SDK são a parte visual do agente.

A série **De 0 a 100** traz seis cenas com objetos e movimentos. [Lâmpada](https://keycoresh.github.io/stickers-keycore/corino/#brainstorm) · [Protótipo](https://keycoresh.github.io/stickers-keycore/corino/#prototype) · [Velocímetro](https://keycoresh.github.io/stickers-keycore/corino/#turbo) · [Corrida](https://keycoresh.github.io/stickers-keycore/corino/#sprint) · [Verificação](https://keycoresh.github.io/stickers-keycore/corino/#solved) · [Foguete](https://keycoresh.github.io/stickers-keycore/corino/#launch).

O repositório guarda o código em uma subpasta independente. Para baixar somente o Corino com Git, use clone parcial e checkout esparso.

~~~sh
git clone --depth 1 --filter=blob:none --sparse https://github.com/KeyCoreSH/stickers-keycore.git
cd stickers-keycore
git sparse-checkout set corino
cd corino
~~~

O estúdio e o GLB leve já estão compilados em **dist**. O [pacote de produção](https://keycoresh.github.io/stickers-keycore/corino/guia.html#downloads) reúne o Blender, os dois GLBs e um PNG com fundo transparente. Extraia o conteúdo na pasta do projeto ou gere os arquivos com os scripts de exportação.

Leituras úteis para desenvolvimento incluem [eventos da IA](docs/AGENTE.md), [skill](skills/corino-animations/SKILL.md), [como acrescentar cenas](CONTRIBUTING.md) e [licenças](LICENCAS.md).

**Abra `dist/Corino-Studio.html` em um navegador com WebGL 2.** O arquivo contém o personagem, o renderizador e os controles. Funciona sem servidor. Se o aplicativo de arquivos exibir apenas uma prévia estática, abra o HTML em um navegador no computador.

<img src="assets/Corino-Transparente.png" alt="Corino 3D" width="440">

## Por onde começar

| Para | Abra | O que você encontra |
| --- | --- | --- |
| Experimentar o personagem | `dist/Corino-Studio.html` | 24 animações, câmera, fundos e narração local |
| Usar em uma página | `examples/widget.html` | Pequena interface que recebe os eventos do agente |
| Usar em React ou Next.js | `examples/Corino.tsx` | Componente cliente, tipagem e controle por estado ou evento |
| Produzir vídeo | `docs/VIDEO.md` | Gravação com voz, receitas em MP4, sequência PNG e cenas no Blender |
| Manter o visual | `docs/IDENTIDADE.md` | Paleta, proporções, expressões, fontes de referência e partes animáveis |
| Animar no Blender | `assets/Corino.blend` | 12 ações em sequência, luz, câmera e pelúcia geométrica |
| Importar em outra ferramenta 3D | `dist/Corino.glb` ou `assets/Corino-Pelucia.glb` | Versão leve e versão detalhada com 12 clipes independentes |

## Colocar o Corino no produto

Copie `dist/corino.min.js` para o diretório público do aplicativo. O arquivo já inclui o Three.js. Defina largura e altura do canvas em CSS. Um fundo nulo deixa a página visível em torno do personagem.

```html
<canvas id="corino" width="320" height="320" style="width:320px;height:320px"
        role="img" aria-label="Corino, assistente da KeyCore"></canvas>
<script src="/corino.min.js"></script>
<script>
  const corino = Corino.mount(document.getElementById('corino'), {
    state: 'idle', quality: 'auto', background: null, interactive: false
  });
  // Dispare cada chamada no evento correspondente da sua aplicação.
  function recebeuPergunta() { corino.setState('thinking'); }
  function iniciouVoz() { corino.setState('speaking'); }
  function nivelDeVoz(volume) { corino.setAmplitude(volume); }
  function terminouVoz() { corino.setAmplitude(null); corino.setState('idle'); }
</script>
```

O pacote controla a presença visual do agente. Reconhecimento de voz, raciocínio, ferramentas, síntese de voz e a conexão com o seu backend ficam a cargo da aplicação. Os exemplos não leem conversas nem enviam mídia a um servidor. O contrato de eventos, o ciclo de vida e a instalação local do componente ficam em [examples/README.md](examples/README.md).

## API do navegador

| Operação | Comportamento |
| --- | --- |
| `Corino.mount(canvas, opções)` | Cria uma instância por canvas. Escolha `quality` entre `auto`, `low`, `medium` e `high`. `auto` usa menos fios em telas pequenas e dispositivos de toque. |
| `setState(chave)` e `getState()` | Troca a animação e reinicia o tempo local. Use `Corino.states` para listar as chaves. Evite reiniciar a mesma animação a cada pacote de áudio. |
| `setAmplitude(0.65)` | Controla a boca em `speaking` e `support`. Aceita 0 a 1. `null` restaura o movimento automático. |
| `setBackground(null)` | Define transparência e remove a sombra de chão. Aceita também uma cor como `'#faf5ee'`. |
| `setView(15, 4, 1)` | Rotação horizontal e vertical em graus, seguida do zoom. `setView()` recentraliza. |
| `setPaused(true)` e `seek(1.15)` | Congela e posiciona a animação em segundos. |
| `renderAt({state:'wave', time:1.15, yaw:2, pitch:0, zoom:1})` | Renderiza uma pose precisa. Monte com `paused:true` para um roteiro quadro a quadro. |
| `await png(2048, [9,16])` | Retorna um Blob PNG. Primeiro argumento é o lado maior em pixels, segundo é a proporção. Ambos são opcionais. |
| `const parar = record({audio, size:[1080,1920]})` | Usa MediaRecorder. `audio` é um MediaStream opcional. `await parar()` retorna o vídeo. Combine a proporção do canvas com a do vídeo. |
| `dispose()` | Remove listeners e libera recursos. Chame ao desmontar a tela. |

Se o projeto já tem uma cena Three.js, importe `createAvatar` de `corino`. Adicione `avatar.root` à cena, configure iluminação para olhos e objetos e chame `avatar.update(segundos, estado, amplitude)` a cada quadro. `src/index.js` contém a câmera e as luzes de referência. O eixo vertical é +Y e a frente é +Z. Dê preferência ao pacote ESM em uma cena que já use Three.js.

## Alterar e validar

Os artefatos compilados já estão em `dist`. Para alterar o código, trabalhe na raiz desta pasta com Node 24 e npm.

```sh
npm ci
npm run verify
npm run export
npm run export:fur
```

- `src/avatar.js` controla respiração, olhar, piscar, boca, mãos, pés e temporização.
- `src/plush.js` define os materiais, a barra, a distribuição dos fios e as cores.
- `src/shape.js` contém a superfície compactada. `scripts/shape.py` a regenera a partir das curvas do contorno.
- `src/tech.js` cria os acessórios e devolve os pontos de contato para cada mão.
- `src/studio.html` é o modelo de interface. Depois de alterar o código, abra a versão montada em `dist`.
- `scripts/test.mjs` verifica as 24 animações, os formatos de distribuição, descarte, expressões e a correspondência dos 12 clipes leves com o controlador.

Para alterar a silhueta, use Python 3.12 em ambiente virtual, instale `scripts/requirements-mesh.txt` e execute `python scripts/shape.py` antes da compilação. Preserve uma cópia das alterações locais. O código e a skill usam MIT. O material criativo usa CC BY 4.0, com crédito à KeyCore. A licença do Three.js acompanha a distribuição.
