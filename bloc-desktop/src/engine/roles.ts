/** Rôles et droits. Les rôles d'un sujet précis (ADV/direction, consultant…) se déclarent ici. */
export type Role = 'direction' | 'adv' | 'reader';
export type Action = 'read' | 'write' | 'validate' | 'validate-sensitive' | 'export' | 'delete-personal-data';

const MATRIX: Record<Role, Action[]> = {
  direction: ['read', 'write', 'validate', 'validate-sensitive', 'export', 'delete-personal-data'],
  adv: ['read', 'write', 'validate'],
  reader: ['read'],
};

export const can = (role: Role, action: Action) => MATRIX[role].includes(action);

/** Une réponse sur un cas sensible ne part jamais sans validation d'un rôle habilité. */
export function mayRelease(role: Role, sensitive: boolean) {
  return can(role, sensitive ? 'validate-sensitive' : 'validate');
}
