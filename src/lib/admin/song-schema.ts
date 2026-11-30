import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { slugify, uniqueSlug } from '@/lib/utils/slug';
import { isAllowedCdnUrl, extractYouTubeId } from '@/lib/utils/validators';

const optionalNullableString = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalUrlString = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((v) => !v || /^https?:\/\/.+/i.test(v), {
    message: 'Must be a valid http(s) URL',
  })
  .transform((v) => (v && v.length > 0 ? v : null));

export const songInputSchema = z.object({
  title: z.string().trim().min(1, 'Song title is required').max(250),
  artist: z.string().trim().min(1, 'Artist name is required').max(200),
  featuredArtists: z.array(z.string().trim().min(1)).optional().default([]),
  album: optionalNullableString,
  category: optionalNullableString,
  language: optionalNullableString,
  genre: optionalNullableString,
  releaseYear: z
    .union([z.number().int().min(1900).max(2100), z.null()])
    .optional()
    .nullable(),
  recordLabel: optionalNullableString,
  description: optionalNullableString,
  thumbnail: optionalUrlString,
  thumbnailAlt: optionalNullableString,
  youtubeUrl: optionalUrlString,
  youtubeEmbedId: optionalNullableString,
  mp3Url: optionalUrlString,
  mp4Url: optionalUrlString,
  mp3Available: z.boolean().optional().default(false),
  mp4Available: z.boolean().optional().default(false),
  mp3Slug: optionalNullableString,
  mp4Slug: optionalNullableString,
  licenseInfo: optionalNullableString,
  seoTitleMp3: optionalNullableString,
  seoTitleMp4: optionalNullableString,
  metaDescMp3: optionalNullableString,
  metaDescMp4: optionalNullableString,
  h1Mp3: optionalNullableString,
  h1Mp4: optionalNullableString,
  introMp3: optionalNullableString,
  introMp4: optionalNullableString,
  status: z
    .enum(['DRAFT', 'PUBLISHED', 'UNLISTED', 'REMOVED'])
    .optional()
    .default('DRAFT'),
});

export type SongPayload = z.infer<typeof songInputSchema>;

export function validateMediaUrlsAgainstAllowlist(data: SongPayload): {
  valid: boolean;
  error?: string;
  sourceAllowlisted: boolean;
} {
  const hasAllowlist = Boolean(
    process.env.ALLOWED_CDN_HOSTS &&
      process.env.ALLOWED_CDN_HOSTS.split(',').some((h) => h.trim().length > 0)
  );

  if (data.mp3Url && hasAllowlist && !isAllowedCdnUrl(data.mp3Url)) {
    return {
      valid: false,
      error: 'MP3 URL hostname is not in ALLOWED_CDN_HOSTS.',
      sourceAllowlisted: false,
    };
  }

  if (data.mp4Url && hasAllowlist && !isAllowedCdnUrl(data.mp4Url)) {
    return {
      valid: false,
      error: 'MP4 URL hostname is not in ALLOWED_CDN_HOSTS.',
      sourceAllowlisted: false,
    };
  }

  const mp3Ok = !data.mp3Url || isAllowedCdnUrl(data.mp3Url);
  const mp4Ok = !data.mp4Url || isAllowedCdnUrl(data.mp4Url);
  const hasMedia = Boolean(data.mp3Url || data.mp4Url);

  return {
    valid: true,
    sourceAllowlisted: hasMedia && mp3Ok && mp4Ok,
  };
}

export async function resolveArtistAndCategory(
  artistName: string,
  categoryName: string | null
) {
  const artistSlug = slugify(artistName) || 'unknown-artist';
  const artist = await prisma.artist.upsert({
    where: { slug: artistSlug },
    update: {},
    create: {
      slug: artistSlug,
      name: artistName,
    },
    select: { id: true },
  });

  let categoryId: string | null = null;
  if (categoryName) {
    const categorySlug = slugify(categoryName);
    if (categorySlug) {
      const category = await prisma.category.upsert({
        where: { slug: categorySlug },
        update: {},
        create: {
          slug: categorySlug,
          name: categoryName,
        },
        select: { id: true },
      });
      categoryId = category.id;
    }
  }

  return { artistId: artist.id, categoryId };
}

export async function resolveUniqueSlugs(
  data: SongPayload,
  excludeId?: string
) {
  const baseTitle = slugify(`${data.title}-${data.artist}`) || slugify(data.title) || 'song';

  const slug = await uniqueSlug(baseTitle, async (candidate) => {
    const found = await prisma.song.findFirst({
      where: { slug: candidate, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
      select: { id: true },
    });
    return Boolean(found);
  });

  const mp3Base = data.mp3Slug ? slugify(data.mp3Slug) : `${slug}-mp3`;
  const mp3Slug = await uniqueSlug(mp3Base, async (candidate) => {
    const found = await prisma.song.findFirst({
      where: { mp3Slug: candidate, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
      select: { id: true },
    });
    return Boolean(found);
  });

  const mp4Base = data.mp4Slug ? slugify(data.mp4Slug) : `${slug}-mp4`;
  const mp4Slug = await uniqueSlug(mp4Base, async (candidate) => {
    const found = await prisma.song.findFirst({
      where: { mp4Slug: candidate, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
      select: { id: true },
    });
    return Boolean(found);
  });

  return { slug, mp3Slug, mp4Slug };
}

export function normalizeEmbedId(data: SongPayload): string | null {
  if (data.youtubeEmbedId) return data.youtubeEmbedId;
  if (data.youtubeUrl) return extractYouTubeId(data.youtubeUrl);
  return null;
}
