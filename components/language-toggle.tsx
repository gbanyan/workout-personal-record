"use client";

import { useLocale } from "next-intl";
import { useRouter, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

export function LanguageToggle() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("Language");

  const toggleLocale = () => {
    const newLocale = locale === "en" ? "zh-TW" : "en";
    // Remove current locale from pathname and add new locale
    const pathnameWithoutLocale = pathname.replace(`/${locale}`, "");
    router.replace(`/${newLocale}${pathnameWithoutLocale}`);
  };

  return (
    <button
      onClick={toggleLocale}
      className="px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
      aria-label={locale === "en" ? t("switchToChinese") : t("switchToEnglish")}
    >
      {t("toggle")}
    </button>
  );
}
