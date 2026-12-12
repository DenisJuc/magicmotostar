"use client"

import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { Gift, CheckCircle2, Trophy } from "lucide-react"
import { useTranslations } from "next-intl"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  BIKE_INTEREST_OPTIONS,
  PURCHASE_INTENT_OPTIONS,
  SOURCE_OPTIONS,
  type BikeInterestOption,
  type PurchaseIntentOption,
  type SourceOption,
} from "@/lib/tombola"

type TombolaPageProps = {
  mode: "open" | "closed" | "hidden"
  previewAccess?: boolean
}

type FormState = {
  lastName: string
  firstName: string
  locality: string
  phone: string
  email: string
  source: SourceOption | ""
  bikeInterest: BikeInterestOption | ""
  purchaseIntent: PurchaseIntentOption | ""
  honeypot: string
}

const emptyForm: FormState = {
  lastName: "",
  firstName: "",
  locality: "",
  phone: "",
  email: "",
  source: "",
  bikeInterest: "",
  purchaseIntent: "",
  honeypot: "",
}

export function TombolaPage({ mode, previewAccess = false }: TombolaPageProps) {
  const t = useTranslations("tombola")
  const [form, setForm] = useState<FormState>(emptyForm)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [entryCode, setEntryCode] = useState<string | null>(null)

  const prizes = useMemo(
    () =>
      [
        { place: t("prize1Place"), title: t("prize1Title"), desc: t("prize1Desc") },
        { place: t("prize2Place"), title: t("prize2Title"), desc: t("prize2Desc") },
        { place: t("prize3Place"), title: t("prize3Title"), desc: t("prize3Desc") },
        { place: t("prize4Place"), title: t("prize4Title"), desc: t("prize4Desc") },
      ] as const,
    [t]
  )

  const setField = (name: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.source || !form.bikeInterest || !form.purchaseIntent) {
      setError(t("errorValidation"))
      return
    }
    setIsSubmitting(true)
    setError(null)

    try {
      const res = await fetch("/api/tombola", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          ...form,
          previewAccess,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        code?: string
        error?: string
      }

      if (!res.ok) {
        if (data.error === "closed") setError(t("errorClosed"))
        else if (data.error === "missing_fields" || data.error === "invalid_email" || data.error?.startsWith("invalid_")) {
          setError(t("errorValidation"))
        } else {
          setError(t("errorGeneric"))
        }
        setIsSubmitting(false)
        return
      }

      setEntryCode(data.code ?? null)
      setForm(emptyForm)
      setIsSubmitting(false)
    } catch {
      setError(t("errorGeneric"))
      setIsSubmitting(false)
    }
  }

  if (mode === "hidden") {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <section className="container mx-auto px-4 lg:px-8 pt-36 pb-24 max-w-2xl text-center">
          <h1 className="text-3xl md:text-4xl font-bold font-[family-name:var(--font-oswald)] uppercase">
            {t("previewOnlyTitle")}
          </h1>
          <p className="mt-4 text-muted-foreground">{t("previewOnlyBody")}</p>
        </section>
        <Footer />
      </div>
    )
  }

  if (mode === "closed") {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <section className="container mx-auto px-4 lg:px-8 pt-36 pb-24 max-w-2xl text-center">
          <h1 className="text-3xl md:text-4xl font-bold font-[family-name:var(--font-oswald)] uppercase">
            {t("closedTitle")}
          </h1>
          <p className="mt-4 text-muted-foreground">{t("closedBody")}</p>
        </section>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="relative overflow-hidden border-b border-border bg-card pt-44 pb-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(234,179,8,0.18),_transparent_55%)]" />
        <div className="container relative mx-auto px-4 lg:px-8 max-w-4xl text-center">
          <p className="text-primary uppercase tracking-[0.3em] text-xs font-medium mb-3">
            {t("eyebrow")}
          </p>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-bold font-[family-name:var(--font-oswald)] uppercase leading-tight"
          >
            {t("title")}
          </motion.h1>
          <p className="mt-5 text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
            {t("subtitle")}
          </p>
          <div className="mt-8 inline-flex flex-col sm:flex-row items-center gap-2 sm:gap-4 rounded-xl border border-primary/40 bg-primary/10 px-5 py-3">
            <Gift className="h-5 w-5 text-primary" />
            <div className="text-sm">
              <span className="text-muted-foreground">{t("datesLabel")}: </span>
              <span className="font-semibold text-foreground">{t("datesValue")}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 lg:px-8 py-14 max-w-5xl">
        <h2 className="text-2xl md:text-3xl font-bold font-[family-name:var(--font-oswald)] uppercase mb-8 text-center">
          {t("prizesTitle")}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {prizes.map((prize, index) => (
            <motion.div
              key={prize.place}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05 }}
              className="rounded-2xl border border-border bg-card p-6"
            >
              <div className="flex items-center gap-2 text-primary mb-3">
                <Trophy className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-wider">{prize.place}</span>
              </div>
              <h3 className="text-xl font-bold font-[family-name:var(--font-oswald)] uppercase mb-2">
                {prize.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{prize.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-card/40">
        <div className="container mx-auto px-4 lg:px-8 py-14 max-w-2xl">
          {entryCode ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-2xl border border-primary/40 bg-card p-8 text-center"
            >
              <CheckCircle2 className="h-12 w-12 text-primary mx-auto mb-4" />
              <h2 className="text-2xl font-bold font-[family-name:var(--font-oswald)] uppercase">
                {t("successTitle")}
              </h2>
              <p className="mt-3 text-muted-foreground">{t("successBody")}</p>
              <p className="mt-6 text-xs uppercase tracking-wider text-muted-foreground">
                {t("successCodeLabel")}
              </p>
              <p className="mt-2 text-3xl md:text-4xl font-bold font-[family-name:var(--font-oswald)] tracking-widest text-primary">
                {entryCode}
              </p>
              <p className="mt-4 text-sm text-muted-foreground">{t("successEmailNote")}</p>
            </motion.div>
          ) : (
            <>
              <h2 className="text-2xl md:text-3xl font-bold font-[family-name:var(--font-oswald)] uppercase mb-2 text-center">
                {t("formTitle")}
              </h2>
              <p className="text-center text-muted-foreground mb-8">{t("formSubtitle")}</p>

              <form onSubmit={handleSubmit} className="relative space-y-6 rounded-2xl border border-border bg-card p-6 md:p-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="lastName">{t("lastName")}</Label>
                    <Input
                      id="lastName"
                      name="lastName"
                      required
                      value={form.lastName}
                      onChange={(e) => setField("lastName", e.target.value)}
                      className="bg-input border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="firstName">{t("firstName")}</Label>
                    <Input
                      id="firstName"
                      name="firstName"
                      required
                      value={form.firstName}
                      onChange={(e) => setField("firstName", e.target.value)}
                      className="bg-input border-border"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="locality">{t("locality")}</Label>
                  <Input
                    id="locality"
                    name="locality"
                    required
                    value={form.locality}
                    onChange={(e) => setField("locality", e.target.value)}
                    className="bg-input border-border"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">{t("phone")}</Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setField("phone", e.target.value)}
                      className="bg-input border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">{t("email")}</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setField("email", e.target.value)}
                      className="bg-input border-border"
                    />
                  </div>
                </div>

                {/* Honeypot */}
                <div className="absolute -left-[9999px] opacity-0 h-0 overflow-hidden" aria-hidden="true">
                  <Label htmlFor="company">Company</Label>
                  <Input
                    id="company"
                    name="honeypot"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.honeypot}
                    onChange={(e) => setField("honeypot", e.target.value)}
                  />
                </div>

                <fieldset className="space-y-3">
                  <Legend>{t("q1")}</Legend>
                  <RadioGroup
                    value={form.source}
                    onValueChange={(v) => setField("source", v)}
                    className="gap-2"
                  >
                    {SOURCE_OPTIONS.map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 cursor-pointer hover:border-primary/50"
                      >
                        <RadioGroupItem value={opt} id={`source-${opt}`} />
                        <span className="text-sm">{t(`q1_${opt}`)}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </fieldset>

                <fieldset className="space-y-3">
                  <Legend>{t("q2")}</Legend>
                  <RadioGroup
                    value={form.bikeInterest}
                    onValueChange={(v) => setField("bikeInterest", v)}
                    className="gap-2"
                  >
                    {BIKE_INTEREST_OPTIONS.map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 cursor-pointer hover:border-primary/50"
                      >
                        <RadioGroupItem value={opt} id={`bike-${opt}`} />
                        <span className="text-sm">{t(`q2_${opt}`)}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </fieldset>

                <fieldset className="space-y-3">
                  <Legend>{t("q3")}</Legend>
                  <RadioGroup
                    value={form.purchaseIntent}
                    onValueChange={(v) => setField("purchaseIntent", v)}
                    className="gap-2"
                  >
                    {PURCHASE_INTENT_OPTIONS.map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 cursor-pointer hover:border-primary/50"
                      >
                        <RadioGroupItem value={opt} id={`intent-${opt}`} />
                        <span className="text-sm">{t(`q3_${opt}`)}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </fieldset>

                {error && (
                  <p className="text-sm text-destructive" role="alert">
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold uppercase tracking-wide"
                  size="lg"
                >
                  {isSubmitting ? t("submitting") : t("submit")}
                </Button>
              </form>
            </>
          )}

          <p className="mt-10 text-sm text-muted-foreground text-center leading-relaxed border-t border-border pt-8">
            {t("transferableNote")}
          </p>
        </div>
      </section>

      <Footer />
    </div>
  )
}

function Legend({ children }: { children: React.ReactNode }) {
  return (
    <legend className="text-sm font-medium text-foreground mb-1">{children}</legend>
  )
}
