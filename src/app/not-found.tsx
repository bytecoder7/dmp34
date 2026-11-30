import Link from 'next/link';
import { Music2, Home, TrendingUp } from 'lucide-react';
import { prisma } from '@/lib/db/prisma';
import { mockSongs } from '@/lib/db/mock-data';
import type { PublicSong } from '@/lib/db/song-queries';
import SearchBar from '@/components/ui/SearchBar';
import SongGrid from '@/components/song/SongGrid';

async function getPopularSuggestions(): Promise<PublicSong[]> {
  try {
    const songs = (await prisma.song.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { pageViews: 'desc' },
      take: 5,
    })) as unknown as PublicSong[];
    if (songs.length > 0) return songs;
  } catch {
    // Fallback to mockSongs
  }
  return [...mockSongs]
    .sort((a, b) => (b.mp3Downloads ?? 0) + (b.mp4Downloads ?? 0) - ((a.mp3Downloads ?? 0) + (a.mp4Downloads ?? 0)))
    .slice(0, 5);
}

export default async function NotFound() {
  const popularSongs = await getPopularSuggestions();

  return (
    <main className="container mx-auto px-4 py-14 max-w-6xl space-y-12">
      {/* 404 Hero */}
      <section className="max-w-2xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-primary text-white shadow-lg">
          <Music2 className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-bold uppercase tracking-widest text-primary">404 Error</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
            Track or Page Not Found
          </h1>
          <p className="text-muted-foreground">
            The song, video, or page you&apos;re looking for may have moved or been removed. Try
            searching our catalog below.
          </p>
        </div>

        <SearchBar placeholder="Search songs, artists, or albums…" />

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold shadow hover:opacity-90 transition-opacity"
          >
            <Home className="w-4 h-4" />
            Back to Home
          </Link>
          <Link
            href="/trending"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border bg-card text-foreground text-sm font-semibold hover:bg-muted transition-colors"
          >
            <TrendingUp className="w-4 h-4 text-primary" />
            Browse Trending
          </Link>
        </div>
      </section>

      {/* Suggested Popular Songs */}
      {popularSongs.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground">Popular Songs You Might Like</h2>
            <Link href="/popular" className="text-sm font-medium text-primary hover:underline">
              View All
            </Link>
          </div>
          <SongGrid songs={popularSongs} />
        </section>
      )}
    </main>
  );
}
