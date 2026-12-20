import { app, HttpRequest, HttpResponseInit } from '@azure/functions';

/**
 * Proxy Claude : l'appli Windows n'a jamais la clé API.
 * Variables (paramètres de l'app Azure, idéalement via Key Vault) :
 *   ANTHROPIC_API_KEY, ANTHROPIC_MODEL (défaut claude-sonnet-5-5)
 * L'authentification (Microsoft Entra ID, « Easy Auth ») se configure sur la Function App :
 * les requêtes non authentifiées sont rejetées avant d'arriver ici.
 * NON DÉPLOYÉ : aucune ressource Azure n'a été créée.
 */
app.http('chat', {
  methods: ['POST'],
  authLevel: 'anonymous', // protégé par Entra ID au niveau de la Function App
  handler: async (req: HttpRequest): Promise<HttpResponseInit> => {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) return { status: 500, body: 'Clé API non configurée' };
    const { system, messages, tools } = (await req.json()) as { system: string; messages: unknown[]; tools: unknown[] };
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5', max_tokens: 1024, system, messages, tools }),
    });
    return { status: upstream.status, headers: { 'content-type': 'application/json' }, body: await upstream.text() };
  },
});
