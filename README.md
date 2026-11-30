# MelodX

**MelodX** is an AI-assisted, SEO-first music and music-video discovery & authorized download platform built with **Next.js 14 (App Router)**, **TypeScript**, **PostgreSQL (Prisma)**, **NextAuth.js**, and **Google Gemini AI**.

---

## 1. Project Overview & Features

MelodX provides dedicated, search-engine-optimized landing pages for both MP3 audio tracks (`/song/[slug]`) and HD MP4 music videos (`/video/[slug]`), backed by an AI-powered editorial workflow for catalog curation, metadata enrichment, and authorized CDN delivery.

### Key Features
- **Dual-Format Catalog Pages**: Separate, deeply optimized MP3 (`/song/[mp3Slug]`) and MP4 (`/video/[mp4Slug]`) detail pages with embedded YouTube previews, HTML5 audio playback, format specs, and related tracks.
- **Discovery Feeds**: Dedicated browse surfaces for `/latest`, `/trending`, `/popular`, `/category/[slug]`, `/artist/[slug]`, and AI-enhanced `/search`.
- **Google Gemini AI Workflow**: Six specialized Gemini 1.5 Pro and Flash pipelines covering YouTube metadata parsing, SEO generation, thumbnail vision QA, low-latency search enhancement, recommendations, and rights risk flagging.
- **Secure Admin Dashboard**: Protected by NextAuth.js middleware (`/admin/*`) with a 5-step content publishing wizard, analytics dashboard (`/admin/analytics`), and full CRUD content management.
- **Authorized CDN Download Architecture**: Zero-byte server proxying—validates URLs against an explicit `ALLOWED_CDN_HOSTS` allowlist, enforces per-IP rate limiting, increments counters non-blockingly, and issues a `302` redirect directly to the authorized CDN asset.
- **Comprehensive Technical SEO**: Dynamic `sitemap.xml`, segmented `/api/sitemap/songs` and `/api/sitemap/videos` XML sitemaps, `robots.txt`, dynamic `/og` Open Graph images (`next/og`), JSON-LD `StructuredData`, and draft `noindex` protection.
- **Dark / Light Mode UI**: Responsive Tailwind CSS interface with system-aware theme switching via `next-themes`.

---

## 2. Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 14 (App Router) | Server Components, Route Handlers, Metadata API, Dynamic OG Images |
| **Language** | TypeScript 5 | End-to-end type safety across DB, API routes, and UI |
| **Styling** | Tailwind CSS + `lucide-react` + `next-themes` | Responsive design system, icons, dark/light theming |
| **Database & ORM** | PostgreSQL + Prisma 5 | Relational schema for Songs, Artists, Categories, and analytics |
| **Authentication** | NextAuth.js v4 (`CredentialsProvider`) | JWT session management and route protection via `src/middleware.ts` |
| **AI Engine** | Google Gemini (`@google/generative-ai`) | Gemini 1.5 Pro & 1.5 Flash for SEO, parsing, vision QA, search & ranking |
| **YouTube Integration** | YouTube Data API v3 (`googleapis`) | Automated ingestion of titles, descriptions, channels, and thumbnails |
| **Caching / Rate Limit** | Redis (`ioredis`, optional) | Download rate limiting (falls back to in-memory store when omitted) |
| **Validation** | Zod | Strict request payload validation across Admin API routes |
| **Image Processing** | `sharp` + `next/og` | Optimized image handling and Edge Open Graph card rendering |

---

## 3. Gemini AI Integration Overview (6 Use Cases)

All AI utilities live under `src/lib/gemini/` and run strictly server-side using `GEMINI_API_KEY`:

| # | Module | Model | Use Case |
| :--- | :--- | :--- | :--- |
| 1 | `src/lib/gemini/seo-generator.ts` | `gemini-1.5-pro` | **`generateSeoContent()`** — Generates 10 tailored SEO fields per track (`seoTitleMp3`, `seoTitleMp4`, `metaDescMp3`, `metaDescMp4`, `h1Mp3`, `h1Mp4`, `mp3Slug`, `mp4Slug`, `introMp3`, `introMp4`) with automatic deterministic fallbacks. |
| 2 | `src/lib/gemini/metadata-parser.ts` | `gemini-1.5-flash` | **`parseYouTubeMetadata()`** — Extracts clean structured fields (`artist`, `featuredArtists[]`, `album`, `genre`, `language`, `releaseYear`, `recordLabel`) from noisy YouTube video titles and descriptions. |
| 3 | `src/lib/gemini/image-analyzer.ts` | `gemini-1.5-flash` (Vision) | **`analyzeThumbnail()`** — Fetches a thumbnail image, evaluates visual quality (`1–10` score), flags watermarks/blur/low-res warnings, and writes SEO-ready `altText` (`<= 125` chars). |
| 4 | `src/lib/gemini/search-enhancer.ts` | `gemini-1.5-flash` | **`enhanceSearchQuery()`** — Normalizes typos, extracts implied filters (`language`, `genre`, `year`), and suggests `didYouMean` corrections under a hard **400ms timeout** (`Promise.race`). |
| 5 | `src/lib/gemini/recommender.ts` | `gemini-1.5-pro` | **`rankRelatedSongs()`** — Semantically ranks up to 20 candidate tracks by genre, mood, language, artist style, and era to power "Related Songs" sections. |
| 6 | `src/lib/gemini/rights-checker.ts` | `gemini-1.5-flash` | **`checkRightsInfo()`** — Inspects license notes and source URLs to surface informational risk flags (`low` / `medium` / `high`), warnings, and review suggestions before publishing (informational aid only, not legal advice). |

---

## 4. Prerequisites

Ensure the following tools are available in your environment:

- **Node.js** `18+` (`20+` recommended, see `engines` in `package.json`)
- **npm** `9+` (bundled with Node.js)
- **PostgreSQL** `14+` (local instance or hosted via Supabase / Neon / Railway)
- **Redis** `6+` *(optional — used for distributed rate limiting; falls back gracefully to in-memory limiting in local development)*
- **API Keys**:
  - Google Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)
  - YouTube Data API v3 key from [Google Cloud Console](https://console.cloud.google.com/apis/library/youtube.googleapis.com)

---

## 5. Installation

### Quick Setup (Automated Scripts)

You can run the bundled setup script for your OS:

**Linux / macOS (Bash):**
```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

**Windows (PowerShell):**
```powershell
.\scripts\setup.ps1
```

### Manual Step-by-Step Setup

1. **Clone or download the repository:**
   ```bash
   git clone https://github.com/your-org/melodx.git
   cd melodx
   ```

2. **Create your local environment file:**
   ```bash
   cp .env.example .env.local
   ```
   *(PowerShell: `Copy-Item .env.example .env.local`)*

3. **Fill in environment variables** in `.env.local` (see [Environment Variables Reference](#6-environment-variables-reference)).

4. **Install dependencies:**
   ```bash
   npm install
   ```

5. **Run Prisma migrations and generate the client:**
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

6. **Seed the database with sample Punjabi & Hindi catalog items:**
   ```bash
   npx prisma db seed
   ```

7. **Start the development server:**
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) to view the public site, or [http://localhost:3000/admin/login](http://localhost:3000/admin/login) for the admin portal.

---

## 6. Environment Variables Reference

| Variable | Required | Description | Example |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma ORM | `postgresql://postgres:pass@localhost:5432/melodx?schema=public` |
| `NEXTAUTH_SECRET` | Yes | Secret key used to sign/encrypt NextAuth JWT tokens (`openssl rand -base64 32`) | `k8x9P2vQ...32charRandomSecret` |
| `NEXTAUTH_URL` | Yes | Canonical base URL of the Next.js app for NextAuth callbacks | `http://localhost:3000` |
| `ADMIN_USERNAME` | Yes | Username checked by the NextAuth `CredentialsProvider` for `/admin/login` | `admin` |
| `ADMIN_PASSWORD` | Yes | Admin password (plain text for local dev, or bcrypt `$2...` hash for production) | `$2a$12$...` or `strong-dev-password` |
| `GEMINI_API_KEY` | Yes | Google Gemini API key powering all 6 `src/lib/gemini/*` modules | `AIzaSyD...` |
| `YOUTUBE_API_KEY` | Yes | YouTube Data API v3 key used to fetch video metadata and thumbnails | `AIzaSyC...` |
| `REDIS_URL` | Optional | Redis connection URI (`ioredis`) for rate limiting across instances | `redis://localhost:6379` |
| `ALLOWED_CDN_HOSTS` | Yes | Comma-separated allowlist of HTTPS hostnames permitted for downloads | `cdn.melodx.com,media.melodx.com` |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public canonical URL used in sitemaps, OG tags, JSON-LD, and `robots.txt` | `https://melodx.com` |
| `NEXT_PUBLIC_SITE_NAME` | Yes | Brand name rendered in page titles, metadata, and OG cards | `MelodX` |

---

## 7. Project Structure

```text
melodx/
├── prisma/
│   ├── schema.prisma                # PostgreSQL models: Song, Artist, Category, Status enum
│   └── seed.ts                      # Seeds 5 artists, 4 categories, and 10 realistic songs
├── scripts/
│   ├── setup.sh                     # Bash automated setup script (Linux / macOS)
│   └── setup.ps1                    # PowerShell automated setup script (Windows)
├── src/
│   ├── middleware.ts                # NextAuth route guard for /admin/* and /api/admin/*
│   ├── app/
│   │   ├── globals.css              # Tailwind CSS + indigo/violet light & dark variables
│   │   ├── layout.tsx               # Root layout with Inter font, ThemeProvider, Navbar, Footer
│   │   ├── page.tsx                 # Homepage (Hero search, Trending, Latest, MP3/MP4 grids)
│   │   ├── robots.ts                # Dynamic robots.txt (/admin & /api/download disallowed)
│   │   ├── sitemap.ts               # Dynamic sitemap.xml with DB query + mock fallback
│   │   ├── og/
│   │   │   └── route.tsx            # Edge ImageResponse generator (1200x630 OG cards)
│   │   ├── song/[slug]/page.tsx     # Dedicated MP3 download & audio preview page
│   │   ├── video/[slug]/page.tsx    # Dedicated MP4 music video & YouTube embed page
│   │   ├── admin/
│   │   │   ├── layout.tsx           # Admin sidebar shell & responsive navigation
│   │   │   ├── login/page.tsx       # NextAuth credentials login screen
│   │   │   ├── dashboard/page.tsx   # KPI stats & recently published songs table
│   │   │   ├── analytics/page.tsx   # Download & page-view analytics breakdown
│   │   │   └── content/             # Content list, multi-step New wizard, and Edit form
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts  # NextAuth credentials & JWT config
│   │       ├── download/route.ts    # Allowlist-validated, rate-limited 302 download redirect
│   │       ├── sitemap/
│   │       │   ├── songs/route.ts   # Dedicated XML sitemap for published MP3 pages
│   │       │   └── videos/route.ts  # Dedicated XML sitemap for published MP4 pages
│   │       └── admin/               # Protected admin endpoints (youtube-meta, generate-seo, check-rights, content)
│   ├── components/
│   │   ├── download/                # DownloadButton & DownloadManager
│   │   ├── layout/                  # Navbar, Footer, Breadcrumb
│   │   ├── seo/
│   │   │   ├── MetaTags.tsx         # Open Graph, Twitter Card, and canonical tag helper
│   │   │   └── StructuredData.tsx   # JSON-LD script generator (MusicRecording, VideoObject, etc.)
│   │   ├── song/                    # SongCard, SongGrid
│   │   ├── video/                   # VideoCard
│   │   └── ui/                      # Badge, Button, Card, SearchBar, SkeletonCard
│   └── lib/
│       ├── db/
│       │   └── prisma.ts            # HMR-safe PrismaClient singleton
│       ├── gemini/                  # client, seo-generator, metadata-parser, image-analyzer, search-enhancer, recommender, rights-checker
│       ├── youtube/
│       │   └── metadata.ts          # YouTube URL ID extractor & Data API v3 fetcher
│       └── utils/
│           ├── seo.ts               # buildSongMetadata, buildCategoryMetadata, buildArtistMetadata, truncateDescription
│           ├── slug.ts              # Transliterating slugify & uniqueSlug utilities
│           └── validators.ts        # HTTPS CDN allowlist validator & YouTube URL validators
├── .env.example                     # Environment variable template
├── next.config.mjs                  # Standalone output, remote image patterns, security headers
├── tailwind.config.ts               # Indigo/violet palette & class-based dark mode
└── package.json                     # Dependencies and npm scripts
```

---

## 8. Admin Usage Guide

1. **Log in to the Admin Portal**
   - Navigate to `/admin/login`.
   - Authenticate with `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
   - Unauthenticated requests to `/admin/*` or `/api/admin/*` are automatically intercepted by `src/middleware.ts`.

2. **Add New Content Workflow (`/admin/content/new`)**
   - **Step 1 — YouTube URL Ingestion**: Paste any YouTube link (`watch?v=`, `youtu.be/`, `shorts/`, `embed/`, or bare video ID) and click **Fetch Metadata**. MelodX calls the YouTube Data API v3 and passes the raw title/description through Gemini Flash (`parseYouTubeMetadata`) to pre-fill structured fields.
   - **Step 2 — Song Details**: Review or edit Title, Artist, Featured Artists, Album, Category, Language, Genre, Release Year, Record Label, Description, and Thumbnail URL.
   - **Step 3 — Media & Rights**: Enter the authorized CDN MP3/MP4 URLs (validated against `ALLOWED_CDN_HOSTS`), toggle availability, provide license details, and run **Check Rights** (Gemini Flash) to surface any licensing warnings.
   - **Step 4 — AI SEO Generation**: Click **Generate SEO** to run Gemini Pro (`generateSeoContent`) and Gemini Vision (`analyzeThumbnail`), populating MP3/MP4 titles, meta descriptions, H1 headings, slugs, introductory copy, and image alt text.
   - **Step 5 — Review & Publish**: Preview both `/song/[mp3Slug]` and `/video/[mp4Slug]`, choose `DRAFT` or `PUBLISHED`, and save.

---

## 9. Download System Architecture

MelodX **never proxies media bytes through the Next.js server**, eliminating server bandwidth bottlenecks and avoiding unauthorized media re-hosting:

1. Users click a download button on `/song/[mp3Slug]` or `/video/[mp4Slug]`, which calls `GET /api/download?url=<encoded_cdn_url>&type=mp3|mp4&id=<song_id>`.
2. **Fail-Closed Allowlist Check**: `isAllowedCdnUrl()` (`src/lib/utils/validators.ts`) verifies that the URL uses `https:` and that its hostname exactly matches or is a subdomain of an entry in `ALLOWED_CDN_HOSTS`. Any unrecognized host is rejected (`403`).
3. **Rate Limiting**: Enforces up to **10 downloads per IP per minute** (using Redis when `REDIS_URL` is configured, or an in-memory map fallback).
4. **Non-Blocking Analytics**: Fires an asynchronous increment for `mp3Downloads` or `mp4Downloads` on the `Song` record in PostgreSQL.
5. **302 Redirect**: Responds with an HTTP `302 Found` redirect straight to the authorized CDN URL so the client downloads directly from edge storage.

---

## 10. SEO Features

- **Dynamic Master Sitemap (`src/app/sitemap.ts`)**: Queries PostgreSQL for all `PUBLISHED` songs, categories, and artists (falling back gracefully to sample data when DB is offline) and assigns tailored priorities (`1.0` home, `0.9` feeds, `0.8` MP3/MP4 pages, `0.7` categories, `0.6` artists, `0.3` legal/static pages).
- **Segmented Media Sitemaps**: Dedicated XML endpoints at `/api/sitemap/songs` and `/api/sitemap/videos` for clean Search Console indexing diagnostics.
- **Crawler Rules (`src/app/robots.ts`)**: Permits public catalog pages while disallowing `/admin`, `/api/admin`, and `/api/download`, and declares the sitemap URL.
- **Dynamic Edge OG Images (`src/app/og/route.tsx`)**: Renders crisp `1200x630` social share cards on the fly at `/og?title=...&artist=...&type=mp3|mp4&thumbnail=...` featuring an indigo-to-violet gradient, MelodX branding, format badge, and track artwork.
- **JSON-LD Structured Data (`src/components/seo/StructuredData.tsx`)**: Emits XSS-safe Schema.org payloads for `MusicRecording`, `VideoObject`, `BreadcrumbList`, `WebSite` (with `SearchAction`), and `Organization`.
- **Metadata Helper Library (`src/lib/utils/seo.ts`)**: Provides `buildSongMetadata()`, `buildCategoryMetadata()`, `buildArtistMetadata()`, and word-boundary `truncateDescription()`, automatically setting `robots: noindex, nofollow` on `DRAFT`, `UNLISTED`, and `REMOVED` items.
- **MetaTags Component (`src/components/seo/MetaTags.tsx`)**: Standardized Open Graph, `summary_large_image` Twitter Cards, and canonical link injection.

---

## 11. Deployment Guide (Vercel + Supabase + Cloudflare)

1. **Database — Supabase (PostgreSQL)**
   - Create a new Supabase project and copy both the pooled connection string (`DATABASE_URL`) and direct URL if needed.
   - Push migrations from your local machine or CI:
     ```bash
     npx prisma migrate deploy
     ```
2. **CDN & Edge Media — Cloudflare (R2 + Custom Domain)**
   - Store authorized MP3/MP4 assets in a **Cloudflare R2** bucket attached to a custom domain (e.g. `cdn.melodx.com`).
   - Add `cdn.melodx.com` to `ALLOWED_CDN_HOSTS` in production environment variables.
   - Configure `Content-Disposition: attachment` headers or Cloudflare Transform Rules on download paths if you want browsers to force-save files on redirect.
3. **Application Hosting — Vercel**
   - Import the repository in Vercel (`next.config.mjs` already configures `output: "standalone"` and security headers).
   - Add all variables from Section 6 in **Project Settings → Environment Variables** (ensure `NEXTAUTH_URL` and `NEXT_PUBLIC_SITE_URL` point to your production `https://` domain, and `ADMIN_PASSWORD` uses a bcrypt hash).
   - Optionally attach **Upstash Redis** (`rediss://...`) as `REDIS_URL` for serverless-safe rate limiting.
   - Deploy and submit `https://yourdomain.com/sitemap.xml` (plus `/api/sitemap/songs` and `/api/sitemap/videos`) in Google Search Console.

---

## 12. DMCA / Copyright Notice

MelodX is designed to index and distribute **only** authorized, public-domain, Creative Commons, or label-approved audio and video assets hosted on allowlisted CDN origins (`ALLOWED_CDN_HOSTS`).

- No unauthorized media files are stored or proxied by the application server.
- Embedded video previews rely on official YouTube embeds (`youtubeEmbedId`).
- Admins are encouraged to run the built-in Gemini Rights Check before setting any entry to `PUBLISHED`.
- Copyright owners who believe a listing infringes their rights may submit a takedown request via the platform's `/dmca` page. Items set to `REMOVED` are immediately excluded from public pages and sitemaps.

---

## 13. License

This project is licensed under the **MIT License**. See the `LICENSE` file (or include the standard MIT license header) for full terms.
