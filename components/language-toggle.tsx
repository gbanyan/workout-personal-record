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
      className="touch-target flex min-w-[44px] items-center justify-center rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
      aria-label={locale === "en" ? t("switchToChinese") : t("switchToEnglish")}
    >
      {t("toggle")}
    </button>
  );
}
