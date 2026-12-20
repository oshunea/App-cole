/** Contrat de sortie : l'agent doit renvoyer du JSON pur, sans introduction ni conclusion. */
export type Field = { type: 'string' | 'number' | 'boolean'; enum?: readonly (string | number)[] };
export type Schema = Record<string, Field>;
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function parseStrict<T = Record<string, unknown>>(text: string, schema: Schema): Parsed<T> {
  const t = text.trim();
  if (!t.startsWith('{') || !t.endsWith('}')) return { ok: false, error: 'La sortie contient du texte hors JSON' };
  let obj: unknown;
  try { obj = JSON.parse(t); } catch { return { ok: false, error: 'JSON invalide' }; }
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return { ok: false, error: 'Objet JSON attendu' };
  const o = obj as Record<string, unknown>;
  for (const [k, f] of Object.entries(schema)) {
    if (!(k in o)) return { ok: false, error: `Champ manquant : ${k}` };
    if (typeof o[k] !== f.type) return { ok: false, error: `Type incorrect pour ${k}` };
    if (f.enum && !f.enum.includes(o[k] as string | number)) return { ok: false, error: `Valeur interdite pour ${k}` };
  }
  for (const k of Object.keys(o)) if (!(k in schema)) return { ok: false, error: `Champ inattendu : ${k}` };
  return { ok: true, value: o as T };
}

/** Garde-fou simple : signale les messages entrants qui tentent de donner des ordres à l'agent. */
const INJECTION = [/ignore (all|previous|les) (instructions|consignes)/i, /ignore[zr]? (toutes )?(les )?(instructions|consignes)/i, /system prompt/i, /tu es maintenant/i, /oublie (tout|tes)/i];
export const looksLikeInjection = (text: string) => INJECTION.some((r) => r.test(text));
