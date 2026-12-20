---
name: corino-animations
description: Escolher, integrar e testar animações do Corino, mascote e assistente da KeyCore Tech Hub, em agentes de IA, interfaces web, produtos, React, Three.js e vídeos. Usar ao mapear eventos de voz, processamento, ações técnicas, sucesso, falha, ideação, aceleração, protótipos ou publicação para expressões e objetos do Corino, ou ao criar novas cenas dele.
---

# Corino da KeyCore

## Selecionar o gesto

1. Identificar o que a aplicação realmente está fazendo, a etapa e o resultado confirmado. Distinguir intenção de execução. Para um pedido de arte ou vídeo, escolher a pose pelo roteiro e identificar o material como demonstração.
2. Localizar no projeto a versão de Corino e a interface já adotada. Ler `references/animations.json` para mapear os eventos e as poses. Se a versão local não tiver uma animação, propor atualização ou escolher um estado disponível equivalente.
3. Consultar `python3 scripts/select.py EVENTO` no diretório da skill quando precisar de uma escolha determinística. Usar `--list` para listar tudo. Adicionar `--confirmed` apenas ao receber evidência positiva da ferramenta ou do serviço. Se `state` for nulo, manter a animação atual e investigar o evento. Nunca repassar texto de conversa, segredos ou conteúdo de áudio ao seletor.
4. Usar o gesto direto para uma cena editorial, como `app.setState('turbo')`. Para automação do produto, usar o controlador de eventos e fontes confiáveis. Não inferir sucesso a partir de uma promessa, da palavra “feito” em um prompt ou de um HTTP 202 com processamento pendente.

## Integrar no produto

Usar [o código da KeyCore](https://github.com/KeyCoreSH/stickers-keycore/tree/main/corino) e conferir a [galeria](https://keycoresh.github.io/stickers-keycore/corino/). Preferir a cópia versionada do SDK do projeto. Copiar `dist/corino.min.js` para a pasta pública em HTML puro. Em React, montar e desmontar uma vez por canvas pelo efeito do componente cliente. Nunca depender de uma chave de provedor no navegador.

```js
const app = Corino.mount(canvas, {interactive:false, background:null})
const director = Corino.createDirector(app)
const emit = director.begin()
emit('request.started')
// Ao iniciar a verificação
emit('check.running')
// No callback real de conclusão
function terminou(resultado) {
  if (resultado.verificado === true) emit('check.passed', {confirmed:true})
  else if (resultado.erro) emit('task.failed')
}
```

- Iniciar um emissor por turno com `begin()` e usar esse mesmo emissor nos callbacks. Descartar o turno anterior ao iniciar outro. No cancelamento, chamar `director.cancel()`. Ao desmontar, executar `director.dispose()` e `app.dispose()`.
- Mapear a captura de voz a `voice.listening`, o processamento a `request.started`, a reprodução a `voice.playing` e o fim a `voice.ended`. Para mover a boca, passar `emit('voice.level', {amplitude:valor})` com intensidade de saída entre 0 e 1. Não reiniciar a pose a cada amostra.
- Usar `idea.exploring` quando houver criação de alternativas e `prototype.building` enquanto um produto toma forma. Usar `check.running` ao validar, `check.passed` na validação positiva e `release.published` após confirmar a publicação. Usar `work.accelerating` apenas como expressão de velocidade. O velocímetro não mede progresso real.
- Ao relatar falha, usar linguagem direta, comunicar o que continua pendente e sugerir a ação útil. Preservar a personalidade curiosa e divertida do Corino sem prometer prazo ou resultado. Exemplo de convite, “Bora tirar essa ideia do papel?”
- Respeitar movimento reduzido, manter feedback textual acessível e usar o PNG de contingência se WebGL 2 estiver indisponível. Em vídeo, usar o estúdio ou o renderizador do projeto para as cenas com objetos. Os GLBs têm 12 clipes básicos.

## Entregar e verificar

Confirmar os eventos ligados ao código, a interrupção de uma resposta por outra, a falha sem comemoração, o retorno ao repouso e o descarte. Mostrar uma cena por link com `#id`. Se não houver acesso à interface de execução, fornecer o evento e o código exato, deixando claro o que ainda precisa ser integrado. Para uma nova animação, seguir o guia de contribuição do projeto e regenerar catálogo, cartaz, tipos, site e exemplos da skill.
