import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { updateProfileAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string; lang?: string }> }) {
  const params = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles")
    .select("full_name,phone,country_code,city,preferred_locale,bio")
    .eq("id", user.id).maybeSingle();
  const locale = resolveLocale(params.lang);
  const en = locale === "en";
  const messages = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/profile" />
      <p className="mark">{en ? "ACCOUNT" : "الحساب"}</p>
      <h1>{en ? "My profile" : "ملفي الشخصي"}</h1>
      {params.saved ? <p className="form-success">{en ? "Your profile has been saved." : "تم حفظ بيانات الملف الشخصي."}</p> : null}
      {params.error ? <p className="form-error">{en ? "Could not save your profile. Review the fields and try again." : "تعذر حفظ البيانات. راجع الحقول وحاول مجددًا."}</p> : null}
      <form action={updateProfileAction} className="auth-form">
        <label className="field">{en ? "Full name" : "الاسم الكامل"}<input name="fullName" defaultValue={profile?.full_name ?? user.user_metadata?.full_name ?? ""} minLength={2} maxLength={120} required /></label>
        <label className="field">{en ? "Phone number" : "رقم الهاتف"}<input name="phone" type="tel" defaultValue={profile?.phone ?? ""} maxLength={32} /></label>
        <label className="field">{en ? "Country code (ISO, e.g. UG)" : "رمز الدولة (ISO، مثال UG)"}<input name="countryCode" defaultValue={profile?.country_code ?? ""} maxLength={2} /></label>
        <label className="field">{en ? "City" : "المدينة"}<input name="city" defaultValue={profile?.city ?? ""} maxLength={120} /></label>
        <label className="field">{en ? "Account language" : "لغة الحساب"}
          <select name="preferredLocale" defaultValue={profile?.preferred_locale ?? locale}>
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </select>
        </label>
        <label className="field">{en ? "Short bio" : "نبذة مختصرة"}<textarea name="bio" defaultValue={profile?.bio ?? ""} rows={3} maxLength={1000} /></label>
        <button className="btn primary" type="submit">{en ? "Save profile" : "حفظ الملف الشخصي"}</button>
      </form>
    </main>
  );
}
