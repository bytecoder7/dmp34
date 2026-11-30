/**
 * Search query enhancer powered by Gemini 1.5 Flash.
 * Must complete within 500ms — uses a 400ms hard timeout.
 * Server-side only.
 */

import { geminiFlash } from "./client";

export interface SuggestedFilters {
  language?: string;
  genre?: string;
  year?: number;
}

export interface EnhancedQuery {
  normalizedQuery: string;
  suggestedFilters: SuggestedFilters;
  didYouMean?: string;
}

function buildFallback(query: string): EnhancedQuery {
  return {
    normalizedQuery: query.trim(),
    suggestedFilters: {},
    didYouMean: undefined,
  };
}

export async function enhanceSearchQuery(query: string): Promise<EnhancedQuery> {
  if (!query.trim()) return buildFallback(query);

  const prompt = `You are a music search assistant. Analyse the user's search query and return structured search enhancement data.

User Query: "${query}"

Return ONLY a valid JSON object (no markdown, no explanation) with these exact keys:
{
  "normalizedQuery": "...",        // Cleaned, corrected query string (fix typos, normalise casing)
  "suggestedFilters": {
    "language": "...",             // Detected language filter, e.g. "Punjabi" (omit key if not detected)
    "genre": "...",                // Detected genre filter, e.g. "Bhangra" (omit key if not detected)
    "year": 2023                   // Detected release year as number (omit key if not detected)
  },
  "didYouMean": "..."              // Alternative spelling suggestion (omit key if not needed)
}`;

  const timeoutPromise = new Promise<EnhancedQuery>((resolve) =>
    setTimeout(() => resolve(buildFallback(query)), 400)
  );

  const geminiPromise: Promise<EnhancedQuery> = (async () => {
    try {
      const result = await geminiFlash.generateContent(prompt);
      const text = result.response.text().trim();
      const jsonStr = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
      const parsed = JSON.parse(jsonStr) as EnhancedQuery;

      const filters: SuggestedFilters = {};
      if (parsed.suggestedFilters?.language) filters.language = parsed.suggestedFilters.language;
      if (parsed.suggestedFilters?.genre) filters.genre = parsed.suggestedFilters.genre;
      if (typeof parsed.suggestedFilters?.year === "number") filters.year = parsed.suggestedFilters.year;

      return {
        normalizedQuery: parsed.normalizedQuery ?? query.trim(),
        suggestedFilters: filters,
        didYouMean: parsed.didYouMean ?? undefined,
      };
    } catch (err) {
      console.error("[search-enhancer] Error enhancing query:", err);
      return buildFallback(query);
    }
  })();

  return Promise.race([geminiPromise, timeoutPromise]);
}
