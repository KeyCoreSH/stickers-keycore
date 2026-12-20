# Como o Corino saiu do papel

O Corino nasceu de uma pergunta de desenho. Como dar à KeyCore um rosto que alguém reconheça mesmo quando ele aparece pequeno no canto de uma tela? A resposta juntou três elementos que resistiram à mudança de escala e de material. O corpo lembra um hexágono, a chama aponta para a direita e a barra branca acompanha a curva da testa.

<img src="../assets/Corino-Referencia.png" width="325" alt="Arte de referência do Corino acenando, com as duas pontas da chama à direita de quem olha"> <img src="../assets/Corino-Transparente.png" width="325" alt="Interpretação em 3D do mesmo aceno, renderizada com fundo transparente">

A primeira imagem é a [arte aprovada](../assets/Corino-Referencia.png). A segunda mostra a [pose produzida pelo modelo 3D](../assets/Corino-Transparente.png). Repare no pé lilás levantado, na curva entre as duas pontas e na distância entre os olhos.

## Trinta estudos em cinco pranchas

O ponto de partida foi a ideia de um companheiro digital de pelúcia, inspirada nos Dots e no mascote do Muse. As primeiras pranchas exploraram formas, cores e gestos com geração de imagens por IA. A seleção seguiu uma pergunta diferente a cada rodada. Os números identificam estudos de desenho e continuam úteis para comparar decisões.

### 01 a 12 · Qual é a silhueta?

[<img src="../assets/estudos/01-06.png" width="325" alt="Estudos 01 a 06, com formas geométricas, caranguejo, estrela e fones">](../assets/estudos/01-06.png) [<img src="../assets/estudos/07-12.png" width="325" alt="Estudos 07 a 12, com capivara, planeta, chama, axolote, nuvem e beija-flor">](../assets/estudos/07-12.png)

A primeira prancha apresentou o **01**, um hexágono com cantos macios e uma barra clara. A segunda trouxe o **09**, uma chama com uma das pontas lançada para o lado. O primeiro oferecia uma base estável para o rosto. O segundo já sugeria velocidade mesmo em uma imagem parada.

### 13 a 24 · Quanto da marca cabe no personagem?

[<img src="../assets/estudos/13-18.png" width="325" alt="Estudos 13 a 18 com variações de chama, hexágono, letra K e barra inclinada">](../assets/estudos/13-18.png) [<img src="../assets/estudos/19-24.png" width="325" alt="Estudos 19 a 24 com seis combinações de cor para o corpo e a barra">](../assets/estudos/19-24.png)

Os desenhos **13 a 18** aproximaram o personagem do símbolo da KeyCore. O **13** manteve as laterais do hexágono. O **14** abriu um recorte bem legível entre as pontas da chama. Ao experimentar tons neutros, ficou mais fácil perceber esse recorte e avaliar o peso da barra sem depender de cores intensas.

A família **19 a 24** partiu do 14. No **19**, a barra concentrou a cor sobre um corpo bege. Essa separação permitiu comparar o que vinha da forma e o que vinha da paleta.

### 25 a 30 · Como ele se move?

[<img src="../assets/estudos/25-30.png" width="460" alt="Estudos 25 a 30 combinando a base do 13 com a chama do 19 em poses de espera, salto, repouso e caminhada">](../assets/estudos/25-30.png)

A combinação do **13** com o **19** passou pelo teste do gesto. A silhueta precisava funcionar com as mãos juntas, no ar, sentada e caminhando. Na arte escolhida, o Corino dá um passo enquanto acena. As cores do **01** voltaram com saturação menor, do rosa no alto ao lilás e ao azul-claro. A barra voltou ao branco para continuar visível sobre o degradê.

### Do aceno ao trabalho

[<img src="../assets/Corino-Expressoes.png" width="325" alt="Aceno, alegria, curiosidade, surpresa, abraço e sono">](../assets/Corino-Expressoes.png) [<img src="../assets/Corino-Tech.png" width="325" alt="Corino com notebook, robô, rede de IA, drone, placa eletrônica e headset">](../assets/Corino-Tech.png)

A folha de expressões mostrou quanto o personagem consegue dizer com um olho fechado, uma sobrancelha ou uma mudança de apoio. A folha de tecnologia introduziu um segundo desafio. A mão precisa alcançar a ferramenta e o rosto precisa continuar visível. Essas duas pranchas orientam o gesto. A referência frontal orienta a forma.

## Do desenho técnico à malha

![Prancha técnica do Corino com as referências de construção da forma](./desenho-tecnico.svg)

A [prancha em SVG](./desenho-tecnico.svg) registra as proporções para consulta. O modelo usa unidades de cena, com **+Y para cima** e **+Z para a frente** no Three.js. Esquerda e direita neste guia seguem o ponto de vista de quem olha o Corino de frente. O desenho original mostra a frente. A profundidade, o perfil, as costas e a articulação dos membros são decisões de modelagem.

### 1. Construir um corpo contínuo

Em [shape.py](../scripts/shape.py), 15 segmentos cúbicos de Bézier formam um contorno fechado. Cada trecho recebe 60 amostras. O programa leva essa curva para uma grade de 284 × 284 pontos e marca o interior. O recorte da chama merece atenção especial. Se a curva perder essa reentrância, as duas pontas se fundem quando vistas de longe.

Para dar volume, o programa resolve uma equação de Poisson dentro do contorno. O valor calculado cresce para o centro, onde há espaço para uma barriga arredondada, e diminui nos trechos estreitos. O programa suaviza esse campo e subtrai o quadrado da profundidade. A superfície de nível zero define a frente e as costas.

O algoritmo *marching cubes* extrai a superfície. Uma redução de triângulos e seis iterações de suavização de Taubin preservam o contorno com menos geometria. O script verifica se a malha está fechada, se o volume é positivo e se os índices cabem em 16 bits. O resultado vai para [shape.js](../src/shape.js).

| Medida da malha do corpo sem fios | Valor de referência |
| --- | --- |
| Vértices e triângulos | 9.002 e 18.000 |
| Largura em X | 1,916 |
| Base e ponta em Y | 0,177 e 2,171 |
| Profundidade em Z | 1,447 |

Essas medidas excluem pés, mãos, rosto e acessórios. Para conferir o enquadramento de um salto, inclua também a elevação do corpo e o espaço ocupado pelos fios.

### 2. Assentar o rosto e a barra

Em [plush.js](../src/plush.js), a função `surface` lança um raio da frente para o corpo. Cada interseção dá a profundidade local da pele. Assim, olhos, boca e barra acompanham a curvatura mesmo quando a câmera gira. A barra segue uma curva com pontas arredondadas e recebe sua própria pelúcia.

Os centros dos olhos ficam em X = ±0,271 e Y = 1,087. A boca fica em Y = 1,02. A barra sobe de (−0,174, 1,364) até (0,174, 1,776). Ao alterar a silhueta, confira se todos esses pontos ainda encontram a superfície. O [guia de identidade](./IDENTIDADE.md) reúne a paleta e as proporções.

### 3. Dar direção à pelúcia

A cor de cada vértice depende da posição no corpo. Para distribuir os fios, o código sorteia triângulos proporcionalmente à área e calcula uma posição dentro de cada um. Sementes fixas mantêm os fios nos mesmos lugares ao repetir a montagem na mesma qualidade. As fibras descem pelo corpo e mudam de direção no topo, acompanhando a chama.

Em qualidade alta, o modelo soma **264.300 fios**, dos quais 212.000 pertencem ao corpo. Cada fio é uma fita afilada. As fitas do corpo ganham uma dobra extra nessa qualidade. Para um avatar pequeno, o modo automático reduz a quantidade de fios. Em um close, compare a borda da chama e o relevo da barra em qualidade alta.

### 4. Construir um gesto que possa ser repetido

[avatar.js](../src/avatar.js) calcula a pose a partir do estado e do tempo local em segundos. Um pivô controla respiração, inclinação e compressão do corpo. Os pés têm apoio independente. Os braços ligam os ombros às mãos. No salto, o corpo encolhe antes de subir e volta a comprimir na aterrissagem.

Nas cenas de tecnologia, [tech.js](../src/tech.js) fornece os pontos que as mãos devem alcançar. O controlador converte esses pontos para o espaço do corpo. É o que permite ao Corino se inclinar sobre o notebook mantendo as patas junto às teclas. Para depurar um contato, pause, gire a câmera e volte ao mesmo instante depois de trocar de ação.

## Da primeira versão à galeria

A primeira versão reuniu 18 estados no navegador. Seis acompanhavam o atendimento, seis vinham da folha de expressões e seis mostravam a tecnologia em uso. A segunda rodada acrescentou ações ligadas à criação de produtos. Agora a galeria reúne **24 estados**.

| Situação | Animação nova | Como distinguir os momentos |
| --- | --- | --- |
| Surgiu uma proposta | `brainstorm` com lâmpada | Use `thinking` durante a análise e a lâmpada ao apresentar uma ideia. |
| Um problema foi resolvido | `solved` com sinal de verificação | Use `success` para uma etapa concluída. Reserve `solved` para a correção verificada. |
| Uma operação ganhou velocidade | `turbo` com velocímetro | Mostre a aceleração quando ela tiver uma causa conhecida. O mostrador é ilustrativo. |
| Uma entrega entrou no ar | `launch` com foguete | Espere a confirmação de publicação no ambiente indicado. |
| O trabalho está em curso | `sprint` em corrida | Mostre uma etapa ativa e informe em texto qual é. |
| Uma ideia ganhou forma | `prototype` com blocos | Identifique o que já pode ser testado e o que ainda é simulação. |

Em [speed.js](../src/speed.js), as seis ações seguem ciclos de quatro segundos. Para comparar um mesmo gesto entre versões, pause o ciclo em um ponto fácil de reconhecer. Em `brainstorm`, a lâmpada já está acesa em 1,5 s. Em `launch`, o foguete está subindo em 2 s. Em `prototype`, os oito blocos já formaram o cubo em 3 s. No mesmo instante, o mostrador de `turbo` marca 100.

O [guia de personalidade](./PERSONALIDADE.md) traz falas para esses momentos. Os [exemplos de integração](../examples/README.md) mostram como o aplicativo envia o estado ao personagem.

## Como reproduzir o trabalho

**Para ver o modelo**, abra `dist/Corino-Studio.html` em um navegador com WebGL 2. Comece pelo aceno, pause, gire para três quartos e confira a barra sobre a testa. Depois experimente uma cena com objeto e volte ao descanso.

**Para recompilar**, use Node.js 24 e npm na raiz do projeto. Os comandos de compilação e exportação substituem os artefatos gerados. Guarde à parte qualquer edição manual nesses arquivos.

```sh
npm ci
npm run build
npm run export
npm run export:fur
npm test
```

**Para alterar o contorno**, edite a lista `outline` em `scripts/shape.py`. Com Python 3.12 em macOS ou Linux, execute a sequência abaixo antes de repetir a compilação, as exportações e os testes.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r scripts/requirements-mesh.txt
python scripts/shape.py
```

**Para comparar o aceno com a referência**, siga a preparação do [guia de vídeo](./VIDEO.md). O roteiro [poster.json](../examples/poster.json) fixa o instante em 1,155 s, a rotação horizontal em 2,5° e o zoom em 1,045. O comando requer uma pasta de saída nova.

```sh
python scripts/render.py comparacao-aceno --frames --scenes examples/poster.json --fps 1 --width 2048 --height 2048
```

### O que cada saída preserva

| Saída | O que se pode reproduzir | Limite |
| --- | --- | --- |
| Pranchas PNG | Referências de forma, cor e gesto | As ilustrações originais são arquivos de referência. Os scripts reproduzem o modelo 3D. |
| Estúdio e renderizador | Estados da galeria, objetos, câmera e movimento da boca por intensidade do áudio | A abertura da boca acompanha o volume. O código não identifica fonemas. |
| GLB leve e GLB com pelúcia | 12 clipes básicos de quatro segundos, amostrados a 20 Hz | O leve omite os fios. Os materiais e a luz variam entre programas. |
| Cena do Blender | As mesmas 12 ações organizadas em faixas de 96 quadros a 24 fps | A cena tem câmera e luz próprias. Use o estúdio para as ações adicionais da galeria. |

O mesmo tempo de animação permite comparar poses. O resultado em pixels também depende da câmera, do navegador, do dispositivo e da iluminação.

## Como acrescentar outra ação

1. Descreva o acontecimento que inicia a ação, a informação que ela comunica e o que a encerra. Compare com os estados existentes antes de criar uma chave.
2. Desenhe a pose em tamanho de avatar. Mantenha visíveis a barra, o rosto e o recorte da chama. Se houver objeto, marque os pontos de contato das mãos.
3. Implemente o movimento em função do tempo local. Registre a chave no controlador, na tipagem, no estúdio e na galeria. Atualize os exemplos e a orientação de uso do agente.
4. Teste o começo, o meio e a volta do ciclo. Entre por outra ação, volte ao mesmo instante e procure peças que tenham ficado visíveis. Confira também a versão pausada e a leitura do estado em texto.
5. Recompile e execute os testes. Compare a vista frontal e a vista em três quartos, tanto em tela pequena quanto em um quadro de vídeo. Se o formato portátil também mudar, atualize o exportador, a montagem do Blender e os testes dos clipes.

[Voltar ao projeto](../README.md) · [Identidade](./IDENTIDADE.md) · [Personalidade](./PERSONALIDADE.md) · [Vídeo](./VIDEO.md)
