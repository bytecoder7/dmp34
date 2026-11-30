'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  PlusCircle,
  Pencil,
  Trash2,
  Music,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';

export interface ContentRow {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  category: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'UNLISTED' | 'REMOVED';
  thumbnail: string | null;
  mp3Available: boolean;
  mp4Available: boolean;
  mp3Slug: string | null;
  mp4Slug: string | null;
  mp3Downloads: number;
  mp4Downloads: number;
  publishedAt: string | null;
  createdAt: string;
}

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'PUBLISHED', label: 'Published' },
  { key: 'DRAFT', label: 'Draft' },
  { key: 'UNLISTED', label: 'Unlisted' },
] as const;

const PAGE_SIZE = 20;

function StatusBadge({ status }: { status: ContentRow['status'] }) {
  const styles: Record<ContentRow['status'], string> = {
    PUBLISHED: 'bg-green-500/20 text-green-400 border-green-500/30',
    DRAFT: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    UNLISTED: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
    REMOVED: 'bg-red-500/20 text-red-400 border-red-500/30',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[status]}`}
    >
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

export default function ContentTable({
  initialSongs,
}: {
  initialSongs: ContentRow[];
}) {
  const router = useRouter();
  const [songs, setSongs] = useState<ContentRow[]>(initialSongs);
  const [statusTab, setStatusTab] =
    useState<(typeof STATUS_TABS)[number]['key']>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<ContentRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      ALL: songs.length,
      PUBLISHED: 0,
      DRAFT: 0,
      UNLISTED: 0,
    };
    for (const s of songs) {
      if (s.status in map) map[s.status] += 1;
    }
    return map;
  }, [songs]);

  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return songs.filter((song) => {
      if (statusTab !== 'ALL' && song.status !== statusTab) return false;
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        song.artist.toLowerCase().includes(q) ||
        (song.album?.toLowerCase().includes(q) ?? false) ||
        (song.category?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [songs, statusTab, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredSongs.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSongs = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredSongs.slice(start, start + PAGE_SIZE);
  }, [filteredSongs, safePage]);

  const handleTabChange = (tab: (typeof STATUS_TABS)[number]['key']) => {
    setStatusTab(tab);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await fetch(`/api/admin/content/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Failed to delete song.');
      }
      setSongs((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete song.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Content Management</h1>
          <p className="text-slate-400 text-sm mt-1">
            Manage all songs, videos, media links, and SEO pages.
          </p>
        </div>
        <Link
          href="/admin/content/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white text-sm font-semibold rounded-xl shadow-lg transition"
        >
          <PlusCircle className="w-4 h-4" />
          Add New Song
        </Link>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-white/10 rounded-2xl p-4">
        {/* Status tabs */}
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabChange(tab.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition ${
                  active
                    ? 'bg-indigo-500 text-white shadow'
                    : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {tab.label}{' '}
                <span className="ml-1 opacity-75">({counts[tab.key] ?? 0})</span>
              </button>
            );
          })}
        </div>

        {/* Client-side search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Filter by title, artist, album…"
            className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left">
                <th className="px-4 py-3.5 text-xs font-medium text-slate-400 uppercase tracking-wider">
                  Thumbnail
                </th>
                <th className="px-4 py-3.5 text-xs font-medium text-slate-400 uppercase tracking-wider">
                  Title
                </th>
                <th className="px-4 py-3.5 text-xs font-medium text-slate-400 uppercase tracking-wider">
                  Artist
                </th>
                <th className="px-4 py-3.5 text-xs font-medium text-slate-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3.5 text-xs font-medium text-slate-400 uppercase tracking-wider text-center">
                  MP3
                </th>
                <th className="px-4 py-3.5 text-xs font-medium text-slate-400 uppercase tracking-wider text-center">
                  MP4
                </th>
                <th className="px-4 py-3.5 text-xs font-medium text-slate-400 uppercase tracking-wider text-right">
                  Downloads
                </th>
                <th className="px-4 py-3.5 text-xs font-medium text-slate-400 uppercase tracking-wider">
                  Published Date
                </th>
                <th className="px-4 py-3.5 text-xs font-medium text-slate-400 uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {paginatedSongs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    No matching content found.
                  </td>
                </tr>
              ) : (
                paginatedSongs.map((song) => {
                  const totalDownloads =
                    (song.mp3Downloads ?? 0) + (song.mp4Downloads ?? 0);
                  return (
                    <tr
                      key={song.id}
                      className="hover:bg-white/5 transition-colors"
                    >
                      <td className="px-4 py-3">
                        {song.thumbnail ? (
                          <img
                            src={song.thumbnail}
                            alt={song.title}
                            className="w-12 h-9 rounded-lg object-cover bg-slate-800"
                          />
                        ) : (
                          <div className="w-12 h-9 rounded-lg bg-slate-800 flex items-center justify-center">
                            <Music className="w-4 h-4 text-slate-500" />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/content/${song.id}/edit`}
                          className="font-medium text-white hover:text-indigo-400 transition block truncate max-w-[220px]"
                        >
                          {song.title}
                        </Link>
                        {song.category && (
                          <span className="text-xs text-slate-500">
                            {song.category}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                        {song.artist}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={song.status} />
                      </td>
                      <td className="px-4 py-3 text-center">
                        {song.mp3Available ? (
                          song.mp3Slug && song.status === 'PUBLISHED' ? (
                            <Link
                              href={`/song/${song.mp3Slug}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300"
                              title="View MP3 page"
                            >
                              <Check className="w-4 h-4" />
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          ) : (
                            <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                          )
                        ) : (
                          <X className="w-4 h-4 text-slate-600 mx-auto" />
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {song.mp4Available ? (
                          song.mp4Slug && song.status === 'PUBLISHED' ? (
                            <Link
                              href={`/video/${song.mp4Slug}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 text-violet-400 hover:text-violet-300"
                              title="View MP4 page"
                            >
                              <Check className="w-4 h-4" />
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          ) : (
                            <Check className="w-4 h-4 text-violet-400 mx-auto" />
                          )
                        ) : (
                          <X className="w-4 h-4 text-slate-600 mx-auto" />
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-300 font-medium">
                        {totalDownloads.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                        {song.publishedAt
                          ? new Date(song.publishedAt).toLocaleDateString(
                              'en-US',
                              {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              }
                            )
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/content/${song.id}/edit`}
                            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError('');
                              setDeleteTarget(song);
                            }}
                            className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination (20 per page) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-white/10 text-xs text-slate-400">
          <div>
            Showing{' '}
            <span className="text-white font-medium">
              {filteredSongs.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}
            </span>
            –
            <span className="text-white font-medium">
              {Math.min(safePage * PAGE_SIZE, filteredSongs.length)}
            </span>{' '}
            of{' '}
            <span className="text-white font-medium">
              {filteredSongs.length}
            </span>{' '}
            items
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none text-white transition"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </button>
            <span className="px-2">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:pointer-events-none text-white transition"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Delete Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-slate-900 border border-white/15 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/20 text-red-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-base">
                  Delete Content
                </h3>
                <p className="text-slate-400 text-sm mt-1">
                  Are you sure you want to delete{' '}
                  <span className="text-white font-medium">
                    {deleteTarget.title}
                  </span>{' '}
                  by {deleteTarget.artist}? This action cannot be undone.
                </p>
              </div>
            </div>

            {deleteError && (
              <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2">
                {deleteError}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="px-4 py-2 rounded-xl text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 transition"
              >
                {deleting ? 'Deleting…' : 'Delete Song'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
