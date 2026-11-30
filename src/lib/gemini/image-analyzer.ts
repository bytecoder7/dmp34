/**
 * Thumbnail image analyser powered by Gemini 1.5 Flash vision.
 * Server-side only.
 */

import { geminiFlash } from "./client";

export interface ThumbnailAnalysis {
  altText: string;
  qualityScore: number; // 1–10
  warnings: string[];
}

const FALLBACK: ThumbnailAnalysis = {
  altText: "Music video thumbnail",
  qualityScore: 5,
  warnings: [],
};

export async function analyzeThumbnail(imageUrl: string): Promise<ThumbnailAnalysis> {
  let base64Data: string;
  let mimeType: string;

  try {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
    }
    const contentType = response.headers.get("content-type") ?? "image/jpeg";
    mimeType = contentType.split(";")[0].trim();
    const arrayBuffer = await response.arrayBuffer();
    base64Data = Buffer.from(arrayBuffer).toString("base64");
  } catch (fetchErr) {
    console.error("[image-analyzer] Failed to fetch thumbnail:", fetchErr);
    return { ...FALLBACK, warnings: ["Could not fetch thumbnail image."] };
  }

  const prompt = `You are an image quality and SEO analyst for a music platform. Analyse this music video thumbnail.

Return ONLY a valid JSON object (no markdown, no explanation) with these exact keys:
{
  "altText": "...",       // Descriptive, SEO-friendly alt text for the image (max 125 chars)
  "qualityScore": 7,      // Integer 1–10 rating of visual quality (resolution, clarity, composition)
  "warnings": []          // Array of strings describing any quality issues (e.g. "Low resolution", "Blurry text", "Watermark detected"). Empty if none.
}`;

  try {
    const result = await geminiFlash.generateContent([
      prompt,
      {
        inlineData: {
          mimeType,
          data: base64Data,
        },
      },
    ]);

    const text = result.response.text().trim();
    const jsonStr = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    const parsed = JSON.parse(jsonStr) as ThumbnailAnalysis;

    return {
      altText: (parsed.altText ?? FALLBACK.altText).slice(0, 125),
      qualityScore: Math.min(10, Math.max(1, Math.round(parsed.qualityScore ?? 5))),
      warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [],
    };
  } catch (modelErr) {
    console.error("[image-analyzer] Gemini vision error:", modelErr);
    return { ...FALLBACK, warnings: ["Image analysis failed."] };
  }
}
