import Link from "next/link";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

type PageProps = {
  searchParams?: Promise<{ lang?: string }>;
};

/**
 * Placeholder only.
 * Authentication is not implemented yet (Phase 1 remaining work).
 */
export default async function RegisterPage({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : {};
  const locale = resolveLocale(params.lang);
  const messages = getMessages(locale);
  const dir = getDirection(locale);
  const homeHref = locale === "ar" ? "/" : `/?lang=${locale}`;

  return (
    <main className="home" dir={dir} lang={locale}>
      <LanguageSwitcher current={locale} />
      <p className="mark">{messages.brand}</p>
      <h1>{messages.registerTitle}</h1>
      <p>{messages.authNotReady}</p>
      <p>
        <Link href={homeHref}>{messages.backHome}</Link>
      </p>
    </main>
  );
}
