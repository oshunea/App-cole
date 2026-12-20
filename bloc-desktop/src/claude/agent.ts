import type { Repository } from '../data/repository';
import { tools } from './tools';
import type { Block, ClaudeClient, Message } from './types';

export const SYSTEM_PROMPT = `Tu es l'assistant intégré au logiciel Bloc & Cie (suivi des nouveaux abonnés de trois salles d'escalade). Réponds en français, brièvement. Objectif : qu'un nouvel abonné revienne régulièrement pendant ses 6 premières semaines. Utilise les outils pour lire les données, ne devine jamais. Pour modifier une donnée, appelle l'outil : l'utilisateur devra valider avant exécution.`;

export interface Pending { id: string; tool: string; input: Record<string, unknown>; label: string }
export interface LogEntry { at: number; tool: string; input: Record<string, unknown>; outcome: 'done' | 'refused' | 'error' }

export interface TurnResult { text: string; pending: Pending[] }

/** Conversation avec Claude : exécute les outils de lecture, met en attente les écritures. */
export class Assistant {
  private messages: Message[] = [];
  private waiting: { pending: Pending; toolUseId: string }[] = [];
  readonly log: LogEntry[] = [];

  constructor(private client: ClaudeClient, private repo: Repository, private maxSteps = 6) {}

  async ask(text: string): Promise<TurnResult> {
    this.messages.push({ role: 'user', content: text });
    return this.advance();
  }

  /** Marc valide ou refuse les actions en attente, puis Claude continue. */
  async resolve(decisions: Record<string, boolean>): Promise<TurnResult> {
    const results: Block[] = [];
    for (const { pending, toolUseId } of this.waiting) {
      const ok = decisions[pending.id] === true;
      const tool = tools.find((t) => t.spec.name === pending.tool)!;
      if (!ok) {
        this.log.push({ at: Date.now(), tool: pending.tool, input: pending.input, outcome: 'refused' });
        results.push({ type: 'tool_result', tool_use_id: toolUseId, content: "Refusé par l'utilisateur.", is_error: true });
        continue;
      }
      try {
        const out = await tool.run(this.repo, pending.input);
        this.log.push({ at: Date.now(), tool: pending.tool, input: pending.input, outcome: 'done' });
        results.push({ type: 'tool_result', tool_use_id: toolUseId, content: JSON.stringify(out) });
      } catch (e) {
        this.log.push({ at: Date.now(), tool: pending.tool, input: pending.input, outcome: 'error' });
        results.push({ type: 'tool_result', tool_use_id: toolUseId, content: String(e), is_error: true });
      }
    }
    this.waiting = [];
    this.messages.push({ role: 'user', content: [...this.carry, ...results] });
    this.carry = [];
    return this.advance();
  }

  private async advance(): Promise<TurnResult> {
    let text = '';
    for (let step = 0; step < this.maxSteps; step++) {
      const res = await this.client.send(SYSTEM_PROMPT, this.messages, tools.map((t) => t.spec));
      this.messages.push({ role: 'assistant', content: res.content });
      text += res.content.filter((b): b is Extract<Block, { type: 'text' }> => b.type === 'text').map((b) => b.text).join('');
      const uses = res.content.filter((b): b is Extract<Block, { type: 'tool_use' }> => b.type === 'tool_use');
      if (!uses.length) return { text, pending: [] };

      const results: Block[] = [];
      for (const u of uses) {
        const tool = tools.find((t) => t.spec.name === u.name);
        if (!tool) { results.push({ type: 'tool_result', tool_use_id: u.id, content: 'Outil inconnu', is_error: true }); continue; }
        if (tool.write) {
          this.waiting.push({ toolUseId: u.id, pending: { id: u.id, tool: u.name, input: u.input, label: tool.describe(u.input) } });
          continue;
        }
        try { results.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(await tool.run(this.repo, u.input)) }); }
        catch (e) { results.push({ type: 'tool_result', tool_use_id: u.id, content: String(e), is_error: true }); }
      }
      if (this.waiting.length) {
        // Résultats de lecture déjà obtenus : ils seront renvoyés avec les validations.
        this.carry = results;
        return { text, pending: this.waiting.map((w) => w.pending) };
      }
      this.messages.push({ role: 'user', content: results });
    }
    return { text: text || "Je n'ai pas pu terminer cette demande.", pending: [] };
  }

  private carry: Block[] = [];
}
