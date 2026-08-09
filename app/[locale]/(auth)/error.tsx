"use client";

import { useTranslations } from "next-intl";

export default function AuthError({ reset }: { reset: () => void }) {
  const t = useTranslations("Common");

  return (
    <div className="app-card mx-auto flex min-h-56 max-w-xl flex-col items-center justify-center gap-4 p-6 text-center" role="alert">
      <h1 className="text-xl font-bold text-[var(--text)]">{t("pageError")}</h1>
      <button type="button" onClick={reset} className="touch-target rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white hover:bg-[var(--accent-strong)]">
        {t("tryAgain")}
      </button>
    </div>
  );
}
