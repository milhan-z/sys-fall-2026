# See You Soon, Fall 2026

Invitation site for the ITS Global Engagement farewell party, styled after a life-sim game.
Next.js 15 (App Router), TypeScript, Tailwind v4 (only for the reset; styles live in `app/globals.css`).

All the words a guest reads are in `data/site.ts`. Edit there, push, Vercel redeploys.

## RSVP to Google Sheets

The form posts to `/api/rsvp`, which forwards the answer to a Google Apps Script web app bound to the response sheet.

1. Open the response sheet. Row 1 must hold the column titles (Timestamp, Attending, Name, Study Program, buddy, dietary, memory wall, Note...). Add an "Attending" and a "Note" column if the sheet doesn't have them: guests who can't come send only their name, study program and a note..
2. Extensions > Apps Script. Replace the code with `apps-script/Code.gs`. Save.
3. Deploy > New deployment > type Web app. Execute as: Me. Who has access: Anyone. Deploy, allow access, copy the Web app URL (ends in `/exec`).
4. In Vercel: Project > Settings > Environment Variables, add `SHEETS_WEBAPP_URL` with that URL (Production and Preview). Redeploy.
5. Check: open the `/exec` URL in a browser, it should show `{"ok":true,...}`. Then send a test RSVP from the site.

The script matches answers to columns by the words in each header (name, study/program, buddy, dietary, memory/photo/drive, attending/hadir, note/message/pesan, timestamp), so the admin's sheet works without renaming. If a column can't be matched it stays empty. After changing the script, use Deploy > Manage deployments > Edit > New version, so the URL stays the same.

If the sheet is unreachable, the RSVP is printed in the Vercel function logs (`[rsvp] Could not write to sheet`) so nothing is lost.

## Music

An original song made for this invitation with Suno, served from `public/audio/sys-song.m4a` (AAC, about 96 kbps) with `sys-song.mp3` as the fallback (`site.music.base`). Nothing downloads until the guest presses Play, and that tap starts it. It loops, stops when the tab or app is left, and comes back when the guest returns. If a phone blocks it, the music button at the bottom right asks for one more tap.

## Develop

```
npm install
npm run dev
```
