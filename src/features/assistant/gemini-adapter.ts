/**
 * @file Gemini REST API adapter implementing LlmPort for AI Decision Intelligence.
 * @author Kishan Sah (Owner)
 */
import { z } from 'zod';
import { LIMITS } from '../../config/constants';
import type { LlmPort } from './types';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const GeminiResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z.array(z.object({ text: z.string().optional() })),
        }),
      }),
    )
    .optional(),
});

function buildRequestInit(
  apiKey: string,
  prompt: string,
  signal: AbortSignal,
): RequestInit {
  return {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: LIMITS.aiMaxTokens,
        temperature: 0.2,
      },
    }),
    signal,
  };
}

/**
 * Creates a Gemini LlmPort adapter using native fetch and AbortSignal.
 */
export function createGeminiAdapter(
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): LlmPort {
  return {
    modelName: 'gemini-2.5-flash',
    generate: async (prompt: string, signal: AbortSignal): Promise<string> => {
      const response = await fetchFn(
        GEMINI_ENDPOINT,
        buildRequestInit(apiKey, prompt, signal),
      );
      if (!response.ok) {
        throw new Error(`Gemini API returned ${String(response.status)}`);
      }
      const raw: unknown = await response.json();
      const parsed = GeminiResponseSchema.safeParse(raw);
      const text = parsed.success
        ? parsed.data.candidates?.[0]?.content.parts[0]?.text
        : undefined;
      if (!text) {
        throw new Error('Gemini API returned empty text');
      }
      return text;
    },
  };
}
