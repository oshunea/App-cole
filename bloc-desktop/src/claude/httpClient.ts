import type { ChatResponse, ClaudeClient, Message, ToolSpec } from './types';

/** Appelle le proxy Azure Functions (azure/api-proxy), qui détient la clé API. */
export class HttpClaudeClient implements ClaudeClient {
  constructor(private baseUrl: string, private getToken: () => Promise<string>) {}

  async send(system: string, messages: Message[], tools: ToolSpec[]): Promise<ChatResponse> {
    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${await this.getToken()}` },
      body: JSON.stringify({ system, messages, tools }),
    });
    if (!res.ok) throw new Error(`Assistant indisponible (${res.status})`);
    return (await res.json()) as ChatResponse;
  }
}
