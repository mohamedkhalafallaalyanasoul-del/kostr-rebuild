import { defaultLocale, locales } from "@/lib/locales";

export default function HomePage() {
  return (
    <main>
      <p className="mark">KOSTR</p>
      <h1>أساس المشروع جاهز، والتطبيق لسه ما اتبنى.</h1>
      <p>الصفحة دي بس عشان تتأكد إن المجلدات سليمة. ما في رحلات، ولا طلبات، ولا دخول، ولا دفع.</p>
      <p>اللغات المعتمدة في النسخة دي: العربية والإنجليزية فقط. الفرنسية والهندية والصينية مش ضمن النطاق الآن.</p>
      <p>
        اللغة الافتراضية: {defaultLocale === "ar" ? "العربية" : "English"} ({locales.join(" · ")})
      </p>
    </main>
  );
}
