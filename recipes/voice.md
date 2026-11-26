# Spoken lines (a voice for the app)

The app says things aloud – a greeting, instructions, praise, the words of a game: give it real
recorded-sounding Swedish lines as MP3 files from Shipholm. Free, no tokens, the same voice on every
device, and they play offline. Use the browser's own speech (`speechSynthesis`) only as a fallback
for text that cannot be known in advance – it sounds different on every device and often has no
good Swedish voice.

1. Write every line the app says into `public/ljud/lines.json`, each with a short id (it becomes the
   file name): `[{"id": "hej", "text": "Hej! Jag heter Kotten."}, {"id": "bra", "text": "Bra hoppat!"}]`.
   One sentence or two per line; numbers and names as they are spoken.
2. Run `shipholm-speak public/ljud/lines.json --speed 0.9` (0.85–0.9 suits young children). Each line
   becomes `public/ljud/<id>.mp3`. `shipholm-speak --voices` lists the voices (`--voice alma` for the
   other one); the command says if a voice must be credited – then put that line in the app (an
   About text or the footer).
3. Play a line after a tap (browsers only play sound once the user has touched the page):
   `new Audio(import.meta.env.BASE_URL + 'ljud/hej.mp3').play()`. If a file is missing, fall back to
   `speechSynthesis`.
4. Change or add a line: edit `lines.json` and run the command again – lines made before come back
   at once, only the new ones are made.

Never put names or other personal data in the lines: they are kept on Shipholm's storage.
