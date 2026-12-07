/**
 * @file Canonical SHA-256 content-key hashing using Web Crypto.
 * @author Kishan Sah (Owner)
 */

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => canonicalize(item));
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = canonicalize(Reflect.get(value, key));
    }
    return sorted;
  }
  return value;
}

/**
 * Computes a deterministic SHA-256 hex digest for any JSON-serializable value.
 */
export async function computeContentKey(input: unknown): Promise<string> {
  const json = JSON.stringify(canonicalize(input));
  const bytes = new TextEncoder().encode(json);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
