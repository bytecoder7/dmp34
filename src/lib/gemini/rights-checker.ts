/**
 * Rights / license information checker powered by Gemini 1.5 Flash.
 * This tool surfaces informational flags ONLY. It does NOT make legal
 * determinations. Always consult a qualified attorney for legal advice.
 * Server-side only.
 */

import { geminiFlash } from "./client";

export type RiskLevel = "low" | "medium" | "high";

export interface RightsCheck {
  riskLevel: RiskLevel;
  warnings: string[];
  suggestions: string[];
}

const FALLBACK: RightsCheck = {
  riskLevel: "medium",
  warnings: ["Could not analyse license information automatically."],
  suggestions: ["Manually review the license terms before publishing."],
};

function isValidRiskLevel(value: unknown): value is RiskLevel {
  return value === "low" || value === "medium" || value === "high";
}

export async function checkRightsInfo(
  licenseInfo: string,
  sourceUrl: string
): Promise<RightsCheck> {
  const prompt = `You are an informational content flag assistant for a music platform. You are NOT a lawyer and you must NOT make legal determinations. Your role is to surface potential concerns based on the provided license text and source URL for human review.

License Information:
${licenseInfo.slice(0, 2000)}

Source URL: ${sourceUrl}

Analyse the above and return ONLY a valid JSON object (no markdown, no explanation) with these exact keys:
{
  "riskLevel": "low",         // "low", "medium", or "high" — based on how clearly permissive the license appears
  "warnings": [],             // Array of informational flag strings (e.g. "License text mentions commercial restrictions"). Empty array if none.
  "suggestions": []           // Array of actionable suggestions for the content team (e.g. "Verify Creative Commons version"). Empty array if none.
}

Important rules:
- Do NOT state whether something is legal or illegal.
- Do NOT give legal advice.
- Only surface factual observations and informational flags.
- Keep each warning/suggestion under 120 characters.`;

  try {
    const result = await geminiFlash.generateContent(prompt);
    const text = result.response.text().trim();
    const jsonStr = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    const parsed = JSON.parse(jsonStr) as RightsCheck;

    return {
      riskLevel: isValidRiskLevel(parsed.riskLevel) ? parsed.riskLevel : "medium",
      warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [],
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
    };
  } catch (err) {
    console.error("[rights-checker] Error checking rights info:", err);
    return { ...FALLBACK };
  }
}
