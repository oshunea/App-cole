import type { Member, Visit } from '../domain/types';
import { DAY } from '../domain/retention';
import type { Repository } from './repository';

let counter = 0;
const uid = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

/** Dépôt en mémoire : navigateur, démo et tests. */
export class MemoryRepository implements Repository {
  constructor(private members: Member[] = [], private visits: Visit[] = []) {}

  async listMembers() { return [...this.members]; }
  async listVisits() { return [...this.visits]; }

  async addMember(name: string, site: string) {
    const m: Member = { id: uid(), name, site, joinedAt: Date.now() };
    this.members.push(m);
    await this.addVisit(m.id);
    return m;
  }

  async addVisit(memberId: string) {
    const v: Visit = { id: uid(), memberId, at: Date.now() };
    this.visits.push(v);
    return v;
  }

  static demo(now = Date.now()): MemoryRepository {
    const rows: [string, string, number, number[]][] = [
      ['Camille R.', 'Lyon 3e', 30, [30, 27, 23, 20, 16, 13, 9, 6, 2]],
      ['Yanis B.', 'Villeurbanne', 25, [25, 24]],
      ['Sofia M.', 'Lyon 7e', 18, [18, 12, 5]],
      ['Hugo L.', 'Lyon 3e', 12, [12]],
      ['Inès D.', 'Villeurbanne', 9, [9, 8, 4]],
      ['Théo P.', 'Lyon 7e', 3, [3]],
    ];
    const members: Member[] = [];
    const visits: Visit[] = [];
    rows.forEach(([name, site, joined, vs], i) => {
      members.push({ id: `m${i}`, name, site, joinedAt: now - joined * DAY });
      vs.forEach((d, j) => visits.push({ id: `v${i}-${j}`, memberId: `m${i}`, at: now - d * DAY }));
    });
    return new MemoryRepository(members, visits);
  }
}
