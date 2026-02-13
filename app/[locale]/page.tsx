import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { LanguageToggle } from "@/components/language-toggle";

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
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-950 dark:to-gray-900">
      <div className="absolute top-4 right-4">
        <LanguageToggle />
      </div>

      <main className="flex min-h-screen flex-col items-center justify-center px-6 py-24">
        <div className="text-center max-w-2xl">
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">
            {t("title")}
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-8">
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
              className="px-8 py-3 border-2 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors min-w-[200px]"
            >
              {tAuth("logIn")}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
