# KOSTR

**International Luggage Space Sharing & Shipping Marketplace**

سوق إلكتروني دولي يربط المرسلين بالمسافرين الذين لديهم سعة أو وزن متاح في أمتعتهم.

## حالة المشروع

**Phase 1 – Foundation مكتملة** (ما عدا تفعيل Supabase Auth الحقيقي الذي يحتاج مفاتيح منك).

### موجود الآن

- Next.js 15 + React 19 + TypeScript
- App Router
- عربي (افتراضي، RTL) + إنجليزي (LTR) مع تبديل لغة يحافظ على الصفحة الحالية
- قاموس رسائل + `SiteHeader` + صفحات رئيسية ودخول وتسجيل (placeholder صادق)
- Zod schemas للنماذج المستقبلية (`schemas/auth.ts`)
- أنواع المجال (`types/`)
- helpers لـ Supabase جاهزة (الصفحة تفتح بدون مفاتيح)
- مخطط قاعدة البيانات المستقبلي + ملف migration placeholder
- توثيق يطابق الكود (`docs/`)

### غير موجود بعد (مراحل لاحقة)

- تسجيل دخول حقيقي وملفات شخصية
- الرحلات والشحنات والمطابقة والحجوزات
- المحادثات والدفع والتقييمات ولوحة الإدارة

## التشغيل

يحتاج Node.js 20 أو أحدث.

```bash
npm install
cp .env.example .env.local
npm run dev
```

- العربية: http://localhost:3000
- الإنجليزية: http://localhost:3000/?lang=en
- دخول (placeholder): http://localhost:3000/login
- تسجيل (placeholder): http://localhost:3000/register

`.env.local` غير مطلوب لفتح الصفحات الحالية. لا تضع مفاتيح حقيقية في Git.

## الأوامر

| الأمر | الوظيفة |
| --- | --- |
| `npm run dev` | تشغيل التطوير |
| `npm run build` | بناء نسخة الإنتاج |
| `npm run start` | تشغيل النسخة المبنية |
| `npm run lint` | فحص ESLint |
| `npm run typecheck` | فحص TypeScript |
| `npm run test` | الاختبارات |

## الوثائق

- `docs/scope.md` — النطاق
- `docs/phases.md` — المراحل والتقدم
- `docs/database.md` — مخطط الجداول المستقبلي

## مبادئ

1. لا ندّعي أن ميزة تعمل وهي غير منفذة.
2. كل وظيفة حساسة تُبنى على قاعدة البيانات + RLS + اختبار.
3. التطوير مرحلي.
4. العربية افتراضية واتجاه الواجهة يتغير مع اللغة.
