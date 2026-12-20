/** Import de données sales : normalisation, doublons probables, rapport de contrôle. */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

export interface Row { name: string; email?: string; [k: string]: unknown }
export interface ImportReport {
  imported: Row[];
  rejected: { row: Row; reason: string }[];
  /** Doublons fusionnés automatiquement (même e-mail ou nom identique après normalisation). */
  merged: { kept: Row; dropped: Row; reason: string }[];
  /** Cas proches mais non identiques : à trancher par un humain, jamais fusionnés seuls. */
  toReview: { a: Row; b: Row; distance: number }[];
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function importRows(rows: Row[], maxDistance = 2): ImportReport {
  const rep: ImportReport = { imported: [], rejected: [], merged: [], toReview: [] };
  for (const row of rows) {
    if (!row.name?.trim()) { rep.rejected.push({ row, reason: 'nom manquant' }); continue; }
    if (row.email && !EMAIL.test(row.email)) { rep.rejected.push({ row, reason: 'e-mail invalide' }); continue; }
    const key = normalize(row.name);
    const mail = row.email?.trim().toLowerCase();
    const same = rep.imported.find((k) => (mail && k.email?.trim().toLowerCase() === mail) || normalize(k.name) === key);
    if (same) { rep.merged.push({ kept: same, dropped: row, reason: mail && same.email?.toLowerCase() === mail ? 'même e-mail' : 'même nom' }); continue; }
    for (const k of rep.imported) {
      const d = levenshtein(normalize(k.name), key);
      if (d <= maxDistance) rep.toReview.push({ a: k, b: row, distance: d });
    }
    rep.imported.push(row);
  }
  return rep;
}
