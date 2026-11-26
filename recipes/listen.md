# A child reads aloud, the app checks

For reading practice: the child reads one line aloud and the app learns which words were heard.
Shipholm's Swedish speech recognition does it (a server in Sweden). The recording is compared with
the line and thrown away – nothing is kept, and the app gets only the match, never what was heard.
No key, no server, free.

1. Put the helper in the app (no script from another site at run time):
   `curl -fsSL https://api.shipholm.com/listen.js -o public/listen.js`, and in `index.html`:
   `<script src="listen.js"></script>`.
2. Show the notice where the child records – `window.ShipholmListen.notice`, or the same in your
   own words: the recording goes to Shipholm's speech recognition in Sweden, is compared with the
   text and deleted at once; nothing is saved.
3. Record after a tap, stop on a second tap:
   ```js
   let rec = null;
   async function onMic(line) {
     if (!rec) { rec = await window.ShipholmListen.start({ maxSeconds: 15 }); return 'listening'; }
     const r = await rec.check(line);      // stops and checks
     rec = null;
     return r;   // r.all: every word read · r.words: [{word, ok}] · r.score 0..1 · r.silent: nothing heard
   }
   ```
4. Show the result kindly: mark the words with `ok: false`, let the child try again, praise `r.all`.
   `r.silent`: ask the child to read a little louder or closer.
5. Moving on while a recording runs ("Jag har läst", leaving the screen): `rec.cancel()`, never
   `rec.check()` – a check nobody waits for sends the child's voice for nothing and counts toward
   the day's limit.
6. It works once the app is published on Shipholm – the preview here is not one of the app's own
   addresses, so it answers 403. Until then, and whenever it fails (no microphone, 429 at the
   day's limit, 503), keep a way on: a button "Jag har läst" lets the child go on without a check.

- One line at a time, at most 300 characters, about 30 seconds of recording. Swedish only.
- "3" and "tre" match, an extra word at the end is ignored, a wrong ending ("matta" for "mattan")
  counts as wrong.
- Never send names or anything about the child: it is about the reading, not the child.
