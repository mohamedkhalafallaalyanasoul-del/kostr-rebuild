/**
 * Tiny className joiner (no external dependency).
 * Useful when building reusable UI components later.
 */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
