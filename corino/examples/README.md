# Corino em HTML, React e Next.js

O Corino representa o estado do agente na interface. Seu aplicativo continua responsável por captar áudio, processar mensagens, executar ferramentas e reproduzir a voz. Os dois exemplos funcionam sem serviço externo ou chave de API.

## HTML puro

Abra `examples/widget.html` no navegador. Mantenha as pastas `dist` e `examples` no mesmo nível. Para incluir o avatar em uma página existente, copie `dist/corino.min.js` para os arquivos estáticos do seu projeto e ajuste o caminho do script.

```html
<canvas id="avatar" aria-label="Corino" style="width:240px;height:240px"></canvas>
<script src="/corino.min.js"></script>
<script>
  const avatar = Corino.mount(document.querySelector('#avatar'), {
    state: 'idle', quality: 'auto', background: null, interactive: false
  });
  avatar.setState('listening');
  // Ao remover o widget ou encerrar uma rota, execute avatar.dispose().
</script>
```

Esse trecho usa a API diretamente. O adaptador de eventos completo está em `widget.html`, nas funções `mount`, `receive` e `unmount`.

## React e Next.js

Na raiz do aplicativo consumidor, instale o pacote local. O exemplo supõe que a pasta extraída `corino` está ao lado da pasta do aplicativo.

```sh
npm install ../corino
```

Copie `Corino.tsx` para o diretório de componentes. Mantenha a diretiva `'use client'` no Next.js. O componente monta o WebGL no navegador e libera os recursos quando sai da página. Defina a largura no contêiner e mantenha uma instância montada enquanto o agente trabalha.

```tsx
'use client';

import Corino, { sendToCorino } from './Corino';

export default function Assistente() {
  return (
    <section style={{ width: 260 }}>
      <Corino eventId="principal" />
      <button onClick={() => sendToCorino({ id:'principal', state:'thinking' })}>
        Simular processamento
      </button>
    </section>
  );
}
```

Se a aplicação já tem o estado em React, prefira usar propriedades diretamente.

```tsx
<Corino state="speaking" amplitude={0.6} background="#faf5ee" />
```

Escolha apenas uma fonte de estado por instância. A propriedade `eventId` ativa o canal de eventos. Sem ela, use `state` e `amplitude`. A opção `paused` segue a preferência de movimento reduzido do sistema quando omitida. Use `paused={false}` após uma escolha explícita de retomar a animação.

## Contrato de eventos

O widget HTML e o componente React com `eventId` recebem o mesmo evento da janela. Envie uma atualização apenas quando o estado realmente mudar. Para a fala, envie somente a amplitude de cada amostra.

```js
function sinal(detail) {
  window.dispatchEvent(new CustomEvent('keycore:corino', {
    detail: { id: 'principal', ...detail }
  }));
}
```

| Campo de detail | Tipo | Uso |
| --- | --- | --- |
| `id` | string | Identificador da instância de destino. Use um ID diferente por agente. |
| `state` | State, opcional | Uma das 24 chaves do pacote. A troca de estado restaura a amplitude automática. |
| `amplitude` | número de 0 a 1 ou null, opcional | Abertura da boca. Zero mantém a abertura mínima e null reativa a fala automática. |

### Como mapear o ciclo de voz

Chame cada função abaixo no callback correspondente do seu SDK de áudio ou do seu agente. A boca deve acompanhar o som reproduzido, inclusive quando o texto chega antes da voz.

```js
const callbacks = {
  onCaptureStart:  () => sinal({ state: 'listening' }),
  onRequestStart:  () => sinal({ state: 'thinking' }),
  onPlaybackStart: () => sinal({ state: 'speaking', amplitude: 0 }),
  onPlaybackLevel: level => sinal({ amplitude: level }),
  onPlaybackEnd:   () => sinal({ state: 'idle', amplitude: null }),
  onToolSuccess:   () => sinal({ state: 'success' }),
  onFailure:       () => sinal({ state: 'error', amplitude: null }),
  onCancel:        () => sinal({ state: 'idle', amplitude: null })
};
```

Use um valor normalizado da energia do áudio de saída para `onPlaybackLevel`. Interrompa as amostras ao terminar a reprodução. Se o SDK fornecer apenas início e fim, use `amplitude: null` no início e omita `onPlaybackLevel`. A animação segue a intensidade da voz, sem reconhecimento de fonemas.

O contrato é local à página. Dispare os eventos depois da montagem. Se o aplicativo envia mensagens por WebSocket ou SSE, mapeie apenas os estados e a amplitude no navegador. Mantenha credenciais, dados de conversas e objetos do agente fora desses eventos.

### Estados disponíveis

| Grupo | Chaves |
| --- | --- |
| Agente | `idle`, `listening`, `thinking`, `speaking`, `success`, `error` |
| Expressões | `wave`, `joy`, `curious`, `surprise`, `hug`, `sleep` |
| Tecnologia | `coding`, `robot`, `ai`, `drone`, `inspect`, `support` |
| Velocidade | `brainstorm`, `solved`, `turbo`, `launch`, `sprint`, `prototype` |

Para selecionar a animação por evento de produto, consulte [o guia do agente](../docs/AGENTE.md).

Os exemplos usam apenas a área 3D como ilustração. Mantenha no próprio aplicativo os controles de conversa e uma indicação acessível do estado do agente. Assim, o atendimento continua utilizável quando o dispositivo não suporta WebGL 2.
