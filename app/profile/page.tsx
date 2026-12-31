import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { updateProfileAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";\nimport { resolveLocale } from "@/lib/i18n/get-locale";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string; lang?: string }> }) {
  const params = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles")
    .select("full_name,phone,country_code,city,preferred_locale,bio")
    .eq("id", user.id).maybeSingle();
  const locale = resolveLocale(params.lang);
  const dictionary = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={dictionary} pathname="/profile" />
      <p className="mark">ACCOUNT</p>
      <h1>ملفي الشخصي</h1>
      {params.saved ? <p className="form-success">تم حفظ بيانات الملف الشخصي.</p> : null}
      {params.error ? <p className="form-error">تعذر حفظ البيانات. راجع الحقول وحاول مجددًا.</p> : null}
      <form action={updateProfileAction} className="auth-form">
        <label className="field">الاسم الكامل<input name="fullName" defaultValue={profile?.full_name ?? user.user_metadata?.full_name ?? ""} minLength={2} maxLength={120} required /></label>
        <label className="field">رقم الهاتف<input name="phone" type="tel" defaultValue={profile?.phone ?? ""} maxLength={32} /></label>
        <label className="field">رمز الدولة (ISO، مثال UG)<input name="countryCode" defaultValue={profile?.country_code ?? ""} maxLength={2} /></label>
        <label className="field">المدينة<input name="city" defaultValue={profile?.city ?? ""} maxLength={120} /></label>
        <label className="field">لغة الحساب
          <select name="preferredLocale" defaultValue={profile?.preferred_locale ?? "ar"}>
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </select>
        </label>
        <label className="field">نبذة مختصرة<textarea name="bio" defaultValue={profile?.bio ?? ""} rows={3} maxLength={1000} /></label>
        <button className="btn primary" type="submit">حفظ الملف الشخصي</button>
      </form>
    </main>
  );
}
