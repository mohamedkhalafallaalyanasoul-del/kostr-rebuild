import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function SafetyPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = await searchParams;
  const locale = resolveLocale(lang);
  const messages = getMessages(locale);
  const english = locale === "en";
  const sections = english ? [
    ["Never send", "Weapons and ammunition; explosives; controlled or illegal drugs; hazardous chemicals and toxic materials; radioactive or biological hazards; stolen or counterfeit goods; and any item prohibited by the departure, transit, or destination country."],
    ["Do not accept unknown parcels", "The traveler must know and inspect the contents before accepting custody. Do not carry sealed packages for someone when the contents are unknown."],
    ["Declare accurately", "Describe every item truthfully, state its value when requested, and comply with airline baggage rules, customs declarations, import/export controls, and local laws."],
    ["Check before booking", "Some ordinary goods may still be restricted by airlines or customs, including batteries, liquids, food, plants, medicines, and high-value goods. Verify the current rules for every country and carrier on the route."]
  ] : [
    ["ممنوع إرسالها", "الأسلحة والذخائر، المتفجرات، المخدرات والمواد غير القانونية أو الخاضعة للرقابة، المواد الكيميائية السامة والخطرة، المواد المشعة أو البيولوجية الخطرة، المسروقات والمقلدات، وأي غرض تمنعه قوانين بلد المغادرة أو العبور أو الوصول."],
    ["لا تستلم طردًا مجهول المحتوى", "يجب على المسافر معرفة محتويات الغرض وفحصها قبل استلامه. لا تحمل طرودًا مغلقة لشخص آخر إذا كنت لا تعرف محتوياتها."],
    ["صرّح بالمحتويات بدقة", "اكتب وصفًا صحيحًا لكل غرض، واذكر قيمته عند الطلب، والتزم بقواعد أمتعة شركات الطيران والتصاريح الجمركية وضوابط الاستيراد والتصدير والقوانين المحلية."],
    ["تحقق قبل الحجز", "قد تخضع بعض الأغراض العادية لقيود شركات الطيران أو الجمارك، مثل البطاريات والسوائل والأطعمة والنباتات والأدوية والأغراض مرتفعة القيمة. تحقق من القواعد الحالية لكل بلد وشركة طيران في المسار."]
  ];
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/safety" />
      <p className="mark">KOSTR SAFETY</p>
      <h1>{english ? "Prohibited and restricted items" : "الأغراض المحظورة والمقيدة"}</h1>
      <p className="lead">{english ? "Safety comes before convenience. The lists and restrictions of airlines and authorities always apply." : "السلامة قبل سهولة الإرسال. تظل قوائم وقيود شركات الطيران والسلطات المختصة واجبة التطبيق دائمًا."}</p>
      {sections.map(([title, body]) => (
        <section className="section" key={title}>
          <h2>{title}</h2>
          <p>{body}</p>
        </section>
      ))}
      <p className="muted">{english ? "This guidance is not a complete legal list and does not replace official carrier or customs rules. KOSTR must add market-specific controls and human moderation before launch." : "هذه إرشادات عامة وليست قائمة قانونية شاملة، ولا تستبدل قواعد شركات الطيران أو الجمارك الرسمية. يجب إضافة ضوابط خاصة بكل سوق ومراجعة بشرية قبل إطلاق KOSTR."}</p>
      <Link href="/shipments/new">{english ? "Create a shipment" : "إنشاء شحنة"}</Link>
    </main>
  );
}
