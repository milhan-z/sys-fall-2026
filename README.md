# See You Soon, Fall 2026

Invitation site for the ITS Global Engagement farewell party, styled after a life-sim game.
Next.js 15 (App Router), TypeScript, Tailwind v4 (only for the reset; styles live in `app/globals.css`).

All the words a guest reads are in `data/site.ts`. Edit there, push, Vercel redeploys.

## RSVP to Google Sheets

The form posts to `/api/rsvp`, which forwards the answer to a Google Apps Script web app bound to the response sheet.

The script writes to the tab "Form responses 1" in fixed columns, A to H:

| A | B | C | D | E | F | G | H |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Timestamp | Name | Study Program | Buddy GE | Dietary | Memory wall link | Attending | Note |

Guests who can't come send only their name, study program and a note, so their Buddy, Dietary and Memory cells stay empty. Each answer goes in the first row with no name in column B, so empty table rows fill first. A value that starts with `=`, `+`, `-` or `@` is saved as text, never as a formula.

1. Make sure the tab has the eight columns above, in that order.
2. Extensions > Apps Script. Replace the code with `apps-script/Code.gs`. Save.
3. Deploy > New deployment > type Web app. Execute as: Me. Who has access: Anyone. Deploy, allow access, copy the Web app URL (ends in `/exec`).
4. In Vercel: Project > Settings > Environment Variables, set `SHEETS_WEBAPP_URL` to that URL (Production and Preview). Redeploy.
5. Check: open the `/exec` URL in a browser, it should show `{"ok":true,"sheet":"Form responses 1"}`.

After changing the script, use Deploy > Manage deployments > Edit > New version, so the URL stays the same.

If the sheet is unreachable, the RSVP is printed in the Vercel function logs (`[rsvp] Could not write to sheet`) so nothing is lost.

## Music

An original song made for this invitation with Suno, served from `public/audio/sys-song.m4a` (AAC, about 96 kbps) with `sys-song.mp3` as the fallback (`site.music.base`). It downloads during the loading screen, with the pictures, and the Play tap starts it. It loops, stops when the tab or app is left, and comes back when the guest returns. If a phone blocks it, the music button at the bottom right asks for one more tap.

## Develop

```
npm install
npm run dev
```
