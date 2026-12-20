'use client';

import { useEffect, useRef, useState } from 'react';
import { mount, states, type State, type MountOptions, type Controller } from 'corino';

export type CorinoEvent = {
  id: string;
  state?: State;
  amplitude?: number | null;
};

/** Publique apenas no navegador, após montar o componente. */
export function sendToCorino(detail: CorinoEvent) {
  window.dispatchEvent(new CustomEvent<CorinoEvent>('keycore:corino', { detail }));
}

type CommonProps = {
  className?: string;
  label?: string;
  paused?: boolean;
  background?: string | null;
  quality?: MountOptions['quality'];
};

type Props = CommonProps & (
  | { eventId: string; state?: never; amplitude?: never }
  | { eventId?: never; state?: State; amplitude?: number | null }
);

/** Use props controladas ou um canal de eventos, sem misturar os dois. */
export function Corino({
  className, label = 'Corino, assistente da KeyCore', eventId,
  paused, background = null, quality = 'auto',
  state = 'idle', amplitude = null,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<Controller | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  // O renderizador só é criado no navegador e sobrevive às mudanças de estado.
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let app: Controller;
    try {
      app = mount(canvas, { quality, interactive: false });
      api.current = app;
      setUnavailable(false);
    } catch (err) {
      console.error('Corino 3D', err);
      setUnavailable(true);
      return;
    }

    function receive(event: Event) {
      const data = (event as CustomEvent<CorinoEvent>).detail;
      if (!data || data.id !== eventId) return;
      const { state: next, amplitude: value } = data;
      if (next !== undefined && !states.includes(next)) return;
      if (value != null && (!Number.isFinite(value) || value < 0 || value > 1)) return;
      if (next !== undefined && next !== app.getState()) {
        app.setAmplitude(null);
        app.setState(next);
      }
      if (value !== undefined) app.setAmplitude(value);
    }

    if (eventId !== undefined) window.addEventListener('keycore:corino', receive);
    return () => {
      window.removeEventListener('keycore:corino', receive);
      api.current = null;
      app.dispose();
    };
  }, [eventId, quality]);

  useEffect(() => {
    api.current?.setBackground(background);
  }, [background, eventId, quality]);

  useEffect(() => {
    if (eventId === undefined) api.current?.setState(state);
  }, [state, eventId, quality]);

  useEffect(() => {
    if (eventId === undefined) api.current?.setAmplitude(amplitude);
  }, [amplitude, eventId, quality]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => api.current?.setPaused(paused ?? media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [paused, eventId, quality]);

  return (
    <div className={className} style={{ position: 'relative', aspectRatio: '1 / 1' }}>
      <canvas ref={ref} role="img" aria-label={label}
        style={{ display: 'block', width: '100%', height: '100%' }} />
      {unavailable && <span role="status" style={{ position: 'absolute', inset: 0 }}>
        A prévia 3D precisa de WebGL 2.
      </span>}
    </div>
  );
}
export default Corino;
