import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { authOptions } from '@/lib/auth/options';
import { prisma } from '@/lib/db/prisma';
import {
  Music,
  CheckCircle,
  FileEdit,
  Download,
  PlusCircle,
  List,
  TrendingUp,
  Clock,
  BarChart3,
  AlertTriangle,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

interface RecentSongRow {
  id: string;
  title: string;
  artist: string;
  mp3Downloads: number;
  mp4Downloads: number;
  publishedAt: Date | null;
  thumbnail: string | null;
  status: string;
}

interface DashboardStats {
  totalSongs: number;
  publishedSongs: number;
  draftSongs: number;
  unlistedSongs: number;
  totalDownloads: number;
  mp3Downloads: number;
  mp4Downloads: number;
  recentSongs: RecentSongRow[];
  dbError: boolean;
}

async function getDashboardStats(): Promise<DashboardStats> {
  try {
    const [
      totalSongs,
      publishedSongs,
      draftSongs,
      unlistedSongs,
      downloadTotals,
      recentSongs,
    ] = await Promise.all([
      prisma.song.count(),
      prisma.song.count({ where: { status: 'PUBLISHED' } }),
      prisma.song.count({ where: { status: 'DRAFT' } }),
      prisma.song.count({ where: { status: 'UNLISTED' } }),
      prisma.song.aggregate({
        _sum: { mp3Downloads: true, mp4Downloads: true },
      }),
      prisma.song.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        take: 10,
        select: {
          id: true,
          title: true,
          artist: true,
          mp3Downloads: true,
          mp4Downloads: true,
          publishedAt: true,
          thumbnail: true,
          status: true,
        },
      }),
    ]);

    const totalMp3 = downloadTotals._sum.mp3Downloads ?? 0;
    const totalMp4 = downloadTotals._sum.mp4Downloads ?? 0;

    return {
      totalSongs,
      publishedSongs,
      draftSongs,
      unlistedSongs,
      totalDownloads: totalMp3 + totalMp4,
      mp3Downloads: totalMp3,
      mp4Downloads: totalMp4,
      recentSongs,
      dbError: false,
    };
  } catch (err) {
    console.error('[admin/dashboard] Failed to load stats:', err);
    return {
      totalSongs: 0,
      publishedSongs: 0,
      draftSongs: 0,
      unlistedSongs: 0,
      totalDownloads: 0,
      mp3Downloads: 0,
      mp4Downloads: 0,
      recentSongs: [],
      dbError: true,
    };
  }
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  sub,
}: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
  sub?: string;
}) {
  return (
    <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 flex items-start gap-4">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <p className="text-slate-400 text-sm mb-1">{title}</p>
        <p className="text-white text-3xl font-bold">{value.toLocaleString()}</p>
        {sub && <p className="text-slate-500 text-xs mt-1">{sub}</p>}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    PUBLISHED: 'bg-green-500/20 text-green-400 border-green-500/30',
    DRAFT: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    UNLISTED: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
    REMOVED: 'bg-red-500/20 text-red-400 border-red-500/30',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors[status] ?? colors.DRAFT}`}
    >
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/admin/login');

  const stats = await getDashboardStats();

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">
          Welcome back, {session.user?.name ?? 'Admin'}. Here&apos;s what&apos;s happening across MelodX.
        </p>
      </div>

      {stats.dbError && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span>Unable to reach the PostgreSQL database. Check your DATABASE_URL connection.</span>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          title="Total Songs"
          value={stats.totalSongs}
          icon={Music}
          color="bg-gradient-to-br from-indigo-500 to-violet-600"
          sub={`${stats.unlistedSongs} unlisted`}
        />
        <StatCard
          title="Published"
          value={stats.publishedSongs}
          icon={CheckCircle}
          color="bg-gradient-to-br from-green-500 to-emerald-600"
          sub="live on site"
        />
        <StatCard
          title="Drafts"
          value={stats.draftSongs}
          icon={FileEdit}
          color="bg-gradient-to-br from-yellow-500 to-orange-500"
          sub="awaiting review"
        />
        <StatCard
          title="Total Downloads"
          value={stats.totalDownloads}
          icon={Download}
          color="bg-gradient-to-br from-pink-500 to-rose-600"
          sub="all time MP3 + MP4"
        />
        <StatCard
          title="MP3 Downloads"
          value={stats.mp3Downloads}
          icon={TrendingUp}
          color="bg-gradient-to-br from-blue-500 to-cyan-600"
          sub="audio files"
        />
        <StatCard
          title="MP4 Downloads"
          value={stats.mp4Downloads}
          icon={TrendingUp}
          color="bg-gradient-to-br from-purple-500 to-violet-600"
          sub="video files"
        />
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/content/new"
            className="inline-flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white font-medium rounded-xl shadow-lg transition-all"
          >
            <PlusCircle className="w-5 h-5" />
            Add New Song
          </Link>
          <Link
            href="/admin/content"
            className="inline-flex items-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 text-white font-medium rounded-xl border border-white/20 transition-all"
          >
            <List className="w-5 h-5" />
            View All Content
          </Link>
          <Link
            href="/admin/analytics"
            className="inline-flex items-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 text-white font-medium rounded-xl border border-white/20 transition-all"
          >
            <BarChart3 className="w-5 h-5" />
            Analytics
          </Link>
        </div>
      </div>

      {/* Recent Activity */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-indigo-400" />
          Recent Activity (Last 10 Published Songs)
        </h2>
        <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-6 py-3">
                    Song
                  </th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-6 py-3">
                    Artist
                  </th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-6 py-3">
                    Status
                  </th>
                  <th className="text-right text-xs font-medium text-slate-400 uppercase tracking-wider px-6 py-3">
                    Downloads
                  </th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wider px-6 py-3">
                    Published
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {stats.recentSongs.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center text-slate-500 py-12 text-sm"
                    >
                      No songs published yet.
                    </td>
                  </tr>
                )}
                {stats.recentSongs.map((song) => (
                  <tr
                    key={song.id}
                    className="hover:bg-white/5 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {song.thumbnail ? (
                          <img
                            src={song.thumbnail}
                            alt={song.title}
                            className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center flex-shrink-0">
                            <Music className="w-5 h-5 text-slate-500" />
                          </div>
                        )}
                        <Link
                          href={`/admin/content/${song.id}/edit`}
                          className="text-white font-medium hover:text-indigo-400 transition text-sm truncate max-w-[240px]"
                        >
                          {song.title}
                        </Link>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-300 text-sm">
                      {song.artist}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={song.status} />
                    </td>
                    <td className="px-6 py-4 text-right text-slate-300 text-sm">
                      {((song.mp3Downloads ?? 0) + (song.mp4Downloads ?? 0)).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-sm">
                      {song.publishedAt
                        ? new Date(song.publishedAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
