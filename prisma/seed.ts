/**
 * prisma/seed.ts
 * Seed the MelodX database with 10 sample Punjabi/Hindi songs.
 *
 * Run with:  npm run db:seed
 */

import { PrismaClient, Status } from "@prisma/client";

const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ---------------------------------------------------------------------------
// Seed Data
// ---------------------------------------------------------------------------

const artistsData = [
  {
    name: "Sukha",
    slug: "sukha",
    bio: "Sukha is a rising Punjabi singer and songwriter known for modern Punjabi pop anthems and melodic street-pop releases.",
    image: "https://i.ytimg.com/vi/i9ZBe2jMj8E/hqdefault.jpg",
  },
  {
    name: "Arijit Singh",
    slug: "arijit-singh",
    bio: "Arijit Singh is one of India's most celebrated playback singers, known for his soulful voice and emotional depth.",
    image: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400",
  },
  {
    name: "Diljit Dosanjh",
    slug: "diljit-dosanjh",
    bio: "Diljit Dosanjh is a Punjabi-Canadian singer, actor, and television personality known for energetic Punjabi pop.",
    image: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400",
  },
  {
    name: "Shreya Ghoshal",
    slug: "shreya-ghoshal",
    bio: "Shreya Ghoshal is an Indian playback singer widely considered one of the greatest singers in Indian film music.",
    image: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=400",
  },
  {
    name: "AP Dhillon",
    slug: "ap-dhillon",
    bio: "AP Dhillon is a Punjabi-Canadian singer who blends R&B with Punjabi music, gaining worldwide acclaim.",
    image: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400",
  },
  {
    name: "Jubin Nautiyal",
    slug: "jubin-nautiyal",
    bio: "Jubin Nautiyal is a popular Bollywood playback singer known for his melodious voice.",
    image: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=400",
  },
  {
    name: "Harbhajan Mann",
    slug: "harbhajan-mann",
    bio: "Harbhajan Mann is a legendary Punjabi singer and actor celebrated for timeless Punjabi folk-pop classics.",
    image: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400",
  },
  {
    name: "Tulsi Kumar",
    slug: "tulsi-kumar",
    bio: "Tulsi Kumar is a chart-topping Indian playback singer known for romantic Bollywood and pop duets.",
    image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400",
  },
];

const categoriesData = [
  {
    name: "Bollywood",
    slug: "bollywood",
    description: "Hit songs from Hindi cinema and Bollywood films.",
  },
  {
    name: "Punjabi Pop",
    slug: "punjabi-pop",
    description: "Modern Punjabi pop music from India and the diaspora.",
  },
  {
    name: "Punjabi",
    slug: "punjabi",
    description: "Latest Punjabi MP3 tracks and HD music videos.",
  },
  {
    name: "Hindi",
    slug: "hindi",
    description: "Top Hindi chartbusters, indie singles, and acoustic melodies.",
  },
  {
    name: "Romantic",
    slug: "romantic",
    description: "Romantic melodies and love songs across languages.",
  },
  {
    name: "Party Anthems",
    slug: "party-anthems",
    description: "High-energy tracks for celebrations and dance floors.",
  },
  {
    name: "Bhangra",
    slug: "bhangra",
    description: "Traditional and modern Bhangra beats from Punjab.",
  },
  {
    name: "Haryanvi",
    slug: "haryanvi",
    description: "Popular Haryanvi folk and contemporary hits.",
  },
];

interface SongSeed {
  title: string;
  artistName: string;
  featuredArtists: string[];
  album: string;
  categoryName: string;
  language: string;
  genre: string;
  releaseYear: number;
  recordLabel: string;
  description: string;
  youtubeEmbedId: string;
  authorizedDownload?: boolean;
  status: Status;
}

const songsData: SongSeed[] = [
  {
    title: "Wang",
    artistName: "Sukha",
    featuredArtists: ["Manni Sandhu"],
    album: "Rumour Has It",
    categoryName: "Punjabi Pop",
    language: "Punjabi",
    genre: "Pop",
    releaseYear: 2026,
    recordLabel: "Collab Creations",
    description:
      "Wang is an upbeat 2026 Punjabi pop track by Sukha with music produced by Manni Sandhu from the EP Rumour Has It, released under Collab Creations and featuring Tanu Grewal in the official music video.",
    youtubeEmbedId: "i9ZBe2jMj8E",
    authorizedDownload: false,
    status: Status.PUBLISHED,
  },
  {
    title: "Kesariya",
    artistName: "Arijit Singh",
    featuredArtists: [],
    album: "Brahmastra",
    categoryName: "Bollywood",
    language: "Hindi",
    genre: "Romantic",
    releaseYear: 2022,
    recordLabel: "Sony Music India",
    description:
      "Kesariya is a soulful romantic track from the Bollywood blockbuster Brahmastra, composed by Pritam and sung by Arijit Singh. The song became a massive hit for its heartfelt lyrics and Arijit's emotive rendition.",
    youtubeEmbedId: "BddP6PYo2gs",
    status: Status.PUBLISHED,
  },
  {
    title: "Lover",
    artistName: "Diljit Dosanjh",
    featuredArtists: ["Sia"],
    album: "MoonChild Era",
    categoryName: "Punjabi Pop",
    language: "Punjabi",
    genre: "Pop",
    releaseYear: 2021,
    recordLabel: "T-Series",
    description:
      "Lover is a breezy Punjabi-English crossover track by Diljit Dosanjh featuring global pop star Sia. The song blends western pop production with Punjabi sensibilities for a unique sound.",
    youtubeEmbedId: "KLBtgOzNAgI",
    status: Status.PUBLISHED,
  },
  {
    title: "Tere Naal",
    artistName: "Tulsi Kumar",
    featuredArtists: ["Darshan Raval"],
    album: "Single",
    categoryName: "Romantic",
    language: "Hindi",
    genre: "Romantic Pop",
    releaseYear: 2021,
    recordLabel: "T-Series",
    description:
      "Tere Naal is a heartwarming Hindi romantic duet that became one of the most streamed love songs of 2021. The beautiful chemistry between Tulsi Kumar and Darshan Raval makes it a timeless listen.",
    youtubeEmbedId: "KLBtgOzNAgI",
    status: Status.PUBLISHED,
  },
  {
    title: "Brown Munde",
    artistName: "AP Dhillon",
    featuredArtists: ["Gurinder Gill", "Shinda Kahlon", "Gminxr"],
    album: "Brown Munde EP",
    categoryName: "Punjabi Pop",
    language: "Punjabi",
    genre: "Hip-Hop",
    releaseYear: 2020,
    recordLabel: "AP Dhillon Music",
    description:
      "Brown Munde became a global Punjabi anthem celebrating Punjabi identity and pride. AP Dhillon's international production style combined with hard-hitting Punjabi lyrics made it a worldwide sensation.",
    youtubeEmbedId: "VNs_cCtdbPc",
    status: Status.PUBLISHED,
  },
  {
    title: "Raatan Lambiyan",
    artistName: "Jubin Nautiyal",
    featuredArtists: ["Asees Kaur"],
    album: "Shershaah",
    categoryName: "Bollywood",
    language: "Hindi",
    genre: "Romantic",
    releaseYear: 2021,
    recordLabel: "Sony Music India",
    description:
      "Raatan Lambiyan from the patriotic film Shershaah became one of the most beloved romantic songs of 2021. Sung by Jubin Nautiyal and Asees Kaur, it captures the longing of two people separated by duty.",
    youtubeEmbedId: "goh2x_G0ct4",
    status: Status.PUBLISHED,
  },
  {
    title: "Softly",
    artistName: "AP Dhillon",
    featuredArtists: ["Shinda Kahlon"],
    album: "Softly",
    categoryName: "Punjabi Pop",
    language: "Punjabi",
    genre: "R&B",
    releaseYear: 2022,
    recordLabel: "AP Dhillon Music",
    description:
      "Softly is a smooth R&B-infused Punjabi track by AP Dhillon that showcases his ability to craft globally appealing music. With rich production and charismatic delivery, it became an instant hit.",
    youtubeEmbedId: "cWMxCE2HTag",
    status: Status.PUBLISHED,
  },
  {
    title: "Dildarian",
    artistName: "Harbhajan Mann",
    featuredArtists: [],
    album: "Dildarian",
    categoryName: "Punjabi Pop",
    language: "Punjabi",
    genre: "Folk Pop",
    releaseYear: 2004,
    recordLabel: "T-Series",
    description:
      "Dildarian is a classic Punjabi folk-pop song by the legendary Harbhajan Mann. Known for its traditional Punjabi instruments and heartfelt lyrics about love and longing, it remains a timeless classic.",
    youtubeEmbedId: "VNs_cCtdbPc",
    status: Status.PUBLISHED,
  },
  {
    title: "Ik Vaari Aa",
    artistName: "Arijit Singh",
    featuredArtists: [],
    album: "Raabta",
    categoryName: "Bollywood",
    language: "Hindi",
    genre: "Soft Rock",
    releaseYear: 2017,
    recordLabel: "T-Series",
    description:
      "Ik Vaari Aa from the Bollywood film Raabta is a transcendental romantic ballad that tugs at the heartstrings. Arijit Singh's haunting vocals bring an ethereal quality to this beautiful composition by Pritam.",
    youtubeEmbedId: "h2VbU22H1g8",
    status: Status.PUBLISHED,
  },
  {
    title: "Excuses",
    artistName: "AP Dhillon",
    featuredArtists: ["Gurinder Gill"],
    album: "Excuses",
    categoryName: "Punjabi Pop",
    language: "Punjabi",
    genre: "R&B",
    releaseYear: 2020,
    recordLabel: "AP Dhillon Music",
    description:
      "Excuses was the breakthrough track that introduced AP Dhillon to global audiences. With its cinematic music video, moody production, and smooth vocal delivery, it signaled the arrival of a new era in Punjabi music.",
    youtubeEmbedId: "vX2cDW8LUWk",
    status: Status.PUBLISHED,
  },
  {
    title: "Lag Ja Gale",
    artistName: "Shreya Ghoshal",
    featuredArtists: [],
    album: "Raazi",
    categoryName: "Bollywood",
    language: "Hindi",
    genre: "Classical Fusion",
    releaseYear: 2018,
    recordLabel: "Jio Music",
    description:
      "Lag Ja Gale from the critically acclaimed film Raazi is a reimagined version of the iconic 1964 classic. Shreya Ghoshal's crystalline voice breathes new life into this patriotic yet deeply personal farewell song.",
    youtubeEmbedId: "goh2x_G0ct4",
    status: Status.PUBLISHED,
  },
];

// ---------------------------------------------------------------------------
// Main seed function
// ---------------------------------------------------------------------------

async function main() {
  console.log("🌱 Starting MelodX database seed...\n");

  // ── Artists ──────────────────────────────────────────────────────────────
  console.log("Creating artists...");
  const artistMap: Record<string, string> = {};

  for (const a of artistsData) {
    const artist = await prisma.artist.upsert({
      where: { slug: a.slug },
      update: a,
      create: a,
    });
    artistMap[a.name] = artist.id;
    console.log(`  ✓ ${artist.name}`);
  }

  // ── Categories ───────────────────────────────────────────────────────────
  console.log("\nCreating categories...");
  const categoryMap: Record<string, string> = {};

  for (const c of categoriesData) {
    const category = await prisma.category.upsert({
      where: { slug: c.slug },
      update: c,
      create: c,
    });
    categoryMap[c.name] = category.id;
    console.log(`  ✓ ${category.name}`);
  }

  // ── Songs ─────────────────────────────────────────────────────────────────
  console.log("\nCreating songs...");

  for (const s of songsData) {
    const slug = slugify(s.title);
    const artistSlug = slugify(s.artistName);
    const mp3Slug = `${slug}-by-${artistSlug}-mp3`;
    const mp4Slug = `${slug}-by-${artistSlug}-mp4`;
    const thumbnail = `https://i.ytimg.com/vi/${s.youtubeEmbedId}/maxresdefault.jpg`;
    const youtubeUrl = `https://www.youtube.com/watch?v=${s.youtubeEmbedId}`;
    const hasAuthorized = s.authorizedDownload !== false;
    const mp3Url = hasAuthorized ? `https://cdn.melodx.com/audio/${slug}-${artistSlug}.mp3` : null;
    const mp4Url = hasAuthorized ? `https://cdn.melodx.com/video/${slug}-${artistSlug}.mp4` : null;

    const artistId = artistMap[s.artistName];
    const categoryId = categoryMap[s.categoryName];

    const song = await prisma.song.upsert({
      where: { slug },
      update: {
        title: s.title,
        artist: s.artistName,
        featuredArtists: s.featuredArtists,
        album: s.album,
        category: s.categoryName,
        language: s.language,
        genre: s.genre,
        releaseYear: s.releaseYear,
        recordLabel: s.recordLabel,
        description: s.description,
        thumbnail,
        thumbnailAlt: `${s.title} - ${s.artistName} thumbnail`,
        youtubeUrl,
        youtubeEmbedId: s.youtubeEmbedId,
        mp3Url,
        mp4Url,
        mp3Available: hasAuthorized,
        mp4Available: hasAuthorized,
        mp3Slug,
        mp4Slug,
        licenseInfo: hasAuthorized
          ? "[Download Permission: Authorized by Label]\nAuthorized promotional preview and licensed CDN asset."
          : "Official YouTube video embed preview. Add separately authorized CDN MP3/MP4 URLs in Admin before enabling downloads.",
        sourceAllowlisted: hasAuthorized,
        // MP3 SEO
        seoTitleMp3: `${s.title} MP3 Download – ${s.artistName} | MelodX`,
        metaDescMp3: `Download ${s.title} by ${s.artistName} in high-quality MP3 for free on MelodX. ${s.description.slice(0, 80)}...`,
        h1Mp3: `${s.title} MP3 Download`,
        introMp3: `Download ${s.title} by ${s.artistName} in crystal-clear MP3 audio. ${s.description}`,
        // MP4 SEO
        seoTitleMp4: `${s.title} MP4 Download – ${s.artistName} | MelodX`,
        metaDescMp4: `Download ${s.title} by ${s.artistName} as MP4 video for free on MelodX. ${s.description.slice(0, 80)}...`,
        h1Mp4: `${s.title} MP4 Download`,
        introMp4: `Download the full music video of ${s.title} by ${s.artistName} in HD MP4 format. ${s.description}`,
        // Analytics defaults
        mp3Downloads: Math.floor(Math.random() * 50000) + 1000,
        mp4Downloads: Math.floor(Math.random() * 30000) + 500,
        pageViews: Math.floor(Math.random() * 200000) + 5000,
        status: s.status,
        publishedAt: new Date(),
        artistId,
        categoryId,
      },
      create: {
        slug,
        title: s.title,
        artist: s.artistName,
        featuredArtists: s.featuredArtists,
        album: s.album,
        category: s.categoryName,
        language: s.language,
        genre: s.genre,
        releaseYear: s.releaseYear,
        recordLabel: s.recordLabel,
        description: s.description,
        thumbnail,
        thumbnailAlt: `${s.title} - ${s.artistName} thumbnail`,
        youtubeUrl,
        youtubeEmbedId: s.youtubeEmbedId,
        mp3Url,
        mp4Url,
        mp3Available: hasAuthorized,
        mp4Available: hasAuthorized,
        mp3Slug,
        mp4Slug,
        licenseInfo: hasAuthorized
          ? "[Download Permission: Authorized by Label]\nAuthorized promotional preview and licensed CDN asset."
          : "Official YouTube video embed preview. Add separately authorized CDN MP3/MP4 URLs in Admin before enabling downloads.",
        sourceAllowlisted: hasAuthorized,
        seoTitleMp3: `${s.title} MP3 Download – ${s.artistName} | MelodX`,
        metaDescMp3: `Download ${s.title} by ${s.artistName} in high-quality MP3 for free on MelodX. ${s.description.slice(0, 80)}...`,
        h1Mp3: `${s.title} MP3 Download`,
        introMp3: `Download ${s.title} by ${s.artistName} in crystal-clear MP3 audio. ${s.description}`,
        seoTitleMp4: `${s.title} MP4 Download – ${s.artistName} | MelodX`,
        metaDescMp4: `Download ${s.title} by ${s.artistName} as MP4 video for free on MelodX. ${s.description.slice(0, 80)}...`,
        h1Mp4: `${s.title} MP4 Download`,
        introMp4: `Download the full music video of ${s.title} by ${s.artistName} in HD MP4 format. ${s.description}`,
        mp3Downloads: Math.floor(Math.random() * 50000) + 1000,
        mp4Downloads: Math.floor(Math.random() * 30000) + 500,
        pageViews: Math.floor(Math.random() * 200000) + 5000,
        status: s.status,
        publishedAt: new Date(),
        artistId,
        categoryId,
      },
    });

    console.log(`  ✓ ${song.title} (${song.slug})`);
  }

  console.log("\n✅ Seed complete! Database populated with:");
  console.log(`   ${artistsData.length} artists`);
  console.log(`   ${categoriesData.length} categories`);
  console.log(`   ${songsData.length} songs`);
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
