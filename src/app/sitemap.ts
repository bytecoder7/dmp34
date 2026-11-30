import type { MetadataRoute } from 'next';
import { mockSongs, mockCategories, mockArtists } from '@/lib/db/mock-data';
import { slugify } from '@/lib/utils/slug';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://melodx.com').replace(/\/+$/, '');

type SitemapEntry = MetadataRoute.Sitemap[number];

interface SitemapSong {
  mp3Slug: string | null;
  mp4Slug: string | null;
  mp3Available: boolean;
  mp4Available: boolean;
  mp3Url: string | null;
  mp4Url: string | null;
  album: string | null;
  updatedAt: Date;
}

interface SitemapSlugItem {
  slug: string;
  updatedAt: Date;
}

const STATIC_PAGES: SitemapEntry[] = [
  {
    url: SITE_URL,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 1.0,
  },
  {
    url: `${SITE_URL}/latest`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 0.9,
  },
  {
    url: `${SITE_URL}/trending`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 0.9,
  },
  {
    url: `${SITE_URL}/popular`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 0.9,
  },
  {
    url: `${SITE_URL}/about`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.3,
  },
  {
    url: `${SITE_URL}/contact`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.3,
  },
  {
    url: `${SITE_URL}/privacy`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.3,
  },
  {
    url: `${SITE_URL}/terms`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.3,
  },
  {
    url: `${SITE_URL}/dmca`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.3,
  },
];

async function fetchSitemapData(): Promise<{
  songs: SitemapSong[];
  categories: SitemapSlugItem[];
  artists: SitemapSlugItem[];
}> {
  const { prisma, withDbFallback } = await import('@/lib/db/prisma');
  return withDbFallback(
    async () => {
      const [songs, categories, artists] = await Promise.all([
        prisma.song.findMany({
          where: { status: 'PUBLISHED' },
          select: {
            mp3Slug: true,
            mp4Slug: true,
            mp3Available: true,
            mp4Available: true,
            mp3Url: true,
            mp4Url: true,
            album: true,
            updatedAt: true,
          },
        }),
        prisma.category.findMany({
          select: { slug: true, updatedAt: true },
        }),
        prisma.artist.findMany({
          select: { slug: true, updatedAt: true },
        }),
      ]);

      return { songs, categories, artists };
    },
    () => ({
      songs: mockSongs.map((s) => ({
        mp3Slug: s.mp3Slug,
        mp4Slug: s.mp4Slug,
        mp3Available: s.mp3Available,
        mp4Available: s.mp4Available,
        mp3Url: s.mp3Url,
        mp4Url: s.mp4Url,
        album: s.album,
        updatedAt: s.updatedAt,
      })),
      categories: mockCategories.map((c) => ({ slug: c.slug, updatedAt: c.updatedAt })),
      artists: mockArtists.map((a) => ({ slug: a.slug, updatedAt: a.updatedAt })),
    })
  );
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { songs, categories, artists } = await fetchSitemapData();

  const songEntries: SitemapEntry[] = songs.flatMap((song) => {
    const entries: SitemapEntry[] = [];
    // Indexing gate: only enter sitemap when authorized downloadable media exists
    if (song.mp3Slug && song.mp3Available && song.mp3Url) {
      entries.push({
        url: `${SITE_URL}/song/${song.mp3Slug}`,
        lastModified: song.updatedAt,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
    if (song.mp4Slug && song.mp4Available && song.mp4Url) {
      entries.push({
        url: `${SITE_URL}/video/${song.mp4Slug}`,
        lastModified: song.updatedAt,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
    return entries;
  });

  const albumSlugs = new Set<string>();
  const albumEntries: SitemapEntry[] = [];
  for (const song of songs) {
    if (!song.album || song.album.toLowerCase() === 'single') continue;
    const albumSlug = slugify(song.album);
    if (!albumSlug || albumSlugs.has(albumSlug)) continue;
    albumSlugs.add(albumSlug);
    albumEntries.push({
      url: `${SITE_URL}/album/${albumSlug}`,
      lastModified: song.updatedAt,
      changeFrequency: 'monthly',
      priority: 0.6,
    });
  }

  const categoryEntries: SitemapEntry[] = categories.map((cat) => ({
    url: `${SITE_URL}/category/${cat.slug}`,
    lastModified: cat.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const artistEntries: SitemapEntry[] = artists.map((artist) => ({
    url: `${SITE_URL}/artist/${artist.slug}`,
    lastModified: artist.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  return [
    ...STATIC_PAGES,
    ...songEntries,
    ...categoryEntries,
    ...artistEntries,
    ...albumEntries,
  ];
}
