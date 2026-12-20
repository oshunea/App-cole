import { useMemo, useState } from 'react';
import { MemoryRepository } from '../data/memoryRepository';
import { TauriRepository, insideTauri } from '../data/tauriRepository';
import { modules } from '../modules/registry';
import { applyTheme, loadTheme, type ThemeChoice } from '../theme/theme';

export function App() {
  const repo = useMemo(() => (insideTauri() ? new TauriRepository() : MemoryRepository.demo()), []);
  const [active, setActive] = useState(modules[0].id);
  const [theme, setTheme] = useState<ThemeChoice>(() => { const t = loadTheme(); applyTheme(t); return t; });
  const Current = modules.find((m) => m.id === active)!.Component;

  return (
    <div className="shell">
      <header>
        <h1>Bloc & Cie</h1>
        <nav>
          {modules.map((m) => (
            <button key={m.id} className={m.id === active ? 'on' : 'sec'} onClick={() => setActive(m.id)}>{m.title}</button>
          ))}
        </nav>
        <select value={theme} onChange={(e) => { const t = e.target.value as ThemeChoice; setTheme(t); applyTheme(t); }} aria-label="Thème">
          <option value="dark">Sombre</option><option value="light">Clair</option><option value="system">Système</option>
        </select>
      </header>
      <main><Current repo={repo} /></main>
    </div>
  );
}
