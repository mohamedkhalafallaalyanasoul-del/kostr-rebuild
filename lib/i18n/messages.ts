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
  navDashboard: string;
  navLogout: string;
  emailLabel: string;
  passwordLabel: string;
  fullNameLabel: string;
  confirmPasswordLabel: string;
  acceptTermsLabel: string;
  pleaseWait: string;
  noAccount: string;
  hasAccount: string;
  dashboardTitle: string;
  dashboardWelcome: string;
  dashboardHint: string;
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
    "مرحلة الأساس تعمل. الحسابات متاحة للتجربة. الرحلات والشحنات والدفع لم تُبنَ بعد.",
  statusItems: [
    "التسجيل وتسجيل الدخول متوفران",
    "لا يوجد نشر رحلات أو طلبات إرسال بعد",
    "لا يوجد دفع أو محادثات أو تقييمات بعد",
    "لوحة التحكم أساسية فقط"
  ],
  statusNext:
    "الخطوة التالية: الملفات الشخصية، ثم نشر الرحلات وطلبات الإرسال.",
  languagesTitle: "اللغات",
  defaultLanguage: "اللغة الافتراضية",
  supportedLanguages: "اللغات المعتمدة حاليًا",
  outOfScopeLanguages: "الفرنسية والهندية والصينية خارج النطاق في هذه المرحلة.",
  footer: "KOSTR — International Luggage Space Sharing & Shipping Marketplace",
  switchToAr: "العربية",
  switchToEn: "English",
  loginTitle: "تسجيل الدخول",
  registerTitle: "إنشاء حساب",
  authNotReady: "",
  backHome: "العودة للصفحة الرئيسية",
  navLogin: "دخول",
  navRegister: "حساب جديد",
  navDashboard: "لوحتي",
  navLogout: "خروج",
  emailLabel: "البريد الإلكتروني",
  passwordLabel: "كلمة المرور",
  fullNameLabel: "الاسم الكامل",
  confirmPasswordLabel: "تأكيد كلمة المرور",
  acceptTermsLabel: "أوافق على شروط الاستخدام",
  pleaseWait: "جاري التنفيذ…",
  noAccount: "ليس لديك حساب؟",
  hasAccount: "لديك حساب؟",
  dashboardTitle: "لوحة التحكم",
  dashboardWelcome: "مرحبًا",
  dashboardHint:
    "أنت داخل حسابك. نشر الرحلات وطلبات الإرسال سيأتيان في المرحلة التالية."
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
    "Foundation is active. Accounts work for testing. Trips, shipments, and payments are not built yet.",
  statusItems: [
    "Sign up and log in are available",
    "Trip publishing and shipment requests are not built yet",
    "Payments, chat, and reviews are not built yet",
    "Dashboard is basic only"
  ],
  statusNext: "Next: profiles, then trip publishing and shipment requests.",
  languagesTitle: "Languages",
  defaultLanguage: "Default language",
  supportedLanguages: "Currently supported languages",
  outOfScopeLanguages: "French, Hindi, and Chinese are out of scope in this phase.",
  footer: "KOSTR — International Luggage Space Sharing & Shipping Marketplace",
  switchToAr: "العربية",
  switchToEn: "English",
  loginTitle: "Log in",
  registerTitle: "Create account",
  authNotReady: "",
  backHome: "Back to home",
  navLogin: "Log in",
  navRegister: "Sign up",
  navDashboard: "Dashboard",
  navLogout: "Log out",
  emailLabel: "Email",
  passwordLabel: "Password",
  fullNameLabel: "Full name",
  confirmPasswordLabel: "Confirm password",
  acceptTermsLabel: "I agree to the terms of use",
  pleaseWait: "Please wait…",
  noAccount: "No account?",
  hasAccount: "Already have an account?",
  dashboardTitle: "Dashboard",
  dashboardWelcome: "Welcome",
  dashboardHint:
    "You are signed in. Trip publishing and shipment requests come in the next phase."
};

const dictionaries: Record<Locale, Messages> = {
  ar,
  en
};

export function getMessages(locale: Locale): Messages {
  return dictionaries[locale];
}
