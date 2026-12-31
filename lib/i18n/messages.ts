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
    "يحتوي فرع التطوير على سوق الرحلات والشحنات والطلبات والعروض والحجوزات والمطابقة الأولية والمحادثات والإشعارات وإثباتات التسليم ومراجعات السلامة. اجتازت migrations واختبارات RLS المحلية فحوص CI؛ ربط مشروع Supabase الفعلي والدفع والنشر ما زالت خطوات خارجية.",
  statusItems: [
    "التسجيل والدخول والملف الشخصي متاحة عبر Supabase",
    "نشر الرحلات والشحنات وطلبات المطابقة والعروض والحجوزات والمطابقة الأولية متاحة",
    "تُختبر migrations وRLS محليًا في CI؛ لم تُطبّق بعد على مشروع Supabase مملوك",
    "توجد وظائف أولية للتتبع والتقييمات والنزاعات؛ الدفع الحقيقي ومزامنة الناقل الخارجي غير متاحين بعد"
  ],
  statusNext:
    "المتبقي قبل الإنتاج: مشروع Supabase فعلي، مزود دفع مناسب، إعداد الاستضافة والمهام المجدولة، ثم اختبارات تشغيلية.",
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
    "حسابك متاح. يمكنك إدارة الرحلات والشحنات والمطابقات والطلبات والعروض والحجوزات والمحادثات والإشعارات. بعض الخدمات الخارجية، ومنها الدفع الحقيقي والتتبع المباشر، تتطلب تكاملات إضافية."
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
    "The development branch includes trip and shipment publishing, ranked exact-route matching, requests, offers, bookings, private chat, notifications, safety moderation, delivery proofs, reviews, and disputes. Local migration and RLS checks run in CI; a user-owned Supabase project, real payments, and deployment remain external.",
  statusItems: [
    "Sign up, login, and profile management are available",
    "Trip and shipment publishing, ranked matching, requests, offers, and booking workflows are implemented",
    "Migrations and RLS are tested locally in CI, but have not been applied to an owner-controlled Supabase project",
    "Basic chat, tracking milestones, reviews, and disputes exist; real payment processing and external carrier tracking are not integrated"
  ],
  statusNext: "Before production: connect an owner-controlled Supabase project, select and integrate a payment provider, configure hosting and scheduled jobs, and run operational smoke tests.",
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
    "Your account is available. You can manage trips, shipments, matches, requests, offers, bookings, private conversations, and notifications. Real payment processing and live carrier tracking still require external integrations."
};

const dictionaries: Record<Locale, Messages> = {
  ar,
  en
};

export function getMessages(locale: Locale): Messages {
  return dictionaries[locale];
}
