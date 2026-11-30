/**
 * Slug utility
 * Converts any string into a URL-safe, lowercase, hyphen-separated slug.
 * Handles Latin, Devanagari, Gurmukhi, and other Unicode scripts by
 * stripping non-ASCII characters after a best-effort transliteration pass.
 */

/**
 * Very lightweight transliteration map for common Punjabi/Hindi vowels and
 * consonants so that song titles in those scripts produce readable slugs.
 * For production, consider a full library like `transliteration` or `any-ascii`.
 */
const TRANSLITERATION_MAP: Record<string, string> = {
  // Devanagari vowels
  अ: "a", आ: "aa", इ: "i", ई: "ii", उ: "u", ऊ: "uu",
  ए: "e", ऐ: "ai", ओ: "o", औ: "au",
  // Gurmukhi vowels
  ਅ: "a", ਆ: "aa", ਇ: "i", ਈ: "ii", ਉ: "u", ਊ: "uu",
  ਏ: "e", ਐ: "ai", ਓ: "o", ਔ: "au",
};

/**
 * Apply lightweight transliteration for Devanagari / Gurmukhi characters.
 */
function transliterate(input: string): string {
  return input
    .split("")
    .map((char) => TRANSLITERATION_MAP[char] ?? char)
    .join("");
}

/**
 * Slugify a string.
 *
 * @param input - Raw string (title, name, etc.)
 * @param options - Optional configuration
 * @param options.separator - Character used to join words (default: "-")
 * @param options.maxLength - Maximum slug length (default: 100)
 * @returns URL-safe slug string
 *
 * @example
 * slugify("Dildarian – Harbhajan Mann") // "dildarian-harbhajan-mann"
 * slugify("Tere Naal Nachna (Full Song)") // "tere-naal-nachna-full-song"
 */
export function slugify(
  input: string,
  {
    separator = "-",
    maxLength = 100,
  }: { separator?: string; maxLength?: number } = {}
): string {
  if (!input || typeof input !== "string") return "";

  let slug = transliterate(input)
    // Normalize unicode
    .normalize("NFKD")
    // Strip diacritics
    .replace(/[\u0300-\u036f]/g, "")
    // Lowercase
    .toLowerCase()
    // Replace brackets, parentheses content separator with separator
    .replace(/[\(\)\[\]\{\}]/g, " ")
    // Replace special characters used as separators (—, –, /, |) with space
    .replace(/[—–\/|]/g, " ")
    // Remove all non-alphanumeric ASCII (except spaces and hyphens)
    .replace(/[^a-z0-9\s-]/g, "")
    // Collapse whitespace and hyphens
    .replace(/[\s-]+/g, separator)
    // Trim leading/trailing separators
    .replace(new RegExp(`^${separator}+|${separator}+$`, "g"), "");

  // Enforce max length without breaking in the middle of a word
  if (slug.length > maxLength) {
    const sliced = slug.slice(0, maxLength);
    const lastWordTrimmed = sliced.replace(new RegExp(`${separator}[^${separator}]*$`), "");
    slug = lastWordTrimmed || sliced;
  }

  return slug;
}

/**
 * Generate a unique slug by appending a numeric suffix if the base slug is
 * already taken. The caller supplies a predicate that returns true when the
 * candidate slug is already in use.
 *
 * @example
 * const slug = await uniqueSlug("tere-naal", (s) => db.song.findUnique({ where: { slug: s } }).then(Boolean));
 */
export async function uniqueSlug(
  base: string,
  exists: (candidate: string) => Promise<boolean>,
  maxAttempts = 10
): Promise<string> {
  const baseSlug = slugify(base);
  if (!(await exists(baseSlug))) return baseSlug;

  for (let i = 2; i <= maxAttempts; i++) {
    const candidate = `${baseSlug}-${i}`;
    if (!(await exists(candidate))) return candidate;
  }

  // Fallback: append a short random suffix
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${baseSlug}-${suffix}`;
}
