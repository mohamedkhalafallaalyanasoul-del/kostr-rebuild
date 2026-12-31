import { defaultLocale, locales } from "@/lib/locales";

export default function HomePage() {
  return (
    <main className="home">
      <header className="hero">
        <p className="mark">KOSTR</p>
        <h1>سوق مشاركة سعة الأمتعة عبر الحدود</h1>
        <p className="lead">
          منصة تربط المرسلين بالمسافرين الذين لديهم مساحة أو وزن متاح في أمتعتهم،
          لتنظيم الشحن من شخص إلى شخص بطريقة واضحة ومنظمة.
        </p>
      </header>

      <section className="section">
        <h2>الفكرة</h2>
        <p>
          المسافر ينشر رحلته والوزن المتاح. المرسل يبحث عن رحلة مناسبة ويرسل طلبًا.
          بعد الاتفاق يتم الحجز والمتابعة والتقييم داخل المنصة.
        </p>
      </section>

      <section className="section">
        <h2>حالة المشروع الحالية</h2>
        <p>
          هذا المستودع في مرحلة الأساس (Foundation). الهيكل موجود، واللغتان
          العربية والإنجليزية معتمدتان فقط، واتجاه الواجهة الافتراضي من اليمين
          لليسار.
        </p>
        <ul>
          <li>لا يوجد تسجيل دخول بعد</li>
          <li>لا يوجد نشر رحلات أو طلبات إرسال</li>
          <li>لا يوجد دفع أو محادثات أو تقييمات</li>
          <li>قاعدة البيانات وSupabase Auth لم يُفعّلا بعد</li>
        </ul>
        <p>
          الميزات ستُبنى على مراحل حسب وثيقة المواصفات الكاملة، بدءًا من الحسابات
          والملفات الشخصية ثم الرحلات والشحنات.
        </p>
      </section>

      <section className="section">
        <h2>اللغات</h2>
        <p>
          اللغة الافتراضية: {defaultLocale === "ar" ? "العربية" : "English"}
        </p>
        <p>اللغات المعتمدة حاليًا: {locales.join(" · ")}</p>
        <p className="muted">الفرنسية والهندية والصينية خارج النطاق في هذه المرحلة.</p>
      </section>

      <footer className="footer">
        <p>KOSTR — International Luggage Space Sharing & Shipping Marketplace</p>
      </footer>
    </main>
  );
}
