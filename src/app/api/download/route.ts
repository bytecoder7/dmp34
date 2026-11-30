import { NextResponse, type NextRequest } from 'next/server';
import Redis from 'ioredis';
import { prisma, isDatabaseConfigured } from '@/lib/db/prisma';
import { isAllowedCdnUrl } from '@/lib/utils/validators';

const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_WINDOW_SEC = 60;

// In-memory rate limit fallback
const memoryStore = new Map<string, { count: number; resetAt: number }>();

const globalForRedis = globalThis as unknown as {
  melodxDownloadRedis?: Redis | null;
  melodxDownloadRedisFailedAt?: number;
};

function getRedisClient(): Redis | null {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return null;

  // Back off for 60s if Redis previously failed so downloads are never delayed
  if (
    globalForRedis.melodxDownloadRedisFailedAt &&
    Date.now() - globalForRedis.melodxDownloadRedisFailedAt < 60_000
  ) {
    return null;
  }

  if (!globalForRedis.melodxDownloadRedis) {
    const client = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 400,
      enableOfflineQueue: false,
      retryStrategy: () => null,
    });
    client.on('error', () => {
      globalForRedis.melodxDownloadRedisFailedAt = Date.now();
    });
    globalForRedis.melodxDownloadRedis = client;
  }

  return globalForRedis.melodxDownloadRedis;
}

function checkMemoryRateLimit(ip: string): {
  allowed: boolean;
  remaining: number;
  retryAfter: number;
} {
  const now = Date.now();

  // Periodic cleanup to keep memory bounded
  if (memoryStore.size > 10_000) {
    for (const [key, entry] of memoryStore.entries()) {
      if (entry.resetAt <= now) memoryStore.delete(key);
    }
  }

  const current = memoryStore.get(ip);
  if (!current || current.resetAt <= now) {
    memoryStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return {
      allowed: true,
      remaining: RATE_LIMIT_MAX - 1,
      retryAfter: RATE_LIMIT_WINDOW_SEC,
    };
  }

  current.count += 1;
  const remaining = Math.max(0, RATE_LIMIT_MAX - current.count);
  const retryAfter = Math.max(1, Math.ceil((current.resetAt - now) / 1000));

  return {
    allowed: current.count <= RATE_LIMIT_MAX,
    remaining,
    retryAfter,
  };
}

async function checkRateLimit(ip: string): Promise<{
  allowed: boolean;
  remaining: number;
  retryAfter: number;
}> {
  const redis = getRedisClient();
  if (!redis) {
    return checkMemoryRateLimit(ip);
  }

  try {
    if (redis.status === 'wait') {
      await redis.connect();
    }
    const key = `melodx:dl:${ip}`;
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, RATE_LIMIT_WINDOW_SEC);
    }
    const ttl = await redis.ttl(key);
    return {
      allowed: count <= RATE_LIMIT_MAX,
      remaining: Math.max(0, RATE_LIMIT_MAX - count),
      retryAfter: ttl > 0 ? ttl : RATE_LIMIT_WINDOW_SEC,
    };
  } catch {
    globalForRedis.melodxDownloadRedisFailedAt = Date.now();
    return checkMemoryRateLimit(ip);
  }
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}

function incrementDownloadCounterNonBlocking(
  type: 'mp3' | 'mp4',
  id: string | null,
  url: string
) {
  if (!isDatabaseConfigured()) return;

  const data =
    type === 'mp3'
      ? { mp3Downloads: { increment: 1 } }
      : { mp4Downloads: { increment: 1 } };

  if (id) {
    void prisma.song
      .update({
        where: { id },
        data,
      })
      .catch((err) => {
        console.error('[api/download] Counter update by id failed:', err);
      });
    return;
  }

  const where = type === 'mp3' ? { mp3Url: url } : { mp4Url: url };
  void prisma.song
    .updateMany({
      where,
      data,
    })
    .catch((err) => {
      console.error('[api/download] Counter update by url failed:', err);
    });
}

async function handleDownload(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const rawUrl = searchParams.get('url')?.trim() ?? '';
  const typeParam = searchParams.get('type')?.toLowerCase() ?? '';
  const songId = searchParams.get('id')?.trim() || null;

  if (!rawUrl) {
    return NextResponse.json(
      { error: 'Missing required "url" parameter.' },
      { status: 400 }
    );
  }

  if (typeParam !== 'mp3' && typeParam !== 'mp4') {
    return NextResponse.json(
      { error: 'Invalid "type" parameter. Expected "mp3" or "mp4".' },
      { status: 400 }
    );
  }

  if (!isAllowedCdnUrl(rawUrl)) {
    return NextResponse.json(
      { error: 'URL is not on the authorized CDN allowlist.' },
      { status: 403 }
    );
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(ip);

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: 'Rate limit exceeded. Maximum 10 downloads per minute.',
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(rate.retryAfter),
          'X-RateLimit-Limit': String(RATE_LIMIT_MAX),
          'X-RateLimit-Remaining': '0',
        },
      }
    );
  }

  // Non-blocking DB counter increment (skip on HEAD preflight probes)
  if (req.method === 'GET') {
    incrementDownloadCounterNonBlocking(typeParam, songId, rawUrl);
  }

  // Allow client DownloadManager to resolve the direct CDN URL once so
  // multi-chunk Range requests hit the authorized CDN directly without
  // re-hitting rate limits or double-counting downloads.
  const resolveMode = searchParams.get('resolve') === '1';
  if (req.method === 'GET' && resolveMode) {
    return NextResponse.json(
      { url: rawUrl, type: typeParam },
      {
        status: 200,
        headers: {
          'X-RateLimit-Limit': String(RATE_LIMIT_MAX),
          'X-RateLimit-Remaining': String(rate.remaining),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  // 302 redirect directly to authorized CDN URL — never proxy media bytes
  const response = NextResponse.redirect(rawUrl, 302);
  response.headers.set('X-RateLimit-Limit', String(RATE_LIMIT_MAX));
  response.headers.set('X-RateLimit-Remaining', String(rate.remaining));
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export async function GET(req: NextRequest) {
  return handleDownload(req);
}

export async function HEAD(req: NextRequest) {
  return handleDownload(req);
}
