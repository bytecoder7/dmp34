/**
 * Song recommendation ranker powered by Gemini 1.5 Pro.
 * Ranks candidate songs by semantic relevance to the current song.
 * Server-side only.
 */

import { geminiPro } from "./client";

export interface SongMeta {
  id: string;
  title: string;
  artist: string;
  genre?: string;
  language?: string;
  album?: string;
  releaseYear?: number;
}

export async function rankRelatedSongs(
  currentSong: SongMeta,
  candidates: SongMeta[]
): Promise<SongMeta[]> {
  if (candidates.length === 0) return [];

  // Cap candidates at 20 to stay within token budget
  const pool = candidates.slice(0, 20);

  const candidateList = pool
    .map(
      (s, i) =>
        `${i + 1}. id="${s.id}" | "${s.title}" by ${s.artist}` +
        (s.genre ? ` | Genre: ${s.genre}` : "") +
        (s.language ? ` | Language: ${s.language}` : "") +
        (s.album ? ` | Album: ${s.album}` : "") +
        (s.releaseYear ? ` | Year: ${s.releaseYear}` : "")
    )
    .join("\n");

  const prompt = `You are a music recommendation engine. Given the current song and a list of candidates, rank the candidates by semantic relevance to the current song. Consider: genre similarity, mood, language, artist style, and era.

Current Song:
- Title: "${currentSong.title}"
- Artist: ${currentSong.artist}
- Genre: ${currentSong.genre ?? "Unknown"}
- Language: ${currentSong.language ?? "Unknown"}
- Album: ${currentSong.album ?? "Unknown"}
- Year: ${currentSong.releaseYear ?? "Unknown"}

Candidate Songs:
${candidateList}

Return ONLY a valid JSON array (no markdown, no explanation) of up to 8 song IDs in order of relevance (most relevant first):
["id1", "id2", "id3", ...]`;

  try {
    const result = await geminiPro.generateContent(prompt);
    const text = result.response.text().trim();
    const jsonStr = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    const rankedIds = JSON.parse(jsonStr) as string[];

    if (!Array.isArray(rankedIds)) throw new Error("Response is not an array");

    const idToSong = new Map(pool.map((s) => [s.id, s]));
    const ranked: SongMeta[] = [];

    for (const id of rankedIds) {
      const song = idToSong.get(id);
      if (song) ranked.push(song);
      if (ranked.length >= 8) break;
    }

    return ranked;
  } catch (err) {
    console.error("[recommender] Error ranking songs:", err);
    // Fall back to original order, capped at 8
    return pool.slice(0, 8);
  }
}
