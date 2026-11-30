import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { authOptions } from '@/lib/auth/options';
import { prisma } from '@/lib/db/prisma';
import {
  BarChart3,
  TrendingUp,
  Users,
  Calendar,
  AlertTriangle,
  Music,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

interface DayDownloads {
  date: string;
  mp3: number;
  mp4: number;
  total: number;
}

interface TopSong {
  id: string;
  title: string;
  artist: string;
  mp3Downloads: number;
  mp4Downloads: number;
  totalDownloads: number;
  thumbnail: string | null;
}

interface TopArtist {
  artist: string;
  songCount: number;
  mp3: number;
  mp4: number;
  total: number;
}

interface WeeklyPublished {
  week: string;
  count: number;
}

async function getAnalyticsData() {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const eightWeeksAgo = new Date();
    eightWeeksAgo.setDate(eightWeeksAgo.getDate() - 56);

    const [recentActivitySongs, allPublishedSongs, artistGroups, weeklySongs] =
      await Promise.all([
        prisma.song.findMany({
          where: { updatedAt: { gte: thirtyDaysAgo } },
          select: {
            updatedAt: true,
            mp3Downloads: true,
            mp4Downloads: true,
          },
          orderBy: { updatedAt: 'asc' },
        }),
        prisma.song.findMany({
          where: { status: 'PUBLISHED' },
          select: {
            id: true,
            title: true,
            artist: true,
            mp3Downloads: true,
            mp4Downloads: true,
            thumbnail: true,
          },
        }),
        prisma.song.groupBy({
          by: ['artist'],
          _sum: { mp3Downloads: true, mp4Downloads: true },
          _count: { id: true },
        }),
        prisma.song.findMany({
          where: { publishedAt: { gte: eightWeeksAgo }, status: 'PUBLISHED' },
          select: { publishedAt: true },
          orderBy: { publishedAt: 'asc' },
        }),
      ]);

    // 1. Download stats by day (last 30 days)
    const byDay: Record<string, { mp3: number; mp4: number }> = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      byDay[key] = { mp3: 0, mp4: 0 };
    }

    for (const song of recentActivitySongs) {
      const key = new Date(song.updatedAt).toISOString().slice(0, 10);
      if (byDay[key]) {
        byDay[key].mp3 += song.mp3Downloads ?? 0;
        byDay[key].mp4 += song.mp4Downloads ?? 0;
      }
    }

    const downloadsByDay: DayDownloads[] = Object.entries(byDay).map(
      ([date, counts]) => ({
        date,
        mp3: counts.mp3,
        mp4: counts.mp4,
        total: counts.mp3 + counts.mp4,
      })
    );

    // 2. Top 10 most downloaded songs (MP3 + MP4 combined)
    const topSongs: TopSong[] = allPublishedSongs
      .map((s) => ({
        id: s.id,
        title: s.title,
        artist: s.artist,
        mp3Downloads: s.mp3Downloads ?? 0,
        mp4Downloads: s.mp4Downloads ?? 0,
        totalDownloads: (s.mp3Downloads ?? 0) + (s.mp4Downloads ?? 0),
        thumbnail: s.thumbnail,
      }))
      .sort((a, b) => b.totalDownloads - a.totalDownloads)
      .slice(0, 10);

    // 3. Top artists by total downloads
    const topArtists: TopArtist[] = artistGroups
      .map((g) => {
        const mp3 = g._sum.mp3Downloads ?? 0;
        const mp4 = g._sum.mp4Downloads ?? 0;
        return {
          artist: g.artist,
          songCount: g._count.id,
          mp3,
          mp4,
          total: mp3 + mp4,
        };
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    // 4. Content published per week
    const byWeek: Record<string, number> = {};
    for (const song of weeklySongs) {
      if (!song.publishedAt) continue;
      const d = new Date(song.publishedAt);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const weekStart = new Date(d);
      weekStart.setDate(diff);
      const key = weekStart.toISOString().slice(0, 10);
      byWeek[key] = (byWeek[key] ?? 0) + 1;
    }

    const publishedPerWeek: WeeklyPublished[] = Object.entries(byWeek)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([week, count]) => ({ week, count }));

    return {
      downloadsByDay,
      topSongs,
      topArtists,
      publishedPerWeek,
      dbError: false,
    };
  } catch (err) {
    console.error('[admin/analytics] Failed to load analytics:', err);
    return {
      downloadsByDay: [],
      topSongs: [],
      topArtists: [],
      publishedPerWeek: [],
      dbError: true,
    };
  }
}

export default async function AnalyticsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/admin/login');

  const { downloadsByDay, topSongs, topArtists, publishedPerWeek, dbError } =
    await getAnalyticsData();

  const maxDayDownloads = Math.max(...downloadsByDay.map((d) => d.total), 1);

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Analytics</h1>
        <p className="text-slate-400 text-sm mt-1">
          Download trends, top tracks, artist performance, and publishing cadence.
        </p>
      </div>

      {dbError && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span>Unable to reach the PostgreSQL database. Check your DATABASE_URL connection.</span>
        </div>
      )}

      {/* Downloads by Day (Last 30 Days) */}
      <section className="bg-slate-900 border border-white/10 rounded-2xl p-6">
        <div className="flex items-center justify-between gap-2 mb-6 flex-wrap">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-semibold text-white">
              Downloads – Last 30 Days
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Aggregated by song activity date
          </span>
        </div>

        {downloadsByDay.length > 0 && (
          <>
            <div className="flex items-end gap-1 h-40 w-full pt-4">
              {downloadsByDay.map((d) => {
                const heightPct =
                  d.total > 0 ? Math.max(4, Math.round((d.total / maxDayDownloads) * 100)) : 0;
                return (
                  <div
                    key={d.date}
                    className="flex-1 h-full flex flex-col justify-end group relative"
                    title={`${d.date}: ${d.total.toLocaleString()} downloads (MP3: ${d.mp3.toLocaleString()}, MP4: ${d.mp4.toLocaleString()})`}
                  >
                    <div
                      className="w-full rounded-t bg-gradient-to-t from-indigo-600 to-violet-400 group-hover:from-indigo-500 group-hover:to-violet-300 transition-all"
                      style={{
                        height: `${heightPct}%`,
                        minHeight: d.total > 0 ? '4px' : '2px',
                        opacity: d.total > 0 ? 1 : 0.18,
                      }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-xs text-slate-500 mt-2">
              <span>{downloadsByDay[0]?.date}</span>
              <span>{downloadsByDay[Math.floor(downloadsByDay.length / 2)]?.date}</span>
              <span>{downloadsByDay[downloadsByDay.length - 1]?.date}</span>
            </div>
          </>
        )}

        <div className="overflow-x-auto mt-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider pb-3">
                  Date
                </th>
                <th className="text-right text-xs font-medium text-slate-400 uppercase tracking-wider pb-3">
                  MP3
                </th>
                <th className="text-right text-xs font-medium text-slate-400 uppercase tracking-wider pb-3">
                  MP4
                </th>
                <th className="text-right text-xs font-medium text-slate-400 uppercase tracking-wider pb-3">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {downloadsByDay.slice(-10).reverse().map((d) => (
                <tr key={d.date} className="hover:bg-white/5 transition-colors">
                  <td className="py-2 text-slate-300">{d.date}</td>
                  <td className="py-2 text-right text-blue-400">
                    {d.mp3.toLocaleString()}
                  </td>
                  <td className="py-2 text-right text-purple-400">
                    {d.mp4.toLocaleString()}
                  </td>
                  <td className="py-2 text-right text-white font-medium">
                    {d.total.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Top 10 Songs + Top Artists */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="bg-slate-900 border border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <BarChart3 className="w-5 h-5 text-violet-400" />
            <h2 className="text-lg font-semibold text-white">
              Top 10 Most Downloaded Songs
            </h2>
          </div>

          {topSongs.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8">
              No published songs yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left text-xs font-medium text-slate-400 pb-3">#</th>
                    <th className="text-left text-xs font-medium text-slate-400 pb-3">Song</th>
                    <th className="text-right text-xs font-medium text-slate-400 pb-3">MP3</th>
                    <th className="text-right text-xs font-medium text-slate-400 pb-3">MP4</th>
                    <th className="text-right text-xs font-medium text-slate-400 pb-3">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {topSongs.map((song, idx) => (
                    <tr key={song.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-2.5 text-slate-500 text-xs font-mono">
                        {idx + 1}
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-2.5">
                          {song.thumbnail ? (
                            <img
                              src={song.thumbnail}
                              alt={song.title}
                              className="w-8 h-8 rounded object-cover flex-shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded bg-slate-800 flex items-center justify-center flex-shrink-0">
                              <Music className="w-4 h-4 text-slate-500" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <Link
                              href={`/admin/content/${song.id}/edit`}
                              className="text-white font-medium hover:text-indigo-400 transition block truncate max-w-[180px]"
                            >
                              {song.title}
                            </Link>
                            <span className="text-slate-500 text-xs">{song.artist}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 text-right text-blue-400">
                        {song.mp3Downloads.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right text-purple-400">
                        {song.mp4Downloads.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right text-white font-medium">
                        {song.totalDownloads.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-slate-900 border border-white/10 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Users className="w-5 h-5 text-pink-400" />
            <h2 className="text-lg font-semibold text-white">
              Top Artists by Total Downloads
            </h2>
          </div>

          {topArtists.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8">No artist data yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left text-xs font-medium text-slate-400 pb-3">#</th>
                    <th className="text-left text-xs font-medium text-slate-400 pb-3">Artist</th>
                    <th className="text-right text-xs font-medium text-slate-400 pb-3">Tracks</th>
                    <th className="text-right text-xs font-medium text-slate-400 pb-3">MP3</th>
                    <th className="text-right text-xs font-medium text-slate-400 pb-3">MP4</th>
                    <th className="text-right text-xs font-medium text-slate-400 pb-3">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {topArtists.map((artist, idx) => (
                    <tr key={artist.artist} className="hover:bg-white/5 transition-colors">
                      <td className="py-2.5 text-slate-500 text-xs font-mono">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 text-white font-medium">{artist.artist}</td>
                      <td className="py-2.5 text-right text-slate-400">
                        {artist.songCount}
                      </td>
                      <td className="py-2.5 text-right text-blue-400">
                        {artist.mp3.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right text-purple-400">
                        {artist.mp4.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right text-white font-medium">
                        {artist.total.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Content Published per Week */}
      <section className="bg-slate-900 border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-6">
          <Calendar className="w-5 h-5 text-green-400" />
          <h2 className="text-lg font-semibold text-white">
            Content Published per Week
          </h2>
        </div>

        {publishedPerWeek.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-8">
            No published content in the last 8 weeks.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider pb-3">
                    Week Starting
                  </th>
                  <th className="text-right text-xs font-medium text-slate-400 uppercase tracking-wider pb-3">
                    Songs Published
                  </th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider pb-3 pl-4">
                    Volume
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {publishedPerWeek.map(({ week, count }) => {
                  const maxCount = Math.max(
                    ...publishedPerWeek.map((p) => p.count),
                    1
                  );
                  return (
                    <tr key={week} className="hover:bg-white/5 transition-colors">
                      <td className="py-2.5 text-slate-300">{week}</td>
                      <td className="py-2.5 text-right text-white font-medium">
                        {count}
                      </td>
                      <td className="py-2.5 pl-4">
                        <div className="h-3.5 bg-slate-800 rounded-full overflow-hidden w-48 sm:w-64">
                          <div
                            className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full"
                            style={{ width: `${(count / maxCount) * 100}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
