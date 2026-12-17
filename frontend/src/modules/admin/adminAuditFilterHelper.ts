export interface AuditSampleEntry {
  id: number;
  action: string;
  entity: string;
  actorName: string;
}

export function filterAuditEntries(
  entries: AuditSampleEntry[],
  keyword: string
): AuditSampleEntry[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return entries;
  return entries.filter((e) =>
    `${e.action} ${e.entity} ${e.actorName}`.toLowerCase().includes(q)
  );
}
