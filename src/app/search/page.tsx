import type { Metadata } from 'next';
import Link from 'next/link';
import { Search as SearchIcon, Sparkles } from 'lucide-react';
import { prisma, withDbFallback } from '@/lib/db/prisma';
import { mockSongs } from '@/lib/db/mock-data';
import { enhanceSearchQuery } from '@/lib/gemini/search-enhancer';
import { getPublishedSongsSafe, paginate, type PublicSong } from '@/lib/db/song-queries';
import { buildSeoMeta } from '@/lib/utils/seo';
import Breadcrumb from '@/components/layout/Breadcrumb';
import SearchBar from '@/components/ui/SearchBar';
import SongGrid from '@/components/song/SongGrid';
import Pagination from '@/components/content/Pagination';
import SearchFilters from './SearchFilters';

const PER_PAGE = 12;

interface SearchPageProps {
  searchParams: {
    q?: string;
    lang?: string | string[];
    genre?: string | string[];
    year?: string | string[];
    page?: string;
  };
}

function parseStringArray(val?: string | string[]): string[] {
  if (!val) return [];
  const raw = Array.isArray(val) ? val : [val];
  return raw
    .flatMap((v) => v.split(','))
    .map((v) => v.trim())
    .filter(Boolean);
}

function parseNumberArray(val?: string | string[]): number[] {
  return parseStringArray(val)
    .map((v) => parseInt(v, 10))
    .filter((n) => !Number.isNaN(n));
}

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const q = (searchParams.q ?? '').trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://melodx.com';

  const title = q ? `Search Results for "${q}" – MelodX` : 'Search Songs & Music Videos – MelodX';
  const description = q
    ? `Browse MP3 and MP4 search results for "${q}" on MelodX. Filter by language, genre, and release year.`
    : 'Search thousands of Punjabi, Hindi, and Bollywood songs and music videos on MelodX.';

  return buildSeoMeta({
    title,
    description,
    url: q ? `${siteUrl}/search?q=${encodeURIComponent(q)}` : `${siteUrl}/search`,
    noIndex: Boolean(q),
  });
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const rawQuery = (searchParams.q ?? '').trim();
  const selectedLanguages = parseStringArray(searchParams.lang);
  const selectedGenres = parseStringArray(searchParams.genre);
  const selectedYears = parseNumberArray(searchParams.year);
  const requestedPage = Math.max(1, parseInt(searchParams.page ?? '1', 10) || 1);

  // Optional Gemini query enhancement (400ms timeout built-in)
  let didYouMean: string | undefined;
  let searchTerm = rawQuery;
  if (rawQuery && process.env.GEMINI_API_KEY) {
    try {
      const enhanced = await enhanceSearchQuery(rawQuery);
      if (
        enhanced.didYouMean &&
        enhanced.didYouMean.toLowerCase() !== rawQuery.toLowerCase()
      ) {
        didYouMean = enhanced.didYouMean;
      }
      if (enhanced.normalizedQuery) {
        searchTerm = enhanced.normalizedQuery;
      }
    } catch {
      searchTerm = rawQuery;
    }
  }

  // Gather filter facets from catalog
  const catalog = await getPublishedSongsSafe();
  const availableLanguages = Array.from(
    new Set(catalog.map((s) => s.language).filter((v): v is string => Boolean(v)))
  ).sort();
  const availableGenres = Array.from(
    new Set(catalog.map((s) => s.genre).filter((v): v is string => Boolean(v)))
  ).sort();
  const availableYears = Array.from(
    new Set(catalog.map((s) => s.releaseYear).filter((v): v is number => typeof v === 'number'))
  ).sort((a, b) => b - a);

  const { results, total } = await withDbFallback(
    async () => {
      const where: Record<string, unknown> = {
        status: 'PUBLISHED',
        ...(searchTerm
          ? {
              OR: [
                { title: { contains: searchTerm, mode: 'insensitive' } },
                { artist: { contains: searchTerm, mode: 'insensitive' } },
                { album: { contains: searchTerm, mode: 'insensitive' } },
              ],
            }
          : {}),
        ...(selectedLanguages.length > 0 ? { language: { in: selectedLanguages } } : {}),
        ...(selectedGenres.length > 0 ? { genre: { in: selectedGenres } } : {}),
        ...(selectedYears.length > 0 ? { releaseYear: { in: selectedYears } } : {}),
      };

      const [rows, count] = await Promise.all([
        prisma.song.findMany({
          where,
          orderBy: { pageViews: 'desc' },
          skip: (requestedPage - 1) * PER_PAGE,
          take: PER_PAGE,
        }),
        prisma.song.count({ where }),
      ]);

      return { results: rows as unknown as PublicSong[], total: count };
    },
    () => {
      const lower = searchTerm.toLowerCase();
      const filtered = mockSongs.filter((s) => {
        if (lower) {
          const matchesText =
            s.title.toLowerCase().includes(lower) ||
            s.artist.toLowerCase().includes(lower) ||
            (s.album && s.album.toLowerCase().includes(lower));
          if (!matchesText) return false;
        }
        if (
          selectedLanguages.length > 0 &&
          (!s.language || !selectedLanguages.some((l) => l.toLowerCase() === s.language!.toLowerCase()))
        ) {
          return false;
        }
        if (
          selectedGenres.length > 0 &&
          (!s.genre || !selectedGenres.some((g) => g.toLowerCase() === s.genre!.toLowerCase()))
        ) {
          return false;
        }
        if (
          selectedYears.length > 0 &&
          (!s.releaseYear || !selectedYears.includes(s.releaseYear))
        ) {
          return false;
        }
        return true;
      });

      const paged = paginate(filtered, requestedPage, PER_PAGE);
      return { results: paged.items, total: paged.total };
    }
  );

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const safePage = Math.min(requestedPage, totalPages);
  const suggestions = ['Kesariya', 'Arijit Singh', 'AP Dhillon', 'Punjabi', 'Bollywood'];

  return (
    <main className="container mx-auto px-4 py-8 max-w-7xl space-y-8">
      <Breadcrumb items={[{ label: 'Search' }]} />

      {/* Search Header */}
      <section className="space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
          {rawQuery ? `Search results for "${rawQuery}"` : 'Search Music & Videos'}
        </h1>
        <div className="max-w-2xl">
          <SearchBar placeholder="Search by song title, artist, or album…" />
        </div>

        {didYouMean && (
          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-primary" />
            Did you mean:{' '}
            <Link
              href={`/search?q=${encodeURIComponent(didYouMean)}`}
              className="text-primary font-semibold hover:underline"
            >
              {didYouMean}
            </Link>
            ?
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1">
          <SearchFilters
            query={rawQuery}
            selectedLanguages={selectedLanguages}
            selectedGenres={selectedGenres}
            selectedYears={selectedYears}
            availableLanguages={availableLanguages}
            availableGenres={availableGenres}
            availableYears={availableYears}
          />
        </div>

        {/* Results Column */}
        <div className="lg:col-span-3 space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <p className="text-sm text-muted-foreground">
              Found <span className="font-semibold text-foreground">{total}</span>{' '}
              {total === 1 ? 'track' : 'tracks'}
              {total > 0 && totalPages > 1 && ` · Page ${safePage} of ${totalPages}`}
            </p>
          </div>

          {results.length > 0 ? (
            <>
              <SongGrid
                songs={results}
                className="grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4"
              />
              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                basePath="/search"
                searchParams={searchParams}
              />
            </>
          ) : (
            <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-5">
              <div className="w-14 h-14 mx-auto rounded-full bg-muted flex items-center justify-center">
                <SearchIcon className="w-7 h-7 text-muted-foreground" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-foreground">No matching songs found</h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Try adjusting your search keywords, clearing active filters, or exploring one of
                  these popular searches:
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {suggestions.map((term) => (
                  <Link
                    key={term}
                    href={`/search?q=${encodeURIComponent(term)}`}
                    className="px-3.5 py-1.5 rounded-full border border-border bg-muted/60 hover:bg-primary/10 hover:border-primary/40 text-xs font-medium text-foreground transition-colors"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
