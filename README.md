# SSC Maths — Sheet Practice

A quiet, keyboard-first practice desk for SSC Maths sheets. Built to run entirely on Cloudflare's free tier:

- **Cloudflare Pages** for the static app (`public/`)
- **Pages Functions** for `/api/sync` and `/api/health` (`functions/api/`)
- **Cloudflare D1** for Google account progress, the shared sheet library and handwritten solution photos (`schema.sql`)
- **Google Sign-In** for account login, with progress keyed to your Google account in D1
- **Browser `localStorage`** for offline progress cache, imported sheets, settings and the pending sync queue

No build step, no framework, no paid services, no credit card.

## What is included

- Opens on a **Practice Desk** chooser that asks *What do you want to practice today?* and lists every subject, chapter and sheet instead of auto-starting a question. Pick a sheet to begin at the first unanswered question, and use the **Home** button in the breadcrumb row to return to the chooser without reloading.
- Three-column desktop workspace: **250px** sheet/filter sidebar, a centred **760px** practice column, and a **260px** progress/palette sidebar. The left sheet library can be collapsed with the panel button next to the breadcrumb; the choice is remembered.
- Mobile layout with the sidebars as slide-in drawers.
- Multi-level hierarchy: Subject → Chapter → Sheet → Sub-topic/Class → Question.
- Strict sheet scoping: numbering, counters, filters, stopwatch and palette all belong to the active sheet.
- Empty sheet library by default, ready for your own chapterwise sheets through **Import Sheet JSON**.
- Instant Right / Wrong feedback, a **Show Solution** button, per-question stopwatch, and a Hard tag.
- Dark matte theme by default, with a crisp light theme toggle.
- Google sign-in with progress saved to D1 per account, JSON sheet import shared across devices, JSON progress export, and batched cloud sync.
- Handwritten solution photos: each question's note box shows a small QR code. Scan it on a phone, open the camera, take a photo, and it is compressed on the phone and saved to D1 for that question and Google account. A new photo replaces the old one.
- Daily **Calculation Drill** for SSC CGL: a 15- or 20-minute timed mixed drill on tables 11–25, squares 11–30, cubes 5–20, Pythagorean triplets, percentage ↔ fraction values and important underroot values. Today's minutes, accuracy and day streak are stored in this browser.
- Keyboard shortcuts for answering, moving, tagging, solutions and language.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run db:local
npm run dev
```

Open `http://localhost:8788`. `npm run db:local` creates the local D1 tables in `.wrangler/state`; Wrangler starts Pages Functions and the D1 binding together.

To test Google sign-in locally, add your OAuth web client ID to `.dev.vars`:

```text
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

Add `http://localhost:8788` to the client's **Authorized JavaScript origins** in Google Cloud Console.

## Deploy to Cloudflare (free plan)

1. Log in and create the D1 database:

   ```bash
   npx wrangler login
   npx wrangler d1 create ssc-maths-progress
   ```

2. Copy the printed `database_id` into `wrangler.toml`, replacing `REPLACE_WITH_YOUR_D1_DATABASE_ID`.

3. Create the remote tables, add your Google OAuth client ID, and deploy:

   ```bash
   npm run db:remote
   npx wrangler pages secret put GOOGLE_CLIENT_ID --project-name sheetspractice
   npm run deploy
   ```

   The first deploy creates the Pages project `sheetspractice`, available at `https://sheetspractice.pages.dev`. Cloudflare cannot rename a `.pages.dev` subdomain after creation; a different name needs a new Pages project. Create it first with `npx wrangler pages project create <name> --production-branch main`, then deploy.

`wrangler.toml` is the source of truth for the Pages project, so the `DB` D1 binding is deployed with the Functions. If you attach the binding later in the dashboard instead, run the deploy again.

Useful checks:

```bash
curl https://sheetspractice.pages.dev/api/health
# {"ok":true,"db":true,"serverTime":"..."}
curl https://sheetspractice.pages.dev/api/auth/me
# {"ok":true,"authenticated":false,"configured":true,"clientId":"...","user":null}
```

## Google sign-in setup

Progress is saved to D1 only after you sign in with Google. The client ID is not a secret, but you still create your own OAuth client in Google Cloud Console:

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. Configure **Google Auth Platform → Branding / OAuth consent screen**: choose **External**, set the app name and support email, and add your own Google account as a test user while the app is in testing mode.
3. Open **Google Auth Platform → Clients → Create client** (or **APIs & Services → Credentials → Create credentials → OAuth client ID**).
4. Choose **Web application** and add these **Authorized JavaScript origins**:
   - `https://sheetspractice.pages.dev`
   - `http://localhost:8788` (for local testing)
5. Copy the generated **Client ID** (ends with `.apps.googleusercontent.com`). No client secret is needed.
6. Store the client ID on Cloudflare Pages and deploy:

   ```bash
   npx wrangler pages secret put GOOGLE_CLIENT_ID --project-name sheetspractice
   npm run deploy
   ```

7. For local development, put the same value in `.dev.vars` as `GOOGLE_CLIENT_ID=...`.

When `GOOGLE_CLIENT_ID` is missing, the app stays in local-only mode and shows a setup note in the sidebar. The server checks the Google ID token signature, issuer, audience, expiry and verified email before creating a 30-day session cookie (`ssc_session`, HttpOnly, SameSite=Lax). Only a SHA-256 hash of the session token is stored in D1.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `1` `2` `3` `4` | Select option A, B, C, D |
| `A` `B` `C` `D` | Select option A, B, C, D while the question is unanswered |
| `Enter` or `→` | Next question in the active filter |
| `←` | Previous question |
| `H` | Toggle Hard tag |
| `S` | Show or hide the solution |
| `L` | Toggle English / Hindi question text |

`B` selects option B while the question is unanswered (use `2` if you prefer numbers).

When the cursor is in a form field, shortcuts are ignored. `Enter` on a focused button activates that button as usual. `Esc` closes an open mobile drawer.

## Sheet JSON import and deletion

Importing and deleting need a secret code. Set it once as a Cloudflare Pages secret for the project:

```bash
npx wrangler pages secret put SHEETS_ADMIN_CODE --project-name sheetspractice
```

For local development, put the same value in `.dev.vars`:

```text
SHEETS_ADMIN_CODE=your-secret-code
```

`.dev.vars` is ignored by git. The secret stays on the server and is never sent in the page code. Without a matching code, `POST /api/sheets` and `DELETE /api/sheets` return `401 invalid_code`. Reading sheets (`GET /api/sheets`) stays public.

In the app, click **Import Sheet JSON** or the trash icon next to a sheet. A dialog asks for the secret code. The code is checked on the server first and is kept only in this browser tab's `sessionStorage` until the tab closes. Use the trash icon to delete a sheet from the cloud library; the sheet is removed for every visitor on the next load.

Import from the left sidebar. Maximum file size is 2 MB and a sheet can hold up to 500 questions. A sheet with an existing `sheetId` is replaced; otherwise it is added under its subject and chapter. Question IDs must be unique across all sheets.

```json
{
  "subject": "Quantitative Aptitude",
  "chapterId": "profit-loss",
  "chapterName": "Profit & Loss",
  "sheetId": "pnl-sheet-06",
  "sheetName": "Sheet 6 — My Questions",
  "questions": [
    {
      "id": "pnl-s6-001",
      "qNo": 1,
      "topic": "Ratio Merging",
      "en": "If CP : SP = 4 : 5, find the profit percent.",
      "hi": "यदि क्रय मूल्य : विक्रय मूल्य = 4 : 5 है, तो लाभ प्रतिशत ज्ञात कीजिए।",
      "options": ["20%", "25%", "30%", "15%"],
      "answer": 1,
      "note": "**Profit % = \\frac{1}{4} × 100 = 25%.**",
      "imageUrl": "https://example.com/figure.png"
    }
  ]
}
```

### PYQ sheets (chapterwise Previous Year Questions)

Add `"sheetType": "pyq"` to a sheet to place it in the **PYQ Section** on the home page and in the left sidebar. PYQ sheets are grouped by subject and chapter, like normal sheets. Add `year` (and optionally `exam`) to each question to show a year badge on the question.

```json
{
  "subject": "Quantitative Aptitude",
  "chapterId": "profit-loss",
  "chapterName": "Profit & Loss",
  "sheetId": "pnl-pyq-01",
  "sheetName": "PYQ — Profit & Loss",
  "sheetType": "pyq",
  "questions": [
    {
      "id": "pnl-pyq-001",
      "topic": "Profit & Loss",
      "year": "SSC MTS 2024 (12 Nov 2024, S2)",
      "exam": "SSC MTS",
      "en": "An article is sold at a profit of 20%. If the cost price is ₹450, find the selling price.",
      "hi": "एक वस्तु 20% लाभ पर बेची जाती है। यदि क्रय मूल्य ₹450 है, तो विक्रय मूल्य ज्ञात कीजिए।",
      "options": ["₹520", "₹540", "₹560", "₹580"],
      "answer": 1,
      "note": "**SP = CP × (100 + Profit%) / 100 = 450 × 120 / 100 = ₹540.**"
    }
  ]
}
```

- Use one PYQ sheet per chapter (for example 100 questions in one sheet). Give every question a unique `id`.
- Put the year as text or number, for example `"year": 2023` or `"year": "2023"`. You can also put the full exam and date, for example `"year": "SSC MTS 2024 (12 Nov 2024, S2)"`. In that case leave `exam` empty, or set it to the same exam name; it is not repeated on the badge. `exam` is optional, for example `"SSC CGL"` or `"SSC CHSL"`.
- Re-import the file with the same `sheetId` to update the PYQ sheet. To add more questions to the same chapter later, use a new `sheetId` with the same `subject`, `chapterId` and `chapterName`.

Rules:

- Required: `subject`, `chapterId`, `chapterName`, `sheetId`, `sheetName`, non-empty `questions`.
- Required per question: unique `id`, `en`, four `options`, integer `answer` from `0` to `3`.
- Optional sheet fields: `sheetType` (`"standard"` by default, or `"pyq"`).
- Optional per question: `hi` (falls back to English if absent), `topic` (defaults to `General`), `note`, `imageUrl` (http, https, relative or image data URL), `year`, `exam`.
- `qNo` is ignored on import. Numbering is always reassigned in array order as `1..N`, so sheets cannot collide.
- Text supports two small helpers: `\frac{a}{b}` for a stacked fraction (write `\\frac` inside JSON) and `**bold**`. All other text is escaped.

Imported sheets are saved to Cloudflare D1 through `/api/sheets` and loaded on every visit from any browser. A local copy is kept under `ssc-custom-sheets-v1` for instant loading; pending uploads retry automatically once the secret code is available in the tab. The built-in library (`public/data/sheets.js`) starts empty, so the sidebar shows the empty state until the first sheet is imported.

### Handwritten solution photos (QR upload)

Sign in with Google, open a question, and look below **Your note**. A small QR code is shown next to the photo area.

1. Scan the QR code with your phone camera. It opens `/note-upload.html` with a short-lived token (2 hours) for that question.
2. Tap **Open Camera** and take a photo of your handwritten solution. On iPhone this opens the camera directly.
3. The phone compresses the photo to JPEG (longest side 1400 px, target about 100 KB) and uploads it.
4. The photo appears in the question's note box. The desktop tab checks for a new photo every few seconds while the question is open.

Photos are stored in D1 (`note_images`, one per Google account and question) and served only to the signed-in owner through `/api/note-image`. Tokens are stored hashed in `note_upload_tokens` and expire after 2 hours. Scan a fresh QR code to add or replace the photo. Run `npm run db:remote` once after updating to create the two new tables.

### Chapter revision sheets (QR upload)

Every chapter block on the home page has a **Revision Sheet** area. It holds 1–2 handwritten pages for that chapter.

1. Sign in with Google and tap **Add via phone QR** in the chapter block.
2. Scan the QR code with your phone camera. It opens `/note-upload.html?t=...&k=revision` with a short-lived token (2 hours) for that chapter.
3. Tap **Open Camera**, crop, and use the photo. The phone compresses it to JPEG and uploads one page.
4. The page appears in the chapter block. Click it to open full size. Use **Delete** to remove a page, or scan again to add a second page. A chapter holds up to 8 pages.

Pages are stored in D1 (`revision_sheets`, one row per page and chapter key) and served only to the signed-in owner through `/api/revision-sheet`. Run `npm run db:remote` once after updating to create the new table.

### Daily calculation practice (SSC CGL)

Every signed-in or guest visitor gets a **Daily Calculation Drill** card on the Practice Home, above the Daily Revision plan.

1. Pick **15 min** or **20 min** and tap **Start drill**.
2. Answer the mixed questions with a click, a tap, or keys `1`–`4` / `A`–`D`. Each question is marked right or wrong at once, then the next one loads.
3. The timer runs from the clock, so switching tabs does not pause it. Tap **End drill** to finish early and see a summary with accuracy, best streak and a topic-wise breakdown.
4. The card tracks today's minutes against the 15-minute goal, today's questions and accuracy, and consecutive days that reached the goal. Data is stored only in this browser under `ssc-calc-v1`.

Questions cover six topics in rotation: tables 11–25, squares 11–30, cubes 5–20, right-triangle triplets (for example 8, 15, 17), percentage ↔ fraction values (for example 1/8 = 12.5%) and underroot values (√2, √3, √5, √7).

### Adding chapterwise sheets

1. Write one JSON file per sheet, using the schema above.
2. Use the same `subject` and `chapterId` for all sheets that belong to the same chapter. The sidebar groups them under one chapter automatically.
3. Give each sheet its own `sheetId` and `sheetName`, for example `time-work-sheet-01` and `time-work-sheet-02`.
4. Keep every question `id` unique across all sheets and chapters. A simple prefix such as `tw-s1-001` avoids collisions.
5. Open **Import Sheet JSON** at the bottom of the left sidebar and select the file. Repeat for each sheet.

Example: to add a new chapter **Time & Work** with two sheets under **Quantitative Aptitude**, import `time-work-sheet-01.json` and `time-work-sheet-02.json`. Both files use:

```json
"subject": "Quantitative Aptitude",
"chapterId": "time-work",
"chapterName": "Time & Work"
```

The first import creates the chapter and shows it in the sidebar. The second import adds a second sheet under that same chapter. Importing a file whose `sheetId` already exists replaces that sheet. To change chapter order or move sheets between chapters, edit the JSON `subject`, `chapterId` and `chapterName` and import again. To build a new chapter with no existing sheets, import its first sheet; no code change is needed.

## Progress and cloud sync

Every answer is written to `localStorage` before anything touches the network. The progress map follows the requested shape:

```json
{
  "pnl-s1-001": {
    "sheetId": "pnl-sheet-01",
    "chapterId": "profit-loss",
    "status": "right",
    "selectedOption": 2,
    "isHard": false,
    "isBookmarked": false,
    "timeSpentSec": 34,
    "attempts": 1,
    "lastAttemptedAt": "2026-12-15T10:30:00.000Z",
    "updatedAt": "2026-12-15T10:30:00.000Z"
  }
}
```

`Export Progress JSON` downloads this map as `ssc-maths-progress-YYYY-MM-DD.json`.

### Cloud sync behaviour

- Cloud progress requires Google sign-in. The **Cloud Sync** button and the sidebar account card show `Sign in to sync` until you sign in.
- After sign-in, local guest progress from this browser is uploaded to your Google account once, and progress saved on another device is pulled from D1. If a different Google account signs in on the same browser, the previous account's local cache is cleared first.
- The first signed-in visit makes **one** `GET /api/sync` request. There is no polling.
- Changes go into a per-question queue: a newer change for the same question replaces the older queued change.
- The stopwatch writes locally every second, but only enters the cloud queue at a checkpoint: answering, tagging, resetting, leaving or switching the question, or hiding/closing the tab. Reading an unsolved question therefore does not create a request every second.
- An automatic push runs **12 seconds after the first queued change**. Timer ticks and quick answers in that window join the same batch.
- A batch holds at most **100 changes**. Larger queues are sent one batch at a time. The API rejects batches over 100 with `400 batch_too_large`.
- A failed push keeps the queue and retries with exponential backoff (15s, 30s, 60s, 120s, 300s). Manual sync, hiding or closing the page, or coming back online flushes sooner.
- `POST /api/sync` is last-write-wins per question using `updatedAt`; stale writes do not overwrite newer D1 rows. The client also merges remote records by the newest `updatedAt`.
- The UI shows one of: `Synced HH:MM`, `N changes queued`, `Syncing…`, `Sync failed · retrying`, `Offline · saved locally`, or `Local only` when D1 is not configured.

Progress rows are stored in the `user_progress` table under the Google account's `sub` id. Signing out clears the local progress cache on that browser; signing in again loads your progress from D1. The legacy anonymous `progress` table is left in place so older data is not dropped. Do not put personal data in the sheet JSON; only progress records are sent by sync.

### Sheet cloud storage

- **Sheets are shared:** every visitor loads the same sheet library from D1 (`sheets` and `sheet_questions` tables). A sheet imported on one device appears on every device after refresh.
- On load, the app pulls `/api/sheets` and merges it with the local copy. Local sheets missing from D1, including sheets imported before cloud storage was added, are uploaded automatically.
- Importing a sheet updates the local UI first, then saves it to D1. The toast confirms `Saved to cloud.` If the upload fails, the sheet stays in this browser, is marked pending, and retries with backoff, on the next visit, when back online, or from **Cloud Sync**.
- Importing an existing `sheetId` replaces its sheet name, chapter and questions in D1. Question IDs must be unique across all sheets; the API rejects a duplicate with `409 question_id_conflict`.
- Each question is stored as its own row, so a large sheet does not hit D1's 2 MB single-row limit. The existing 2 MB import file limit still applies.
- Reading sheets is public. Importing, replacing and deleting sheets need the `SHEETS_ADMIN_CODE` secret code. Change the secret with `npx wrangler pages secret put SHEETS_ADMIN_CODE --project-name sheetspractice` and deploy again if needed.
- Clearing browser site data does not remove cloud sheets. They load again from D1 on the next visit.

### API summary

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Checks that the Function and `DB` binding respond. |
| `GET` | `/api/auth/me` | Returns Google sign-in config and the signed-in user, if any. |
| `POST` | `/api/auth/google` | Verifies `{ "credential": "..." }` (Google ID token), creates a D1 session and sets the HttpOnly cookie. |
| `POST` | `/api/auth/logout` | Deletes the session row and clears the cookie. |
| `GET` | `/api/revision-history` | Returns daily-revision rotation history for the signed-in Google account. |
| `POST` | `/api/revision-history` | Upserts `{ "items": [{ "questionId", "servedAt" }] }` (1–200 items). Requires session. |
| `GET` | `/api/revision-sheet?meta=1` | Returns chapter revision sheet page metadata for the signed-in Google account. |
| `GET` | `/api/revision-sheet?chapterKey=...&pageId=...` | Returns one revision sheet page as JPEG. Requires session. |
| `POST` | `/api/revision-sheet?token=...` | Phone upload of one revision sheet page as raw JPEG bytes using a chapter QR token. |
| `DELETE` | `/api/revision-sheet?chapterKey=...&pageId=...` | Deletes one revision sheet page. Requires session. |
| `GET` | `/api/sync` | Returns all saved progress rows for the signed-in Google account. Requires the session cookie. |
| `POST` | `/api/sync` | Upserts `{ "changes": [ ... ] }`, 1–100 changes, for the signed-in Google account. Requires the session cookie. |
| `GET` | `/api/sheets` | Returns the shared imported sheet library from D1. |
| `POST` | `/api/sheets` | With `X-Sheets-Code`: validates and upserts `{ "sheet": { ... } }`, replacing that sheet's questions. `{ "action": "verify" }` checks the code only. |
| `DELETE` | `/api/sheets?sheetId=...` | With `X-Sheets-Code`: removes one sheet and its questions from D1. |

`/api/sync` returns `401 unauthorized` without a valid session cookie. Request bodies are limited to 256 KB.

## Project layout

```text
functions/api/sync.js    Authenticated GET pull + POST batched upsert, validation, last-write-wins
functions/api/auth/       Google sign-in: /api/auth/me, /api/auth/google, /api/auth/logout
functions/_lib/auth.js   Session cookie, hashing and D1 user lookup helpers
functions/_lib/google.js Google ID token signature and claim verification
functions/api/sheets.js  GET shared sheet library + POST upsert + DELETE (code protected)
functions/api/health.js  D1 health check
public/index.html        App shell
public/styles.css        Editorial dark/light design system and responsive layout
public/app.js            State, keyboard handling, rendering, sync queue, import/export
public/data/sheets.js    Built-in sheets (edit or extend freely)
schema.sql               D1 table and index
wrangler.toml            Pages project + D1 binding configuration
```

After editing `public/data/sheets.js`, check that the file still parses:

```bash
node --check public/data/sheets.js
```
