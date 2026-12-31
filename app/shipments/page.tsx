import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";\nimport { resolveLocale } from "@/lib/i18n/get-locale";

export default async function ShipmentsPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {\n  const { lang } = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("shipments")
    .select("id,origin_country,origin_city,destination_country,destination_city,weight_kg,item_category,item_description,status,created_at")
    .eq("sender_id", user.id).order("created_at", { ascending: false }).limit(100);
  const shipments = data ?? [];
  const locale = resolveLocale(lang);
  const messages = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/shipments" />
      <p className="mark">SENDER</p>
      <h1>شحناتي</h1>
      <p><Link href="/shipments/new" className="btn primary">إنشاء شحنة جديدة</Link></p>
      {shipments.length === 0 ? <p className="section">لم تنشئ أي شحنات بعد.</p> : null}
      {shipments.map((shipment) => (
        <article className="market-card" key={shipment.id}>
          <h2>{shipment.origin_city}، {shipment.origin_country} ← {shipment.destination_city}، {shipment.destination_country}</h2>
          <p>الوزن: {shipment.weight_kg} كجم · الحالة: {shipment.status}</p>
          <p>{shipment.item_category}: {shipment.item_description}</p>
        </article>
      ))}
      <Link href="/trips">تصفح الرحلات</Link>
    </main>
  );
}
