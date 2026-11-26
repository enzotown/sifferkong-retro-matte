import { useState } from 'react';

export default function Question({ q, feedback, onAnswer }) {
  const [picked, setPicked] = useState(null);
  const locked = !!feedback?.correct;

  const choose = (opt) => {
    if (locked) return;
    setPicked(opt);
    onAnswer(opt);
  };

  return (
    <div className="question-wrap" role="dialog" aria-modal="true" aria-label="Mattefråga">
      <div className="question-panel">
        {q.boss && <p className="boss-tag">👑 Kongs sista fråga!</p>}
        {q.lock && <p className="boss-tag">🔒 Lås upp stegen!</p>}
        <p className="q-text">{q.text}</p>
        <div className="answers">
          {q.options.map((opt) => (
            <button
              key={opt}
              type="button"
              className={
                'answer-btn' +
                (picked === opt && feedback && !feedback.correct ? ' wrong' : '') +
                (locked && opt === q.answer ? ' right' : '')
              }
              disabled={locked}
              onClick={() => choose(opt)}
            >
              {opt}
            </button>
          ))}
        </div>
        <div className="q-feedback" aria-live="polite">
          {feedback?.correct && (
            <p className="fb-ok">✓ Rätt! +{feedback.points}{feedback.combo > 1 ? ` · kombo ×${feedback.combo}` : ''}</p>
          )}
          {feedback && !feedback.correct && <p className="fb-no">✗ Nästan! {feedback.hint}</p>}
          {!feedback && <p className="fb-idle">Välj rätt svar – fel kostar inget.</p>}
        </div>
      </div>
    </div>
  );
}
