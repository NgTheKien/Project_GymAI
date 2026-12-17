export type AccountRoleFilter = "ALL" | "MEMBER" | "TRAINER" | "ADMIN";

export function filterByRoleCode<T extends { role?: string }>(
  rows: T[],
  roleFilter: AccountRoleFilter
): T[] {
  if (roleFilter === "ALL") return rows;
  return rows.filter((r) => (r.role ?? "").toUpperCase() === roleFilter);
}

export function summarizeRoleCounts<T extends { role?: string }>(
  rows: T[]
): Record<"MEMBER" | "TRAINER" | "ADMIN" | "TOTAL", number> {
  let member = 0;
  let trainer = 0;
  let admin = 0;
  for (const r of rows) {
    const code = (r.role ?? "").toUpperCase();
    if (code === "MEMBER") member++;
    else if (code === "TRAINER") trainer++;
    else if (code === "ADMIN") admin++;
  }
  return { member, trainer, admin, total: rows.length } as unknown as Record<
    "MEMBER" | "TRAINER" | "ADMIN" | "TOTAL",
    number
  >;
}
