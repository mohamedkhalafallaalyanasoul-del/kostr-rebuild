import Link from "next/link";

/**
 * Placeholder only.
 * Authentication is not implemented yet (Phase 1 remaining work).
 */
export default function LoginPage() {
  return (
    <main className="home">
      <p className="mark">KOSTR</p>
      <h1>تسجيل الدخول</h1>
      <p>
        هذه الصفحة مؤقتة. نظام الحسابات وSupabase Auth لم يُبنَ بعد.
      </p>
      <p>
        <Link href="/">العودة للصفحة الرئيسية</Link>
      </p>
    </main>
  );
}
