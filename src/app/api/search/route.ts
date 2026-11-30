import { NextRequest, NextResponse } from 'next/server';
import Redis from 'ioredis';
import { prisma, withDbFallback } from '@/lib/db/prisma';
import { mockSongs } from '@/lib/db/mock-data';

export const dynamic = 'force-dynamic';

const CACHE_TTL_SECONDS = 30;
const MAX_SUGGESTIONS = 5;

let redisClient: Redis | null = null;

function getRedisClient(): Redis | null {
  if (!process.env.REDIS_URL) return null;
  if (!redisClient) {
    redisClient = new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 400,
    });
    // Prevent unhandled 'error' event crashes when Redis is offline
    redisClient.on('error', () => {});
  }
  return redisClient;
}

export interface SearchSuggestion {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  mp3Slug: string | null;
  mp4Slug: string | null;
  thumbnail: string | null;
}

const RESPONSE_HEADERS = {
  'X-Debounce-Hint': '100',
  'X-Debounce-Ms': '100',
  'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
};

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim();

  if (!q) {
    return NextResponse.json(
      { query: '', suggestions: [], cached: false },
      { status: 200, headers: RESPONSE_HEADERS }
    );
  }

  const normalizedKey = `melodx:search:suggestions:${q.toLowerCase()}`;
  const redis = getRedisClient();

  if (redis) {
    try {
      if (redis.status === 'wait') await redis.connect();
      const cached = await redis.get(normalizedKey);
      if (cached) {
        return NextResponse.json(
          { query: q, suggestions: JSON.parse(cached) as SearchSuggestion[], cached: true },
          { status: 200, headers: RESPONSE_HEADERS }
        );
      }
    } catch {
      // Proceed without Redis cache
    }
  }

  const suggestions: SearchSuggestion[] = await withDbFallback(
    async () =>
      prisma.song.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { artist: { contains: q, mode: 'insensitive' } },
            { album: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          title: true,
          artist: true,
          album: true,
          mp3Slug: true,
          mp4Slug: true,
          thumbnail: true,
        },
        orderBy: { pageViews: 'desc' },
        take: MAX_SUGGESTIONS,
      }),
    () => {
      const lower = q.toLowerCase();
      return mockSongs
        .filter(
          (s) =>
            s.title.toLowerCase().includes(lower) ||
            s.artist.toLowerCase().includes(lower) ||
            (s.album && s.album.toLowerCase().includes(lower))
        )
        .slice(0, MAX_SUGGESTIONS)
        .map((s) => ({
          id: s.id,
          title: s.title,
          artist: s.artist,
          album: s.album ?? null,
          mp3Slug: s.mp3Slug ?? null,
          mp4Slug: s.mp4Slug ?? null,
          thumbnail: s.thumbnail ?? null,
        }));
    }
  );

  if (redis && redis.status === 'ready') {
    try {
      await redis.set(normalizedKey, JSON.stringify(suggestions), 'EX', CACHE_TTL_SECONDS);
    } catch {
      // Ignore cache write errors
    }
  }

  return NextResponse.json(
    { query: q, suggestions, cached: false },
    { status: 200, headers: RESPONSE_HEADERS }
  );
}
