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
    "التسجيل والدخول والملف الشخصي مهيأة عبر Supabase. أُضيفت صفحات الرحلات والشحنات والطلبات والعروض والحجوزات والمحادثات والإشعارات، لكن اختبار قاعدة البيانات الفعلية والتتبع والدفع ما زالت مطلوبة.",
  statusItems: [
    "التسجيل وتسجيل الدخول متوفران",
    "أُضيفت جداول الرحلات والشحنات والطلبات والعروض والحجوزات في فرع التطوير",
    "واجهات السوق الأساسية مرتبطة بعمليات Supabase، لكن migrations لم تُختبر على مشروع فعلي بعد",
    "الدفع والتتبع والتقييمات والنزاعات لم تُنفذ بعد"
  ],
  statusNext:
    "الخطوة التالية: اختبار قاعدة البيانات وصلاحياتها، ثم ربط صفحات الرحلات والشحنات والطلبات والحجوزات.",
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
    "حسابك متاح. نُفذت واجهات الرحلات والشحنات والطلبات والعروض والحجوزات والمحادثات والإشعارات في فرع التطوير، وما زالت اختبارات قاعدة البيانات والدفع والتتبع مطلوبة."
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
    "Sign-up and login are prepared through Supabase. The database foundation for trips, shipments, and bookings has been added, while marketplace screens and database tests are still in progress.",
  statusItems: [
    "Sign up and log in are available",
    "Trip, shipment, request, offer, and booking tables are added on the development branch",
    "Marketplace screens are not connected to the database and migrations are not tested yet",
    "Payments, chat, tracking, and reviews are not implemented yet"
  ],
  statusNext: "Next: validate database security and migrations, then connect trip, shipment, request, and booking screens.",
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
    "Your account is available. Marketplace publishing, requests, offers, bookings, private booking chat, and notifications are present on the development branch; database integration tests and payment/tracking remain outstanding."
};

const dictionaries: Record<Locale, Messages> = {
  ar,
  en
};

export function getMessages(locale: Locale): Messages {
  return dictionaries[locale];
}
