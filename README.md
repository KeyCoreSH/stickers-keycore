# KeyCore 2027 · Recife em Código

[Explorar a coleção](https://keycoresh.github.io/stickers-keycore/) · [Ver o baralho](https://keycoresh.github.io/stickers-keycore/#cartas) · [Acervo de 2026](ACERVO-2026.md)

Uma coleção para devs que leva o Recife para a tampa do notebook. A sombrinha roda com `npm run frevo`, o galo canta por cron e o caranguejo inicia um repositório no mangue.

<p align="center">
  <img src="colecao-2027/adesivos/13.svg" width="23%" alt="Oxe, 404!">
  <img src="colecao-2027/adesivos/02.png" width="21%" alt="npm run frevo">
  <img src="colecao-2027/adesivos/17.svg" width="23%" alt="Sem bug, visse?">
  <img src="colecao-2027/adesivos/11.png" width="21%" alt="git branch broto">
</p>

## 24 adesivos

Cada peça leva a assinatura da KeyCore no próprio recorte. Os grupos têm seis adesivos cada.

| Grupo | Ideia | Originais |
| --- | --- | --- |
| Código de rua | Humor de quem abre PR, revisa e faz deploy | A13 a A18 · SVG |
| Recife em traços | Comandos e referências locais, do mangue ao frevo | A01 a A06 · PNG transparente |
| IA de bolso | Terminal, visão computacional, hardware e café | A07 a A12 · PNG transparente |
| Tempo de volta | Automação, foco e tempo livre | A19 a A24 · SVG |

[Todos os adesivos](colecao-2027/adesivos/) · [Histórias, descrições e arquivos de cada peça](colecao-2027/catalogo.js)

## 12 cartas colecionáveis

<p align="center">
  <img width="23%" src="colecao-2027/cartas/01.webp" alt="Guardião do Mangue">
  <img width="23%" src="colecao-2027/cartas/08.webp" alt="Farol de Pacotes">
  <img width="23%" src="colecao-2027/cartas/10.webp" alt="Galo de Silício">
  <img width="23%" src="colecao-2027/cartas/10-verso.webp" alt="Verso do Galo de Silício">
</p>

- **Mangue e mar** reúne Guardião do Mangue, Garça Lunar, Radar de Boa Viagem e Memória dos Corais.
- **Cidade em rede** percorre Ponte de Dados, Vela do Capibaribe, Rua em Camadas e Farol de Pacotes.
- **Ritmo e sinal** traz Passo de Frevo, Galo de Silício, Pulso de Alfaia e Mangue em Rede.

Cada [carta](colecao-2027/cartas/) tem frente e verso de 1008 × 1408 px. O verso conta uma história fictícia sobre uma aplicação de tecnologia. Os níveis rara, épica e lendária identificam a edição artística. Não há limitação digital de tiragem.

## Galeria, álbum e impressão

Use a busca por ID, nome ou assunto e filtre um grupo. Abra uma carta para virá-la. O marcador guarda as peças de 2027 no álbum local do navegador. O álbum não requer conta e não sincroniza entre aparelhos.

**Baixar coleção** gera um ZIP local com os 24 adesivos em PNG, os 12 vetores originais em SVG e as 24 faces das cartas em PNG. O botão ao lado da busca exporta só a seleção visível. Para obter o acervo HD de 2026, use os links de cada peça no [comparador](https://keycoresh.github.io/stickers-keycore/#acervo).

Para imprimir em A4, abra a prévia pela seleção ou pela peça individual. Use escala de 100%, sem margens ou cabeçalhos. Os adesivos têm até 50 mm no lado maior. As cartas têm 63 × 88 mm. Imprima em frente e verso pela borda longa, com uma folha de prova. A arte está em RGB. Combine sangria, perfil de cor e faca de corte com a gráfica antes de rodar um lote comercial.

## Uso em eventos de desenvolvimento

| Encontro | Sugestão de kit | Conversa que a carta pode abrir |
| --- | --- | --- |
| Meetup de software | A13, A14, A17 e C05 | Como detectar uma falha antes que vire incidente? |
| Oficina de IA | A08, A09, A11 e C01 | O que dá para executar localmente sem rede? |
| Encontro de comunidade | A01, A02, A04 e C10 | Como estimar o tamanho de um bloco sem guardar rostos? |

A pessoa escolhe o adesivo que usaria no notebook. O verso da carta propõe um assunto para a conversa. Para atribuir visitas no site da KeyCore, a campanha usa `utm_source=colecao2027`, `utm_campaign=recife_em_codigo` e os meios `galeria` e `impresso`. A medição depende da configuração de analytics no site de destino.

## Desenvolvimento

A galeria é estática, com JS e CSS locais. Na raiz do repositório, execute `python3 -m http.server 8080` e abra [localhost](http://localhost:8080/). A geração de PNG e ZIP requer HTTP ou HTTPS.

- Rode `node scripts/check-2027.cjs` para validar o catálogo e as artes da edição.
- A pasta `colecao-2027/` reúne fontes, marca, artes, catálogo, galeria, downloads e impressão. A fonte [Manrope](colecao-2027/marca/OFL.txt) usa a licença SIL OFL. A assinatura colorida vem de [KeyCoreSH/keycore-instagram](https://github.com/KeyCoreSH/keycore-instagram/tree/main/src/logos).
- O pipeline anterior continua documentado no [acervo](ACERVO-2026.md). O gerador `scripts/build_readme.js` atualiza só esse documento. Os originais e as restaurações 8K continuam na main.
- O script `scripts/deploy_pages.sh` monta a versão leve para a branch gh-pages. O comparador carrega as artes grandes sob demanda.

KeyCore Tech Hub · Recife, PE · [keycore.com.br](https://keycore.com.br/)
