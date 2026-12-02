import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminConfigured, isAdmin } from "@/server/auth";
import { LoginForm } from "@/components/admin/Panels";

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="dark-zone grid-bg flex min-h-screen flex-col items-center justify-center bg-ink px-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.png" alt="" className="h-20 w-auto" />
      <h1 className="display mt-6 text-2xl text-bone">Admin</h1>
      <p className="mb-8 mt-2 text-white/60">Golden Pearl Defense Systems</p>
      {adminConfigured() ? (
        <LoginForm />
      ) : (
        <p className="max-w-md rounded-sm border border-amber-400/50 bg-amber-400/10 p-5 text-amber-100">
          No admin password is set. Add <code className="font-mono">ADMIN_PASSWORD=your-password</code> to the <code className="font-mono">.env.local</code> file and restart the site.
        </p>
      )}
    </main>
  );
}
