import type { Member, MemberStatus, Visit } from './types';

export const DAY = 86_400_000;
export const WEEKS = 6;

/** Statut d'un abonné selon ses passages. Règles issues du prototype web. */
export function memberStatus(member: Member, visits: Visit[], now: number): MemberStatus {
  const mine = visits.filter((v) => v.memberId === member.id).sort((a, b) => a.at - b.at);
  const ageDays = (now - member.joinedAt) / DAY;
  const last = mine.at(-1);
  const sinceLast = last ? (now - last.at) / DAY : Infinity;
  if (mine.length >= 3 && sinceLast <= 10) return 'regular';
  if (mine.length <= 1 && ageDays > 7) return 'at-risk';
  if (mine.length > 0 && sinceLast > 10) return 'at-risk';
  if (ageDays <= 7) return 'new';
  return 'to-follow-up';
}

/** Nombre de passages par semaine sur les 6 premières semaines. */
export function weeklyVisits(member: Member, visits: Visit[]): number[] {
  const out = Array<number>(WEEKS).fill(0);
  for (const v of visits) {
    if (v.memberId !== member.id) continue;
    const w = Math.floor((v.at - member.joinedAt) / (7 * DAY));
    if (w >= 0 && w < WEEKS) out[w] += 1;
  }
  return out;
}

/** Part des abonnés inscrits depuis plus de 7 jours qui sont revenus (0..1), ou null. */
export function returnRate(members: Member[], visits: Visit[], now: number): number | null {
  const old = members.filter((m) => now - m.joinedAt > 7 * DAY);
  if (!old.length) return null;
  const back = old.filter((m) => visits.some((v) => v.memberId === m.id && v.at > m.joinedAt + DAY));
  return back.length / old.length;
}
