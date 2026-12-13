/** The native HUD is rendered in its actual HuntCanvas disclosure and styles.
 * Cases are read-only snapshots computed by the CPU recipe, not played hunts. */
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import Hud from '../../app/game/ApprenticeTrialFieldHudV7';
import type { ApprenticeTrialFieldGuidanceV7 } from '../../app/game/systems/apprenticeTrialGuidanceV7';
import huntStyles from '../../app/game/HuntCanvas.module.css';

interface FieldCase { id: string; label: string; guidance: ApprenticeTrialFieldGuidanceV7 }

function View({ cases }: { cases: FieldCase[] }) {
  const [selected, setSelected] = useState(cases[0].id);
  const current = cases.find(item => item.id === selected)!;
  return <main className="field-qa-page">
    <header className="field-qa-heading">
      <p>Qualification ciblée · interface d’épreuve personnelle</p>
      <h1>Accompagner le geste de l’apprenti</h1>
      <p>Ces états proviennent du moteur natif. Cette page vérifie la lisibilité du panneau ; elle ne joue pas la chasse.</p>
    </header>
    <nav className="field-qa-navigation" aria-label="États de la recette">
      {cases.map(item => <button key={item.id} type="button" data-field-qa-case={item.id}
        aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>{item.label}</button>)}
    </nav>
    <section className="field-qa-frame" aria-label="Panneau natif de la triade" data-field-qa-selected={current.id}>
      <details className={huntStyles.fieldLoadV112} open>
        <summary>Capsules au sol · Triade · ordres et état</summary>
        <Hud guidance={current.guidance} />
      </details>
    </section>
    <p className="field-qa-boundary">Affichage en lecture seule. Les ordres et le combat restent dans la chasse native.</p>
  </main>;
}

async function boot() {
  const cases = await fetch('/cases.json').then(response => response.json()) as FieldCase[];
  if (!cases.length) throw new Error('La recette ne contient aucun état natif.');
  createRoot(document.getElementById('root')!).render(<View cases={cases} />);
}
void boot();
