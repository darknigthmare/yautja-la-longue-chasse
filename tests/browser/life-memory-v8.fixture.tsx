/** Production dossier and memorial, fed with CPU-native saved observations.
 * Selecting a case is a qualification control, not a played campaign action. */
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { SaveGame } from '../../app/game/types';
import LifePathsPanelV1 from '../../app/game/LifePathsPanelV1';
import LifeMemoryV2 from '../../app/game/LifeMemoryV2';
import styles from '../../app/game/LifePathsPanelV1.module.css';

interface MemoryCase { id: string; label: string; save: SaveGame }

function View({ cases }: { cases: MemoryCase[] }) {
  const [selected, setSelected] = useState(cases[0].id);
  const [navigation, setNavigation] = useState('');
  const [commands, setCommands] = useState(0);
  const current = cases.find(item => item.id === selected)!;
  return <main className="memory-qa-page">
    <header className="memory-qa-heading">
      <p>Qualification ciblée · dossier de vie et mémoire</p>
      <h1>Conserver le mérite et les pertes</h1>
      <p>États sauvegardés produits par la recette native. Le navigateur vérifie leur présentation et les commandes de consultation.</p>
    </header>
    <nav className="memory-qa-navigation" aria-label="États de la mémoire">
      {cases.map(item => <button key={item.id} type="button" data-memory-qa-case={item.id}
        aria-pressed={selected === item.id} onClick={() => { setSelected(item.id); setNavigation(''); }}>
        {item.label}
      </button>)}
    </nav>
    <div data-memory-qa-selected={current.id} data-memory-qa-commands={commands}>
      <LifePathsPanelV1 key={current.id} save={current.save}
        onAction={() => { setCommands(count => count + 1); return false; }}
        onNavigate={setNavigation} onClose={() => setNavigation('close')} />
      <section className={styles.panel} aria-label="Même mémoire dans les fins de vie" style={{ marginTop: 24 }}>
        <LifeMemoryV2 save={current.save} />
      </section>
    </div>
    <output data-memory-qa-navigation>{navigation}</output>
  </main>;
}

async function boot() {
  const cases = await fetch('/cases.json').then(response => response.json()) as MemoryCase[];
  if (!cases.length) throw Error('Aucun état de mémoire à examiner.');
  createRoot(document.getElementById('root')!).render(<View cases={cases} />);
}
void boot();
