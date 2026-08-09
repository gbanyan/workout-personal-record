"use client";

import { useEffect, useState } from "react";

interface ConnectionBadgeProps {
  onlineLabel: string;
  offlineLabel: string;
  offlineDescription: string;
  className?: string;
}

export function ConnectionBadge({
  onlineLabel,
  offlineLabel,
  offlineDescription,
  className = "",
}: ConnectionBadgeProps) {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const updateStatus = () => setIsOnline(window.navigator.onLine);
    updateStatus();
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);

    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold ${
        isOnline
          ? "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
          : "border-[var(--warning)]/40 bg-[var(--warning-soft)] text-[var(--warning)]"
      } ${className}`}
      role="status"
      aria-live="polite"
      title={isOnline ? onlineLabel : offlineDescription}
    >
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-current" />
      <span>{isOnline ? onlineLabel : offlineLabel}</span>
    </div>
  );
}
