import Link from "next/link";
import {
  defaultLocale,
  getLocaleLabel,
  locales,
  type Locale
} from "@/lib/locales";

type LanguageSwitcherProps = {
  current: Locale;
};

/**
 * Simple language switcher for the foundation phase.
 * Uses query param ?lang= for now. Later phases can move to cookies / path segments.
 */
export function LanguageSwitcher({ current }: LanguageSwitcherProps) {
  return (
    <nav className="lang-switch" aria-label="Language">
      {locales.map((locale) => (
        <Link
          key={locale}
          href={locale === defaultLocale ? "/" : `/?lang=${locale}`}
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
