// O segundo representa a pose para as miniaturas e para movimento reduzido.
// hold é o tempo de permanência em segundos. Zero aguarda o próximo evento.
const groups=['Agente','Expressões','Tech','Velocidade'];
const entries=[
  [0,'idle','Disponível','agent.ready','Uma respiração tranquila enquanto aguarda a próxima pergunta.',0.74,0],
  [0,'listening','Ouvindo','voice.listening','Mão junto ao rosto e atenção em quem está falando.',1.14,0],
  [0,'thinking','Pensando','request.started','Pausa para organizar as pistas e escolher o próximo passo.',1.56,0],
  [0,'speaking','Falando','voice.playing','Abre a boca no ritmo da resposta e gesticula com a mão azul.',0.09,0],
  [0,'success','Sucesso','task.completed','Um salto curto para celebrar uma tarefa concluída.',0.08,1.65,true],
  [0,'error','Atenção','task.failed','Junta as patinhas e sinaliza que algo precisa de atenção.',0.8,0],
  [1,'wave','Aceno','session.opened','Dá o primeiro passo, pisca e acena para quem chegou.',0.36,2.2],
  [1,'joy','Alegria','milestone.reached','Fecha os olhos e comemora um marco do projeto.',0.12,2,true],
  [1,'curious','Curiosidade','input.needed','Inclina a cabeça quando falta uma informação.',0.71,0],
  [1,'surprise','Surpresa','discovery.new','Arregala os olhos diante de uma descoberta inesperada.',0.52,1.8],
  [1,'hug','Abraço','support.comfort','Abre os braços para acolher quem precisa de uma pausa.',1.45,2.5],
  [1,'sleep','Descanso','session.sleep','Desacelera a respiração enquanto o assistente descansa.',2.1,0],
  [2,'coding','Código','code.writing','Digita no notebook enquanto uma solução ganha forma.',1.41,0],
  [2,'robot','Robótica','hardware.building','Ajusta o robô com uma pequena chave de fenda.',1.74,0],
  [2,'ai','Rede de IA','model.explaining','Mostra um holograma com os nós de uma rede em movimento.',0.57,0],
  [2,'drone','Drone','drone.piloting','Coordena o controle e o voo de um pequeno drone.',1.03,0],
  [2,'inspect','Inspeção','check.running','Examina uma placa com a lupa enquanto verifica os detalhes.',0.36,0],
  [2,'support','Suporte','support.active','Usa o headset para acompanhar uma conversa de suporte.',0.09,0],
  [3,'brainstorm','Ideia','idea.exploring','A lâmpada acende quando ele encontra um caminho para testar.',2.17,0],
  [3,'solved','Resolvido','check.passed','Ergue o sinal de confirmação depois que a validação passa.',1.33,2.7,true],
  [3,'turbo','De 0 a 100','work.accelerating','Acelera o ponteiro até 100. É uma brincadeira com velocidade.',3.04,3.63],
  [3,'launch','Lançamento','release.published','Um foguete decola para celebrar uma publicação confirmada.',2.04,3.56,true],
  [3,'sprint','Corrida','work.running','Entra em disparada enquanto uma tarefa está em execução.',0.19,0],
  [3,'prototype','Protótipo','prototype.building','Transforma o desenho no papel em blocos de um novo produto.',3.21,0]
];
export const catalog=Object.freeze(entries.map(([group,id,name,event,description,poster,hold,confirmed=false])=>
  Object.freeze({id,name,event,description,poster,hold,confirmed,seconds:4,group:groups[group]})));
export const states=Object.freeze(catalog.map(a=>a.id));
export const byId=Object.freeze(Object.fromEntries(catalog.map(a=>[a.id,a])));
