/** Only the three dorsal source images use this cache. Values survive a rig
 * remount; size and automatic retries are bounded, including persistent 404s. */
const retries = new Map<string, { href: string; attempts: number }>();
const session = Date.now().toString(36);
export const DORSAL_IMAGE_CACHE_LIMIT_V258 = 3;
export const DORSAL_IMAGE_RETRY_LIMIT_V258 = 2;

export function dorsalImageSourceV258(src: string): string {
  return retries.get(src)?.href ?? src;
}

export function retryDorsalImageV258(src: string, failedHref: string): string {
  const entry = retries.get(src) ?? { href: src, attempts: 0 };
  if (entry.href !== failedHref || entry.attempts >= DORSAL_IMAGE_RETRY_LIMIT_V258) return entry.href;
  const attempts = entry.attempts + 1;
  const [base, fragment] = src.split("#", 2);
  const href = `${base}${base.includes("?") ? "&" : "?"}dorsalRetryV258=${session}-${attempts}${fragment ? `#${fragment}` : ""}`;
  if (!retries.has(src) && retries.size >= DORSAL_IMAGE_CACHE_LIMIT_V258) {
    const oldest = retries.keys().next().value;
    if (oldest !== undefined) retries.delete(oldest);
  }
  retries.set(src, { href, attempts });
  return href;
}
