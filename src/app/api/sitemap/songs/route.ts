import { NextResponse } from 'next/server';
import { mockSongs } from '@/lib/db/mock-data';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://melodx.com').replace(/\/+$/, '');

interface SongSitemapItem {
  mp3Slug: string;
  updatedAt: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function fetchSongs(): Promise<SongSitemapItem[]> {
  const { prisma, withDbFallback } = await import('@/lib/db/prisma');
  return withDbFallback(
    async () => {
      const songs = await prisma.song.findMany({
        where: {
          status: 'PUBLISHED',
          mp3Available: true,
          mp3Slug: { not: null },
          mp3Url: { not: null },
        },
        select: { mp3Slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      });

      return songs
        .filter((s): s is { mp3Slug: string; updatedAt: Date } => Boolean(s.mp3Slug))
        .map((s) => ({
          mp3Slug: s.mp3Slug,
          updatedAt: s.updatedAt.toISOString(),
        }));
    },
    () =>
      mockSongs
        .filter((s) => s.mp3Available && s.mp3Slug && s.mp3Url)
        .map((s) => ({
          mp3Slug: s.mp3Slug,
          updatedAt: s.updatedAt.toISOString(),
        }))
  );
}

export async function GET() {
  const songs = await fetchSongs();

  const urlset = songs
    .map(
      (song) => `  <url>
    <loc>${escapeXml(`${SITE_URL}/song/${song.mp3Slug}`)}</loc>
    <lastmod>${escapeXml(song.updatedAt)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlset}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}
