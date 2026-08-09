import Link from "next/link";

interface MobileBottomNavProps {
  locale: string;
  labels: {
    today: string;
    workouts: string;
    exercises: string;
    progress: string;
  };
}

export function MobileBottomNav({ locale, labels }: MobileBottomNavProps) {
  const links = [
    { href: `/${locale}/workouts`, label: labels.today },
    { href: `/${locale}/workouts#history`, label: labels.workouts },
    { href: `/${locale}/exercises`, label: labels.exercises },
    { href: `/${locale}/progress`, label: labels.progress },
  ];

  return (
    <nav
      aria-label={labels.today}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 px-2 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
        {links.map((link, index) => (
          <Link
            key={`${link.href}-${index}`}
            href={link.href}
            className="touch-target flex flex-col items-center justify-center rounded-xl px-1 text-center text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
          >
            <span aria-hidden="true" className="mb-0.5 text-base">
              {index === 0 ? "⌂" : index === 1 ? "▤" : index === 2 ? "＋" : "↗"}
            </span>
            <span>{link.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
