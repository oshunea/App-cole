/** Format des blocs de l'API Messages d'Anthropic (sous-ensemble utile). */
export type Block =
  | { type: 'text'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; tool_use_id: string; content: string; is_error?: boolean };

export interface Message { role: 'user' | 'assistant'; content: string | Block[] }

export interface ToolSpec {
  name: string;
  description: string;
  input_schema: { type: 'object'; properties: Record<string, unknown>; required?: string[] };
}

export interface ChatResponse { content: Block[]; stop_reason: string }

/** Transport vers Claude. L'appli n'a jamais la clé API : elle parle à notre proxy Azure. */
export interface ClaudeClient {
  send(system: string, messages: Message[], tools: ToolSpec[]): Promise<ChatResponse>;
}
