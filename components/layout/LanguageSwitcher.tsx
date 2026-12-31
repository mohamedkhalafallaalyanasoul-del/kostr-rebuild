import Link from "next/link";
import {
  defaultLocale,
  getLocaleLabel,
  locales,
  type Locale
} from "@/lib/locales";

type LanguageSwitcherProps = {
  current: Locale;
  /** Current path without query, e.g. "/login". Defaults to "/". */
  pathname?: string;
};

function buildHref(pathname: string, locale: Locale): string {
  const base = pathname || "/";
  if (locale === defaultLocale) return base;
  return `${base}?lang=${locale}`;
}

/**
 * Simple language switcher for the foundation phase.
 * Uses query param ?lang= for now. Later phases can move to cookies / path segments.
 */
export function LanguageSwitcher({ current, pathname = "/" }: LanguageSwitcherProps) {
  return (
    <nav className="lang-switch" aria-label="Language">
      {locales.map((locale) => (
        <Link
          key={locale}
          href={buildHref(pathname, locale)}
          className={locale === current ? "active" : undefined}
          hrefLang={locale}
          lang={locale}
        >
          {getLocaleLabel(locale)}
        </Link>
      ))}
    </nav>
  );
}
