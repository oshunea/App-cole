import type { Repository } from '../data/repository';
import { memberStatus, returnRate } from '../domain/retention';
import type { ToolSpec } from './types';

/**
 * Outils que Claude peut utiliser. `write: true` = modifie les données : l'appli
 * demande alors la validation de Marc avant d'exécuter. Pour ajouter une
 * capacité à Claude, ajouter un outil ici.
 */
export interface AppTool {
  spec: ToolSpec;
  write: boolean;
  /** Phrase affichée à Marc pour valider une action. */
  describe(input: Record<string, unknown>): string;
  run(repo: Repository, input: Record<string, unknown>): Promise<unknown>;
}

const str = (v: unknown) => String(v ?? '');

export const tools: AppTool[] = [
  {
    write: false,
    spec: { name: 'get_overview', description: "Résumé : nombre d'abonnés, taux de retour après 7 jours, nombre d'abonnés à risque.", input_schema: { type: 'object', properties: {} } },
    describe: () => "Lire le résumé",
    async run(repo) {
      const [m, v, now] = [await repo.listMembers(), await repo.listVisits(), Date.now()];
      return { members: m.length, returnRate: returnRate(m, v, now), atRisk: m.filter((x) => memberStatus(x, v, now) === 'at-risk').length };
    },
  },
  {
    write: false,
    spec: { name: 'list_members', description: 'Liste les abonnés avec statut, salle, nombre de passages. Filtre facultatif sur le statut.', input_schema: { type: 'object', properties: { status: { type: 'string', enum: ['new', 'regular', 'to-follow-up', 'at-risk'] } } } },
    describe: () => 'Lister les abonnés',
    async run(repo, input) {
      const [m, v, now] = [await repo.listMembers(), await repo.listVisits(), Date.now()];
      return m
        .map((x) => ({ id: x.id, name: x.name, site: x.site, status: memberStatus(x, v, now), visits: v.filter((p) => p.memberId === x.id).length }))
        .filter((x) => !input.status || x.status === input.status);
    },
  },
  {
    write: true,
    spec: { name: 'add_visit', description: "Enregistre un passage d'un abonné (par id).", input_schema: { type: 'object', properties: { member_id: { type: 'string' } }, required: ['member_id'] } },
    describe: (i) => `Enregistrer un passage pour l'abonné ${str(i.member_id)}`,
    run: (repo, i) => repo.addVisit(str(i.member_id)),
  },
  {
    write: true,
    spec: { name: 'add_member', description: 'Ajoute un nouvel abonné.', input_schema: { type: 'object', properties: { name: { type: 'string' }, site: { type: 'string', enum: ['Villeurbanne', 'Lyon 7e', 'Lyon 3e'] } }, required: ['name', 'site'] } },
    describe: (i) => `Ajouter l'abonné « ${str(i.name)} » (${str(i.site)})`,
    run: (repo, i) => repo.addMember(str(i.name), str(i.site)),
  },
];
