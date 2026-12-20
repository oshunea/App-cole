import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Assistant } from '../src/claude/agent';
import { MockClaudeClient } from '../src/claude/mockClient';
import { MemoryRepository } from '../src/data/memoryRepository';

test('lecture : exécutée directement, sans validation', async () => {
  const repo = MemoryRepository.demo();
  const client = new MockClaudeClient([
    { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'get_overview', input: {} }] },
    { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Voici le résumé.' }] },
  ]);
  const r = await new Assistant(client, repo).ask('Résumé ?');
  assert.equal(r.text, 'Voici le résumé.');
  assert.equal(r.pending.length, 0);
});

test('écriture : en attente, exécutée seulement après validation', async () => {
  const repo = MemoryRepository.demo();
  const before = (await repo.listVisits()).length;
  const client = new MockClaudeClient([
    { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'add_visit', input: { member_id: 'm1' } }] },
    { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Fait.' }] },
  ]);
  const a = new Assistant(client, repo);
  const r = await a.ask('Ajoute un passage à Yanis');
  assert.equal(r.pending.length, 1);
  assert.equal((await repo.listVisits()).length, before);
  const r2 = await a.resolve({ t1: true });
  assert.equal(r2.text, 'Fait.');
  assert.equal((await repo.listVisits()).length, before + 1);
  assert.equal(a.log[0].outcome, 'done');
});

test('écriture refusée : aucune modification', async () => {
  const repo = MemoryRepository.demo();
  const before = (await repo.listVisits()).length;
  const client = new MockClaudeClient([
    { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'add_member', input: { name: 'Zoé', site: 'Lyon 3e' } }] },
    { stop_reason: 'end_turn', content: [{ type: 'text', text: 'D\'accord.' }] },
  ]);
  const a = new Assistant(client, repo);
  await a.ask('Ajoute Zoé');
  await a.resolve({ t1: false });
  assert.equal((await repo.listVisits()).length, before);
  assert.equal((await repo.listMembers()).length, 6);
  assert.equal(a.log[0].outcome, 'refused');
});
