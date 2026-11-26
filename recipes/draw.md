# Pictures (illustrations for the app)

The app needs pictures – characters, animals, things to count, a scene, the app's icon: give it
illustrations drawn by Shipholm in one picture-book style (flat soft shapes, a few clear colours,
thick dark outlines, friendly faces, no text, nothing scary), so every picture in the app belongs
together. They are SVG files inside the app: sharp at any size, a few kB each, working offline. Each
new picture costs a little of the account's Ship credits; one made before comes back free.

1. Write every picture the app needs into `public/bilder/pictures.json`, each with a short id (it
   becomes the file name) and one concrete sentence of what is in it:
   `[{"id": "ekorre", "subject": "a happy squirrel counting three acorns in a forest"},
     {"id": "kotte", "subject": "a small round pine cone with big eyes and green boots", "background": false, "size": "300x300"}]`.
   Say how many when it matters ("exactly four ducks"); any language works. `"background": false`
   gives only the subject (characters, icons, buttons); `"size"` is `"400x300"` unless given.
2. Run `shipholm-draw public/bilder/pictures.json` in the foreground and wait for it (10–40 seconds a
   picture; background jobs are not available here). Each becomes `public/bilder/<id>.svg`.
3. Use one: `<img src={import.meta.env.BASE_URL + 'bilder/ekorre.svg'} alt="En glad ekorre">` – always
   an `alt`, and a width, letting the height follow.
4. Not right? Add `"variant": 1` (2, 3 …) to that picture, or say more precisely what you want, and
   run the command again – only changed pictures are drawn.
5. The app's icon: a square picture without background (`"size": "300x300", "background": false`),
   copied to `public/favicon.svg` – it becomes the icon on the home screen when the app is published.

- A counting game needs the number right: check the picture – the model can miss by one. Numbers
  and letters belong in the app's own text, not in pictures.
- One character in many pictures: describe it the same way every time.
- Never put names or other personal data in a subject: the pictures are kept on Shipholm's storage.
