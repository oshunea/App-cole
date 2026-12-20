import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAY, memberStatus, returnRate, weeklyVisits } from '../src/domain/retention';
import { MemoryRepository } from '../src/data/memoryRepository';

const now = Date.UTC(2026, 11, 20);

test('statuts du jeu de démonstration', async () => {
  const repo = MemoryRepository.demo(now);
  const [members, visits] = [await repo.listMembers(), await repo.listVisits()];
  const st = Object.fromEntries(members.map((m) => [m.name, memberStatus(m, visits, now)]));
  assert.equal(st['Camille R.'], 'regular');
  assert.equal(st['Yanis B.'], 'at-risk');
  assert.equal(st['Hugo L.'], 'at-risk');
  assert.equal(st['Théo P.'], 'new');
});

test('passages par semaine', async () => {
  const repo = MemoryRepository.demo(now);
  const m = (await repo.listMembers())[0];
  const w = weeklyVisits(m, await repo.listVisits());
  assert.equal(w.length, 6);
  assert.equal(w[0], 2);
});

test('taux de retour', async () => {
  const repo = MemoryRepository.demo(now);
  const r = returnRate(await repo.listMembers(), await repo.listVisits(), now);
  assert.ok(r !== null && r > 0 && r <= 1);
  assert.equal(returnRate([], [], now), null);
  assert.ok(DAY > 0);
});
