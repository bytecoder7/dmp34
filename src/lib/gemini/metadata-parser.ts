/**
 * YouTube metadata parser powered by Gemini 1.5 Flash.
 * Extracts structured music metadata from raw YouTube title/description.
 * Server-side only.
 */

import { geminiFlash } from "./client";

export interface ParsedMetadata {
  artist: string;
  featuredArtists: string[];
  album: string;
  genre: string;
  language: string;
  releaseYear: number | null;
  recordLabel: string;
}

const FALLBACK: ParsedMetadata = {
  artist: "",
  featuredArtists: [],
  album: "",
  genre: "",
  language: "",
  releaseYear: null,
  recordLabel: "",
};

export async function parseYouTubeMetadata(
  rawTitle: string,
  rawDescription: string,
  channelName: string
): Promise<ParsedMetadata> {
  const prompt = `You are a music metadata extraction assistant. Analyse the following YouTube video data and extract structured music metadata.

YouTube Title: ${rawTitle}
Channel Name: ${channelName}
Description (first 1000 chars):
${rawDescription.slice(0, 1000)}

Return ONLY a valid JSON object (no markdown, no explanation) with these exact keys:
{
  "artist": "...",            // Primary artist name (string, empty if unknown)
  "featuredArtists": [],      // Array of featured/collaborating artist names (may be empty)
  "album": "...",             // Album or EP name (empty if unknown)
  "genre": "...",             // Music genre, e.g. "Punjabi Pop", "Bollywood" (empty if unknown)
  "language": "...",          // Language of the song, e.g. "Punjabi", "Hindi" (empty if unknown)
  "releaseYear": null,        // Release year as a number (null if unknown)
  "recordLabel": "..."        // Record label name (empty if unknown)
}`;

  try {
    const result = await geminiFlash.generateContent(prompt);
    const text = result.response.text().trim();
    const jsonStr = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    const parsed = JSON.parse(jsonStr) as ParsedMetadata;

    return {
      artist: parsed.artist ?? "",
      featuredArtists: Array.isArray(parsed.featuredArtists) ? parsed.featuredArtists : [],
      album: parsed.album ?? "",
      genre: parsed.genre ?? "",
      language: parsed.language ?? "",
      releaseYear: typeof parsed.releaseYear === "number" ? parsed.releaseYear : null,
      recordLabel: parsed.recordLabel ?? "",
    };
  } catch (err) {
    console.error("[metadata-parser] Error parsing YouTube metadata:", err);
    return { ...FALLBACK };
  }
}
