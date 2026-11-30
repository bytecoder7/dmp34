import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Disc3, Calendar, User } from 'lucide-react';
import { prisma, withDbFallback } from '@/lib/db/prisma';
import { mockSongs } from '@/lib/db/mock-data';
import { slugify } from '@/lib/utils/slug';
import { buildSeoMeta } from '@/lib/utils/seo';
import type { PublicSong } from '@/lib/db/song-queries';
import SafeImage from '@/components/ui/SafeImage';
import Breadcrumb from '@/components/layout/Breadcrumb';
import SongGrid from '@/components/song/SongGrid';

export const revalidate = 300;

interface AlbumPageProps {
  params: { slug: string };
}

interface AlbumData {
  name: string;
  slug: string;
  artist: string;
  year: number | null;
  cover: string | null;
  tracks: PublicSong[];
}

async function getAlbumData(slug: string): Promise<AlbumData | null> {
  const normalized = slug.toLowerCase();

  const songs = await withDbFallback(
    async () =>
      (await prisma.song.findMany({
        where: { status: 'PUBLISHED', album: { not: null } },
        orderBy: { publishedAt: 'desc' },
      })) as unknown as PublicSong[],
    () => mockSongs
  );

  const tracks = songs.filter((s) => s.album && slugify(s.album) === normalized);
  if (tracks.length === 0) return null;

  const first = tracks[0];
  return {
    name: first.album!,
    slug: normalized,
    artist: first.artist,
    year: first.releaseYear ?? null,
    cover: first.thumbnail ?? null,
    tracks,
  };
}

export async function generateMetadata({ params }: AlbumPageProps): Promise<Metadata> {
  const album = await getAlbumData(params.slug);
  if (!album) return { title: 'Album Not Found' };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com';
  return buildSeoMeta({
    title: `${album.name} – ${album.artist} Album MP3 & MP4 Download`,
    description: `Listen and download all tracks from ${album.name} by ${album.artist}${album.year ? ` (${album.year})` : ''} on MelodX.`,
    url: `${siteUrl}/album/${album.slug}`,
    image: album.cover ?? undefined,
    imageAlt: album.name,
  });
}

export default async function AlbumPage({ params }: AlbumPageProps) {
  const album = await getAlbumData(params.slug);
  if (!album) notFound();

  return (
    <main className="container mx-auto px-4 py-8 max-w-7xl space-y-10">
      <Breadcrumb
        items={[
          { label: 'Albums', href: '/search' },
          { label: album.name },
        ]}
      />

      {/* Album Header */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6 shadow-sm">
        <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-2xl overflow-hidden bg-muted shrink-0 border border-border">
          {album.cover ? (
            <SafeImage
              src={album.cover}
              alt={album.name}
              fill
              className="object-cover"
              priority
              sizes="176px"
              fallback={
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500/20 to-violet-500/20">
                  <Disc3 className="w-14 h-14 text-indigo-500" />
                </div>
              }
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500/20 to-violet-500/20">
              <Disc3 className="w-14 h-14 text-indigo-500" />
            </div>
          )}
        </div>

        <div className="space-y-3 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <Disc3 className="w-3.5 h-3.5" />
            Album · {album.tracks.length} {album.tracks.length === 1 ? 'Track' : 'Tracks'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground">{album.name}</h1>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-sm text-muted-foreground">
            <Link
              href={`/artist/${slugify(album.artist)}`}
              className="inline-flex items-center gap-1.5 text-foreground hover:text-primary font-medium"
            >
              <User className="w-4 h-4 text-primary" />
              {album.artist}
            </Link>
            {album.year && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-primary" />
                {album.year}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Track Listing */}
      <section className="space-y-5">
        <h2 className="text-2xl font-bold text-foreground">Track Listing</h2>
        <SongGrid songs={album.tracks} />
      </section>
    </main>
  );
}
