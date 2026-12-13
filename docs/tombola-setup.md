# Super Tombola Magic Moto — setup

## Preview (dad only)

1. Keep `TOMBOLA_PUBLIC=false` and `NEXT_PUBLIC_TOMBOLA_PUBLIC=false` on Vercel.
2. Open the secret link (change the secret if you want):

   `https://magicmoto.ca/ro/tombola?preview=MAGIC2025`

3. That sets a cookie so the yellow **SUPER TOMBOLA** banner and the Tombola nav link stay visible while he browses and tunes copy.

## Go public (on / before 14 December)

In Vercel → Project → Settings → Environment Variables, set:

- `TOMBOLA_PUBLIC=true`
- `NEXT_PUBLIC_TOMBOLA_PUBLIC=true`

Redeploy. Banner + page become public. Entries auto-close after **10 January 2027** (Romania time).

## Google Sheet (entries + codes)

1. Create a Google Sheet with header row:

   `submittedAt | code | lastName | firstName | locality | phone | email | source | bikeInterest | purchaseIntent`

2. Extensions → Apps Script → paste:

```javascript
function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const data = JSON.parse(e.postData.contents);
  sheet.appendRow([
    data.submittedAt || new Date().toISOString(),
    data.code || "",
    data.lastName || "",
    data.firstName || "",
    data.locality || "",
    data.phone || "",
    data.email || "",
    data.source || "",
    data.bikeInterest || "",
    data.purchaseIntent || "",
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

3. Deploy → New deployment → Type: **Web app** → Execute as: **Me** → Who has access: **Anyone** → Deploy.
4. Copy the web app URL into Vercel as `GOOGLE_SHEETS_WEBHOOK_URL`.

On 10 January: open the Sheet and Ctrl+F the winning code.

## Resend (confirmation emails)

1. Create a free account at [resend.com](https://resend.com).
2. Create an API key → `RESEND_API_KEY` on Vercel.
3. For testing you can use `TOMBOLA_FROM_EMAIL=Magic Moto <onboarding@resend.dev>` (only delivers to your Resend signup email).
4. For real participants: verify `magicmoto.ca` in Resend and set e.g. `TOMBOLA_FROM_EMAIL=Magic Moto <tombola@magicmoto.ca>`.

Without Resend/Sheet keys, the form still returns a code on screen; Sheet/email are logged/skipped with a server warning (fine for local preview).

## Local test

```bash
# .env.local
TOMBOLA_PUBLIC=false
NEXT_PUBLIC_TOMBOLA_PUBLIC=false
TOMBOLA_PREVIEW_SECRET=MAGIC2025
NEXT_PUBLIC_TOMBOLA_PREVIEW_SECRET=MAGIC2025
```

```bash
npm run dev
```

Open `http://localhost:3000/ro/tombola?preview=MAGIC2025`
