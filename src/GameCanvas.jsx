import { useEffect, useRef } from 'react';
import { Engine, H } from './game/engine.js';

const KEYS = {
  ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right',
  ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down',
};

export default function GameCanvas({ tower, apiRef, onQuestion, onHud, onWin, onJump }) {
  const canvasRef = useRef(null);
  const cbs = useRef({});
  cbs.current = { onQuestion, onHud, onWin, onJump };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const logicalW = () => Math.min(620, Math.max(180, (canvas.clientWidth / Math.max(1, canvas.clientHeight)) * H));
    const engine = new Engine(tower, {
      onQuestion: (q) => cbs.current.onQuestion(q),
      onHud: (h) => cbs.current.onHud(h),
      onWin: (s) => cbs.current.onWin(s),
      onJump: () => cbs.current.onJump?.(),
    }, logicalW());
    apiRef.current = engine;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      engine.setWidth(logicalW());
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    window.addEventListener('orientationchange', resize);

    let raf, last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      engine.update(dt);
      ctx.setTransform(canvas.width / engine.W, 0, 0, canvas.height / H, 0, 0);
      engine.render(ctx);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const kd = (e) => {
      if (e.code === 'Space' || e.key === ' ') { engine.jump(); e.preventDefault(); return; }
      const k = KEYS[e.key];
      if (k) { engine.input[k] = true; e.preventDefault(); }
    };
    const ku = (e) => { const k = KEYS[e.key]; if (k) engine.input[k] = false; };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('orientationchange', resize);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      apiRef.current = null;
    };
  }, [tower, apiRef]);

  const tap = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const eng = apiRef.current;
    if (!eng) return;
    eng.tap(((e.clientX - r.left) / r.width) * eng.W, ((e.clientY - r.top) / r.height) * H);
  };

  return (
    <canvas
      ref={canvasRef} onPointerDown={tap} className="board"
      aria-label="Spelplanen: klättra uppför tornet, hoppa över tunnor och svara på Kongs mattefrågor"
    />
  );
}