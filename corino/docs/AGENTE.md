# Como o agente escolhe uma animação

O Corino traduz o trabalho do assistente em gestos. A aplicação informa o que aconteceu. A skill ajuda a escolher o evento ao integrar o produto. O controlador no navegador recebe esse evento e move o personagem. O modelo de linguagem, a voz e as ferramentas continuam conectados ao backend de cada projeto.

## Ligar ao produto

Carregue `dist/corino.min.js` na página e mantenha uma instância por canvas. O exemplo a seguir liga uma verificação ao resultado do seu serviço. `verificar` é uma função do seu produto que devolve um objeto com `status`.

```js
const app = Corino.mount(document.querySelector('#corino'), {
  background: null, interactive: false
})
const director = Corino.createDirector(app)

async function conferir(verificar) {
  const emit = director.begin()
  emit('request.started')
  try {
    emit('check.running')
    const resultado = await verificar()
    if (resultado.status === 'aprovado') {
      emit('check.passed', {confirmed: true})
    } else if (resultado.status === 'falhou') {
      emit('task.failed')
    } else {
      emit('work.running')
    }
    return resultado
  } catch (erro) {
    emit('task.failed')
    throw erro
  }
}
```

Ao receber um novo pedido, chame `director.begin()` e conserve o emissor enquanto o mesmo turno estiver ativo. Callbacks do turno anterior passam a devolver `false`. Ao cancelar, execute `director.cancel()`. Ao sair da tela, execute `director.dispose()` e `app.dispose()`. O cancelamento visual não cancela uma requisição do seu serviço. Ligue também o cancelamento real do backend.

## Dois fluxos de exemplo

**Do primeiro rascunho ao lançamento.** Comece em `idea.exploring` com a lâmpada. Passe para `prototype.building` quando os blocos estiverem tomando forma. Use `code.writing` durante a implementação e `check.running` ao testar. Após aprovação dos testes, envie `check.passed` com confirmação. Só emita `release.published` com confirmação quando a nova versão estiver publicada. Uma entrada na fila pode usar `work.running`.

**Conversar com voz.** Use `voice.listening` ao iniciar a captura, `request.started` ao aguardar o agente e `voice.playing` assim que o áudio de resposta começar. Envie `emit('voice.level', {amplitude: 0.4})` com valores entre 0 e 1 durante a reprodução. Encerre com `voice.ended`. O movimento de boca é proporcional à energia do sinal. Esse modo não identifica fonemas.

## Contrato de eventos

O catálogo completo está em [animations.json](../skills/corino-animations/references/animations.json). `hold` é a permanência em segundos. Quando vale zero, o estado aguarda outro evento. `poster` marca um instante representativo para movimento reduzido. Os quatro segundos do catálogo são a janela de demonstração de cada cena. Objetos contínuos, como as hélices do drone, podem ter outros períodos.

<!-- EVENT_TABLE -->
| Evento | Estado | Permanência | Confirmação |
| --- | --- | --- | --- |
| `agent.ready` | [`idle`](https://keycoresh.github.io/stickers-keycore/corino/#idle) | Até o próximo sinal |  |
| `voice.listening` | [`listening`](https://keycoresh.github.io/stickers-keycore/corino/#listening) | Até o próximo sinal |  |
| `request.started` | [`thinking`](https://keycoresh.github.io/stickers-keycore/corino/#thinking) | Até o próximo sinal |  |
| `voice.playing` | [`speaking`](https://keycoresh.github.io/stickers-keycore/corino/#speaking) | Até o próximo sinal |  |
| `task.completed` | [`success`](https://keycoresh.github.io/stickers-keycore/corino/#success) | 1,65 s | Sim |
| `task.failed` | [`error`](https://keycoresh.github.io/stickers-keycore/corino/#error) | Até o próximo sinal |  |
| `session.opened` | [`wave`](https://keycoresh.github.io/stickers-keycore/corino/#wave) | 2,2 s |  |
| `milestone.reached` | [`joy`](https://keycoresh.github.io/stickers-keycore/corino/#joy) | 2 s | Sim |
| `input.needed` | [`curious`](https://keycoresh.github.io/stickers-keycore/corino/#curious) | Até o próximo sinal |  |
| `discovery.new` | [`surprise`](https://keycoresh.github.io/stickers-keycore/corino/#surprise) | 1,8 s |  |
| `support.comfort` | [`hug`](https://keycoresh.github.io/stickers-keycore/corino/#hug) | 2,5 s |  |
| `session.sleep` | [`sleep`](https://keycoresh.github.io/stickers-keycore/corino/#sleep) | Até o próximo sinal |  |
| `code.writing` | [`coding`](https://keycoresh.github.io/stickers-keycore/corino/#coding) | Até o próximo sinal |  |
| `hardware.building` | [`robot`](https://keycoresh.github.io/stickers-keycore/corino/#robot) | Até o próximo sinal |  |
| `model.explaining` | [`ai`](https://keycoresh.github.io/stickers-keycore/corino/#ai) | Até o próximo sinal |  |
| `drone.piloting` | [`drone`](https://keycoresh.github.io/stickers-keycore/corino/#drone) | Até o próximo sinal |  |
| `check.running` | [`inspect`](https://keycoresh.github.io/stickers-keycore/corino/#inspect) | Até o próximo sinal |  |
| `support.active` | [`support`](https://keycoresh.github.io/stickers-keycore/corino/#support) | Até o próximo sinal |  |
| `idea.exploring` | [`brainstorm`](https://keycoresh.github.io/stickers-keycore/corino/#brainstorm) | Até o próximo sinal |  |
| `check.passed` | [`solved`](https://keycoresh.github.io/stickers-keycore/corino/#solved) | 2,7 s | Sim |
| `work.accelerating` | [`turbo`](https://keycoresh.github.io/stickers-keycore/corino/#turbo) | 3,63 s |  |
| `release.published` | [`launch`](https://keycoresh.github.io/stickers-keycore/corino/#launch) | 3,56 s | Sim |
| `work.running` | [`sprint`](https://keycoresh.github.io/stickers-keycore/corino/#sprint) | Até o próximo sinal |  |
| `prototype.building` | [`prototype`](https://keycoresh.github.io/stickers-keycore/corino/#prototype) | Até o próximo sinal |  |
<!-- END_EVENTS -->

O controlador ignora eventos desconhecidos e os casos que exigem confirmação quando o sinal não contém `confirmed: true`. O aplicativo deve gerar esse campo a partir do resultado de uma ferramenta confiável. Um cancelamento, falha ou nova solicitação interrompe a animação anterior. Use uma indicação de estado em texto, além dos gestos. Para testar o mapa sem montar o canvas, use `Corino.selectAnimation('idea.exploring')` ou `Corino.selectAnimation('release.published', {confirmed:true})`.

## Reutilizar a skill

Abra [corino-animations](../skills/corino-animations/SKILL.md) e adicione o diretório completo à pasta de skills reconhecida pelo seu ambiente. Ela inclui guia, catálogo e seletor em Python sem dependências externas. Uma instrução útil para um novo projeto é “Use $corino-animations para ligar a consulta do usuário, a fala e a confirmação dos testes ao avatar existente”.

```sh
python3 skills/corino-animations/scripts/select.py request.started
python3 skills/corino-animations/scripts/select.py check.passed --confirmed
python3 skills/corino-animations/scripts/select.py --list
```

O seletor descreve a ação a exibir. Em produção, prefira entregar os eventos internos diretamente a `createDirector`. Mantenha um registro acessível do resultado e uma interface utilizável sem WebGL.
