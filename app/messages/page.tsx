import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

type Conversation = {
  id: string; created_at: string;
  bookings: {
    shipments: { item_category: string; origin_city: string; destination_city: string } | null;
    trips: { origin_city: string; destination_city: string } | null;
  } | null;
};

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ error?: string; lang?: string }> }) {
  const { error, lang } = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("conversations")
    .select("id,created_at,bookings(shipments(item_category,origin_city,destination_city),trips(origin_city,destination_city))")
    .order("created_at", { ascending: false }).limit(100);
  const conversations = (data ?? []) as unknown as Conversation[];
  const locale = resolveLocale(lang);
  const dictionary = getMessages(locale);
  const en = locale === "en";
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={dictionary} pathname="/messages" />
      <p className="mark">MESSAGES</p>
      <h1>{en ? "Messages" : "المحادثات"}</h1>
      {error ? <p className="form-error">{en ? "The action could not be completed." : "تعذر تنفيذ العملية."}</p> : null}
      {conversations.length === 0 ? <p className="section">{en ? "No conversations yet. A private conversation is created after an offer is accepted and a booking is created." : "لا توجد محادثات بعد. تُنشأ المحادثة تلقائيًا بعد قبول عرض وإنشاء حجز."}</p> : null}
      {conversations.map((conversation) => (
        <article className="market-card" key={conversation.id}>
          <h2>{conversation.bookings?.shipments?.item_category ?? (en ? "Booking conversation" : "محادثة حجز")}</h2>
          <p>{en ? "Shipment route:" : "مسار الشحنة:"} {conversation.bookings?.shipments?.origin_city ?? "—"} ← {conversation.bookings?.shipments?.destination_city ?? "—"}</p>
          <p>{en ? "Trip route:" : "مسار الرحلة:"} {conversation.bookings?.trips?.origin_city ?? "—"} ← {conversation.bookings?.trips?.destination_city ?? "—"}</p>
          <Link href={`/messages/${conversation.id}`}>{en ? "Open conversation" : "فتح المحادثة"}</Link>
        </article>
      ))}
    </main>
  );
}
