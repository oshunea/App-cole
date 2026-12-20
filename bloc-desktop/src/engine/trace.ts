/**
 * Traçabilité des décisions d'un agent IA (RGPD / AI Act : supervision humaine effective).
 * Chaque proposition de Claude est enregistrée, puis la décision humaine s'y ajoute.
 */
export type HumanDecision = 'validated' | 'modified' | 'rejected';

export interface DecisionRecord {
  id: string;
  /** Objet traité (réclamation, candidature, abonné…). */
  subjectId: string;
  /** Proposition de l'agent (catégorie, gravité, urgence, brouillon de réponse…). */
  proposal: Record<string, unknown>;
  model: string;
  proposedAt: number;
  human?: { decision: HumanDecision; by: string; at: number; final?: Record<string, unknown> };
  tokens?: { input: number; output: number };
}

export function decide(r: DecisionRecord, decision: HumanDecision, by: string, at: number, final?: Record<string, unknown>): DecisionRecord {
  if (r.human) throw new Error('Décision déjà enregistrée');
  if (decision === 'modified' && !final) throw new Error('Une modification doit fournir la version finale');
  return { ...r, human: { decision, by, at, final } };
}

/** Indicateurs de pilotage du système lui-même. */
export function agentStats(records: DecisionRecord[]) {
  const decided = records.filter((r) => r.human);
  const count = (d: HumanDecision) => decided.filter((r) => r.human!.decision === d).length;
  const tokens = records.reduce((s, r) => s + (r.tokens ? r.tokens.input + r.tokens.output : 0), 0);
  return {
    total: records.length,
    pending: records.length - decided.length,
    modificationRate: decided.length ? count('modified') / decided.length : null,
    rejectionRate: decided.length ? count('rejected') / decided.length : null,
    tokens,
  };
}
