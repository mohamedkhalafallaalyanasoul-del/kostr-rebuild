import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { createShipmentRequestAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

type Trip = {
  id: string; origin_city: string; origin_country: string;
  destination_city: string; destination_country: string;
  departure_at: string; arrival_at: string | null;
  capacity_kg: number; booked_kg: number; price_per_kg: number;
  currency_code: string; notes: string | null;
};

export default async function TripsPage({ searchParams }: { searchParams: Promise<{ error?: string; origin?: string; destination?: string; after?: string; lang?: string }> }) {
  const { error, origin = "", destination = "", after = "", lang } = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  let tripQuery = supabase.from("trips")
    .select("id,origin_city,origin_country,destination_city,destination_country,departure_at,arrival_at,capacity_kg,booked_kg,price_per_kg,currency_code,notes")
    .eq("status", "published").gt("departure_at", new Date().toISOString());
  if (origin.trim()) tripQuery = tripQuery.ilike("origin_city", `%${origin.trim().slice(0, 80)}%`);
  if (destination.trim()) tripQuery = tripQuery.ilike("destination_city", `%${destination.trim().slice(0, 80)}%`);
  if (/^\d{4}-\d{2}-\d{2}$/.test(after)) tripQuery = tripQuery.gte("departure_at", `${after}T00:00:00Z`);
  const { data: tripRows } = await tripQuery.order("departure_at", { ascending: true }).limit(100);
  const now = new Date().toISOString();
  const { data: sponsoredCampaigns } = await supabase.from("advertising_campaigns")
    .select("id,title,description,destination_url")
    .eq("status", "active").eq("payment_status", "paid")
    .lte("starts_at", now).gt("ends_at", now)
    .order("created_at", { ascending: false }).limit(3);
  let shipmentRows: { id: string; origin_city: string; destination_city: string; weight_kg: number }[] = [];
  if (user) {
    const { data } = await supabase.from("shipments")
      .select("id,origin_city,destination_city,weight_kg")
      .eq("sender_id", user.id).eq("status", "open").order("created_at", { ascending: false });
    shipmentRows = (data ?? []) as typeof shipmentRows;
  }
  const trips = (tripRows ?? []) as unknown as Trip[];
  const locale = resolveLocale(lang);
  const messages = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/trips" />
      <p className="mark">MARKETPLACE</p>
      <h1>الرحلات المتاحة</h1>
      <p className="muted">تصفح الرحلات المنشورة التي لم يحن موعد مغادرتها، واطلب مطابقة شحنتك مع رحلة مناسبة.</p>
      {(sponsoredCampaigns ?? []).length > 0 ? (
        <section className="section sponsored-section" aria-label="Sponsored">
          <p className="mark">إعلانات ممولة</p>
          {(sponsoredCampaigns ?? []).map((ad) => (
            <article className="market-card sponsored-card" key={ad.id}>
              <span className="sponsored-label">إعلان ممول</span>
              <h2>{ad.title}</h2>
              <p>{ad.description}</p>
              <a href={ad.destination_url} target="_blank" rel="noopener noreferrer">معرفة المزيد</a>
            </article>
          ))}
        </section>
      ) : null}
      <form method="get" className="auth-form compact-form">
        <label className="field">مدينة المغادرة<input name="origin" defaultValue={origin} maxLength={80} /></label>
        <label className="field">مدينة الوصول<input name="destination" defaultValue={destination} maxLength={80} /></label>
        <label className="field">المغادرة ابتداءً من (UTC)<input name="after" type="date" defaultValue={after} /></label>
        <button className="btn" type="submit">بحث في الرحلات</button>
      </form>
      {error ? <p className="form-error">لم يكتمل الطلب. قد تكون الرحلة أو الشحنة لم تعد متاحة، أو سبق إرسال طلب مطابق.</p> : null}
      {trips.length === 0 ? <p className="section">لا توجد رحلات منشورة متاحة حاليًا.</p> : null}
      {trips.map((trip) => (
        <article className="market-card" key={trip.id}>
          <h2>{trip.origin_city}، {trip.origin_country} ← {trip.destination_city}، {trip.destination_country}</h2>
          <p>المغادرة: {new Date(trip.departure_at).toLocaleString("ar")}</p>
          <p>السعة المتاحة: {Math.max(0, Number(trip.capacity_kg) - Number(trip.booked_kg))} كجم</p>
          <p>السعر: {trip.price_per_kg} {trip.currency_code} / كجم</p>
          {trip.notes ? <p>{trip.notes}</p> : null}
          {user && shipmentRows.length > 0 ? (
            <form action={createShipmentRequestAction} className="auth-form compact-form">
              <input type="hidden" name="tripId" value={trip.id} />
              <label className="field">اختر شحنتك
                <select name="shipmentId" required defaultValue="">
                  <option value="" disabled>اختر شحنة مفتوحة</option>
                  {shipmentRows.map((shipment) => (
                    <option key={shipment.id} value={shipment.id}>
                      {shipment.origin_city} ← {shipment.destination_city} · {shipment.weight_kg} كجم
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">رسالة للمسافر (اختياري)<textarea name="message" rows={2} maxLength={1000} /></label>
              <button className="btn primary" type="submit">إرسال طلب مطابقة</button>
            </form>
          ) : user ? <p className="muted">أنشئ شحنة وانشرها أولًا حتى تتمكن من طلب هذه الرحلة.</p> : <Link href="/login">سجّل الدخول لإرسال طلب</Link>}
        </article>
      ))}
      <Link href="/dashboard">لوحة التحكم</Link>
    </main>
  );
}
