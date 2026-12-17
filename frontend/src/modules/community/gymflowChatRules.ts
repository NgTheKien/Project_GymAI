export const RECALL_WINDOW_MS = 15 * 60 * 1000;
export const ONLINE_THRESHOLD_MS = 60 * 1000;

export function canRecallMessage(createdAtIso: string, senderIsMe: boolean, nowMs: number = Date.now()): boolean {
  if (!senderIsMe) return false;
  const created = new Date(createdAtIso).getTime();
  if (Number.isNaN(created)) return false;
  return created + RECALL_WINDOW_MS - nowMs > 0;
}

export function isUserOnline(lastSeenAtIso: string | null | undefined, nowMs: number = Date.now()): boolean {
  if (!lastSeenAtIso) return false;
  const seen = new Date(lastSeenAtIso).getTime();
  if (Number.isNaN(seen)) return false;
  return nowMs - seen <= ONLINE_THRESHOLD_MS;
}

export function splitSearchHighlight(text: string, query: string): Array<{ text: string; hit: boolean }> {
  const q = query.trim();
  if (!q) return [{ text, hit: false }];
  const lower = text.toLowerCase();
  const needle = q.toLowerCase();
  const parts: Array<{ text: string; hit: boolean }> = [];
  let from = 0;
  while (from < text.length) {
    const idx = lower.indexOf(needle, from);
    if (idx < 0) {
      parts.push({ text: text.slice(from), hit: false });
      break;
    }
    if (idx > from) parts.push({ text: text.slice(from, idx), hit: false });
    parts.push({ text: text.slice(idx, idx + q.length), hit: true });
    from = idx + q.length;
  }
  return parts;
}
