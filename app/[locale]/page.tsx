import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Check if user is logged in
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // If logged in, redirect to workouts (or show dashboard placeholder)
  if (session) {
    redirect(`/${locale}/workouts`);
  }

  const t = await getTranslations({ locale, namespace: "HomePage" });
  const tAuth = await getTranslations({ locale, namespace: "Auth" });

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="absolute top-4 right-4">
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <LanguageToggle />
        </div>
      </div>

      <main className="flex min-h-screen flex-col items-center justify-center px-6 py-24">
        <div className="text-center max-w-2xl">
          <h1 className="mb-4 text-5xl font-bold text-[var(--text)]">
            {t("title")}
          </h1>
          <p className="mb-8 text-xl text-[var(--text-muted)]">
            {t("subtitle")}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              href={`/${locale}/signup`}
              className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors min-w-[200px]"
            >
              {t("getStarted")}
            </Link>
            <Link
              href={`/${locale}/login`}
              className="min-w-[200px] rounded-xl border-2 border-[var(--border)] px-8 py-3 font-semibold text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
            >
              {tAuth("logIn")}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
