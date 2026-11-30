/**
 * SEO content generator powered by Gemini 1.5 Pro.
 * Server-side only.
 */

import { geminiPro } from "./client";

export interface SongInput {
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  language?: string;
  category?: string;
}

export interface SeoContent {
  seoTitleMp3: string;
  seoTitleMp4: string;
  metaDescMp3: string;
  metaDescMp4: string;
  h1Mp3: string;
  h1Mp4: string;
  mp3Slug: string;
  mp4Slug: string;
  introMp3: string;
  introMp4: string;
}

function buildFallback(song: SongInput): SeoContent {
  const base = `${song.title} by ${song.artist}`;
  const slugBase = `${song.title}-by-${song.artist}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  return {
    seoTitleMp3: `${base} MP3 Download – High Quality Audio`,
    seoTitleMp4: `${base} MP4 Download – Full Music Video`,
    metaDescMp3: `Download ${base} MP3 for free. High quality audio available instantly.`.slice(0, 150),
    metaDescMp4: `Watch and download ${base} MP4 music video in HD quality.`.slice(0, 150),
    h1Mp3: `${base} MP3 Download`,
    h1Mp4: `${base} MP4 Download`,
    mp3Slug: `${slugBase}-mp3`,
    mp4Slug: `${slugBase}-mp4`,
    introMp3: `${base} is a popular ${song.genre ?? "music"} track. Download the high-quality MP3 now and enjoy it offline anytime.`,
    introMp4: `${base} features a stunning music video loved by fans. Download the MP4 and watch the full video in HD quality.`,
  };
}

export async function generateSeoContent(song: SongInput): Promise<SeoContent> {
  const prompt = `You are an SEO expert for a music download platform. Given the following song details, generate SEO-optimised metadata.

Song Details:
- Title: ${song.title}
- Artist: ${song.artist}
- Album: ${song.album ?? "Unknown"}
- Genre: ${song.genre ?? "Unknown"}
- Language: ${song.language ?? "Unknown"}
- Category: ${song.category ?? "Music"}

Return ONLY a valid JSON object (no markdown, no explanation) with these exact keys:
{
  "seoTitleMp3": "...",       // e.g. "Wang by Sukha MP3 Download – High Quality Audio" (max 70 chars)
  "seoTitleMp4": "...",       // e.g. "Wang by Sukha MP4 Download – Full Music Video" (max 70 chars)
  "metaDescMp3": "...",       // natural language description, max 150 chars
  "metaDescMp4": "...",       // natural language description, max 150 chars
  "h1Mp3": "...",             // e.g. "Wang by Sukha MP3 Download"
  "h1Mp4": "...",             // e.g. "Wang by Sukha MP4 Download"
  "mp3Slug": "...",           // URL slug, e.g. "wang-by-sukha-mp3" (lowercase, hyphens, no spaces)
  "mp4Slug": "...",           // URL slug, e.g. "wang-by-sukha-mp4" (lowercase, hyphens, no spaces)
  "introMp3": "...",          // 2-sentence natural intro for the MP3 download page
  "introMp4": "..."           // 2-sentence natural intro for the MP4 download page
}`;

  try {
    const result = await geminiPro.generateContent(prompt);
    const text = result.response.text().trim();

    // Strip markdown code fences if present
    const jsonStr = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    const parsed = JSON.parse(jsonStr) as SeoContent;

    // Enforce character limits on meta descriptions
    parsed.metaDescMp3 = (parsed.metaDescMp3 ?? "").slice(0, 150);
    parsed.metaDescMp4 = (parsed.metaDescMp4 ?? "").slice(0, 150);

    return parsed;
  } catch (err) {
    console.error("[seo-generator] Error generating SEO content:", err);
    return buildFallback(song);
  }
}
