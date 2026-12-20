# Como ampliar a galeria

Cada cena precisa comunicar um acontecimento reconhecível. Comece por uma frase que descreva quando o Corino entra em cena, com qual objeto e quando sai. No caso de um resultado, indique qual confirmação será recebida do serviço.

## Criar a animação

1. Escolha uma chave permanente como `prototype` e um evento de produto como `prototype.building`. Registre-os em `src/catalog.js`. Preserve os identificadores antigos. Defina a pose para a miniatura, a permanência e a necessidade de confirmação.
2. Modele os objetos em `src/tech.js` ou `src/speed.js`. Devolva a posição das duas mãos e os ajustes do corpo a partir do tempo local. Para uma nova expressão, edite `src/avatar.js`. Use segundos, sementes fixas e uma transformação calculada a partir do instante. Evite acumular rotação por quadro.
3. Atualize a união `State` em `src/corino.d.ts`, o ícone do estúdio, o mapeamento da categoria e a descrição na documentação. A galeria pública lê o catálogo pelo SDK. O link permanente usa a chave depois de `#`.
4. Compile, renderize a miniatura real e atualize o seletor da skill. Para alterar a prancha técnica, use `npm run drawing`. Para uma nova ação portátil, atualize também as listas de clipes no exportador e na cena Blender.
5. Teste câmera frontal e três quartos, celular, fundo transparente, controle de áudio e movimento reduzido. Compare olhos, chama, barra, paleta e contato das mãos com o objeto. Ao alternar com outra cena, confira se nenhum acessório ficou visível.

## Comandos

Use Node 24, npm, Python 3.12 e o utilitário zip. Trabalhe a partir da pasta `corino`. A primeira renderização de miniaturas requer as dependências de vídeo e o Chromium do Playwright.

```sh
npm ci
npm run build
python3 -m pip install -r scripts/requirements-video.txt
python3 -m playwright install chromium
npm run thumbs -- prototype
npm run catalog
npm run verify
```

Para recriar todas as miniaturas, omita a chave. Se não houver aceleração gráfica, use `npm run thumbs -- --software`. O comando `npm run verify` compila o SDK, monta `public` e roda os testes. Revise a página com `python3 -m http.server 8000 --directory public` e acesse `http://localhost:8000/`.

## Publicação

A fonte está em `main/corino` no repositório da KeyCore. O site é a pasta `corino` da branch `gh-pages`. Publique os arquivos gerados em `public` apenas dentro desse caminho. Preserve o índice de adesivos, o arquivo `.nojekyll` e o diretório de produção já hospedado. As alterações são independentes das demais coleções. Confira o endereço publicado e os links de cena depois do deploy.

## Ideias em aberto

- Mais formas de pensar com um mapa de conexões, uma lupa ou notas móveis.
- Uma bandeira de chegada para o fim de uma migração verificada.
- Um pit stop para otimização, com a peça retornando ao lugar ao concluir a manutenção.
- Uma entrega de bastão para a passagem de contexto entre agentes.

Uma contribuição deve incluir o gatilho, os limites de uso, a miniatura, uma captura curta e os testes da troca de estado.
