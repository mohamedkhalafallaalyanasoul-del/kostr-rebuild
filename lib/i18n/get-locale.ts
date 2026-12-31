import { defaultLocale, isLocale, type Locale } from "@/lib/locales";

/**
 * Resolve locale from a searchParams-like object.
 * Used by pages during the foundation phase (query param based).
 */
export function resolveLocale(lang?: string | string[] | null): Locale {
  if (typeof lang === "string" && isLocale(lang)) {
    return lang;
  }
  if (Array.isArray(lang) && lang[0] && isLocale(lang[0])) {
    return lang[0];
  }
  return defaultLocale;
}
