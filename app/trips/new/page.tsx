import Link from "next/link";
import { createTripAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function NewTripPage({ searchParams }: { searchParams: Promise<{ error?: string; lang?: string }> }) {
  const { error, lang } = await searchParams;
  const locale = resolveLocale(lang);
  const messages = getMessages(locale);
  const en = locale === "en";
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/trips/new" />
      <p className="mark">{en ? "TRAVELER" : "المسافر"}</p>
      <h1>{en ? "Publish a new trip" : "نشر رحلة جديدة"}</h1>
      <p className="muted">{en ? "Enter the trip details and available luggage capacity. The trip will be published after validation." : "أدخل بيانات الرحلة والسعة المتاحة. ستُنشر الرحلة بعد التحقق من البيانات."}</p>
      {error ? <p className="form-error">{en ? "The trip could not be published. Check the details and your account configuration." : "تعذر نشر الرحلة. راجع البيانات وتأكد من إعداد قاعدة البيانات وصلاحيات الحساب."}</p> : null}
      <form action={createTripAction} className="auth-form">
        <label className="field">{en ? "Origin country" : "بلد المغادرة"}<input name="originCountry" required maxLength={120} /></label>
        <label className="field">{en ? "Origin city" : "مدينة المغادرة"}<input name="originCity" required maxLength={120} /></label>
        <label className="field">{en ? "Destination country" : "بلد الوصول"}<input name="destinationCountry" required maxLength={120} /></label>
        <label className="field">{en ? "Destination city" : "مدينة الوصول"}<input name="destinationCity" required maxLength={120} /></label>
        <label className="field">{en ? "Departure date/time (UTC)" : "موعد المغادرة (UTC)"}<input name="departureAt" type="datetime-local" required /></label>
        <label className="field">{en ? "Arrival date/time (UTC, optional)" : "موعد الوصول (UTC، اختياري)"}<input name="arrivalAt" type="datetime-local" /></label>
        <label className="field">{en ? "Available capacity (kg)" : "السعة المتاحة بالكيلوغرام"}<input name="capacityKg" type="number" min="0.001" max="1000" step="0.001" required /></label>
        <label className="field">{en ? "Price per kilogram" : "السعر لكل كيلوغرام"}<input name="pricePerKg" type="number" min="0" step="0.01" required /></label>
        <label className="field">{en ? "Currency (e.g. USD)" : "العملة (مثال USD)"}<input name="currencyCode" defaultValue="USD" minLength={3} maxLength={3} required /></label>
        <label className="field">{en ? "Optional notes" : "ملاحظات اختيارية"}<textarea name="notes" rows={3} maxLength={1000} /></label>
        <button className="btn primary" type="submit">{en ? "Publish trip" : "نشر الرحلة"}</button>
      </form>
      <Link href="/dashboard">{en ? "Back to dashboard" : "العودة إلى لوحة التحكم"}</Link>
    </main>
  );
}
