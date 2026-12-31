import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { createOfferAction, acceptOfferAction, withdrawOfferAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

type Offer = { id: string; traveler_id: string; amount: number; currency_code: string; status: string; message: string | null };
type RequestRow = {
  id: string; status: string; message: string | null; created_at: string;
  shipments: { origin_city: string; destination_city: string; weight_kg: number; item_category: string } | null;
  trips: { traveler_id: string; origin_city: string; destination_city: string; price_per_kg: number; currency_code: string } | null;
  offers: Offer[] | null;
};

export default async function RequestsPage({ searchParams }: { searchParams: Promise<{ error?: string; created?: string; lang?: string }> }) {
  const params = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("shipment_requests")
    .select("id,status,message,created_at,shipments(origin_city,destination_city,weight_kg,item_category),trips(traveler_id,origin_city,destination_city,price_per_kg,currency_code),offers(id,traveler_id,amount,currency_code,status,message)")
    .order("created_at", { ascending: false }).limit(100);
  const rows = (data ?? []) as unknown as RequestRow[];
  const locale = resolveLocale(params.lang);
  const messages = getMessages(locale);
  const en = locale === "en";
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/requests" />
      <p className="mark">REQUESTS & OFFERS</p>
      <h1>{en ? "Requests and offers" : "الطلبات والعروض"}</h1>
      {params.created ? <p className="form-success">{en ? "Action completed successfully." : "تم تسجيل العملية بنجاح."}</p> : null}
      {params.error ? <p className="form-error">{en ? "Action failed. Check the request, offer status, and account permissions." : "تعذرت العملية. تحقق من حالة الطلب والعرض وصلاحيات الحساب."}</p> : null}
      {rows.length === 0 ? <p className="section">{en ? "There are no requests linked to your account yet." : "لا توجد طلبات مرتبطة بحسابك حتى الآن."}</p> : null}
      {rows.map((request) => {
        const shipment = request.shipments;
        const trip = request.trips;
        const offers = request.offers ?? [];
        const isTraveler = trip?.traveler_id === user.id;
        return (
          <article className="market-card" key={request.id}>
            <h2>{shipment?.origin_city ?? "—"} ← {shipment?.destination_city ?? "—"}</h2>
            <p>{en ? "Shipment:" : "الشحنة:"} {shipment?.item_category ?? "—"} · {shipment?.weight_kg ?? "—"} كجم</p>
            <p>{en ? "Trip:" : "الرحلة:"} {trip?.origin_city ?? "—"} ← {trip?.destination_city ?? "—"}</p>
            <p>{en ? "Request status:" : "حالة الطلب:"} {request.status}</p>
            {request.message ? <p>{en ? "Sender message:" : "رسالة المرسل:"} {request.message}</p> : null}
            {isTraveler && request.status === "pending" && !offers.some((offer) => offer.traveler_id === user.id && offer.status === "pending") ? (
              <form action={createOfferAction} className="auth-form compact-form">
                <input type="hidden" name="requestId" value={request.id} />
                <label className="field">{en ? "Offer amount (" : "قيمة العرض ("}{trip?.currency_code ?? ""})<input name="amount" type="number" min="0" step="0.01" required /></label>
                <label className="field">{en ? "Message (optional)" : "رسالة (اختياري)"}<textarea name="message" rows={2} maxLength={1000} /></label>
                <button className="btn primary" type="submit">{en ? "Send offer" : "إرسال عرض"}</button>
              </form>
            ) : null}
            {offers.map((offer) => (
              <div className="offer-row" key={offer.id}>
                <p>{en ? "Offer:" : "عرض:"} {offer.amount} {offer.currency_code} · {en ? "Status:" : "الحالة:"} {offer.status}</p>
                {offer.message ? <p>{offer.message}</p> : null}
                {!isTraveler && request.status === "pending" && offer.status === "pending" ? (
                  <form action={acceptOfferAction}>
                    <input type="hidden" name="offerId" value={offer.id} />
                    <button className="btn primary" type="submit">{en ? "Accept offer and create booking awaiting payment" : "قبول العرض وإنشاء حجز بانتظار الدفع"}</button>
                  </form>
                ) : null}
                {isTraveler && offer.traveler_id === user.id && request.status === "pending" && offer.status === "pending" ? (
                  <form action={withdrawOfferAction}>
                    <input type="hidden" name="offerId" value={offer.id} />
                    <button className="btn" type="submit">{en ? "Withdraw my offer" : "سحب عرضي"}</button>
                  </form>
                ) : null}
              </div>
            ))}
          </article>
        );
      })}
      <Link href="/trips">{en ? "Browse trips" : "تصفح الرحلات"}</Link>
    </main>
  );
}
