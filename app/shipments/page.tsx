import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function ShipmentsPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("shipments")
    .select("id,origin_country,origin_city,destination_country,destination_city,weight_kg,item_category,item_description,status,moderation_status,moderation_note,created_at")
    .eq("sender_id", user.id).order("created_at", { ascending: false }).limit(100);
  const shipments = data ?? [];
  const locale = resolveLocale(lang);
  const messages = getMessages(locale);
  const en = locale === "en";
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/shipments" />
      <p className="mark">{en ? "SENDER" : "المرسل"}</p>
      <h1>{en ? "My shipments" : "شحناتي"}</h1>
      <p><Link href="/shipments/new" className="btn primary">{en ? "Create shipment" : "إنشاء شحنة جديدة"}</Link></p>
      {shipments.length === 0 ? <p className="section">{en ? "You have not created any shipments yet." : "لم تنشئ أي شحنات بعد."}</p> : null}
      {shipments.map((shipment) => (
        <article className="market-card" key={shipment.id}>
          <h2>{shipment.origin_city}، {shipment.origin_country} ← {shipment.destination_city}، {shipment.destination_country}</h2>
          <p>{en ? "Weight:" : "الوزن:"} {shipment.weight_kg} kg · {en ? "Status:" : "الحالة:"} {shipment.status} · {en ? "Safety review:" : "مراجعة السلامة:"} {shipment.moderation_status}</p>
          <p>{shipment.item_category}: {shipment.item_description}</p>
          {shipment.moderation_note ? <p className="form-error">{en ? "Review note:" : "ملاحظة المراجعة:"} {shipment.moderation_note}</p> : null}
          {shipment.status === "draft" ? <p><Link className="btn" href={`/shipments/${shipment.id}/edit`}>{en ? "Edit and resubmit" : "تعديل وإعادة إرسال"}</Link></p> : null}
          {shipment.moderation_note ? <p className="form-error">{en ? "Review note:" : "ملاحظة المراجعة:"} {shipment.moderation_note}</p> : null}
        </article>
      ))}
      <Link href="/trips">{en ? "Browse trips" : "تصفح الرحلات"}</Link>
    </main>
  );
}
