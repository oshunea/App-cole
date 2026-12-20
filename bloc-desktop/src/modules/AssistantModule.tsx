import { useMemo, useState } from 'react';
import { Assistant, type Pending } from '../claude/agent';
import { HttpClaudeClient } from '../claude/httpClient';
import { MockClaudeClient } from '../claude/mockClient';
import type { Repository } from '../data/repository';

const apiUrl = import.meta.env.VITE_ASSISTANT_URL as string | undefined;

export function AssistantModule({ repo }: { repo: Repository }) {
  const assistant = useMemo(
    // Le jeton Microsoft Entra ID sera branché à l'étape Azure ; vide en attendant.
    () => new Assistant(apiUrl ? new HttpClaudeClient(apiUrl, async () => '') : new MockClaudeClient([]), repo),
    [repo],
  );
  const [chat, setChat] = useState<{ who: 'moi' | 'claude'; text: string }[]>([]);
  const [pending, setPending] = useState<Pending[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(p: Promise<{ text: string; pending: Pending[] }>) {
    setBusy(true);
    try {
      const r = await p;
      if (r.text) setChat((c) => [...c, { who: 'claude', text: r.text }]);
      setPending(r.pending);
    } catch (e) {
      setChat((c) => [...c, { who: 'claude', text: String(e) }]);
    } finally { setBusy(false); }
  }

  return (
    <section className="card">
      <div className="chat">
        {chat.length === 0 && <p className="muted">Demandez à Claude ce qu'il y a à faire dans le logiciel.</p>}
        {chat.map((m, i) => <p key={i} className={`msg ${m.who}`}><b>{m.who === 'moi' ? 'Vous' : 'Claude'}</b> {m.text}</p>)}
      </div>
      {pending.length > 0 && (
        <div className="approval">
          <b>Claude propose :</b>
          {pending.map((p) => <p key={p.id}>{p.label}</p>)}
          <button disabled={busy} onClick={() => run(assistant.resolve(Object.fromEntries(pending.map((p) => [p.id, true]))))}>Valider</button>{' '}
          <button className="sec" disabled={busy} onClick={() => run(assistant.resolve(Object.fromEntries(pending.map((p) => [p.id, false]))))}>Refuser</button>
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); const t = input.trim(); if (!t || busy || pending.length) return; setChat((c) => [...c, { who: 'moi', text: t }]); setInput(''); void run(assistant.ask(t)); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Écrire à Claude…" />
        <button disabled={busy}>Envoyer</button>
      </form>
    </section>
  );
}
