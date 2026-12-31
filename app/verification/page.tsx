import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { submitVerificationAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function VerificationPage({ searchParams }: { searchParams: Promise<{ lang?: string; error?: string; submitted?: string }> }) {
  const params = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("user_verifications")
    .select("id,document_type,status,submitted_at,reviewed_at,review_note")
    .eq("user_id", user.id).order("submitted_at", { ascending: false }).limit(30);
  const records = data ?? [];
  const locale = resolveLocale(params.lang);
  const messages = getMessages(locale);
  const en = locale === "en";
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/verification" />
      <p className="mark">IDENTITY VERIFICATION</p>
      <h1>{en ? "Identity verification" : "التحقق من الهوية"}</h1>
      <p className="muted">{en ? "Upload a clear identity document. Files are stored in a private bucket and are not public." : "ارفع مستند هوية واضحًا. تُحفظ الملفات في مساحة تخزين خاصة وليست متاحة للعامة."}</p>
      {params.submitted ? <p className="form-success">{en ? "Your document was submitted for review." : "تم إرسال المستند للمراجعة."}</p> : null}
      {params.error ? <p className="form-error">{en ? "Could not submit the document. Check the file type and size." : "تعذر إرسال المستند. تحقق من نوع الملف وحجمه."}</p> : null}
      <form action={submitVerificationAction} className="auth-form">
        <label className="field">{en ? "Document type" : "نوع المستند"}
          <select name="documentType" required defaultValue="">
            <option value="" disabled>{en ? "Choose document" : "اختر المستند"}</option>
            <option value="passport">{en ? "Passport" : "جواز سفر"}</option>
            <option value="national_id">{en ? "National ID" : "بطاقة هوية"}</option>
            <option value="residence_permit">{en ? "Residence permit" : "إقامة"}</option>
            <option value="other">{en ? "Other" : "أخرى"}</option>
          </select>
        </label>
        <label className="field">{en ? "Identity document (PDF, PNG or JPEG; max 10 MB)" : "مستند الهوية (PDF أو PNG أو JPEG؛ الحد 10 ميغابايت)"}
          <input name="document" type="file" accept="application/pdf,image/png,image/jpeg" required />
        </label>
        <button className="btn primary" type="submit">{en ? "Submit for review" : "إرسال للمراجعة"}</button>
      </form>
      <section className="section">
        <h2>{en ? "Submission history" : "سجل الطلبات"}</h2>
        {records.length === 0 ? <p className="muted">{en ? "No documents submitted yet." : "لم ترسل أي مستندات بعد."}</p> : null}
        {records.map((record) => (
          <article className="market-card" key={record.id}>
            <p>{en ? "Document" : "المستند"}: {record.document_type}</p>
            <p>{en ? "Status" : "الحالة"}: {record.status}</p>
            <p className="muted">{new Date(record.submitted_at).toLocaleString(en ? "en" : "ar")}</p>
            {record.review_note ? <p>{record.review_note}</p> : null}
          </article>
        ))}
      </section>
    </main>
  );
}
