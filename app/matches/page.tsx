import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { createShipmentRequestAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

type Shipment = {
  id: string;
  origin_country: string;
  origin_city: string;
  destination_country: string;
  destination_city: string;
  requested_handover_at: string | null;
  weight_kg: number;
  item_category: string;
};

type Trip = {
  id: string;
  origin_country: string;
  origin_city: string;
  destination_country: string;
  destination_city: string;
  departure_at: string;
  capacity_kg: number;
  booked_kg: number;
  price_per_kg: number;
  currency_code: string;
  traveler_id: string;
};

type Match = { shipment: Shipment; trip: Trip; availableKg: number };

function routeMatches(shipment: Shipment, trip: Trip): boolean {
  return shipment.origin_country.toLocaleLowerCase() === trip.origin_country.toLocaleLowerCase() &&
    shipment.origin_city.toLocaleLowerCase() === trip.origin_city.toLocaleLowerCase() &&
    shipment.destination_country.toLocaleLowerCase() === trip.destination_country.toLocaleLowerCase() &&
    shipment.destination_city.toLocaleLowerCase() === trip.destination_city.toLocaleLowerCase();
}

export default async function MatchesPage({ searchParams }: { searchParams: Promise<{ lang?: string; error?: string }> }) {
  const { lang, error } = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const now = new Date().toISOString();
  const [shipmentResult, tripResult] = await Promise.all([
    supabase.from("shipments")
      .select("id,origin_country,origin_city,destination_country,destination_city,requested_handover_at,weight_kg,item_category")
      .eq("sender_id", user.id).eq("status", "open").eq("moderation_status", "approved")
      .order("created_at", { ascending: false }).limit(100),
    supabase.from("trips")
      .select("id,origin_country,origin_city,destination_country,destination_city,departure_at,capacity_kg,booked_kg,price_per_kg,currency_code,traveler_id")
      .eq("status", "published").gt("departure_at", now)
      .order("departure_at", { ascending: true }).limit(200)
  ]);

  const shipments = (shipmentResult.data ?? []) as Shipment[];
  const trips = (tripResult.data ?? []) as Trip[];
  const matches: Match[] = [];
  for (const shipment of shipments) {
    for (const trip of trips) {
      const availableKg = Number(trip.capacity_kg) - Number(trip.booked_kg);
      if (trip.traveler_id === user.id || !routeMatches(shipment, trip) ||
          availableKg < Number(shipment.weight_kg) ||
          (shipment.requested_handover_at && new Date(trip.departure_at).getTime() < new Date(shipment.requested_handover_at).getTime())) {
        continue;
      }
      matches.push({ shipment, trip, availableKg });
    }
  }

  matches.sort((a, b) => {
    const priceDifference = Number(a.trip.price_per_kg) - Number(b.trip.price_per_kg);
    if (priceDifference !== 0) return priceDifference;
    return new Date(a.trip.departure_at).getTime() - new Date(b.trip.departure_at).getTime();
  });

  const locale = resolveLocale(lang);
  const en = locale === "en";
  const messages = getMessages(locale);

  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/matches" />
      <p className="mark">SMART MATCHING</p>
      <h1>{en ? "Trips matching your shipments" : "الرحلات المطابقة لشحناتك"}</h1>
      <p className="muted">{en
        ? "KOSTR compares route, departure timing and available luggage capacity, then ranks exact matches by price and earliest departure."
        : "يقارن KOSTR مسار الشحنة وموعد المغادرة والسعة المتاحة، ثم يرتب التطابقات الدقيقة حسب السعر وموعد الرحلة."}</p>
      {error ? <p className="form-error">{en ? "Could not submit the match request." : "تعذر إرسال طلب المطابقة."}</p> : null}
      {shipments.length === 0 ? (
        <section className="section">
          <p>{en ? "You have no approved open shipments to match yet." : "ليست لديك شحنات مفتوحة ومعتمدة للمطابقة حتى الآن."}</p>
          <Link className="btn primary" href="/shipments/new">{en ? "Create a shipment" : "إنشاء شحنة"}</Link>
        </section>
      ) : matches.length === 0 ? (
        <section className="section">
          <p>{en ? "No exact route and capacity matches are available right now. Try again later or review all trips." : "لا توجد حاليًا رحلات تطابق المسار والسعة المطلوبة. حاول لاحقًا أو راجع كل الرحلات."}</p>
          <Link href="/trips">{en ? "Browse all trips" : "تصفح كل الرحلات"}</Link>
        </section>
      ) : null}
      {matches.map(({ shipment, trip, availableKg }) => (
        <article className="market-card" key={`${shipment.id}-${trip.id}`}>
          <p className="mark">{en ? "MATCH FOUND" : "تطابق متاح"}</p>
          <h2>{shipment.origin_city}، {shipment.origin_country} ← {shipment.destination_city}، {shipment.destination_country}</h2>
          <p>{en ? "Shipment" : "الشحنة"}: {shipment.item_category} · {shipment.weight_kg} kg</p>
          <p>{en ? "Departure" : "المغادرة"}: {new Date(trip.departure_at).toLocaleString(en ? "en" : "ar")}</p>
          <p>{en ? "Available capacity" : "السعة المتاحة"}: {availableKg} kg</p>
          <p>{en ? "Traveler price" : "سعر المسافر"}: {trip.price_per_kg} {trip.currency_code} / kg</p>
          <form action={createShipmentRequestAction} className="auth-form compact-form">
            <input type="hidden" name="tripId" value={trip.id} />
            <input type="hidden" name="shipmentId" value={shipment.id} />
            <label className="field">{en ? "Message to traveler (optional)" : "رسالة للمسافر (اختياري)"}
              <textarea name="message" rows={2} maxLength={1000} />
            </label>
            <button className="btn primary" type="submit">{en ? "Request this match" : "طلب هذه المطابقة"}</button>
          </form>
        </article>
      ))}
      <Link href="/shipments">{en ? "My shipments" : "شحناتي"}</Link>
    </main>
  );
}
