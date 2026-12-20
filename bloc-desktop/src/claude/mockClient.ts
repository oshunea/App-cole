import type { ChatResponse, ClaudeClient, Message, ToolSpec } from './types';

/** Faux Claude pour la démo navigateur et les tests : script de réponses. */
export class MockClaudeClient implements ClaudeClient {
  constructor(private script: ChatResponse[]) {}
  calls: Message[][] = [];
  async send(_s: string, messages: Message[], _t: ToolSpec[]): Promise<ChatResponse> {
    this.calls.push(structuredClone(messages));
    return this.script.shift() ?? { content: [{ type: 'text', text: '(démo) Connectez le proxy Azure pour parler à Claude.' }], stop_reason: 'end_turn' };
  }
}
