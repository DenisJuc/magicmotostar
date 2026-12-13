import { NextResponse } from "next/server"
import {
  SHEET_BIKE_LABELS,
  SHEET_INTENT_LABELS,
  SHEET_SOURCE_LABELS,
  formatSheetDateTime,
  generateEntryCode,
  isTombolaPublic,
  isWithinTombolaDates,
  validateTombolaEntry,
} from "@/lib/tombola"

export const runtime = "nodejs"

type RateBucket = { count: number; resetAt: number }
const rateLimit = new Map<string, RateBucket>()

function checkRateLimit(ip: string) {
  const now = Date.now()
  const windowMs = 60_000
  const max = 8
  const bucket = rateLimit.get(ip)
  if (!bucket || bucket.resetAt < now) {
    rateLimit.set(ip, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (bucket.count >= max) return false
  bucket.count += 1
  return true
}

async function appendToGoogleSheet(row: Record<string, string>) {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL
  if (!url) {
    console.warn("[tombola] GOOGLE_SHEETS_WEBHOOK_URL not set — entry logged only")
    console.info("[tombola] entry", row)
    return { ok: true as const, skipped: true }
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(row),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => "")
    console.error("[tombola] sheet webhook failed", res.status, text)
    return { ok: false as const }
  }
  return { ok: true as const, skipped: false }
}

async function sendConfirmationEmail(opts: {
  to: string
  firstName: string
  code: string
  locale?: string
}) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.TOMBOLA_FROM_EMAIL || "Magic Moto <onboarding@resend.dev>"

  if (!apiKey) {
    console.warn("[tombola] RESEND_API_KEY not set — skipping confirmation email")
    return { ok: true as const, skipped: true }
  }

  const subject = `Magic Moto — codul tău de tombolă: ${opts.code}`
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
      <h1 style="font-size:20px">Super Tombola Magic Moto</h1>
      <p>Bună, ${escapeHtml(opts.firstName)}!</p>
      <p>Înscrierea ta a fost înregistrată. Păstrează acest cod — pe 10 ianuarie identificăm câștigătorii cu ajutorul lui:</p>
      <p style="font-size:28px;font-weight:700;letter-spacing:2px;color:#ca8a04">${escapeHtml(opts.code)}</p>
      <p>Mulțumim că ești alături de Magic Moto.<br/>Echipa Magic Moto</p>
    </div>
  `

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [opts.to],
      subject,
      html,
    }),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => "")
    console.error("[tombola] resend failed", res.status, text)
    return { ok: false as const }
  }
  return { ok: true as const, skipped: false }
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"

  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 })
  }

  const previewAccess =
    typeof body === "object" &&
    body !== null &&
    "previewAccess" in body &&
    Boolean((body as { previewAccess?: boolean }).previewAccess)

  const entriesOpen =
    (isTombolaPublic() && isWithinTombolaDates()) || previewAccess

  if (!entriesOpen) {
    return NextResponse.json({ error: "closed" }, { status: 403 })
  }

  const validated = validateTombolaEntry(body)
  if (!validated.ok) {
    if (validated.error === "spam") {
      // Pretend success so bots don't retry
      return NextResponse.json({ code: generateEntryCode() })
    }
    return NextResponse.json({ error: validated.error }, { status: 400 })
  }

  const { entry } = validated
  const code = generateEntryCode()
  const submittedAt = formatSheetDateTime()

  const sheetResult = await appendToGoogleSheet({
    submittedAt,
    code,
    lastName: entry.lastName,
    firstName: entry.firstName,
    locality: entry.locality,
    phone: entry.phone,
    email: entry.email,
    source: SHEET_SOURCE_LABELS[entry.source],
    bikeInterest: SHEET_BIKE_LABELS[entry.bikeInterest],
    purchaseIntent: SHEET_INTENT_LABELS[entry.purchaseIntent],
  })

  if (!sheetResult.ok) {
    return NextResponse.json({ error: "storage_failed" }, { status: 502 })
  }

  const emailResult = await sendConfirmationEmail({
    to: entry.email,
    firstName: entry.firstName,
    code,
  })

  // Still return success if email fails but sheet saved — code is shown on screen
  if (!emailResult.ok) {
    console.warn("[tombola] email failed but entry saved", code)
  }

  return NextResponse.json({ code })
}
