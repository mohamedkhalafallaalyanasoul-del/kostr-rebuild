import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { sendMessageAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";\nimport { resolveLocale } from "@/lib/i18n/get-locale";

export default async function ConversationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ lang?: string }> }) {
  const { id } = await params;\n  const { lang } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: conversation } = await supabase.from("conversations").select("id").eq("id", id).maybeSingle();
  if (!conversation) notFound();
  const { data } = await supabase.from("messages")
    .select("id,sender_id,body,created_at").eq("conversation_id", id)
    .order("created_at", { ascending: true }).limit(500);
  const messages = data ?? [];
  const locale = resolveLocale(lang);
  const dictionary = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={dictionary} pathname="/messages" />
      <p className="mark">PRIVATE BOOKING CHAT</p>
      <h1>محادثة الحجز</h1>
      <p className="muted">هذه المحادثة متاحة لطرفي الحجز فقط. لا ترسل كلمات مرور أو بيانات دفع حساسة.</p>
      <section className="chat-list">
        {messages.length === 0 ? <p className="muted">ابدأ المحادثة برسالة واضحة.</p> : null}
        {messages.map((message) => (
          <article className={message.sender_id === user.id ? "chat-message mine" : "chat-message"} key={message.id}>
            <p>{message.body}</p>
            <small>{new Date(message.created_at).toLocaleString("ar")}</small>
          </article>
        ))}
      </section>
      <form action={sendMessageAction} className="auth-form">
        <input type="hidden" name="conversationId" value={id} />
        <label className="field">رسالتك<textarea name="body" rows={3} minLength={1} maxLength={5000} required /></label>
        <button className="btn primary" type="submit">إرسال الرسالة</button>
      </form>
      <Link href="/messages">كل المحادثات</Link>
    </main>
  );
}
