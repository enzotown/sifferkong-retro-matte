# Building a school app

This app is a **skolapp**: a small educational web app that a child plays, to be shared on
skolappar.com. A child opens it on an iPad and starts at once, alone. Everything below is
required – apps that miss it are not listed. The full guide (Swedish) is at
https://www.skolappar.com/guide.md; this file is what matters while you build here.

## The idea

- Train **one** thing (e.g. "tiokamrater", "telling the time"). One thing done well, not five.
- Before you write code, pick what it trains in the Swedish curriculum (Lgr22). Look it up:
  `curl -s "https://www.skolappar.com/api/curriculum?subject=MA&stage=1-3&q=bråk"` (subjects:
  `curl -s https://www.skolappar.com/api/curriculum`; stages `1-3`, `4-6`, `7-9`). Choose one to
  three points and keep their `id`s (like `MA.1-3.1.4`) – name them in your final answer.
- All text the child sees is in **Swedish**, with real å, ä, ö, short sentences, and "du".
  Set `<html lang="sv">`. Decimal comma, 24-hour clock.

## The child

- No sign-in, no account, no e-mail, no ads, no purchases, no links out of the app, no chat.
- Nothing about the child leaves the device: no analytics, no third-party scripts, fonts or
  images. Progress is kept with `localStorage` only. Do not give this app a server.
- Fonts: `system-ui`. Pictures: illustrations made with `shipholm-draw` (`recipes/draw.md`) – one
  picture-book style, SVG files inside the app – or emoji. Sound effects: made with Web Audio
  (below). Spoken lines: recorded MP3 files inside the app, made with `shipholm-speak`
  (`recipes/voice.md`). Never load pictures or sound from another site.
- The one exception to "nothing leaves the device": a reading app may let the child read aloud and
  check it with Shipholm's speech recognition (`recipes/listen.md`) – in Sweden, nothing kept, only
  the match comes back, and the app says so where the child records. Never anything else.
- Published, the app works offline and can be put on the iPad's home screen by itself: give it
  `public/favicon.svg` (a picture without background, `recipes/draw.md`) and a short `<title>`.

## Touch and screen (iPad first)

- It must work with a finger only, in portrait and landscape, and with a mouse on a computer.
- Every button at least 44 × 44 px, larger for young children, with space between.
- Nothing depends on hover, right-click or double-click. Drag with pointer events, not mouse events.
- The whole game fits the screen without scrolling: use `100dvh`, flex/grid and `clamp()`, never
  fixed pixel widths.
- Put this on the game's root element:

```css
.game {
  touch-action: manipulation;   /* no double-tap zoom */
  overscroll-behavior: none;    /* no pull-to-refresh */
  user-select: none; -webkit-user-select: none;
  padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right))
           max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
}
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
```

- In `index.html`: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.

## How it teaches

- **Feedback at once**: right or wrong is shown immediately, with a symbol (✓ ✗) as well as a colour.
- **A wrong answer costs nothing**: say "Nästan!", give a hint (not the answer) and let the child
  try again. No lives that run out, no countdown for young children.
- **Short rounds**: five to ten tasks, a clear end, a small reward (stars, an animation, a sound),
  and one button to play again.
- **Difficulty that follows the child**: start easy, go up after three right in a row, step down
  when a task takes three tries. Generate tasks at random so the app can be played many times.
- **Read aloud** for children who do not read yet (up to year 2): a speaker button by every
  instruction, and the questions and praise spoken. Record the lines first (`recipes/voice.md`:
  `public/ljud/lines.json`, then `shipholm-speak`) and play them with `say()` below – the
  browser's own voice is only the fallback for text that cannot be known in advance.
- A sound on/off button, and the app works with the sound off.

```js
// sound without files
let ctx;
export function tone(notes, on = true) {            // notes: [[hz, seconds], …]
  if (!on) return;
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  let at = ctx.currentTime;
  for (const [hz, s] of notes) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = hz; g.gain.setValueAtTime(0.15, at); g.gain.exponentialRampToValueAtTime(0.001, at + s);
    o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + s); at += s * 0.8;
  }
}
// right: tone([[660, .12], [880, .2]])   wrong: tone([[220, .25]])

// read aloud (must start from a tap): the recorded line public/ljud/<id>.mp3 (recipes/voice.md),
// the browser's Swedish voice only when there is no file (text made up while playing)
let playing;
export function say(id, text) {
  playing?.pause(); if ('speechSynthesis' in window) speechSynthesis.cancel();
  const browserVoice = () => {
    if (!text || !('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text); u.lang = 'sv-SE'; u.rate = 0.9; speechSynthesis.speak(u);
  };
  if (!id) return browserVoice();
  playing = new Audio(`${import.meta.env.BASE_URL}ljud/${id}.mp3`);
  playing.play().catch(browserVoice);
}
// say('fraga-3', 'Hur många fattas till tio?')   say('bra', 'Bra jobbat!')   say(null, `Du fick ${n} stjärnor!`)
```

## For the catalogue

- The `<title>` is the app's own name in Swedish, two to four words ("Klockjakten").
- Write the meta description in Swedish: what the child practises and how, one or two sentences.
- `public/card.png` (or `card.svg`), 1200 × 900: a moment from inside the game, zoomed in on the
  play area – not the start screen, no title text, no frame. It becomes the app's card on skolappar.com.
- `skolapp.json` in the project folder (not in `public/`) – what Studio sends to skolappar.com when
  the parent presses "Share on Skolappar". Keep it in step with the app:
  ```json
  { "description": "Vad barnet övar och hur, en eller två meningar på svenska.",
    "subject": "matte", "age": "fk-2", "app_type": "spel", "curriculum": ["MA.1-3.1.2"] }
  ```
  `subject`: matte, stem, sprak, samhalle or kreativt. `age`: fs, fk-2, 3-6 or 7-9. `app_type`: spel,
  ova or verktyg. `curriculum`: one to three Lgr22 ids from the curriculum lookup above – only what
  the app really trains.

## When you are done

Play a round in your head as a seven-year-old with one finger: is every button big enough, does a
wrong answer lead to a hint and another try, does the round end? Then answer in Swedish, in two or
three sentences: what the app trains, for which years, and which points of Lgr22 (their ids) it
covers. Tell the user they can publish it and then press "Share on Skolappar".
