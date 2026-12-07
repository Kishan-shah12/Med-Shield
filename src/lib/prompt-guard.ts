/**
 * @file Prompt-injection detection and XML delimiter wrapping for untrusted text.
 * @author Kishan Sah (Owner)
 */

const INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /disregard\s+(all\s+)?(previous|prior|system)/i,
  /you\s+are\s+now\s+/i,
  /<\|im_start\|>|<\|im_end\|>/i,
  /^\s*(system|assistant|developer)\s*:/im,
  /reveal\s+(your\s+)?(system\s+)?prompt/i,
];

/**
 * Returns true if untrusted text matches known prompt-injection heuristics.
 */
export function detectPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

function stripControlChars(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      return code < 32 || code === 127 ? ' ' : ch;
    })
    .join('');
}

/**
 * Strips control characters and escapes angle brackets in untrusted text.
 */
export function sanitizeUntrustedText(text: string, maxLength = 240): string {
  const noControl = stripControlChars(text).trim();
  const escaped = noControl.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escaped.slice(0, maxLength);
}

/**
 * Wraps sanitized untrusted text in explicit XML delimiters for LLM prompts.
 */
export function wrapUntrustedXml(tag: string, text: string): string {
  const safeTag = tag.replace(/[^a-zA-Z0-9_-]/g, '');
  return `<${safeTag}>${sanitizeUntrustedText(text)}</${safeTag}>`;
}
