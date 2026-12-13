import { cookies } from "next/headers"
import { TombolaPage } from "@/components/tombola-page"
import {
  TOMBOLA_PREVIEW_COOKIE,
  isTombolaPublic,
  isValidPreviewToken,
  isWithinTombolaDates,
} from "@/lib/tombola"

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ preview?: string }>
}

export async function generateMetadata({ params }: Props) {
  const { locale } = await params
  const titles: Record<string, string> = {
    ro: "Super Tombola Magic Moto",
    en: "Super Tombola Magic Moto Giveaway",
    fr: "Super Tombola Magic Moto",
  }
  const descriptions: Record<string, string> = {
    ro: "Participă la Super Tombola Magic Moto între 14 decembrie și 10 ianuarie. Completează formularul și primești un cod unic.",
    en: "Enter Super Tombola Magic Moto from December 14 to January 10. Fill in the form and get a unique code.",
    fr: "Participez à la Super Tombola Magic Moto du 14 décembre au 10 janvier. Remplissez le formulaire et recevez un code unique.",
  }
  return {
    title: `${titles[locale] ?? titles.en} | Magic Moto`,
    description: descriptions[locale] ?? descriptions.en,
  }
}

export default async function Page({ searchParams }: Props) {
  const { preview } = await searchParams
  const cookieStore = await cookies()
  const previewCookie = cookieStore.get(TOMBOLA_PREVIEW_COOKIE)?.value === "1"
  const previewFromQuery = isValidPreviewToken(preview)
  const hasPreviewAccess = previewFromQuery || previewCookie

  const publicLive = isTombolaPublic() && isWithinTombolaDates()
  const publicButEnded = isTombolaPublic() && !isWithinTombolaDates()

  if (!publicLive && !hasPreviewAccess) {
    if (publicButEnded) {
      return <TombolaPage mode="closed" />
    }
    return <TombolaPage mode="hidden" />
  }

  return (
    <>
      {previewFromQuery ? <PreviewCookieSetter /> : null}
      <TombolaPage mode="open" previewAccess={hasPreviewAccess} />
    </>
  )
}

/** Sets preview cookie when dad lands with ?preview=SECRET so banner/page stay available while browsing. */
function PreviewCookieSetter() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `document.cookie="${TOMBOLA_PREVIEW_COOKIE}=1;path=/;max-age=${60 * 60 * 24 * 40};SameSite=Lax";`,
      }}
    />
  )
}
