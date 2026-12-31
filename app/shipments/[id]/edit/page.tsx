import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { updateDraftShipmentAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function EditShipmentPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string; error?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: shipment } = await supabase.from("shipments")
    .select("id,origin_country,origin_city,destination_country,destination_city,requested_handover_at,weight_kg,item_category,item_description,declared_value,currency_code,status,moderation_status,moderation_note")
    .eq("id", id).eq("sender_id", user.id).eq("status", "draft").maybeSingle();
  if (!shipment) notFound();
  const locale = resolveLocale(query.lang);
  const en = locale === "en";
  const messages = getMessages(locale);
  const handover = shipment.requested_handover_at
    ? new Date(shipment.requested_handover_at).toISOString().slice(0, 16)
    : "";
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname={`/shipments/${id}/edit`} />
      <p className="mark">{en ? "SHIPMENT REVIEW" : "مراجعة الشحنة"}</p>
      <h1>{en ? "Edit and resubmit shipment" : "تعديل الشحنة وإعادة إرسالها"}</h1>
      {shipment.moderation_note ? <p className="form-error">{en ? "Moderator note:" : "ملاحظة المراجعة:"} {shipment.moderation_note}</p> : null}
      {query.error ? <p className="form-error">{en ? "Could not save or resubmit. Check the fields and try again." : "تعذر الحفظ أو إعادة الإرسال. تحقق من البيانات وحاول مرة أخرى."}</p> : null}
      <form action={updateDraftShipmentAction} className="auth-form">
        <input type="hidden" name="shipmentId" value={shipment.id} />
        <label className="field">{en ? "Origin country" : "بلد الاستلام"}<input name="originCountry" required maxLength={120} defaultValue={shipment.origin_country} /></label>
        <label className="field">{en ? "Origin city" : "مدينة الاستلام"}<input name="originCity" required maxLength={120} defaultValue={shipment.origin_city} /></label>
        <label className="field">{en ? "Destination country" : "بلد التسليم"}<input name="destinationCountry" required maxLength={120} defaultValue={shipment.destination_country} /></label>
        <label className="field">{en ? "Destination city" : "مدينة التسليم"}<input name="destinationCity" required maxLength={120} defaultValue={shipment.destination_city} /></label>
        <label className="field">{en ? "Requested handover (UTC, optional)" : "موعد التسليم للمسافر (UTC، اختياري)"}<input name="requestedHandoverAt" type="datetime-local" defaultValue={handover} /></label>
        <label className="field">{en ? "Weight (kg)" : "الوزن بالكيلوغرام"}<input name="weightKg" type="number" min="0.001" max="500" step="0.001" required defaultValue={shipment.weight_kg} /></label>
        <label className="field">{en ? "Item category" : "فئة الغرض"}<input name="itemCategory" required maxLength={500} defaultValue={shipment.item_category} /></label>
        <label className="field">{en ? "Accurate item description" : "وصف دقيق للغرض"}<textarea name="itemDescription" required rows={4} maxLength={500} defaultValue={shipment.item_description} /></label>
        <label className="field">{en ? "Declared value (optional)" : "القيمة المعلنة (اختياري)"}<input name="declaredValue" type="number" min="0" step="0.01" defaultValue={shipment.declared_value ?? ""} /></label>
        <label className="field">{en ? "Currency" : "العملة"}<input name="currencyCode" required minLength={3} maxLength={3} defaultValue={shipment.currency_code} /></label>
        <label className="field checkbox"><input type="checkbox" name="confirmContentsKnown" required />{en ? "I know the shipment contents and the description is accurate and lawful." : "أؤكد معرفتي بمحتويات الشحنة ودقة الوصف ومشروعية المحتويات."}</label>
        <button className="btn primary" type="submit">{en ? "Resubmit for review" : "إعادة الإرسال للمراجعة"}</button>
      </form>
      <Link href="/shipments">{en ? "Back to shipments" : "العودة إلى الشحنات"}</Link>
    </main>
  );
}
