# Corino | Referência para novas cenas

A arte aprovada em `assets/Corino-Referencia.png` orienta a vista frontal. As folhas `Corino-Expressoes.png` e `Corino-Tech.png`, na mesma pasta, registram as poses. O volume das costas, os perfis e as articulações são interpretações para a passagem ao 3D. O arquivo `Corino-Transparente.png` é uma renderização frontal de 2048 × 2048 com canal alfa para capa, carregamento ou alternativa estática.

## O que dá identidade ao Corino

- Um único corpo de pelúcia, baixo e arredondado, com a base quase plana e laterais de hexágono suave. Sem pescoço ou divisão entre rosto e tronco.
- Duas pontas de chama à direita de quem olha. A superior é maior. Preserve o recorte arredondado entre as pontas. Para trocar a direção do olhar, rotacione o modelo. Espelhar a arte inverte a marca.
- A barra branca sobe da esquerda para a direita acompanhando o volume. Ela tem extremidades arredondadas, sombra de contato e fios próprios.
- Olhos pequenos de botão castanho, com reflexo claro. Boca curta e curva. Sobrancelhas só nas expressões que precisam de ênfase.
- Mão e pé à esquerda do observador em lilás, par à direita em azul. Patinhas arredondadas sem dedos. O aceno eleva a mão e o pé lilás.
- Mantenha o rosa próximo ao alto da chama. O miolo é lavanda e a lateral direita termina em azul-claro. Para preservar a aparência neutra, use cor mais forte em pequenos sinais dos objetos.

## Paleta do modelo

As cores abaixo são os parâmetros de material em sRGB usados pelo código. A iluminação, as sombras e os fios produzem variações no quadro final. São aproximações visuais da referência aprovada.

| Área | Cor de base |
| --- | --- |
| Coroa à esquerda | `#DA84B1` |
| Lilás | `#AA94C4` |
| Centro | `#A7B0D9` |
| Azul | `#9AC6DD` |
| Ciano | `#90CFDB` |
| Barra em relevo | `#FFFAF6` |
| Mãos, esquerda e direita da imagem | `#C2B4DA` e `#AFD3EB` |
| Pés, esquerda e direita da imagem | `#AFA6CB` e `#9AC6DC` |
| Olhos no modelo portátil | `#301F1C` |
| Traços e interior da boca | `#221A23` |
| Língua | `#FF8B9F` |

A paleta compartilhada fica em `src/plush.js`. Os materiais faciais ficam em `src/avatar.js`. Há 264.300 fios no nível alto, distribuídos por área de superfície com sementes fixas. Dos fios, 212.000 pertencem ao corpo. O desenho usa fitas afiladas, com uma dobra adicional nos fios do corpo em alta qualidade. Em close, prefira `high` e uma câmera frontal ou em três quartos.

## Proporção e movimentos

A largura aproximada da silhueta é 1,91 e a altura até a ponta é 2,18 nas unidades do modelo. Os olhos ficam simétricos a 0,271 do eixo central, com raios de 0,064 e 0,074. A boca fica centralizada em Y = 1,02. A barra vai de (-0,174, 1,364) a (0,174, 1,776). A profundidade desses elementos acompanha a superfície curva.

| Momento | Estado | Direção da animação |
| --- | --- | --- |
| Pronto | `idle` | Respiração e piscada |
| Entrada de voz | `listening` | Inclinação e mão junto ao rosto |
| Processamento | `thinking` | Sobrancelha erguida e mão sob o queixo |
| Reprodução da resposta | `speaking` | Boca variável e gesto com a mão azul |
| Resultado confirmado | `success` | Pequeno salto com antecipação e retorno |
| Problema na execução | `error` | Mãos juntas e curva da boca invertida |
| Boas-vindas | `wave` | Aceno, piscadela e passo à frente |
| Comemoração | `joy` | Salto com olhos sorridentes |
| Descoberta | `curious` | Cabeça inclinada, gesto de dúvida |
| Surpresa | `surprise` | Olhos maiores e boca redonda |
| Acolhimento | `hug` | Braços abertos |
| Descanso | `sleep` | Olhos fechados, mãos apoiadas e respiração lenta |
| Desenvolvimento | `coding` | Digitação no notebook |
| Robótica | `robot` | Ajuste de um robô com chave de fenda |
| Inteligência artificial | `ai` | Apresentação de uma rede de nós em rotação |
| Pilotagem | `drone` | Controle remoto e drone em voo |
| Diagnóstico | `inspect` | Exame de uma placa com lupa |
| Atendimento | `support` | Fala pelo headset com dispositivo na mão |

As animações se repetem enquanto o estado estiver ativo. Em uma conversa, retorne a `idle` assim que a resposta terminar. Reserve `success` para uma ação confirmada pelo serviço. Em uma falha, associe `error` a uma mensagem textual com o próximo passo.
