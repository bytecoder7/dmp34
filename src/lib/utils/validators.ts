/**
 * Validators
 * URL allowlist validator and YouTube URL helpers.
 */

// ---------------------------------------------------------------------------
// CDN Allowlist Validator
// ---------------------------------------------------------------------------

const DEFAULT_ALLOWED_CDN_HOSTS = [
  "cdn.melodx.com",
  "media.melodx.com",
  "upload.wikimedia.org",
  "interactive-examples.mdn.mozilla.net",
  "www.soundhelix.com",
];

/**
 * Parse ALLOWED_CDN_HOSTS env var into a Set of lowercase hostnames.
 * Falls back to verified built-in authorized hosts when env var is omitted
 * so fresh deployments still allow CC0 demo media while rejecting arbitrary URLs.
 */
function getAllowedHosts(): Set<string> {
  const raw = process.env.ALLOWED_CDN_HOSTS?.trim() ?? "";
  if (!raw) {
    return new Set(DEFAULT_ALLOWED_CDN_HOSTS);
  }
  const hosts = raw
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return new Set(hosts);
}

/**
 * Validate that a URL's hostname is in the ALLOWED_CDN_HOSTS allowlist.
 *
 * @param url - Absolute URL string to validate
 * @returns true if the URL is from an allowed host, false otherwise
 *
 * @example
 * process.env.ALLOWED_CDN_HOSTS = "cdn.melodx.com,media.melodx.com";
 * isAllowedCdnUrl("https://cdn.melodx.com/songs/dildarian.mp3"); // true
 * isAllowedCdnUrl("https://evil.com/malware.mp3"); // false
 */
export function isAllowedCdnUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  // Only allow https
  if (parsed.protocol !== "https:") return false;

  const allowedHosts = getAllowedHosts();
  if (allowedHosts.size === 0) return false;

  const hostname = parsed.hostname.toLowerCase();

  // Allow exact match or subdomain match (e.g. sub.cdn.melodx.com)
  for (const host of allowedHosts) {
    if (hostname === host || hostname.endsWith(`.${host}`)) {
      return true;
    }
  }

  return false;
}

// ---------------------------------------------------------------------------
// YouTube URL Validator
// ---------------------------------------------------------------------------

/**
 * Regex patterns for supported YouTube URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://music.youtube.com/watch?v=VIDEO_ID
 */
const YOUTUBE_PATTERNS: RegExp[] = [
  /(?:youtube\.com\/watch\?(?:[^&]*&)*v=)([\w-]{11})/,
  /(?:youtu\.be\/)([\w-]{11})/,
  /(?:youtube\.com\/embed\/)([\w-]{11})/,
  /(?:youtube\.com\/shorts\/)([\w-]{11})/,
  /(?:music\.youtube\.com\/watch\?(?:[^&]*&)*v=)([\w-]{11})/,
];

/**
 * Check whether a URL is a valid YouTube video URL.
 *
 * @param url - URL string to test
 * @returns true if it matches any known YouTube URL format
 */
export function isValidYouTubeUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  return YOUTUBE_PATTERNS.some((pattern) => pattern.test(url));
}

/**
 * Extract the YouTube video ID from a URL.
 *
 * @param url - YouTube URL string
 * @returns 11-character video ID, or null if not found
 *
 * @example
 * extractYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"); // "dQw4w9WgXcQ"
 * extractYouTubeId("https://youtu.be/dQw4w9WgXcQ"); // "dQw4w9WgXcQ"
 */
export function extractYouTubeId(url: string): string | null {
  if (!url || typeof url !== "string") return null;

  for (const pattern of YOUTUBE_PATTERNS) {
    // Reset lastIndex for global flags (none here, but good practice)
    const match = url.match(pattern);
    if (match?.[1]) return match[1];
  }

  return null;
}

/**
 * Build an embed URL from a video ID or full YouTube URL.
 *
 * @param input - Video ID (11 chars) or full YouTube URL
 * @returns Embed URL string, or null if the input is invalid
 */
export function buildYouTubeEmbedUrl(input: string): string | null {
  if (!input) return null;

  // If it looks like a raw ID (11 alphanumeric/hyphen/underscore chars)
  if (/^[\w-]{11}$/.test(input)) {
    return `https://www.youtube.com/embed/${input}`;
  }

  const id = extractYouTubeId(input);
  if (!id) return null;
  return `https://www.youtube.com/embed/${id}`;
}
