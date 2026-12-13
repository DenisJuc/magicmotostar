/** Super Tombola Magic Moto — config, dates, visibility, entry codes */

export const TOMBOLA_START = new Date("2026-12-14T00:00:00+02:00")
export const TOMBOLA_END = new Date("2027-01-10T23:59:59+02:00")

export const TOMBOLA_PREVIEW_COOKIE = "tombola_preview"

export const SOURCE_OPTIONS = [
  "facebook",
  "tiktok",
  "olx",
  "website",
] as const

export const BIKE_INTEREST_OPTIONS = [
  "cruiser",
  "naked",
  "touring",
  "giveaway_only",
] as const

export const PURCHASE_INTENT_OPTIONS = [
  "next_months",
  "next_year",
  "researching",
  "not_intending",
] as const

export type SourceOption = (typeof SOURCE_OPTIONS)[number]
export type BikeInterestOption = (typeof BIKE_INTEREST_OPTIONS)[number]
export type PurchaseIntentOption = (typeof PURCHASE_INTENT_OPTIONS)[number]

export type TombolaEntry = {
  lastName: string
  firstName: string
  locality: string
  phone: string
  email: string
  source: SourceOption
  bikeInterest: BikeInterestOption
  purchaseIntent: PurchaseIntentOption
  honeypot?: string
}

export function isWithinTombolaDates(now = new Date()) {
  return now >= TOMBOLA_START && now <= TOMBOLA_END
}

export function isTombolaPublic() {
  return process.env.TOMBOLA_PUBLIC === "true" || process.env.NEXT_PUBLIC_TOMBOLA_PUBLIC === "true"
}

export function getTombolaPreviewSecret() {
  return (
    process.env.TOMBOLA_PREVIEW_SECRET ||
    process.env.NEXT_PUBLIC_TOMBOLA_PREVIEW_SECRET ||
    "MAGIC2025"
  )
}

export function isValidPreviewToken(token: string | null | undefined) {
  if (!token) return false
  return token === getTombolaPreviewSecret()
}

/** Server: page is reachable (public+dates, or valid preview). */
export function canAccessTombola(previewToken?: string | null) {
  if (isValidPreviewToken(previewToken)) return true
  return isTombolaPublic() && isWithinTombolaDates()
}

/** Client-safe: banner should show when public+dates OR preview cookie/param. */
export function isTombolaBannerActive(opts: {
  publicFlag: boolean
  hasPreviewAccess: boolean
  now?: Date
}) {
  if (opts.hasPreviewAccess) return true
  return opts.publicFlag && isWithinTombolaDates(opts.now)
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

export function generateEntryCode() {
  const bytes = new Uint8Array(6)
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  let code = "MM-"
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length]
  }
  return code
}

/** Human-readable Romania local time for the Google Sheet, e.g. "12.12.2026 16:47". */
export function formatSheetDateTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat("ro-RO", {
    timeZone: "Europe/Bucharest",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date)

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ""

  return `${get("day")}.${get("month")}.${get("year")} ${get("hour")}:${get("minute")}`
}

export const SHEET_SOURCE_LABELS: Record<SourceOption, string> = {
  facebook: "Facebook",
  tiktok: "TikTok",
  olx: "OLX",
  website: "magicmoto.ca",
}

export const SHEET_BIKE_LABELS: Record<BikeInterestOption, string> = {
  cruiser: "Cruiser / Chopper",
  naked: "Naked",
  touring: "Touring",
  giveaway_only: "Doar tombola",
}

export const SHEET_INTENT_LABELS: Record<PurchaseIntentOption, string> = {
  next_months: "În următoarele luni",
  next_year: "În următorul an",
  researching: "Doar se informează",
  not_intending: "Nu intenționează să cumpere",
}

export function validateTombolaEntry(body: unknown): { ok: true; entry: TombolaEntry } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "invalid_body" }
  }
  const b = body as Record<string, unknown>

  // Honeypot: bots fill this; humans leave empty
  if (typeof b.honeypot === "string" && b.honeypot.trim() !== "") {
    return { ok: false, error: "spam" }
  }

  const lastName = String(b.lastName ?? "").trim()
  const firstName = String(b.firstName ?? "").trim()
  const locality = String(b.locality ?? "").trim()
  const phone = String(b.phone ?? "").trim()
  const email = String(b.email ?? "").trim().toLowerCase()
  const source = String(b.source ?? "")
  const bikeInterest = String(b.bikeInterest ?? "")
  const purchaseIntent = String(b.purchaseIntent ?? "")

  if (!lastName || !firstName || !locality || !phone || !email) {
    return { ok: false, error: "missing_fields" }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "invalid_email" }
  }
  if (!SOURCE_OPTIONS.includes(source as SourceOption)) {
    return { ok: false, error: "invalid_source" }
  }
  if (!BIKE_INTEREST_OPTIONS.includes(bikeInterest as BikeInterestOption)) {
    return { ok: false, error: "invalid_bike_interest" }
  }
  if (!PURCHASE_INTENT_OPTIONS.includes(purchaseIntent as PurchaseIntentOption)) {
    return { ok: false, error: "invalid_purchase_intent" }
  }

  return {
    ok: true,
    entry: {
      lastName,
      firstName,
      locality,
      phone,
      email,
      source: source as SourceOption,
      bikeInterest: bikeInterest as BikeInterestOption,
      purchaseIntent: purchaseIntent as PurchaseIntentOption,
    },
  }
}
