"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import styles from './HomeworldRegionHuntV1.module.css';
import { BADLANDS_FAUNA_V1 } from './badlandsFaunaV1';
import { controlActionShortcut } from './controlBindingLabels';
import { createBadlandsNativeHuntV1 } from './systems/badlandsNativeHuntV1';
import { BADLANDS_HOMEWORLD_TRAIL_V1, BADLANDS_NATIVE_ARSENAL_IDS_V1, badlandsEquipmentEraV1 } from './systems/badlandsBaseIntegrationV1';
import { equipProducedArsenal, producedArsenalById, selectedProducedArsenal } from './producedArsenal';
import type { GameSfxId } from './sound';
import type { MissionResult, SaveGame } from './types';

const HuntCanvas = lazy(() => import('./HuntCanvas'));
export interface BadlandsNativeHuntV1Props {
  save: SaveGame; suspended?: boolean; onSound?(sound: GameSfxId): void;
  onActivity?(active: boolean): void; onReport(result: MissionResult): boolean; onExit(): void;
  onEquip?(modelId: string): boolean; returnLabel?: string;
  onAmengiCampaign?(): void;
}
/** Host for the normal hunt engine. Progress is written by the campaign owner
 * only after its real terminal report; this host has no campaign reward API. */
export default function BadlandsNativeHuntV1(props: BadlandsNativeHuntV1Props) {
  const [hunter, setHunter] = useState(() => ({ loadout: props.save.loadout, inventory: props.save.inventory, appearance: resolveHunterPresentationV3(props.save, "campaign", normalizeHunterAppearanceV146).appearance,
    settings: props.save.settings }));
  const hunt = useMemo(createBadlandsNativeHuntV1, []);
  const [phase, setPhase] = useState<'briefing' | 'hunt' | 'debrief'>('briefing');
  const [result, setResult] = useState<MissionResult | null>(null);
  const [writeFailed, setWriteFailed] = useState(false);
  const [equipmentMessage, setEquipmentMessage] = useState('');
  const returnLabel = props.returnLabel ?? 'à l’armurerie';
  const equipmentEra = badlandsEquipmentEraV1(props.save);
  const settled = useRef(false), submitted = useRef(false);
  const onActivity = props.onActivity;
  useEffect(() => { onActivity?.(phase !== 'briefing'); return () => onActivity?.(false); }, [onActivity, phase]);
  const finish = useCallback((report: MissionResult) => { if (!settled.current) { settled.current = true; setResult(report); setPhase('debrief'); } }, []);
  const abort = useCallback((report: MissionResult) => finish({ ...report, outcome: 'abandoned' }), [finish]);
  const report = () => {
    if (!result || submitted.current || props.suspended) return;
    submitted.current = true;
    if (!props.onReport(result)) { submitted.current = false; setWriteFailed(true); }
  };
  if (hunt.errors.length) return <section className={styles.plate} role="alert"><h2>Parcours indisponible</h2><p>Le relevé du terrain ne permet pas de lancer la sortie.</p><button onClick={props.onExit}>Revenir {returnLabel}</button></section>;
  if (phase === 'hunt') return <section className={styles.shell} data-badlands-native-hunt="hunt" data-level-id={hunt.level.id}>
    <div className={styles.field}><Suspense fallback={<p role="status">Ouverture de la côte de Yautja Prime…</p>}>
      <HuntCanvas mission={hunt.mission} customLevel={hunt.level} encounterRun={hunt.encounterRun}
        loadout={hunter.loadout} inventory={hunter.inventory} appearance={hunter.appearance} difficulty={hunter.settings.difficultyId}
        controlBindings={hunter.settings.controlBindings} huntAccessibility={hunter.settings.huntAccessibility}
        reducedGore={hunter.settings.reducedGore} screenShake={hunter.settings.screenShake} highContrastVision={hunter.settings.highContrastVision}
        externallyPaused={props.suspended} onSound={props.onSound} onFinish={finish} onAbort={abort} />
    </Suspense></div>
  </section>;
  if (phase === 'debrief' && result) return <section className={styles.shell} data-badlands-native-hunt="debrief" data-outcome={result.outcome}>
    <div className={styles.plate}><p className={styles.eyebrow}>Rapport de sortie · Yautja Prime</p>
      <h2 className={styles.title}>{result.outcome === 'success' ? 'Retour de la côte' : result.outcome === 'abandoned' ? 'Sortie interrompue' : 'Chasse échouée'}</h2>
      <p className={styles.lead}>Les observations de cette sortie sont prêtes à rejoindre ton journal Badlands et le bestiaire de ta campagne.</p>
      <dl className={styles.ledger}><div><dt>Scans réalisés</dt><dd>{result.scans}</dd></div><div><dt>Hostiles vaincus</dt><dd>{result.kills}</dd></div>
        <div><dt>Objectifs terminés</dt><dd>{result.completedObjectiveIds.length}/{hunt.mission.objectives.length}</dd></div>
        <div><dt>Durée</dt><dd>{Math.floor(result.elapsedSeconds)} s</dd></div></dl>
      {writeFailed && <p role="alert">Le rapport attend sa sauvegarde. Réessaie pour conserver la sortie.</p>}
      <div className={styles.actions}><button className={styles.primary} onClick={report} disabled={props.suspended} data-badlands-native-report autoFocus>Enregistrer le rapport et revenir {returnLabel}</button></div>
    </div>
  </section>;
  return <section className={styles.shell} data-badlands-native-hunt="briefing">
    <div className={styles.plate}><header className={styles.header}><p className={styles.eyebrow}>Yautja Prime · Désert de Verre · {BADLANDS_HOMEWORLD_TRAIL_V1.label}</p><h2 className={styles.title}>La côte de Yautja Prime</h2>
      <p className={styles.subtitle}>Ton chasseur et ton équipement · corniches, bras de mer et grande proie</p></header>
      <p className={styles.lead}>{hunt.mission.briefing}</p>
      <aside data-badlands-coast-briefing><h3>Message de {BADLANDS_HOMEWORLD_TRAIL_V1.contact}</h3>
        <p>{BADLANDS_HOMEWORLD_TRAIL_V1.contactRole}</p><p>« {BADLANDS_HOMEWORLD_TRAIL_V1.request} »</p></aside>
      <div className={styles.columns}><section><h3>Parcours</h3><ol className={styles.objectives}>{hunt.mission.objectives.map(objective => <li key={objective.id}><strong>{objective.label}</strong><span>{objective.description}</span></li>)}</ol></section>
        <section><h3>Faune reconnue</h3><ul>{BADLANDS_FAUNA_V1.map(enemy => <li key={enemy.id}>{enemy.name}</li>)}</ul>
          <p>Les silhouettes utilisent les nouvelles références. Le comportement et le parcours sont écrits pour le jeu.</p></section>
        <section><h3>Gestes</h3><dl className={styles.controls}>{(['hunt.moveLeft', 'hunt.moveRight', 'hunt.jump', 'hunt.melee', 'hunt.weaponPrimary', 'hunt.interact', 'hunt.scan', 'hunt.pause'] as const).map(action =>
          <div key={action}><dt>{({ 'hunt.moveLeft': 'Gauche', 'hunt.moveRight': 'Droite', 'hunt.jump': 'Saut', 'hunt.melee': 'Frapper', 'hunt.weaponPrimary': 'Arme', 'hunt.interact': 'Interagir', 'hunt.scan': 'Scanner', 'hunt.pause': 'Pause' })[action]}</dt><dd>{controlActionShortcut(action, hunter.settings.controlBindings)}</dd></div>)}</dl></section>
      </div>
      {props.onEquip && <section data-badlands-native-arsenal aria-label="Préparer les modèles Badlands">
        <h3>{equipmentEra.label}</h3><p>{equipmentEra.detail}</p>
        <div className={styles.actions}>{BADLANDS_NATIVE_ARSENAL_IDS_V1.map(id => {
          const entry = producedArsenalById(id);
          if (!entry) return null;
          const choice = equipProducedArsenal(props.save, id);
          const active = selectedProducedArsenal(props.save.appearance, entry.binding.id)?.id === id &&
            (entry.binding.kind === 'weapon' ? props.save.loadout.weaponIds.includes(entry.binding.id) : props.save.loadout.gearIds.includes(entry.binding.id));
          return <button key={id} type="button" className={styles.secondary} data-badlands-model={id} aria-pressed={active}
            disabled={props.suspended || !equipmentEra.available || !choice.ok || active}
            onClick={() => {
              if (!props.onEquip?.(id)) { setEquipmentMessage('Le choix attend sa sauvegarde. Ton équipement précédent est conservé.'); return; }
              setEquipmentMessage(`${entry.label} préparé pour cette sortie.`);
            }}>{entry.label}{active ? ' · équipé' : !choice.ok ? choice.failure === 'locked' ? ' · famille à débloquer' : choice.failure === 'era-unavailable' ? ' · âge lointain requis' : ' · emport insuffisant' : ''}</button>;
        })}</div><p role="status">{equipmentMessage}</p>
      </section>}
      <p>Le journal conserve tes scans, rencontres et retours réussis. Une sortie en cours se termine par l’extraction ou par Abandonner dans la pause ; la reprise au milieu du parcours n’est pas encore disponible.</p>
      {props.save.badlandsNativeV1 && <p data-badlands-native-progress>{props.save.badlandsNativeV1.victories} retour(s) réussi(s) · {props.save.badlandsNativeV1.attempts} sortie(s) · {props.save.badlandsNativeV1.scans} scan(s) conservé(s).</p>}
      <details data-badlands-other-stories><summary>Retrouver les autres récits de Badlands</summary>
        <p>Au Mausolée, la Grande galerie et le masque de Dek ouvrent la chronique Badlands : l’expédition Weyland-Yutani, puis la chasse de Dek avec Thia et Bud.</p>
        <p>Dans l’âge lointain, rejoins le véritable Conseil du Clan Ship et « Diplomatie de Genna » pour négocier avec leur clan indépendant.</p>
        <p>The PIT propose les duels de Dek, Kwei et Njohrr. La Caverne ambrée accueille l’entraînement de Dek et Kwei.</p>
      </details>
      {props.onAmengiCampaign && <aside data-badlands-amengi-entry>
        <h3>Sous les idoles</h3>
        <p>Des traces récentes disparaissent sous les statues du rivage. Vek’shan attend un chasseur pour retrouver les camps dissimulés dans les strates.</p>
        <button type="button" className={styles.secondary} disabled={props.suspended}
          onClick={props.onAmengiCampaign}>Suivre la piste des Amengi</button>
      </aside>}
      <div className={styles.actions}><button className={styles.secondary} onClick={props.onExit}>Revenir {returnLabel}</button><button className={styles.primary} data-badlands-native-start onClick={() => {
        setHunter({ loadout: props.save.loadout, inventory: props.save.inventory, appearance: resolveHunterPresentationV3(props.save, "campaign", normalizeHunterAppearanceV146).appearance, settings: props.save.settings });
        setPhase('hunt');
      }} disabled={props.suspended}>Commencer la chasse</button></div>
    </div>
  </section>;
}
