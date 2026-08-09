import { redirect } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoutButton } from "@/components/logout-button";
import { ConnectionBadge } from "@/components/connection-badge";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { getTranslations } from "next-intl/server";

export default async function AuthLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect(`/${locale}/login`);
  }

  const t = await getTranslations({ locale, namespace: "Common" });
  const tNav = await getTranslations({ locale, namespace: "Nav" });

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            href={`/${locale}/workouts`}
            className="touch-target flex items-center rounded-xl px-2 text-lg font-bold tracking-tight text-[var(--text)]"
          >
            {t("appName")}
          </Link>

          <nav aria-label={tNav("today")} className="hidden items-center gap-1 md:flex">
            <Link href={`/${locale}/workouts`} className="touch-target rounded-xl px-3 py-2 text-sm font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]">
              {tNav("today")}
            </Link>
            <Link href={`/${locale}/workouts#history`} className="touch-target rounded-xl px-3 py-2 text-sm font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]">
              {tNav("workouts")}
            </Link>
            <Link href={`/${locale}/exercises`} className="touch-target rounded-xl px-3 py-2 text-sm font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]">
              {tNav("exercises")}
            </Link>
            <Link href={`/${locale}/progress`} className="touch-target rounded-xl px-3 py-2 text-sm font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]">
              {tNav("progress")}
            </Link>
            <Link href={`/${locale}/export`} className="touch-target rounded-xl px-3 py-2 text-sm font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]">
              {tNav("export")}
            </Link>
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <ConnectionBadge
              onlineLabel={t("online")}
              offlineLabel={t("offline")}
              offlineDescription={t("offlineDescription")}
              className="hidden sm:inline-flex"
            />
            <ThemeToggle />
            <LanguageToggle />
            <LogoutButton locale={locale} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8 md:pb-10 lg:px-8">
        {children}
      </main>

      <MobileBottomNav
        locale={locale}
        labels={{
          today: tNav("today"),
          workouts: tNav("workouts"),
          exercises: tNav("exercises"),
          progress: tNav("progress"),
        }}
      />
    </div>
  );
}
