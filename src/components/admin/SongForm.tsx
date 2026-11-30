'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { slugify } from '@/lib/utils/slug';
import {
  Youtube,
  Music,
  ShieldCheck,
  Sparkles,
  Eye,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Save,
  Wand2,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';

export interface SongFormInitialData {
  id?: string;
  title?: string;
  artist?: string;
  featuredArtists?: string[];
  album?: string | null;
  category?: string | null;
  language?: string | null;
  genre?: string | null;
  releaseYear?: number | null;
  recordLabel?: string | null;
  description?: string | null;
  thumbnail?: string | null;
  thumbnailAlt?: string | null;
  youtubeUrl?: string | null;
  youtubeEmbedId?: string | null;
  mp3Url?: string | null;
  mp4Url?: string | null;
  mp3Available?: boolean;
  mp4Available?: boolean;
  mp3Slug?: string | null;
  mp4Slug?: string | null;
  licenseInfo?: string | null;
  seoTitleMp3?: string | null;
  seoTitleMp4?: string | null;
  metaDescMp3?: string | null;
  metaDescMp4?: string | null;
  h1Mp3?: string | null;
  h1Mp4?: string | null;
  introMp3?: string | null;
  introMp4?: string | null;
  status?: 'DRAFT' | 'PUBLISHED' | 'UNLISTED' | 'REMOVED';
}

interface SongFormProps {
  mode: 'create' | 'edit';
  initialData?: SongFormInitialData;
  allowedCdnHosts: string[];
}

interface YouTubePreview {
  title: string;
  rawTitle?: string;
  artist: string;
  featuredArtists: string[];
  album: string;
  genre: string;
  language: string;
  releaseYear: number | null;
  recordLabel: string;
  description: string;
  thumbnail: string;
  thumbnailAlt?: string;
  embedId: string;
  channelTitle?: string;
}

interface RightsResult {
  riskLevel: 'low' | 'medium' | 'high';
  warnings: string[];
  suggestions: string[];
}

const CATEGORIES = [
  'Punjabi Songs',
  'Hindi Songs',
  'Bollywood',
  'Haryanvi',
  'English',
  'DJ Remix',
  'Bhangra',
  'Romantic',
  'Sad Songs',
  'Party Songs',
  'Music Videos',
];

const LANGUAGES = ['Punjabi', 'Hindi', 'English', 'Haryanvi'];

const GENRES = [
  'Pop',
  'Folk',
  'Bhangra',
  'Remix',
  'Classical',
  'Devotional',
  'Rock',
];

const PERMISSIONS = [
  'Public Domain',
  'Licensed',
  'Authorized by Label',
  'Other',
];

const STEPS = [
  { id: 1, title: 'YouTube URL', icon: Youtube },
  { id: 2, title: 'Song Details', icon: Music },
  { id: 3, title: 'Media & Rights', icon: ShieldCheck },
  { id: 4, title: 'SEO', icon: Sparkles },
  { id: 5, title: 'Review & Publish', icon: Eye },
] as const;

function parseLicenseAndPermission(raw: string | null | undefined): {
  permission: string;
  licenseText: string;
} {
  if (!raw) return { permission: 'Authorized by Label', licenseText: '' };
  const match = raw.match(/^\[Download Permission:\s*(.+?)\]\r?\n?([\s\S]*)$/);
  if (match) {
    const matchedPerm = PERMISSIONS.includes(match[1].trim())
      ? match[1].trim()
      : 'Other';
    return { permission: matchedPerm, licenseText: match[2].trim() };
  }
  return { permission: 'Authorized by Label', licenseText: raw };
}

function checkClientAllowlist(
  url: string,
  allowedHosts: string[]
): { validFormat: boolean; allowlisted: boolean; reason?: string } {
  if (!url.trim()) return { validFormat: true, allowlisted: true };
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return {
      validFormat: false,
      allowlisted: false,
      reason: 'Invalid URL format.',
    };
  }
  if (parsed.protocol !== 'https:') {
    return {
      validFormat: false,
      allowlisted: false,
      reason: 'Only HTTPS URLs are permitted.',
    };
  }
  if (allowedHosts.length === 0) {
    return {
      validFormat: true,
      allowlisted: false,
      reason: 'ALLOWED_CDN_HOSTS is not configured on the server.',
    };
  }
  const hostname = parsed.hostname.toLowerCase();
  const matched = allowedHosts.some(
    (h) => hostname === h || hostname.endsWith(`.${h}`)
  );
  if (!matched) {
    return {
      validFormat: true,
      allowlisted: false,
      reason: `Host "${hostname}" is not in ALLOWED_CDN_HOSTS (${allowedHosts.join(', ')}).`,
    };
  }
  return { validFormat: true, allowlisted: true };
}

function matchOption(
  value: string | null | undefined,
  options: string[],
  fallback: string
): string {
  if (!value) return fallback;
  const lower = value.toLowerCase();
  const exact = options.find((o) => o.toLowerCase() === lower);
  if (exact) return exact;
  const partial = options.find(
    (o) => lower.includes(o.toLowerCase()) || o.toLowerCase().includes(lower)
  );
  return partial ?? fallback;
}

export default function SongForm({
  mode,
  initialData,
  allowedCdnHosts,
}: SongFormProps) {
  const router = useRouter();
  const parsedLicense = parseLicenseAndPermission(initialData?.licenseInfo);

  const [step, setStep] = useState<number>(mode === 'edit' ? 2 : 1);

  // Step 1: YouTube
  const [youtubeUrl, setYoutubeUrl] = useState(initialData?.youtubeUrl ?? '');
  const [youtubeEmbedId, setYoutubeEmbedId] = useState(
    initialData?.youtubeEmbedId ?? ''
  );
  const [fetchingYt, setFetchingYt] = useState(false);
  const [ytError, setYtError] = useState('');
  const [ytPreview, setYtPreview] = useState<YouTubePreview | null>(null);

  // Step 2: Song Details
  const [title, setTitle] = useState(initialData?.title ?? '');
  const [artist, setArtist] = useState(initialData?.artist ?? '');
  const [featuredArtistsInput, setFeaturedArtistsInput] = useState(
    (initialData?.featuredArtists ?? []).join(', ')
  );
  const [album, setAlbum] = useState(initialData?.album ?? '');
  const [category, setCategory] = useState(
    initialData?.category || CATEGORIES[0]
  );
  const [language, setLanguage] = useState(
    initialData?.language || LANGUAGES[0]
  );
  const [genre, setGenre] = useState(initialData?.genre || GENRES[0]);
  const [releaseYear, setReleaseYear] = useState<string>(
    initialData?.releaseYear ? String(initialData.releaseYear) : ''
  );
  const [recordLabel, setRecordLabel] = useState(
    initialData?.recordLabel ?? ''
  );
  const [description, setDescription] = useState(
    initialData?.description ?? ''
  );
  const [thumbnail, setThumbnail] = useState(initialData?.thumbnail ?? '');

  // Step 3: Media & Rights
  const [mp3Url, setMp3Url] = useState(initialData?.mp3Url ?? '');
  const [mp4Url, setMp4Url] = useState(initialData?.mp4Url ?? '');
  const [mp3Available, setMp3Available] = useState(
    initialData?.mp3Available ?? false
  );
  const [mp4Available, setMp4Available] = useState(
    initialData?.mp4Available ?? false
  );
  const [licenseInfo, setLicenseInfo] = useState(parsedLicense.licenseText);
  const [downloadPermission, setDownloadPermission] = useState(
    parsedLicense.permission
  );
  const [checkingRights, setCheckingRights] = useState(false);
  const [rightsResult, setRightsResult] = useState<RightsResult | null>(null);
  const [rightsError, setRightsError] = useState('');

  // Step 4: SEO
  const [generatingSeo, setGeneratingSeo] = useState(false);
  const [seoError, setSeoError] = useState('');
  const [seoTitleMp3, setSeoTitleMp3] = useState(
    initialData?.seoTitleMp3 ?? ''
  );
  const [seoTitleMp4, setSeoTitleMp4] = useState(
    initialData?.seoTitleMp4 ?? ''
  );
  const [metaDescMp3, setMetaDescMp3] = useState(
    initialData?.metaDescMp3 ?? ''
  );
  const [metaDescMp4, setMetaDescMp4] = useState(
    initialData?.metaDescMp4 ?? ''
  );
  const [h1Mp3, setH1Mp3] = useState(initialData?.h1Mp3 ?? '');
  const [h1Mp4, setH1Mp4] = useState(initialData?.h1Mp4 ?? '');
  const [mp3Slug, setMp3Slug] = useState(initialData?.mp3Slug ?? '');
  const [mp4Slug, setMp4Slug] = useState(initialData?.mp4Slug ?? '');
  const [introMp3, setIntroMp3] = useState(initialData?.introMp3 ?? '');
  const [introMp4, setIntroMp4] = useState(initialData?.introMp4 ?? '');
  const [thumbnailAlt, setThumbnailAlt] = useState(
    initialData?.thumbnailAlt ?? ''
  );

  // Step 5: Review & Publish
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED' | 'UNLISTED'>(
    initialData?.status === 'PUBLISHED'
      ? 'PUBLISHED'
      : initialData?.status === 'UNLISTED'
        ? 'UNLISTED'
        : 'DRAFT'
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const mp3Check = useMemo(
    () => checkClientAllowlist(mp3Url, allowedCdnHosts),
    [mp3Url, allowedCdnHosts]
  );
  const mp4Check = useMemo(
    () => checkClientAllowlist(mp4Url, allowedCdnHosts),
    [mp4Url, allowedCdnHosts]
  );

  const featuredArtistsArray = useMemo(
    () =>
      featuredArtistsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [featuredArtistsInput]
  );

  const categoryOptions = useMemo(
    () =>
      category && !CATEGORIES.includes(category)
        ? [category, ...CATEGORIES]
        : CATEGORIES,
    [category]
  );
  const languageOptions = useMemo(
    () =>
      language && !LANGUAGES.includes(language)
        ? [language, ...LANGUAGES]
        : LANGUAGES,
    [language]
  );
  const genreOptions = useMemo(
    () => (genre && !GENRES.includes(genre) ? [genre, ...GENRES] : GENRES),
    [genre]
  );

  const handleFetchYouTube = async () => {
    if (!youtubeUrl.trim()) {
      setYtError('Please enter a YouTube URL or video ID.');
      return;
    }
    setFetchingYt(true);
    setYtError('');

    try {
      const res = await fetch(
        `/api/admin/youtube-meta?url=${encodeURIComponent(youtubeUrl.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? 'Failed to fetch YouTube metadata.');
      }

      setYtPreview(data);
      setYoutubeEmbedId(data.embedId ?? '');
      if (data.title) setTitle(data.title);
      if (data.artist) setArtist(data.artist);
      if (Array.isArray(data.featuredArtists)) {
        setFeaturedArtistsInput(data.featuredArtists.join(', '));
      }
      if (data.album) setAlbum(data.album);
      if (data.language) {
        setLanguage(matchOption(data.language, LANGUAGES, LANGUAGES[0]));
      }
      if (data.genre) {
        setGenre(matchOption(data.genre, GENRES, GENRES[0]));
      }
      if (data.language || data.genre) {
        const inferredCategory =
          data.language === 'Punjabi'
            ? 'Punjabi Songs'
            : data.language === 'Hindi'
              ? 'Hindi Songs'
              : data.language === 'Haryanvi'
                ? 'Haryanvi'
                : data.language === 'English'
                  ? 'English'
                  : CATEGORIES[0];
        setCategory(inferredCategory);
      }
      if (data.releaseYear) setReleaseYear(String(data.releaseYear));
      if (data.recordLabel) setRecordLabel(data.recordLabel);
      if (data.description) setDescription(data.description);
      if (data.thumbnail) setThumbnail(data.thumbnail);
      if (data.thumbnailAlt) setThumbnailAlt(data.thumbnailAlt);

      // Initialize default slugs if still empty
      const baseSlug = slugify(
        `${data.title || ''} ${data.artist || ''}`.trim()
      );
      if (baseSlug) {
        if (!mp3Slug) setMp3Slug(`${baseSlug}-mp3`);
        if (!mp4Slug) setMp4Slug(`${baseSlug}-mp4`);
      }
    } catch (err) {
      setYtError(
        err instanceof Error ? err.message : 'Failed to fetch YouTube metadata.'
      );
    } finally {
      setFetchingYt(false);
    }
  };

  const handleCheckRights = async () => {
    setCheckingRights(true);
    setRightsError('');
    setRightsResult(null);

    try {
      const combinedLicense = `[Download Permission: ${downloadPermission}]\n${licenseInfo}`.trim();
      const sourceUrl = mp3Url.trim() || mp4Url.trim() || youtubeUrl.trim();
      const res = await fetch('/api/admin/check-rights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          licenseInfo: combinedLicense,
          sourceUrl: sourceUrl || 'https://melodx.com',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? 'Rights check failed.');
      }
      setRightsResult(data);
    } catch (err) {
      setRightsError(
        err instanceof Error ? err.message : 'Rights check failed.'
      );
    } finally {
      setCheckingRights(false);
    }
  };

  const handleGenerateSeo = async () => {
    if (!title.trim() || !artist.trim()) {
      setSeoError('Song Title and Artist Name (Step 2) are required to generate SEO.');
      return;
    }
    setGeneratingSeo(true);
    setSeoError('');

    try {
      const res = await fetch('/api/admin/generate-seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          artist: artist.trim(),
          album: album.trim() || undefined,
          genre: genre || undefined,
          language: language || undefined,
          category: category || undefined,
          thumbnail: thumbnail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? 'Failed to generate SEO content.');
      }

      if (data.seoTitleMp3) setSeoTitleMp3(data.seoTitleMp3);
      if (data.seoTitleMp4) setSeoTitleMp4(data.seoTitleMp4);
      if (data.metaDescMp3) setMetaDescMp3(data.metaDescMp3);
      if (data.metaDescMp4) setMetaDescMp4(data.metaDescMp4);
      if (data.h1Mp3) setH1Mp3(data.h1Mp3);
      if (data.h1Mp4) setH1Mp4(data.h1Mp4);
      if (data.mp3Slug) setMp3Slug(slugify(data.mp3Slug));
      if (data.mp4Slug) setMp4Slug(slugify(data.mp4Slug));
      if (data.introMp3) setIntroMp3(data.introMp3);
      if (data.introMp4) setIntroMp4(data.introMp4);
      if (data.thumbnailAlt && !thumbnailAlt.trim()) {
        setThumbnailAlt(data.thumbnailAlt);
      }
    } catch (err) {
      setSeoError(
        err instanceof Error ? err.message : 'Failed to generate SEO content.'
      );
    } finally {
      setGeneratingSeo(false);
    }
  };

  const autoSlugifyAll = () => {
    const base = slugify(`${title} by ${artist}`) || slugify(title) || 'song';
    setMp3Slug(`${base}-mp3`);
    setMp4Slug(`${base}-mp4`);
  };

  const handleSave = async () => {
    if (!title.trim() || !artist.trim()) {
      setSaveError('Title and Artist Name are required (see Step 2).');
      return;
    }

    if (mp3Url.trim() && !mp3Check.validFormat) {
      setSaveError(`MP3 URL error: ${mp3Check.reason}`);
      return;
    }
    if (mp4Url.trim() && !mp4Check.validFormat) {
      setSaveError(`MP4 URL error: ${mp4Check.reason}`);
      return;
    }

    setSaving(true);
    setSaveError('');

    const combinedLicense = licenseInfo.trim()
      ? `[Download Permission: ${downloadPermission}]\n${licenseInfo.trim()}`
      : `[Download Permission: ${downloadPermission}]`;

    const payload = {
      title: title.trim(),
      artist: artist.trim(),
      featuredArtists: featuredArtistsArray,
      album: album.trim() || null,
      category: category || null,
      language: language || null,
      genre: genre || null,
      releaseYear: releaseYear ? Number(releaseYear) : null,
      recordLabel: recordLabel.trim() || null,
      description: description.trim() || null,
      thumbnail: thumbnail.trim() || null,
      thumbnailAlt: thumbnailAlt.trim() || null,
      youtubeUrl: youtubeUrl.trim() || null,
      youtubeEmbedId: youtubeEmbedId.trim() || null,
      mp3Url: mp3Url.trim() || null,
      mp4Url: mp4Url.trim() || null,
      mp3Available,
      mp4Available,
      mp3Slug: mp3Slug.trim() ? slugify(mp3Slug) : null,
      mp4Slug: mp4Slug.trim() ? slugify(mp4Slug) : null,
      licenseInfo: combinedLicense,
      seoTitleMp3: seoTitleMp3.trim() || null,
      seoTitleMp4: seoTitleMp4.trim() || null,
      metaDescMp3: metaDescMp3.trim() || null,
      metaDescMp4: metaDescMp4.trim() || null,
      h1Mp3: h1Mp3.trim() || null,
      h1Mp4: h1Mp4.trim() || null,
      introMp3: introMp3.trim() || null,
      introMp4: introMp4.trim() || null,
      status,
    };

    try {
      const endpoint =
        mode === 'edit' && initialData?.id
          ? `/api/admin/content/${initialData.id}`
          : '/api/admin/content';
      const method = mode === 'edit' ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? 'Failed to save song.');
      }

      router.push('/admin/content');
      router.refresh();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save song.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <Link
            href="/admin/content"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white mb-2 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Content
          </Link>
          <h1 className="text-2xl font-bold text-white">
            {mode === 'edit' ? `Edit: ${initialData?.title ?? 'Song'}` : 'Add New Content'}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Import metadata from YouTube, verify media rights, generate Gemini SEO, and publish.
          </p>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const isCurrent = step === s.id;
          const isCompleted = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition ${
                isCurrent
                  ? 'bg-indigo-500/20 border-indigo-500 text-white shadow'
                  : isCompleted
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white hover:border-white/20'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                  isCurrent
                    ? 'bg-indigo-500 text-white'
                    : isCompleted
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-white/5 text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider opacity-70">
                  Step {s.id}
                </p>
                <p className="text-xs font-medium truncate">{s.title}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Step Card */}
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 space-y-6">
        {/* ────────── STEP 1: YOUTUBE URL ────────── */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Step 1: Import from YouTube
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Paste a YouTube watch, youtu.be, shorts, or embed URL to extract metadata via YouTube Data API & Gemini AI.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="flex-1 px-4 py-3 bg-slate-950 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              />
              <button
                type="button"
                onClick={handleFetchYouTube}
                disabled={fetchingYt}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow transition"
              >
                {fetchingYt ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Fetching Metadata…
                  </>
                ) : (
                  <>
                    <Youtube className="w-4 h-4" />
                    Fetch Metadata
                  </>
                )}
              </button>
            </div>

            {ytError && (
              <div className="flex items-start gap-2.5 p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>{ytError}</span>
              </div>
            )}

            {ytPreview && (
              <div className="bg-slate-950 border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  Metadata retrieved and mapped to Step 2
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {ytPreview.thumbnail && (
                    <img
                      src={ytPreview.thumbnail}
                      alt={ytPreview.thumbnailAlt || ytPreview.title}
                      className="w-full aspect-video rounded-xl object-cover border border-white/10"
                    />
                  )}
                  <div className="md:col-span-2 space-y-2 text-sm">
                    <h3 className="text-white font-semibold text-base">
                      {ytPreview.rawTitle || ytPreview.title}
                    </h3>
                    {ytPreview.channelTitle && (
                      <p className="text-slate-400 text-xs">
                        Channel: {ytPreview.channelTitle} · Embed ID:{' '}
                        <code className="text-indigo-400">{ytPreview.embedId}</code>
                      </p>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 text-xs">
                      <div className="bg-white/5 rounded-lg p-2">
                        <span className="text-slate-500 block">Artist</span>
                        <span className="text-white">{ytPreview.artist || '—'}</span>
                      </div>
                      <div className="bg-white/5 rounded-lg p-2">
                        <span className="text-slate-500 block">Language</span>
                        <span className="text-white">{ytPreview.language || '—'}</span>
                      </div>
                      <div className="bg-white/5 rounded-lg p-2">
                        <span className="text-slate-500 block">Genre</span>
                        <span className="text-white">{ytPreview.genre || '—'}</span>
                      </div>
                      <div className="bg-white/5 rounded-lg p-2">
                        <span className="text-slate-500 block">Album</span>
                        <span className="text-white">{ytPreview.album || '—'}</span>
                      </div>
                      <div className="bg-white/5 rounded-lg p-2">
                        <span className="text-slate-500 block">Year</span>
                        <span className="text-white">{ytPreview.releaseYear ?? '—'}</span>
                      </div>
                      <div className="bg-white/5 rounded-lg p-2">
                        <span className="text-slate-500 block">Label</span>
                        <span className="text-white">{ytPreview.recordLabel || '—'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <p className="text-xs text-slate-500">
              Don&apos;t have a YouTube link? You can click Next to enter song details manually.
            </p>
          </div>
        )}

        {/* ────────── STEP 2: SONG DETAILS ────────── */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Step 2: Song Details
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Review and refine song metadata before configuring media and SEO.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Song Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Kesariya"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Artist Name *
                </label>
                <input
                  type="text"
                  required
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  placeholder="e.g. Arijit Singh"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Featured Artists (comma-separated)
                </label>
                <input
                  type="text"
                  value={featuredArtistsInput}
                  onChange={(e) => setFeaturedArtistsInput(e.target.value)}
                  placeholder="e.g. Shilpa Rao, Pritam"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Album Name
                </label>
                <input
                  type="text"
                  value={album}
                  onChange={(e) => setAlbum(e.target.value)}
                  placeholder="e.g. Brahmastra"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {languageOptions.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Genre
                </label>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {genreOptions.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Release Year
                  </label>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    value={releaseYear}
                    onChange={(e) => setReleaseYear(e.target.value)}
                    placeholder="2024"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Record Label
                  </label>
                  <input
                    type="text"
                    value={recordLabel}
                    onChange={(e) => setRecordLabel(e.target.value)}
                    placeholder="e.g. T-Series"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Song Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write a natural description of the track…"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Thumbnail URL
                </label>
                <input
                  type="url"
                  value={thumbnail}
                  onChange={(e) => setThumbnail(e.target.value)}
                  placeholder="https://i.ytimg.com/vi/.../maxresdefault.jpg"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <span className="block text-xs font-medium text-slate-300 mb-1.5">
                  Preview
                </span>
                {thumbnail ? (
                  <img
                    src={thumbnail}
                    alt={thumbnailAlt || title || 'Thumbnail preview'}
                    className="w-full aspect-video object-cover rounded-xl border border-white/10 bg-slate-950"
                  />
                ) : (
                  <div className="w-full aspect-video rounded-xl border border-dashed border-white/15 flex items-center justify-center text-xs text-slate-500">
                    No thumbnail
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ────────── STEP 3: MEDIA & RIGHTS ────────── */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Step 3: Media URLs & Rights Check
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Provide authorized CDN download URLs (validated against{' '}
                <code className="text-indigo-400">ALLOWED_CDN_HOSTS</code>) and verify license rights with Gemini.
              </p>
            </div>

            {/* MP3 */}
            <div className="bg-slate-950 border border-white/10 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-semibold text-white">
                  MP3 Audio Configuration
                </span>
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={mp3Available}
                    onChange={(e) => setMp3Available(e.target.checked)}
                    className="w-4 h-4 rounded border-white/20 bg-slate-900 text-indigo-500 focus:ring-indigo-500"
                  />
                  MP3 Available
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Authorized MP3 URL
                </label>
                <input
                  type="url"
                  value={mp3Url}
                  onChange={(e) => {
                    setMp3Url(e.target.value);
                    if (e.target.value.trim() && !mp3Available) {
                      setMp3Available(true);
                    }
                  }}
                  placeholder="https://cdn.melodx.com/audio/song.mp3"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {mp3Url.trim() && (
                  <p
                    className={`mt-1.5 text-xs flex items-center gap-1.5 ${
                      mp3Check.allowlisted ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {mp3Check.allowlisted ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Allowlisted CDN host verified
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" /> {mp3Check.reason}
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>

            {/* MP4 */}
            <div className="bg-slate-950 border border-white/10 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-semibold text-white">
                  MP4 Video Configuration
                </span>
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={mp4Available}
                    onChange={(e) => setMp4Available(e.target.checked)}
                    className="w-4 h-4 rounded border-white/20 bg-slate-900 text-violet-500 focus:ring-violet-500"
                  />
                  MP4 Available
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Authorized MP4 URL
                </label>
                <input
                  type="url"
                  value={mp4Url}
                  onChange={(e) => {
                    setMp4Url(e.target.value);
                    if (e.target.value.trim() && !mp4Available) {
                      setMp4Available(true);
                    }
                  }}
                  placeholder="https://cdn.melodx.com/video/song.mp4"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {mp4Url.trim() && (
                  <p
                    className={`mt-1.5 text-xs flex items-center gap-1.5 ${
                      mp4Check.allowlisted ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {mp4Check.allowlisted ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Allowlisted CDN host verified
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" /> {mp4Check.reason}
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>

            {/* License & Download Permission */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Download Permission
                </label>
                <select
                  value={downloadPermission}
                  onChange={(e) => setDownloadPermission(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {PERMISSIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  License Information
                </label>
                <textarea
                  rows={3}
                  value={licenseInfo}
                  onChange={(e) => setLicenseInfo(e.target.value)}
                  placeholder="Enter license details, Creative Commons link, or label authorization notes…"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Check Rights button */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <button
                type="button"
                onClick={handleCheckRights}
                disabled={checkingRights}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-medium rounded-xl transition disabled:opacity-50"
              >
                {checkingRights ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Checking Rights with Gemini…
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-indigo-400" />
                    Check Rights
                  </>
                )}
              </button>
              <span className="text-xs text-slate-500">
                Informational AI screening only — not legal advice.
              </span>
            </div>

            {rightsError && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm">
                {rightsError}
              </div>
            )}

            {rightsResult && (
              <div className="bg-slate-950 border border-white/10 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase tracking-wider text-slate-400">
                    Risk Level:
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                      rightsResult.riskLevel === 'low'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : rightsResult.riskLevel === 'high'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {rightsResult.riskLevel}
                  </span>
                </div>

                {rightsResult.warnings.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-amber-300 mb-1">
                      Warning Flags:
                    </p>
                    <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                      {rightsResult.warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {rightsResult.suggestions.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-indigo-300 mb-1">
                      Suggestions:
                    </p>
                    <ul className="list-disc list-inside text-xs text-slate-400 space-y-1">
                      {rightsResult.suggestions.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ────────── STEP 4: SEO ────────── */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Step 4: Gemini AI SEO Optimization
                </h2>
                <p className="text-slate-400 text-sm mt-1">
                  Auto-generate titles, descriptions, slugs, H1 headings, and page intros for both MP3 and MP4 landing pages.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={autoSlugifyAll}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-xs font-medium rounded-xl transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Auto-Slugify
                </button>
                <button
                  type="button"
                  onClick={handleGenerateSeo}
                  disabled={generatingSeo}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl shadow transition"
                >
                  {generatingSeo ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating SEO…
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      Generate SEO
                    </>
                  )}
                </button>
              </div>
            </div>

            {seoError && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm">
                {seoError}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* MP3 SEO */}
              <div className="bg-slate-950 border border-indigo-500/20 rounded-xl p-4 space-y-4">
                <h3 className="text-sm font-semibold text-indigo-400">
                  MP3 Page SEO
                </h3>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    SEO Title MP3
                  </label>
                  <input
                    type="text"
                    value={seoTitleMp3}
                    onChange={(e) => setSeoTitleMp3(e.target.value)}
                    placeholder="Kesariya by Arijit Singh MP3 Download"
                    className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label className="font-medium text-slate-300">
                      Meta Description MP3
                    </label>
                    <span
                      className={
                        metaDescMp3.length > 150
                          ? 'text-red-400'
                          : 'text-slate-400'
                      }
                    >
                      {metaDescMp3.length}/150
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={metaDescMp3}
                    onChange={(e) => setMetaDescMp3(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    H1 MP3
                  </label>
                  <input
                    type="text"
                    value={h1Mp3}
                    onChange={(e) => setH1Mp3(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    MP3 Slug
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">/song/</span>
                    <input
                      type="text"
                      value={mp3Slug}
                      onChange={(e) => setMp3Slug(slugify(e.target.value))}
                      placeholder="kesariya-by-arijit-singh-mp3"
                      className="flex-1 px-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Intro MP3
                  </label>
                  <textarea
                    rows={3}
                    value={introMp3}
                    onChange={(e) => setIntroMp3(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* MP4 SEO */}
              <div className="bg-slate-950 border border-violet-500/20 rounded-xl p-4 space-y-4">
                <h3 className="text-sm font-semibold text-violet-400">
                  MP4 Page SEO
                </h3>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    SEO Title MP4
                  </label>
                  <input
                    type="text"
                    value={seoTitleMp4}
                    onChange={(e) => setSeoTitleMp4(e.target.value)}
                    placeholder="Kesariya by Arijit Singh MP4 Video Download"
                    className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label className="font-medium text-slate-300">
                      Meta Description MP4
                    </label>
                    <span
                      className={
                        metaDescMp4.length > 150
                          ? 'text-red-400'
                          : 'text-slate-400'
                      }
                    >
                      {metaDescMp4.length}/150
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={metaDescMp4}
                    onChange={(e) => setMetaDescMp4(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    H1 MP4
                  </label>
                  <input
                    type="text"
                    value={h1Mp4}
                    onChange={(e) => setH1Mp4(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    MP4 Slug
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">/video/</span>
                    <input
                      type="text"
                      value={mp4Slug}
                      onChange={(e) => setMp4Slug(slugify(e.target.value))}
                      placeholder="kesariya-by-arijit-singh-mp4"
                      className="flex-1 px-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Intro MP4
                  </label>
                  <textarea
                    rows={3}
                    value={introMp4}
                    onChange={(e) => setIntroMp4(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </div>
            </div>

            {/* Thumbnail Alt Text (Gemini Vision) */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Thumbnail Alt Text (Gemini Vision)
              </label>
              <input
                type="text"
                value={thumbnailAlt}
                onChange={(e) => setThumbnailAlt(e.target.value)}
                placeholder="Descriptive SEO alt text for the song thumbnail"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-white/15 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}

        {/* ────────── STEP 5: REVIEW & PUBLISH ────────── */}
        {step === 5 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Step 5: Review & Publish
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Preview how both MP3 and MP4 pages will appear before saving.
              </p>
            </div>

            {/* Summary Header */}
            <div className="flex flex-col sm:flex-row gap-4 bg-slate-950 border border-white/10 rounded-xl p-4">
              {thumbnail && (
                <img
                  src={thumbnail}
                  alt={thumbnailAlt || title}
                  className="w-40 aspect-video object-cover rounded-lg flex-shrink-0"
                />
              )}
              <div className="space-y-1 text-sm">
                <h3 className="text-white font-bold text-lg">
                  {title || 'Untitled Song'}
                </h3>
                <p className="text-indigo-300">
                  {artist || 'Unknown Artist'}
                  {featuredArtistsArray.length > 0 &&
                    ` feat. ${featuredArtistsArray.join(', ')}`}
                </p>
                <div className="flex flex-wrap gap-2 pt-1 text-xs text-slate-400">
                  <span>{category}</span>
                  <span>·</span>
                  <span>{language}</span>
                  <span>·</span>
                  <span>{genre}</span>
                  {releaseYear && (
                    <>
                      <span>·</span>
                      <span>{releaseYear}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Preview cards for MP3 and MP4 pages */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* MP3 Page Preview */}
              <div className="bg-slate-950 border border-indigo-500/30 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                    MP3 Page Preview
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      mp3Available
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {mp3Available ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                <p className="text-xs text-emerald-400 truncate flex items-center gap-1">
                  <ExternalLink className="w-3 h-3" />
                  /song/{mp3Slug || slugify(`${title}-${artist}-mp3`) || 'song-mp3'}
                </p>
                <p className="text-indigo-300 font-medium text-sm">
                  {seoTitleMp3 || `${title} by ${artist} MP3 Download`}
                </p>
                <p className="text-xs text-slate-400 line-clamp-2">
                  {metaDescMp3 || description || 'No meta description set.'}
                </p>
                <div className="pt-2 border-t border-white/10">
                  <p className="text-xs font-semibold text-white">
                    {h1Mp3 || `${title} MP3 Download`}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-3">
                    {introMp3 || 'No intro text set.'}
                  </p>
                </div>
              </div>

              {/* MP4 Page Preview */}
              <div className="bg-slate-950 border border-violet-500/30 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
                    MP4 Page Preview
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      mp4Available
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {mp4Available ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                <p className="text-xs text-emerald-400 truncate flex items-center gap-1">
                  <ExternalLink className="w-3 h-3" />
                  /video/{mp4Slug || slugify(`${title}-${artist}-mp4`) || 'song-mp4'}
                </p>
                <p className="text-violet-300 font-medium text-sm">
                  {seoTitleMp4 || `${title} by ${artist} MP4 Download`}
                </p>
                <p className="text-xs text-slate-400 line-clamp-2">
                  {metaDescMp4 || description || 'No meta description set.'}
                </p>
                <div className="pt-2 border-t border-white/10">
                  <p className="text-xs font-semibold text-white">
                    {h1Mp4 || `${title} MP4 Download`}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-3">
                    {introMp4 || 'No intro text set.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Publication status selector */}
            <div className="bg-slate-950 border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <label className="block text-sm font-semibold text-white">
                  Publication Status
                </label>
                <p className="text-xs text-slate-400">
                  Choose whether to save as Draft or publish immediately.
                </p>
              </div>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target.value as 'DRAFT' | 'PUBLISHED' | 'UNLISTED'
                  )
                }
                className="px-4 py-2.5 bg-slate-900 border border-white/15 rounded-xl text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="UNLISTED">Unlisted</option>
              </select>
            </div>

            {saveError && (
              <div className="flex items-start gap-2.5 p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>{saveError}</span>
              </div>
            )}
          </div>
        )}

        {/* Footer Step Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none text-sm font-medium text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(5, s + 1))}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold text-white transition"
            >
              Next Step
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 disabled:opacity-50 text-sm font-semibold text-white shadow-lg transition"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  {mode === 'edit' ? 'Update Content' : 'Save Content'}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
