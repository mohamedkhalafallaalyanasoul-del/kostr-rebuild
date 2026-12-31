import Link from "next/link";
import { createTripAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";\nimport { resolveLocale } from "@/lib/i18n/get-locale";

export default async function NewTripPage({ searchParams }: { searchParams: Promise<{ error?: string; lang?: string }> }) {
  const { error, lang } = await searchParams;
  const locale = resolveLocale(lang);
  const messages = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/trips/new" />
      <p className="mark">TRAVELER</p>
      <h1>نشر رحلة جديدة</h1>
      <p className="muted">أدخل بيانات الرحلة والسعة المتاحة. ستُنشر الرحلة بعد التحقق من البيانات.</p>
      {error ? <p className="form-error">تعذر نشر الرحلة. راجع البيانات وتأكد من إعداد قاعدة البيانات وصلاحيات الحساب.</p> : null}
      <form action={createTripAction} className="auth-form">
        <label className="field">بلد المغادرة<input name="originCountry" required maxLength={120} /></label>
        <label className="field">مدينة المغادرة<input name="originCity" required maxLength={120} /></label>
        <label className="field">بلد الوصول<input name="destinationCountry" required maxLength={120} /></label>
        <label className="field">مدينة الوصول<input name="destinationCity" required maxLength={120} /></label>
        <label className="field">موعد المغادرة (UTC)<input name="departureAt" type="datetime-local" required /></label>
        <label className="field">موعد الوصول (UTC، اختياري)<input name="arrivalAt" type="datetime-local" /></label>
        <label className="field">السعة المتاحة بالكيلوغرام<input name="capacityKg" type="number" min="0.001" max="1000" step="0.001" required /></label>
        <label className="field">السعر لكل كيلوغرام<input name="pricePerKg" type="number" min="0" step="0.01" required /></label>
        <label className="field">العملة (مثال USD)<input name="currencyCode" defaultValue="USD" minLength={3} maxLength={3} required /></label>
        <label className="field">ملاحظات اختيارية<textarea name="notes" rows={3} maxLength={1000} /></label>
        <button className="btn primary" type="submit">نشر الرحلة</button>
      </form>
      <Link href="/dashboard">العودة إلى لوحة التحكم</Link>
    </main>
  );
}
