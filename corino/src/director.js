import {catalog} from './catalog.js';

const byEvent=new Map(catalog.map(item=>[item.event,item]));
for (const name of ['session.cancelled','voice.ended','request.cancelled']) byEvent.set(name,byEvent.get('agent.ready'));

/** Traduz sinais explícitos do produto em estados, sem interpretar mensagens. */
export function selectAnimation(event,{confirmed=false}={}){
  const entry=byEvent.get(event);
  if(!entry || (entry.confirmed && confirmed!==true))return null;
  return entry.id;
}

/** Crie um canal por avatar. begin() devolve um emissor exclusivo para o turno. */
export function createDirector(controller, options={}){
  const reduced=options.reducedMotion??globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  let generation=0,timer,closed=false,revision=0;
  if(reduced)controller.setPaused(true);
  function clear(){clearTimeout(timer);revision++}
  function dispatch(event,data={}){
    if(closed)return false;
    if(event==='voice.level'){
      if(!['speaking','support'].includes(controller.getState())||!Number.isFinite(data.amplitude))return false;
      if(!reduced)controller.setAmplitude(Math.min(1,Math.max(0,data.amplitude)));
      return true;
    }
    if(event==='voice.ended'&&!['speaking','support'].includes(controller.getState()))return false;
    const id=selectAnimation(event,data);
    if(!id)return false;
    const info=byEvent.get(event);
    clear();
    controller.setAmplitude(null);
    if(controller.getState()!==id)controller.setState(id);
    if(reduced)controller.seek(info.poster);
    if(info.hold){
      const tag=revision;
      timer=setTimeout(()=>{
        if(!closed&&tag===revision&&controller.getState()===id)dispatch('agent.ready');
      },info.hold*1000);
    }
    if(['task.failed','session.cancelled','request.cancelled'].includes(event))generation++;
    return true;
  }
  function begin(){
    clear();
    const myTurn=++generation;
    return (event,data)=>myTurn===generation&&dispatch(event,data);
  }
  function cancel(){generation++;return dispatch('agent.ready')}
  function dispose(){clear();closed=true;generation++}
  return {begin,dispatch,cancel,dispose};
}
