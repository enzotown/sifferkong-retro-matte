import { useRef } from 'react';

// Genomskinlig joystick för vänster tumme – som på en handkontroll.
export default function Joystick({ onChange }) {
  const baseRef = useRef(null);
  const knobRef = useRef(null);
  const center = useRef({ x: 0, y: 0 });

  const emit = (dx, dy) => {
    const r = baseRef.current.clientWidth / 2;
    const max = r * 0.6;
    const len = Math.hypot(dx, dy);
    const k = len > max ? max / len : 1;
    if (knobRef.current) knobRef.current.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const nx = dx / max, ny = dy / max;
    onChange({ left: nx < -0.3, right: nx > 0.3, up: ny < -0.35, down: ny > 0.35 });
  };

  const release = () => {
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    onChange({ left: false, right: false, up: false, down: false });
  };

  const down = (e) => {
    e.preventDefault();
    const r = baseRef.current.getBoundingClientRect();
    center.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    baseRef.current.setPointerCapture(e.pointerId);
    emit(e.clientX - center.current.x, e.clientY - center.current.y);
  };

  const move = (e) => {
    if (!baseRef.current?.hasPointerCapture(e.pointerId)) return;
    emit(e.clientX - center.current.x, e.clientY - center.current.y);
  };

  return (
    <div
      ref={baseRef} className="stick" role="group" aria-label="Rörelsekontroll: dra för att gå och klättra"
      onPointerDown={down} onPointerMove={move} onPointerUp={release}
      onPointerCancel={release} onPointerLeave={release} onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={knobRef} className="stick-knob" aria-hidden="true" />
    </div>
  );
}