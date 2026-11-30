import type { Metadata } from 'next';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? 'MelodX';
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com'
).replace(/\/+$/, '');
const DEFAULT_IMAGE = `${SITE_URL}/og`;
const TWITTER_HANDLE = '@melodxmusic';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SongSeoInput {
  slug: string;
  title: string;
  artist: string;
  album?: string | null;
  category?: string | null;
  language?: string | null;
  genre?: string | null;
  description?: string | null;
  thumbnail?: string | null;
  thumbnailAlt?: string | null;
  mp3Slug?: string | null;
  mp4Slug?: string | null;
  seoTitleMp3?: string | null;
  seoTitleMp4?: string | null;
  metaDescMp3?: string | null;
  metaDescMp4?: string | null;
  introMp3?: string | null;
  introMp4?: string | null;
  status?: 'DRAFT' | 'PUBLISHED' | 'UNLISTED' | 'REMOVED' | string | null;
  publishedAt?: Date | string | null;
  updatedAt?: Date | string | null;
}

export interface CategorySeoInput {
  slug: string;
  name: string;
  description?: string | null;
}

export interface ArtistSeoInput {
  slug: string;
  name: string;
  bio?: string | null;
  image?: string | null;
}

export interface SeoMetaInput {
  /** Page title (will be used as-is, no suffix added here) */
  title: string;
  /** Meta description (keep under 160 characters) */
  description: string;
  /** Canonical URL for this page */
  url?: string;
  /** Open Graph / Twitter card image URL */
  image?: string;
  /** Image alt text */
  imageAlt?: string;
  /** Additional Open Graph tags */
  type?: 'website' | 'music.song' | 'video.other' | 'article';
  /** Published time for articles/songs (ISO 8601) */
  publishedTime?: string;
  /** Modified time for articles/songs (ISO 8601) */
  modifiedTime?: string;
  /** Comma-separated keywords */
  keywords?: string;
  /** Robots directive override (default: "index, follow") */
  robots?: string;
  /** Whether to add noindex (useful for draft/unlisted pages) */
  noIndex?: boolean;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Truncate text cleanly at a word boundary and append an ellipsis (`...`).
 * Returned string length will never exceed `maxLen` (for `maxLen >= 4`).
 */
export function truncateDescription(text: string, maxLen = 160): string {
  if (!text || maxLen <= 0) return '';

  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLen) return normalized;
  if (maxLen <= 3) return normalized.slice(0, maxLen);

  const limit = maxLen - 3;
  const sliced = normalized.slice(0, limit);
  const lastSpace = sliced.lastIndexOf(' ');

  const boundary =
    lastSpace > Math.floor(limit * 0.4) ? sliced.slice(0, lastSpace) : sliced;

  return `${boundary.replace(/[,.;:!?-]+$/, '').trimEnd()}...`;
}

function buildOgImageUrl(params: {
  title: string;
  artist: string;
  type: 'mp3' | 'mp4';
  thumbnail?: string | null;
}): string {
  const qs = new URLSearchParams({
    title: params.title,
    artist: params.artist,
    type: params.type,
  });
  if (params.thumbnail) {
    qs.set('thumbnail', params.thumbnail);
  }
  return `${SITE_URL}/og?${qs.toString()}`;
}

function toIsoString(value?: Date | string | null): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

// ---------------------------------------------------------------------------
// Primary Metadata Builders
// ---------------------------------------------------------------------------

/**
 * Build complete Next.js `Metadata` for a song MP3 or MP4 detail page.
 * - Uses dynamic `/og?title=...&artist=...&type=...` Open Graph images
 * - Sets `index, follow` for `PUBLISHED` songs and `noindex, nofollow` for drafts/unlisted
 */
export function buildSongMetadata(
  song: SongSeoInput,
  type: 'mp3' | 'mp4'
): Metadata {
  const isMp3 = type === 'mp3';
  const formatUpper = isMp3 ? 'MP3' : 'MP4';

  const title = isMp3
    ? song.seoTitleMp3 || `${song.title} by ${song.artist} MP3 Download – ${SITE_NAME}`
    : song.seoTitleMp4 || `${song.title} by ${song.artist} MP4 Download – ${SITE_NAME}`;

  const rawDescription = isMp3
    ? song.metaDescMp3 ||
      song.introMp3 ||
      song.description ||
      `Download ${song.title} by ${song.artist} in high-quality MP3 audio format on ${SITE_NAME}.`
    : song.metaDescMp4 ||
      song.introMp4 ||
      song.description ||
      `Watch and download ${song.title} by ${song.artist} full HD MP4 music video on ${SITE_NAME}.`;

  const description = truncateDescription(rawDescription, 160);

  const slug = isMp3
    ? song.mp3Slug || `${song.slug}-mp3`
    : song.mp4Slug || `${song.slug}-mp4`;

  const canonical = isMp3
    ? `${SITE_URL}/song/${slug}`
    : `${SITE_URL}/video/${slug}`;

  const ogImage = buildOgImageUrl({
    title: song.title,
    artist: song.artist,
    type,
    thumbnail: song.thumbnail,
  });

  const isPublished = !song.status || song.status === 'PUBLISHED';

  const keywords = [
    song.title,
    song.artist,
    `${song.title} ${formatUpper}`,
    `${song.title} download`,
    song.album,
    song.genre,
    song.language,
    song.category,
    SITE_NAME,
  ]
    .filter((k): k is string => Boolean(k && k.trim()))
    .join(', ');

  const releaseDate = toIsoString(song.publishedAt);

  return {
    title,
    description,
    keywords,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical,
    },
    robots: {
      index: isPublished,
      follow: isPublished,
      googleBot: {
        index: isPublished,
        follow: isPublished,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: isMp3 ? 'music.song' : 'video.other',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: song.thumbnailAlt || title,
        },
      ],
      ...(releaseDate ? { releaseDate } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
      creator: TWITTER_HANDLE,
      site: TWITTER_HANDLE,
    },
  };
}

/**
 * Build complete Next.js `Metadata` for a category listing page.
 */
export function buildCategoryMetadata(category: CategorySeoInput): Metadata {
  const title = `${category.name} Songs MP3 & MP4 Download – ${SITE_NAME}`;
  const description = truncateDescription(
    category.description ||
      `Browse and download the latest ${category.name} MP3 songs and HD MP4 music videos on ${SITE_NAME}.`,
    160
  );
  const canonical = `${SITE_URL}/category/${category.slug}`;
  const ogImage = buildOgImageUrl({
    title: `${category.name} Songs`,
    artist: `${SITE_NAME} Collection`,
    type: 'mp3',
  });

  return {
    title,
    description,
    keywords: `${category.name}, ${category.name} MP3 download, ${category.name} songs, ${SITE_NAME}`,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: 'website',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
      creator: TWITTER_HANDLE,
      site: TWITTER_HANDLE,
    },
  };
}

/**
 * Build complete Next.js `Metadata` for an artist profile & discography page.
 */
export function buildArtistMetadata(artist: ArtistSeoInput): Metadata {
  const title = `${artist.name} All Songs MP3 & MP4 Download – ${SITE_NAME}`;
  const description = truncateDescription(
    artist.bio ||
      `Explore and download all popular MP3 songs and HD MP4 music videos by ${artist.name} on ${SITE_NAME}.`,
    160
  );
  const canonical = `${SITE_URL}/artist/${artist.slug}`;
  const ogImage = buildOgImageUrl({
    title: `${artist.name} Songs`,
    artist: `Official Discography`,
    type: 'mp3',
    thumbnail: artist.image,
  });

  return {
    title,
    description,
    keywords: `${artist.name}, ${artist.name} MP3, ${artist.name} songs download, ${artist.name} videos, ${SITE_NAME}`,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: 'website',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
      creator: TWITTER_HANDLE,
      site: TWITTER_HANDLE,
    },
  };
}

// ---------------------------------------------------------------------------
// Generic Backwards-Compatible Helpers
// ---------------------------------------------------------------------------

/**
 * Generic Metadata builder from simplified SEO inputs.
 */
export function buildSeoMeta(input: SeoMetaInput): Metadata {
  const {
    title,
    description,
    url,
    image = DEFAULT_IMAGE,
    imageAlt = title,
    type = 'website',
    publishedTime,
    modifiedTime,
    keywords,
    robots,
    noIndex = false,
  } = input;

  const canonicalUrl = url ?? SITE_URL;
  const safeDesc = truncateDescription(description, 160);

  const metadata: Metadata = {
    title,
    description: safeDesc,
    keywords: keywords ?? undefined,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: !noIndex,
      follow: !noIndex,
      googleBot: {
        index: !noIndex,
        follow: !noIndex,
      },
    },
    openGraph: {
      title,
      description: safeDesc,
      url: canonicalUrl,
      siteName: SITE_NAME,
      type: type as 'article',
      images: [
        {
          url: image,
          alt: imageAlt,
          width: 1200,
          height: 630,
        },
      ],
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
    } as Metadata['openGraph'],
    twitter: {
      card: 'summary_large_image',
      title,
      description: safeDesc,
      images: [image],
      creator: TWITTER_HANDLE,
      site: TWITTER_HANDLE,
    },
  };

  if (robots || noIndex) {
    (metadata as Record<string, unknown>).robots = noIndex
      ? 'noindex, nofollow'
      : robots;
  }

  return metadata;
}

/**
 * Convenience wrapper for song/track pages.
 */
export function buildSongSeoMeta(
  input: SeoMetaInput & {
    artist: string;
    format: 'mp3' | 'mp4';
  }
): Metadata {
  const { artist, format, keywords, ...rest } = input;

  const extraKeywords = [
    artist,
    format.toUpperCase(),
    'download',
    'free',
    SITE_NAME,
  ].join(', ');

  const mergedKeywords = keywords
    ? `${keywords}, ${extraKeywords}`
    : extraKeywords;

  return buildSeoMeta({
    ...rest,
    type: format === 'mp3' ? 'music.song' : 'video.other',
    keywords: mergedKeywords,
  });
}
