import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";\nimport { resolveLocale } from "@/lib/i18n/get-locale";

type Booking = {
  id: string; status: string; weight_kg: number; amount: number;
  currency_code: string; created_at: string;
  trips: { origin_city: string; destination_city: string; departure_at: string } | null;
  shipments: { item_category: string; origin_city: string; destination_city: string } | null;
};

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {\n  const { lang } = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("bookings")
    .select("id,status,weight_kg,amount,currency_code,created_at,trips(origin_city,destination_city,departure_at),shipments(item_category,origin_city,destination_city)")
    .order("created_at", { ascending: false }).limit(100);
  const bookings = (data ?? []) as unknown as Booking[];
  const locale = resolveLocale(lang);
  const messages = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/bookings" />
      <p className="mark">BOOKINGS</p>
      <h1>حجوزاتي</h1>
      <p className="muted">تظهر هنا الحجوزات الناتجة عن قبول العروض. حالة «بانتظار الدفع» لا تعني أن الدفع تم أو أن الأموال محفوظة لدى المنصة.</p>
      {bookings.length === 0 ? <p className="section">لا توجد حجوزات حتى الآن.</p> : null}
      {bookings.map((booking) => (
        <article className="market-card" key={booking.id}>
          <h2>{booking.trips?.origin_city ?? "—"} ← {booking.trips?.destination_city ?? "—"}</h2>
          <p>الشحنة: {booking.shipments?.item_category ?? "—"}</p>
          <p>الوزن: {booking.weight_kg} كجم · القيمة المتفق عليها: {booking.amount} {booking.currency_code}</p>
          <p>الحالة: <strong>{booking.status}</strong></p>
          {booking.trips?.departure_at ? <p>المغادرة: {new Date(booking.trips.departure_at).toLocaleString("ar")}</p> : null}
          <p className="muted">رقم الحجز: {booking.id}</p>
        </article>
      ))}
      <Link href="/requests">العودة إلى الطلبات والعروض</Link>
    </main>
  );
}
