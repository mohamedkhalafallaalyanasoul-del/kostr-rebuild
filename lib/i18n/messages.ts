import type { Locale } from "@/lib/locales";

export type Messages = {
  brand: string;
  tagline: string;
  lead: string;
  ideaTitle: string;
  ideaBody: string;
  statusTitle: string;
  statusIntro: string;
  statusItems: string[];
  statusNext: string;
  languagesTitle: string;
  defaultLanguage: string;
  supportedLanguages: string;
  outOfScopeLanguages: string;
  footer: string;
  switchToAr: string;
  switchToEn: string;
  loginTitle: string;
  registerTitle: string;
  authNotReady: string;
  backHome: string;
  navLogin: string;
  navRegister: string;
};

const ar: Messages = {
  brand: "KOSTR",
  tagline: "سوق مشاركة سعة الأمتعة عبر الحدود",
  lead:
    "منصة تربط المرسلين بالمسافرين الذين لديهم مساحة أو وزن متاح في أمتعتهم، لتنظيم الشحن من شخص إلى شخص بطريقة واضحة ومنظمة.",
  ideaTitle: "الفكرة",
  ideaBody:
    "المسافر ينشر رحلته والوزن المتاح. المرسل يبحث عن رحلة مناسبة ويرسل طلبًا. بعد الاتفاق يتم الحجز والمتابعة والتقييم داخل المنصة.",
  statusTitle: "حالة المشروع الحالية",
  statusIntro:
    "هذا المستودع في مرحلة الأساس (Foundation). الهيكل موجود، واللغتان العربية والإنجليزية معتمدتان فقط، واتجاه الواجهة الافتراضي من اليمين لليسار.",
  statusItems: [
    "لا يوجد تسجيل دخول بعد",
    "لا يوجد نشر رحلات أو طلبات إرسال",
    "لا يوجد دفع أو محادثات أو تقييمات",
    "قاعدة البيانات وSupabase Auth لم يُفعّلا بعد"
  ],
  statusNext:
    "الميزات ستُبنى على مراحل حسب وثيقة المواصفات الكاملة، بدءًا من الحسابات والملفات الشخصية ثم الرحلات والشحنات.",
  languagesTitle: "اللغات",
  defaultLanguage: "اللغة الافتراضية",
  supportedLanguages: "اللغات المعتمدة حاليًا",
  outOfScopeLanguages: "الفرنسية والهندية والصينية خارج النطاق في هذه المرحلة.",
  footer: "KOSTR — International Luggage Space Sharing & Shipping Marketplace",
  switchToAr: "العربية",
  switchToEn: "English",
  loginTitle: "تسجيل الدخول",
  registerTitle: "إنشاء حساب",
  authNotReady:
    "هذه الصفحة مؤقتة. نظام الحسابات وSupabase Auth لم يُبنَ بعد.",
  backHome: "العودة للصفحة الرئيسية",
  navLogin: "دخول",
  navRegister: "حساب جديد"
};

const en: Messages = {
  brand: "KOSTR",
  tagline: "International Luggage Space Sharing Marketplace",
  lead:
    "A platform that connects senders with travelers who have available space or weight in their luggage, organizing person-to-person shipping in a clear and structured way.",
  ideaTitle: "The idea",
  ideaBody:
    "A traveler publishes their trip and available weight. A sender searches for a suitable trip and submits a request. After agreement, booking, tracking, and reviews happen inside the platform.",
  statusTitle: "Current project status",
  statusIntro:
    "This repository is in the Foundation phase. The structure is in place, only Arabic and English are supported, and the default interface direction is right-to-left.",
  statusItems: [
    "Login is not built yet",
    "Trip publishing and shipment requests are not built yet",
    "Payments, chat, and reviews are not built yet",
    "Database and Supabase Auth are not activated yet"
  ],
  statusNext:
    "Features will be built in phases according to the full product specification, starting with accounts and profiles, then trips and shipments.",
  languagesTitle: "Languages",
  defaultLanguage: "Default language",
  supportedLanguages: "Currently supported languages",
  outOfScopeLanguages: "French, Hindi, and Chinese are out of scope in this phase.",
  footer: "KOSTR — International Luggage Space Sharing & Shipping Marketplace",
  switchToAr: "العربية",
  switchToEn: "English",
  loginTitle: "Log in",
  registerTitle: "Create account",
  authNotReady:
    "This page is a placeholder. Accounts and Supabase Auth are not built yet.",
  backHome: "Back to home",
  navLogin: "Log in",
  navRegister: "Sign up"
};

const dictionaries: Record<Locale, Messages> = {
  ar,
  en
};

export function getMessages(locale: Locale): Messages {
  return dictionaries[locale];
}
