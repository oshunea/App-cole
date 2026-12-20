import { useCallback, useEffect, useState } from 'react';
import type { Repository } from '../data/repository';
import type { Member, Visit } from '../domain/types';
import { memberStatus, returnRate, weeklyVisits } from '../domain/retention';

const LABELS = { new: 'Nouveau', regular: 'Régulier', 'to-follow-up': 'À relancer', 'at-risk': 'À risque' } as const;

export function MembersModule({ repo }: { repo: Repository }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [name, setName] = useState('');
  const [site, setSite] = useState('Villeurbanne');

  const reload = useCallback(async () => {
    setMembers(await repo.listMembers());
    setVisits(await repo.listVisits());
  }, [repo]);
  useEffect(() => { void reload(); }, [reload]);

  const now = Date.now();
  const rate = returnRate(members, visits, now);

  return (
    <section>
      <div className="kpis">
        <div className="kpi"><b>{members.length}</b><span>abonnés suivis</span></div>
        <div className="kpi"><b>{rate === null ? '–' : `${Math.round(rate * 100)} %`}</b><span>revenus après 7 jours</span></div>
        <div className="kpi"><b>{members.filter((m) => memberStatus(m, visits, now) === 'at-risk').length}</b><span>à risque</span></div>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return;
          await repo.addMember(name.trim(), site);
          setName('');
          await reload();
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom du nouvel abonné" />
        <select value={site} onChange={(e) => setSite(e.target.value)}>
          <option>Villeurbanne</option><option>Lyon 7e</option><option>Lyon 3e</option>
        </select>
        <button>Ajouter</button>
      </form>
      <div className="card">
        {members.length === 0 && <p className="muted">Aucun abonné.</p>}
        {members.map((m) => {
          const st = memberStatus(m, visits, now);
          return (
            <div className="row" key={m.id}>
              <div className="who"><b>{m.name}</b><small>{m.site}</small></div>
              <div className="bar">
                {weeklyVisits(m, visits).map((c, i) => (
                  <div key={i} className={`wk${c ? ' on' : ''}`}>{c || `S${i + 1}`}</div>
                ))}
              </div>
              <span className={`tag ${st}`}>{LABELS[st]}</span>
              <button className="sec" onClick={async () => { await repo.addVisit(m.id); await reload(); }}>Passage</button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
