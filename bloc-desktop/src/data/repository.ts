import type { Member, Visit } from '../domain/types';

/**
 * Point d'entrée unique vers les données. L'interface et, plus tard, Claude
 * (outils MCP) passent par ici : on peut changer le stockage (SQLCipher local,
 * synchronisation Azure) sans toucher au reste.
 */
export interface Repository {
  listMembers(): Promise<Member[]>;
  listVisits(): Promise<Visit[]>;
  addMember(name: string, site: string): Promise<Member>;
  addVisit(memberId: string): Promise<Visit>;
}
