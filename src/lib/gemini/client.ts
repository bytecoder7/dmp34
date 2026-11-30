/**
 * Gemini AI client initialization (lazy, build-safe)
 * Server-side only — do not import in client components.
 */

import { GoogleGenerativeAI, type GenerativeModel } from "@google/generative-ai";

let cachedClient: GoogleGenerativeAI | null = null;
let cachedPro: GenerativeModel | null = null;
let cachedFlash: GenerativeModel | null = null;

function getClient(): GoogleGenerativeAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set.");
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenerativeAI(apiKey);
  }
  return cachedClient;
}

export function getGeminiPro(): GenerativeModel {
  if (!cachedPro) {
    cachedPro = getClient().getGenerativeModel({ model: "gemini-1.5-pro" });
  }
  return cachedPro;
}

export function getGeminiFlash(): GenerativeModel {
  if (!cachedFlash) {
    cachedFlash = getClient().getGenerativeModel({ model: "gemini-1.5-flash" });
  }
  return cachedFlash;
}

/** Gemini 1.5 Pro — lazy wrapper for complex generation tasks (SEO, recommendations) */
export const geminiPro = {
  generateContent: (...args: Parameters<GenerativeModel["generateContent"]>) =>
    getGeminiPro().generateContent(...args),
};

/** Gemini 1.5 Flash — lazy wrapper for fast, lightweight tasks (parsing, analysis, search) */
export const geminiFlash = {
  generateContent: (...args: Parameters<GenerativeModel["generateContent"]>) =>
    getGeminiFlash().generateContent(...args),
};
