import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { authOptions } from '@/lib/auth/options';
import { prisma } from '@/lib/db/prisma';
import {
  Image as ImageIcon,
  Music,
  Video,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminMediaPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/admin/login');

  let songs: {
    id: string;
    title: string;
    artist: string;
    thumbnail: string | null;
    thumbnailAlt: string | null;
    mp3Url: string | null;
    mp4Url: string | null;
    mp3Available: boolean;
    mp4Available: boolean;
    sourceAllowlisted: boolean;
  }[] = [];

  try {
    songs = await prisma.song.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 60,
      select: {
        id: true,
        title: true,
        artist: true,
        thumbnail: true,
        thumbnailAlt: true,
        mp3Url: true,
        mp4Url: true,
        mp3Available: true,
        mp4Available: true,
        sourceAllowlisted: true,
      },
    });
  } catch (err) {
    console.error('[admin/media] Failed to load media assets:', err);
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Media Library</h1>
          <p className="text-slate-400 text-sm mt-1">
            Thumbnails, authorized CDN audio/video URLs, and allowlist status.
          </p>
        </div>
        <Link
          href="/admin/content/new"
          className="px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-violet-600 text-white text-sm font-medium rounded-xl hover:from-indigo-600 hover:to-violet-700 transition"
        >
          Add New Media
        </Link>
      </div>

      {songs.length === 0 ? (
        <div className="bg-slate-900 border border-white/10 rounded-2xl p-12 text-center">
          <ImageIcon className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">No media assets found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {songs.map((song) => (
            <div
              key={song.id}
              className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-video bg-slate-800 relative">
                {song.thumbnail ? (
                  <img
                    src={song.thumbnail}
                    alt={song.thumbnailAlt ?? song.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-8 h-8 text-slate-600" />
                  </div>
                )}
                <span
                  className={`absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium backdrop-blur ${
                    song.sourceAllowlisted
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}
                >
                  {song.sourceAllowlisted ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" /> Allowlisted
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5" /> Unverified
                    </>
                  )}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="text-white font-semibold truncate">{song.title}</h3>
                  <p className="text-slate-400 text-xs">{song.artist}</p>
                  {song.thumbnailAlt && (
                    <p className="text-slate-500 text-xs mt-2 line-clamp-2">
                      Alt: {song.thumbnailAlt}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 text-xs pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5 text-blue-400" />
                      MP3: {song.mp3Available ? 'Available' : 'Off'}
                    </span>
                    {song.mp3Url && (
                      <a
                        href={song.mp3Url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1"
                      >
                        CDN <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-purple-400" />
                      MP4: {song.mp4Available ? 'Available' : 'Off'}
                    </span>
                    {song.mp4Url && (
                      <a
                        href={song.mp4Url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1"
                      >
                        CDN <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>

                <Link
                  href={`/admin/content/${song.id}/edit`}
                  className="block text-center py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300 hover:text-white transition"
                >
                  Edit Media & Rights
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
