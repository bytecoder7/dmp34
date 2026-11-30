import { NextResponse } from 'next/server';
import { mockSongs } from '@/lib/db/mock-data';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://melodx.com').replace(/\/+$/, '');

interface VideoSitemapItem {
  mp4Slug: string;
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

async function fetchVideos(): Promise<VideoSitemapItem[]> {
  const { prisma, withDbFallback } = await import('@/lib/db/prisma');
  return withDbFallback(
    async () => {
      const videos = await prisma.song.findMany({
        where: {
          status: 'PUBLISHED',
          mp4Available: true,
          mp4Slug: { not: null },
          mp4Url: { not: null },
        },
        select: { mp4Slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      });

      return videos
        .filter((v): v is { mp4Slug: string; updatedAt: Date } => Boolean(v.mp4Slug))
        .map((v) => ({
          mp4Slug: v.mp4Slug,
          updatedAt: v.updatedAt.toISOString(),
        }));
    },
    () =>
      mockSongs
        .filter((s) => s.mp4Available && s.mp4Slug && s.mp4Url)
        .map((s) => ({
          mp4Slug: s.mp4Slug,
          updatedAt: s.updatedAt.toISOString(),
        }))
  );
}

export async function GET() {
  const videos = await fetchVideos();

  const urlset = videos
    .map(
      (video) => `  <url>
    <loc>${escapeXml(`${SITE_URL}/video/${video.mp4Slug}`)}</loc>
    <lastmod>${escapeXml(video.updatedAt)}</lastmod>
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
