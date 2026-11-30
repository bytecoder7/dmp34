import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Mic2, Music2 } from 'lucide-react';
import { prisma, withDbFallback } from '@/lib/db/prisma';
import { mockSongs, mockArtists } from '@/lib/db/mock-data';
import { slugify } from '@/lib/utils/slug';
import { buildArtistMetadata } from '@/lib/utils/seo';
import type { PublicSong } from '@/lib/db/song-queries';
import SafeImage from '@/components/ui/SafeImage';
import Breadcrumb from '@/components/layout/Breadcrumb';
import SongGrid from '@/components/song/SongGrid';

export const revalidate = 300;

interface ArtistPageProps {
  params: { slug: string };
}

interface ArtistProfile {
  name: string;
  slug: string;
  bio: string | null;
  image: string | null;
  songs: PublicSong[];
}

async function getArtistProfile(slug: string): Promise<ArtistProfile | null> {
  const normalized = slug.toLowerCase();

  return withDbFallback(
    async () => {
      const artist = await prisma.artist.findUnique({
        where: { slug: normalized },
        include: {
          songs: {
            where: { status: 'PUBLISHED' },
            orderBy: { publishedAt: 'desc' },
          },
        },
      });

      const allPublished = (await prisma.song.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: { publishedAt: 'desc' },
      })) as unknown as PublicSong[];

      const matchedByName = allPublished.filter(
        (s) =>
          slugify(s.artist) === normalized ||
          (s.featuredArtists ?? []).some((fa) => slugify(fa) === normalized)
      );

      if (artist) {
        const mergedMap = new Map<string, PublicSong>();
        (artist.songs as unknown as PublicSong[]).forEach((s) => mergedMap.set(s.id, s));
        matchedByName.forEach((s) => mergedMap.set(s.id, s));

        return {
          name: artist.name,
          slug: artist.slug,
          bio: artist.bio,
          image: artist.image,
          songs: Array.from(mergedMap.values()),
        };
      }

      if (matchedByName.length === 0) return null;

      const primaryName =
        matchedByName.find((s) => slugify(s.artist) === normalized)?.artist ??
        matchedByName[0].artist;

      return {
        name: primaryName,
        slug: normalized,
        bio: `Explore ${primaryName}'s complete discography of MP3 songs and HD MP4 music videos on MelodX.`,
        image: matchedByName[0].thumbnail ?? null,
        songs: matchedByName,
      };
    },
    () => {
      const mockArtist = mockArtists.find((a) => a.slug === normalized);
      const matched = mockSongs.filter(
        (s) =>
          s.artistId === mockArtist?.id ||
          slugify(s.artist) === normalized ||
          (s.featuredArtists ?? []).some((fa) => slugify(fa) === normalized)
      );

      if (!mockArtist && matched.length === 0) return null;

      const primaryArtistName =
        mockArtist?.name ??
        matched.find((s) => slugify(s.artist) === normalized)?.artist ??
        normalized
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');

      return {
        name: primaryArtistName,
        slug: normalized,
        bio:
          mockArtist?.bio ??
          `Discover all popular MP3 tracks and MP4 music videos by ${primaryArtistName} on MelodX.`,
        image: mockArtist?.image ?? matched[0]?.thumbnail ?? null,
        songs: matched,
      };
    }
  );
}

export async function generateMetadata({ params }: ArtistPageProps): Promise<Metadata> {
  const artist = await getArtistProfile(params.slug);
  if (!artist) return { title: 'Artist Not Found' };

  return buildArtistMetadata({
    slug: artist.slug,
    name: artist.name,
    bio: artist.bio,
    image: artist.image,
  });
}

export default async function ArtistPage({ params }: ArtistPageProps) {
  const artist = await getArtistProfile(params.slug);
  if (!artist) notFound();

  return (
    <main className="container mx-auto px-4 py-8 max-w-7xl space-y-10">
      <Breadcrumb
        items={[
          { label: 'Artists', href: '/search' },
          { label: artist.name },
        ]}
      />

      {/* Artist Hero */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6 shadow-sm">
        <div className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-2xl overflow-hidden bg-muted shrink-0 border border-border">
          {artist.image ? (
            <SafeImage
              src={artist.image}
              alt={artist.name}
              fill
              className="object-cover"
              priority
              sizes="160px"
              fallback={
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500/20 to-violet-500/20">
                  <Mic2 className="w-12 h-12 text-indigo-500" />
                </div>
              }
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500/20 to-violet-500/20">
              <Mic2 className="w-12 h-12 text-indigo-500" />
            </div>
          )}
        </div>

        <div className="space-y-3 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <Music2 className="w-3.5 h-3.5" />
            Artist · {artist.songs.length} {artist.songs.length === 1 ? 'Track' : 'Tracks'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground">{artist.name}</h1>
          {artist.bio && (
            <p className="text-muted-foreground max-w-2xl leading-relaxed">{artist.bio}</p>
          )}
        </div>
      </section>

      {/* Discography */}
      <section className="space-y-5">
        <h2 className="text-2xl font-bold text-foreground">Discography</h2>
        <SongGrid songs={artist.songs} />
      </section>
    </main>
  );
}
