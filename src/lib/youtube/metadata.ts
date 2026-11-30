/**
 * YouTube Data API v3 metadata fetcher.
 * Server-side only — YOUTUBE_API_KEY must be set in the environment.
 */

export interface ThumbnailInfo {
  url: string;
  width: number;
  height: number;
}

export interface YouTubeThumbnails {
  default?: ThumbnailInfo;
  medium?: ThumbnailInfo;
  high?: ThumbnailInfo;
}

export interface YouTubeMetadata {
  videoId: string;
  title: string;
  description: string;
  channelTitle: string;
  thumbnails: YouTubeThumbnails;
  publishedAt: string;
  tags: string[];
}

// ─── Video ID extraction ───────────────────────────────────────────────────────

/**
 * Extracts a YouTube video ID from any recognised YouTube URL format.
 * Returns null if no ID can be found.
 *
 * Supported formats:
 *  - https://www.youtube.com/watch?v=VIDEO_ID
 *  - https://youtu.be/VIDEO_ID
 *  - https://www.youtube.com/embed/VIDEO_ID
 *  - https://www.youtube.com/shorts/VIDEO_ID
 *  - https://www.youtube.com/v/VIDEO_ID
 *  - Bare video ID (11 chars, alphanumeric + _ -)
 */
export function extractVideoId(url: string): string | null {
  const trimmed = url.trim();

  // Bare video ID
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1).split("?")[0];
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === "youtube.com") {
      // /watch?v=...
      const v = parsed.searchParams.get("v");
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;

      // /embed/..., /shorts/..., /v/...
      const pathMatch = parsed.pathname.match(/\/(?:embed|shorts|v)\/([A-Za-z0-9_-]{11})/);
      if (pathMatch) return pathMatch[1];
    }
  } catch {
    // Not a valid URL — try regex as last resort
    const match = trimmed.match(/[?&]v=([A-Za-z0-9_-]{11})/);
    if (match) return match[1];
  }

  return null;
}

// ─── Validation ───────────────────────────────────────────────────────────────

function isValidVideoId(id: string): boolean {
  return /^[A-Za-z0-9_-]{11}$/.test(id);
}

// ─── Custom error types ───────────────────────────────────────────────────────

export class YouTubeApiError extends Error {
  constructor(
    message: string,
    public readonly code: "NOT_FOUND" | "QUOTA_EXCEEDED" | "INVALID_ID" | "API_ERROR"
  ) {
    super(message);
    this.name = "YouTubeApiError";
  }
}

// ─── Metadata fetcher ─────────────────────────────────────────────────────────

/**
 * Fetches video metadata from the YouTube Data API v3.
 * Throws YouTubeApiError on known failure modes.
 */
export async function fetchYouTubeMetadata(videoId: string): Promise<YouTubeMetadata> {
  if (!isValidVideoId(videoId)) {
    throw new YouTubeApiError(
      `Invalid YouTube video ID: "${videoId}"`,
      "INVALID_ID"
    );
  }

  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) {
    // Fallback to YouTube's official public oEmbed endpoint when YOUTUBE_API_KEY is not configured
    const oembedUrl = new URL("https://www.youtube.com/oembed");
    oembedUrl.searchParams.set("url", `https://www.youtube.com/watch?v=${videoId}`);
    oembedUrl.searchParams.set("format", "json");

    let oembedRes: Response;
    try {
      oembedRes = await fetch(oembedUrl.toString());
    } catch (networkErr) {
      throw new YouTubeApiError(
        `Network error fetching YouTube oEmbed metadata: ${(networkErr as Error).message}`,
        "API_ERROR"
      );
    }

    if (oembedRes.status === 404 || oembedRes.status === 400) {
      throw new YouTubeApiError(`Video not found: "${videoId}"`, "NOT_FOUND");
    }

    if (!oembedRes.ok) {
      throw new YouTubeApiError(
        `YouTube oEmbed error ${oembedRes.status}`,
        "API_ERROR"
      );
    }

    const oembed = (await oembedRes.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
      thumbnail_width?: number;
      thumbnail_height?: number;
    };

    const hqUrl =
      oembed.thumbnail_url ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    return {
      videoId,
      title: oembed.title ?? "",
      description: "",
      channelTitle: oembed.author_name ?? "",
      thumbnails: {
        default: {
          url: `https://i.ytimg.com/vi/${videoId}/default.jpg`,
          width: 120,
          height: 90,
        },
        medium: {
          url: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
          width: 320,
          height: 180,
        },
        high: {
          url: hqUrl,
          width: oembed.thumbnail_width ?? 480,
          height: oembed.thumbnail_height ?? 360,
        },
      },
      publishedAt: "",
      tags: [],
    };
  }

  const url = new URL("https://www.googleapis.com/youtube/v3/videos");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("id", videoId);
  url.searchParams.set("key", apiKey);

  let response: Response;
  try {
    response = await fetch(url.toString());
  } catch (networkErr) {
    throw new YouTubeApiError(
      `Network error fetching YouTube metadata: ${(networkErr as Error).message}`,
      "API_ERROR"
    );
  }

  if (response.status === 403) {
    const body = await response.text();
    if (body.includes("quotaExceeded") || body.includes("dailyLimitExceeded")) {
      throw new YouTubeApiError("YouTube API quota exceeded.", "QUOTA_EXCEEDED");
    }
    throw new YouTubeApiError(`YouTube API forbidden (403): ${body}`, "API_ERROR");
  }

  if (!response.ok) {
    const body = await response.text();
    throw new YouTubeApiError(
      `YouTube API error ${response.status}: ${body}`,
      "API_ERROR"
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = (await response.json()) as any;

  if (!data.items || data.items.length === 0) {
    throw new YouTubeApiError(
      `Video not found: "${videoId}"`,
      "NOT_FOUND"
    );
  }

  const snippet = data.items[0].snippet;
  const rawThumbs = snippet.thumbnails ?? {};

  const mapThumb = (t: { url: string; width: number; height: number } | undefined): ThumbnailInfo | undefined =>
    t ? { url: t.url, width: t.width, height: t.height } : undefined;

  return {
    videoId,
    title: snippet.title ?? "",
    description: snippet.description ?? "",
    channelTitle: snippet.channelTitle ?? "",
    thumbnails: {
      default: mapThumb(rawThumbs.default),
      medium: mapThumb(rawThumbs.medium),
      high: mapThumb(rawThumbs.high),
    },
    publishedAt: snippet.publishedAt ?? "",
    tags: Array.isArray(snippet.tags) ? snippet.tags : [],
  };
}
