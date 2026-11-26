import { useEffect, useRef, useState } from 'react';
import GameCanvas from './GameCanvas.jsx';
import Question from './Question.jsx';
import { sfx, setSound } from './game/sound.js';

const KEY = 'sifferkong';
const load = () => {
  const base = { best: 0, bananas: 0, tower: 1, sound: true };
  try { return { ...base, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return base; }
};
const ev = (name, val) => window.skolappar?.event(name, val);

export default function App() {
  const [save, setSave] = useState(load);
  const [screen, setScreen] = useState('start');
  const [hud, setHud] = useState({ score: 0, combo: 0, diff: 1 });
  const [question, setQuestion] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [result, setResult] = useState(null);
  const apiRef = useRef(null);
  const closeT = useRef(null);

  useEffect(() => { setSound(save.sound); }, [save.sound]);
  useEffect(() => () => clearTimeout(closeT.current), []);

  const persist = (patch) => setSave((s) => {
    const n = { ...s, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* privat läge */ }
    return n;
  });

  const start = () => {
    clearTimeout(closeT.current);
    sfx.start();
    setHud({ score: 0, combo: 0, diff: Math.min(5, save.tower) });
    setQuestion(null); setFeedback(null); setResult(null);
    setScreen('play');
    ev('round_start');
  };

  const onQuestion = (q) => { setQuestion(q); setFeedback(null); sfx.hit(); };

  const onWin = (stats) => {
    sfx.win();
    const newBest = stats.score > save.best;
    persist({ best: Math.max(save.best, stats.score), bananas: save.bananas + 1, tower: save.tower + 1 });
    setResult({ ...stats, newBest });
    setScreen('end');
    ev('round_done', Math.round((stats.firstTry / Math.max(1, stats.total)) * 100));
    ev('level', Math.min(50, save.tower));
  };

  const answer = (val) => {
    const res = apiRef.current?.answer(val);
    if (!res) return;
    setFeedback(res);
    if (res.correct) {
      sfx.correct();
      if (res.combo >= 3) sfx.coin();
      closeT.current = setTimeout(() => { setQuestion(null); setFeedback(null); }, 750);
    } else {
      sfx.wrong();
      ev('hint');
    }
  };

  const toggleSound = () => {
    const v = !save.sound;
    persist({ sound: v });
    if (!v) ev('sound_off');
  };

  const hold = (k) => ({
    onPointerDown: (e) => { e.preventDefault(); if (apiRef.current) apiRef.current.input[k] = true; },
    onPointerUp: () => { if (apiRef.current) apiRef.current.input[k] = false; },
    onPointerLeave: () => { if (apiRef.current) apiRef.current.input[k] = false; },
    onPointerCancel: () => { if (apiRef.current) apiRef.current.input[k] = false; },
    onContextMenu: (e) => e.preventDefault(),
  });

  const soundBtn = (
    <button type="button" className="sound-btn" onClick={toggleSound}
      aria-label={save.sound ? 'Stäng av ljudet' : 'Sätt på ljudet'}>
      {save.sound ? '🔊' : '🔇'}
    </button>
  );

  if (screen === 'start') {
    return (
      <main className="game start">
        <img src={import.meta.env.BASE_URL + 'bilder/hjaltar.svg'} alt="Hjälten möter Kong högst upp i tornet" width={320} className="hero-img" />
        <h1 className="title">SIFFER<span>KONG</span></h1>
        <p className="tagline">Klättra. Räkna. Rädda bananen.</p>
        <button type="button" className="big-btn" onClick={start}>▶ SPELA</button>
        <p className="how">
          Styr med pilarna eller knapparna. Kong låser stegarna med mattefrågor –
          svara rätt för att klättra. Slå sönder rullande tunnor för bonuspoäng och kombo.
          Nå toppen och rädda bananen!
        </p>
        <p className="records">🏆 Rekord {save.best} · 🍌 {save.bananas} · Torn {save.tower}</p>
        {soundBtn}
      </main>
    );
  }

  if (screen === 'end' && result) {
    return (
      <main className="game end">
        <p className="stars" aria-label={`${result.stars} av 3 stjärnor`}>
          {'★'.repeat(result.stars)}{'☆'.repeat(3 - result.stars)}
        </p>
        <h1 className="win-title">Bananen är räddad!</h1>
        {result.newBest && <p className="new-best">🏆 Nytt rekord!</p>}
        <div className="stat-grid">
          <p><strong>{result.score}</strong> poäng</p>
          <p><strong>{result.firstTry}/{result.total}</strong> rätt på första försöket</p>
          <p><strong>{Math.round(result.elapsed)}</strong> sekunder</p>
          <p><strong>🍌 {save.bananas}</strong> bananer totalt</p>
        </div>
        <button type="button" className="big-btn" onClick={start}>▶ Nästa torn ({save.tower})</button>
        <button type="button" className="ghost-btn" onClick={() => setScreen('start')}>Till startsidan</button>
        {soundBtn}
      </main>
    );
  }

  return (
    <main className="game play">
      <header className="hud">
        <span className="hud-item" aria-label={`Poäng ${hud.score}`}>⭐ {hud.score}</span>
        {hud.combo > 1 && <span className="hud-combo" aria-label={`Kombo ${hud.combo}`}>×{hud.combo}</span>}
        <span className="hud-item">🗼 Torn {save.tower}</span>
        <span className="hud-item">🍌 {save.bananas}</span>
        {soundBtn}
      </header>
      <div className="board-wrap">
        <GameCanvas tower={save.tower} apiRef={apiRef} onQuestion={onQuestion} onHud={setHud} onWin={onWin} />
      </div>
      <div className="controls">
        <div className="dpad">
          <button type="button" className="ctl" aria-label="Gå vänster" {...hold('left')}>◀</button>
          <button type="button" className="ctl" aria-label="Gå höger" {...hold('right')}>▶</button>
        </div>
        <div className="dpad">
          <button type="button" className="ctl" aria-label="Klättra upp" {...hold('up')}>▲</button>
          <button type="button" className="ctl" aria-label="Klättra ner" {...hold('down')}>▼</button>
        </div>
      </div>
      {question && <Question q={question} feedback={feedback} onAnswer={answer} />}
    </main>
  );
}
