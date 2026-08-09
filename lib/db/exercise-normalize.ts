export function normalizeExerciseSlug(name: string): string {
  const normalized = name
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || "custom-exercise";
}
