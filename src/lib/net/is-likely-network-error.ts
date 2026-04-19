/**
 * Heuristic for fetch failures when the device is offline or unreachable (no NetInfo dependency).
 */
export function isLikelyNetworkError(e: unknown): boolean {
  if (e instanceof TypeError) return true;
  if (!(e instanceof Error)) return false;
  const m = e.message.toLowerCase();
  if (m.includes("network request failed")) return true;
  if (m.includes("failed to fetch")) return true;
  if (m.includes("networkerror")) return true;
  if (m.includes("load failed")) return true;
  return false;
}
