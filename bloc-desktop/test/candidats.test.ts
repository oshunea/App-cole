import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importRows, type Row } from '../src/engine/dedupe';

test("jeu de test Apex : doublons repérés, cas proches renvoyés à l'humain", () => {
  const [head, ...lines] = readFileSync(new URL('../../exam-essentiel/candidats_test.csv', import.meta.url), 'utf8').trim().split('\n');
  const cols = head.split(',');
  const rows: Row[] = lines.map((l) => { const c = l.split(','); return { name: c[0], email: c[1] }; });
  assert.ok(cols.includes('nom') && rows.length >= 40 && rows.length <= 50);
  const r = importRows(rows);
  // Les 6 doublons volontaires changent de nom ET d'e-mail : aucun n'est fusionné seul,
  // tous doivent au moins être signalés à l'humain (fusion sûre ou cas à revoir).
  const flagged = new Set([...r.merged.map((m) => m.dropped.name), ...r.toReview.map((t) => t.b.name)]);
  const planted = rows.slice(36, 42).map((x) => x.name);
  const missed = planted.filter((n) => !flagged.has(n));
  assert.deepEqual(missed, [], `doublons non signalés : ${missed.join(' | ')}`);
  console.log(`import : ${rows.length} lignes, ${r.imported.length} importées, ${r.merged.length} fusionnées, ${r.toReview.length} à revoir`);
  assert.equal(r.imported.length + r.merged.length + r.rejected.length, rows.length);
});
