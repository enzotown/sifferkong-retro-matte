import { useEffect, useRef } from 'react';
import { Engine, W, H } from './game/engine.js';

const KEYS = {
  ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right',
  ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down',
};

export default function GameCanvas({ tower, apiRef, onQuestion, onHud, onWin }) {
  const canvasRef = useRef(null);
  const cbs = useRef({ onQuestion, onHud, onWin });
  cbs.current = { onQuestion, onHud, onWin };

  useEffect(() => {
    const engine = new Engine(tower, {
      onQuestion: (q) => cbs.current.onQuestion(q),
      onHud: (h) => cbs.current.onHud(h),
      onWin: (s) => cbs.current.onWin(s),
    });
    apiRef.current = engine;
    const ctx = canvasRef.current.getContext('2d');
    let raf, last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      engine.update(dt);
      engine.render(ctx);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const kd = (e) => { const k = KEYS[e.key]; if (k) { engine.input[k] = true; e.preventDefault(); } };
    const ku = (e) => { const k = KEYS[e.key]; if (k) engine.input[k] = false; };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      apiRef.current = null;
    };
  }, [tower, apiRef]);

  const tap = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    apiRef.current?.tap(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
  };

  return (
    <canvas
      ref={canvasRef} width={W} height={H} onPointerDown={tap} className="board"
      aria-label="Spelplanen: klättra uppför tornet och svara på tunnorna"
    />
  );
}
