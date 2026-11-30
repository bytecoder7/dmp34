import { prisma } from '@/lib/db/prisma';
import { mockSongs } from '@/lib/db/mock-data';
import { slugify } from '@/lib/utils/slug';
import { rankRelatedSongs } from '@/lib/gemini/recommender';

export type PublicSong = (typeof mockSongs)[number];

export function toEpochMs(value?: Date | string | null): number {
  if (!value) return 0;
  const ms = new Date(value).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

export function toIsoString(value?: Date | string | null): string | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

export async function getPublishedSongsSafe(): Promise<PublicSong[]> {
  try {
    const rows = await prisma.song.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { publishedAt: 'desc' },
    });
    return rows as unknown as PublicSong[];
  } catch {
    return mockSongs.filter((s) => !s.status || s.status === 'PUBLISHED');
  }
}

export async function getSongByMp3Slug(slug: string): Promise<PublicSong | null> {
  try {
    const song = await prisma.song.findFirst({
      where: { mp3Slug: slug, status: 'PUBLISHED' },
    });
    if (song) return song as unknown as PublicSong;
  } catch {
    // Fallback to mock data below
  }
  return mockSongs.find((s) => s.mp3Slug === slug) ?? null;
}

export async function getSongByMp4Slug(slug: string): Promise<PublicSong | null> {
  try {
    const song = await prisma.song.findFirst({
      where: { mp4Slug: slug, status: 'PUBLISHED' },
    });
    if (song) return song as unknown as PublicSong;
  } catch {
    // Fallback to mock data below
  }
  return mockSongs.find((s) => s.mp4Slug === slug) ?? null;
}

async function applyGeminiRanking(
  excludeId: string,
  category: string | null | undefined,
  language: string | null | undefined,
  candidates: PublicSong[],
  limit: number
): Promise<PublicSong[]> {
  if (!process.env.GEMINI_API_KEY || candidates.length <= 1) {
    return candidates.slice(0, limit);
  }

  try {
    const currentSong = {
      id: excludeId,
      title: candidates[0]?.title ?? '',
      artist: candidates[0]?.artist ?? '',
      category: category ?? undefined,
      language: language ?? undefined,
    };

    const metas = candidates.slice(0, 20).map((s) => ({
      id: s.id,
      title: s.title,
      artist: s.artist,
      genre: s.genre ?? undefined,
      language: s.language ?? undefined,
      album: s.album ?? undefined,
      releaseYear: s.releaseYear ?? undefined,
    }));

    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 800));
    const ranked = await Promise.race([rankRelatedSongs(currentSong, metas), timeout]);

    if (ranked && ranked.length > 0) {
      const byId = new Map(candidates.map((c) => [c.id, c]));
      const ordered = ranked
        .map((r) => byId.get(r.id))
        .filter((item): item is PublicSong => Boolean(item));
      if (ordered.length > 0) return ordered.slice(0, limit);
    }
  } catch {
    // Graceful fallback to DB/mock similarity order
  }

  return candidates.slice(0, limit);
}

export async function getRelatedSongs(
  excludeId: string,
  category?: string | null,
  language?: string | null,
  limit = 5
): Promise<PublicSong[]> {
  try {
    const whereFilters = [];
    if (category) whereFilters.push({ category });
    if (language) whereFilters.push({ language });

    const songs = await prisma.song.findMany({
      where: {
        status: 'PUBLISHED',
        NOT: { id: excludeId },
        ...(whereFilters.length > 0 ? { OR: whereFilters } : {}),
      },
      take: Math.max(limit * 2, 12),
      orderBy: { pageViews: 'desc' },
    });
    if (songs.length > 0) {
      return applyGeminiRanking(
        excludeId,
        category,
        language,
        songs as unknown as PublicSong[],
        limit
      );
    }
  } catch {
    // Fallback to mock data
  }

  const fallback = mockSongs
    .filter((s) => s.id !== excludeId)
    .sort((a, b) => {
      const aMatch =
        (category && a.category === category ? 2 : 0) +
        (language && a.language === language ? 1 : 0);
      const bMatch =
        (category && b.category === category ? 2 : 0) +
        (language && b.language === language ? 1 : 0);
      if (bMatch !== aMatch) return bMatch - aMatch;
      return (b.pageViews ?? 0) - (a.pageViews ?? 0);
    });

  return applyGeminiRanking(excludeId, category, language, fallback, limit);
}

export async function getRelatedVideos(
  excludeId: string,
  category?: string | null,
  language?: string | null,
  limit = 6
): Promise<PublicSong[]> {
  try {
    const whereFilters = [];
    if (category) whereFilters.push({ category });
    if (language) whereFilters.push({ language });

    const videos = await prisma.song.findMany({
      where: {
        status: 'PUBLISHED',
        mp4Available: true,
        NOT: { id: excludeId },
        ...(whereFilters.length > 0 ? { OR: whereFilters } : {}),
      },
      take: Math.max(limit * 2, 12),
      orderBy: { pageViews: 'desc' },
    });
    if (videos.length > 0) {
      return applyGeminiRanking(
        excludeId,
        category,
        language,
        videos as unknown as PublicSong[],
        limit
      );
    }
  } catch {
    // Fallback to mock data
  }

  const fallback = mockSongs
    .filter((s) => s.id !== excludeId && s.mp4Available)
    .sort((a, b) => {
      const aMatch =
        (category && a.category === category ? 2 : 0) +
        (language && a.language === language ? 1 : 0);
      const bMatch =
        (category && b.category === category ? 2 : 0) +
        (language && b.language === language ? 1 : 0);
      if (bMatch !== aMatch) return bMatch - aMatch;
      return (b.pageViews ?? 0) - (a.pageViews ?? 0);
    });

  return applyGeminiRanking(excludeId, category, language, fallback, limit);
}

export function matchCategorySlug(song: PublicSong, slug: string): boolean {
  const normalized = slug.toLowerCase();
  const candidates = [song.category, song.language, song.genre].filter(Boolean) as string[];
  return candidates.some((c) => slugify(c) === normalized || c.toLowerCase() === normalized);
}

export function paginate<T>(items: T[], page: number, perPage: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    total,
    totalPages,
    currentPage: safePage,
  };
}
