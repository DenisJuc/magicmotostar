"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { Gift } from "lucide-react"
import { Link } from "@/i18n/navigation"
import {
  TOMBOLA_PREVIEW_COOKIE,
  getTombolaPreviewSecret,
  isTombolaBannerActive,
} from "@/lib/tombola"

function hasPreviewCookie() {
  if (typeof document === "undefined") return false
  return document.cookie
    .split(";")
    .some((c) => c.trim().startsWith(`${TOMBOLA_PREVIEW_COOKIE}=1`))
}

function clientPreviewOk(previewParam: string | null) {
  const secret = getTombolaPreviewSecret()
  return previewParam === secret || hasPreviewCookie()
}

export function useTombolaBannerVisible() {
  const searchParams = useSearchParams()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const previewParam = searchParams.get("preview")
    if (previewParam === getTombolaPreviewSecret()) {
      document.cookie = `${TOMBOLA_PREVIEW_COOKIE}=1;path=/;max-age=${60 * 60 * 24 * 40};SameSite=Lax`
    }
    setVisible(
      isTombolaBannerActive({
        publicFlag: process.env.NEXT_PUBLIC_TOMBOLA_PUBLIC === "true",
        hasPreviewAccess: clientPreviewOk(previewParam),
      })
    )
  }, [searchParams])

  return visible
}

function TombolaBannerInner() {
  const t = useTranslations("tombola")
  const visible = useTombolaBannerVisible()

  if (!visible) return null

  return (
    <div className="fixed top-0 left-0 right-0 z-[60] bg-primary text-primary-foreground shadow-lg shadow-primary/30">
      <Link
        href="/tombola"
        className="container mx-auto px-4 lg:px-8 flex items-center justify-center gap-2 sm:gap-3 h-11 text-center hover:brightness-110 transition-[filter]"
      >
        <Gift className="h-4 w-4 shrink-0 animate-pulse" />
        <span className="font-bold font-[family-name:var(--font-oswald)] uppercase tracking-wide text-sm sm:text-base">
          {t("bannerTitle")}
        </span>
        <span className="hidden sm:inline text-xs opacity-90">· {t("bannerDates")}</span>
        <span className="hidden md:inline ml-1 rounded-md bg-primary-foreground/20 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider">
          {t("bannerCta")} →
        </span>
      </Link>
    </div>
  )
}

export function TombolaBanner() {
  return (
    <Suspense fallback={null}>
      <TombolaBannerInner />
    </Suspense>
  )
}

function BannerOffsetInner() {
  const visible = useTombolaBannerVisible()
  if (!visible) return null
  return <div className="h-11 shrink-0" aria-hidden="true" />
}

export function TombolaBannerOffset() {
  return (
    <Suspense fallback={null}>
      <BannerOffsetInner />
    </Suspense>
  )
}
