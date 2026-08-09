"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";

interface ExerciseSearchProps {
  initialQuery?: string;
  placeholder: string;
  ariaLabel: string;
}

export function ExerciseSearch({
  initialQuery = "",
  placeholder,
  ariaLabel,
}: ExerciseSearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams);

    if (term.trim()) {
      params.set("q", term);
    } else {
      params.delete("q");
    }

    router.replace(`?${params.toString()}`);
  }, 300);

  return (
    <div className="w-full">
      <input
        type="search"
        aria-label={ariaLabel}
        defaultValue={initialQuery}
        placeholder={placeholder}
        onChange={(e) => handleSearch(e.target.value)}
        className="w-full rounded-xl border px-4 py-3 text-base"
      />
    </div>
  );
}
