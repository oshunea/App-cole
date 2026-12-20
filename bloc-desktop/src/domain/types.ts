/** Modèle métier, indépendant du stockage et de l'interface. */
export interface Member {
  id: string;
  name: string;
  site: string;
  /** Date d'inscription, en millisecondes (epoch). */
  joinedAt: number;
}

export interface Visit {
  id: string;
  memberId: string;
  at: number;
}

export type MemberStatus = 'new' | 'regular' | 'to-follow-up' | 'at-risk';
