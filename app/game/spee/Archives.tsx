import { useEffect, useRef, useState } from 'react';
import { BODY } from './solar';
import { phaseNames, siteFor, type SpeeState } from './simulation';
import { MAX_SPEE_BYTES, type SpeeStore } from './storage';
import styles from './Archives.module.css';

type Props = {
  store: SpeeStore;
  state: SpeeState;
  onLoad: (state: SpeeState) => void;
  onBusy?: (busy: boolean) => void;
};
type Preview = Awaited<ReturnType<SpeeStore['previewImport']>> & { source: string };
const slotName = (id: string) => id === 'main' ? 'Principale' :
  id.startsWith('copy-') ? 'Copie ' + id.slice(5, 13) : id;
const errorText = (error: unknown) => error instanceof Error && !(error instanceof DOMException)
  ? error.message : 'Impossible de lire ou d’enregistrer la sauvegarde SPEE.';

function describe(s: SpeeState) {
  const count = s.reports.length;
  const site=siteFor(s);
  const title=site.bodyId?BODY[site.bodyId].name+' · '+site.name+' · '+s.samples+'/3':site.name;
  return [phaseNames[s.phase], title, Math.floor(s.time / 60) + ' min ' + Math.floor(s.time % 60) + ' s',
    count + (count > 1 ? ' rapports' : ' rapport')].join(' · ');
}

export default function Archives({ store, state, onLoad, onBusy }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const importButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [slots, setSlots] = useState<string[]>([]);
  const [selected, setSelected] = useState(store.slotId);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const target = slots.includes(selected) ? selected : slots[0];

  useEffect(() => {
    let active = true;
    store.listSlots().then(
      ids => { if (active) setSlots(ids); },
      reason => { if (active) setError(errorText(reason)); },
    );
    return () => { active = false; store.cancelImport(); };
  }, [store]);

  useEffect(() => {
    if (busy) return;
    if (preview) title.current?.focus();
    else if (opener.current) {
      opener.current.focus();
      opener.current = null;
    }
  }, [preview, busy]);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    onBusy?.(true);
    setError('');
    setNotice('');
    try { await action(); }
    catch (reason) { setError(errorText(reason)); }
    finally { setBusy(false); onBusy?.(false); }
  }

  function activate(next: SpeeState) {
    const id = store.slotId;
    setSelected(id);
    setSlots(ids => ids.includes(id) ? ids : [...ids, id]);
    setPreview(null);
    onLoad(next);
    setNotice('Partie chargée · ' + describe(next));
  }

  async function download() {
    const data = await store.exportSave(state);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    link.download = 'spee-' + store.slotId + '-r' + (store.revision || 1) + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setNotice('Téléchargement demandé.');
  }

  async function inspect(file?: File) {
    if (file && file.size > MAX_SPEE_BYTES) throw new Error('Le fichier SPEE dépasse la limite de 512 Kio.');
    const source = file ? await file.text() : await store.previousCopy(target);
    if (source === null) throw new Error('Aucune version précédente pour cette partie.');
    setPreview({ source, ...await store.previewImport(source) });
  }

  function cancel() {
    store.cancelImport();
    setPreview(null);
    setError('');
    setNotice('Import annulé.');
  }

  return (
    <section className={styles.archives} aria-label="Sauvegardes SPEE" aria-busy={busy}>
      <div className={styles.row}>
        <h2>Sauvegardes SPEE</h2>
        <small>{slotName(store.slotId)} · {store.revision ? 'révision ' + store.revision : 'non enregistrée'}</small>
      </div>
      <fieldset className={styles.actions} disabled={busy || !!preview}>
        {slots.length > 0 && (
          <div className={styles.row}>
            <select aria-label="Partie à charger" value={target} onChange={event => setSelected(event.target.value)}>
              {slots.map(id => <option key={id} value={id}>{slotName(id)}{id === store.slotId && ' · active'}</option>)}
            </select>
            <button type="button" onClick={() => run(async () => {
              const next = await store.load(target);
              if (!next) throw new Error('Cette sauvegarde est introuvable.');
              activate(next);
            })}>Charger</button>
            <button type="button" onClick={event => {
              opener.current = event.currentTarget;
              void run(() => inspect());
            }}>Version précédente</button>
          </div>
        )}
        <div className={styles.row}>
          <button type="button" onClick={() => run(download)}>Exporter</button>
          <button type="button" ref={importButton} onClick={() => input.current?.click()}>Importer un fichier</button>
          <input ref={input} hidden type="file" accept=".json,application/json" aria-label="Fichier SPEE"
            onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              opener.current = importButton.current;
              void run(() => inspect(file));
            }} />
          <small>JSON · 512 Kio max.</small>
        </div>
      </fieldset>
      {preview && (
        <div className={styles.preview}>
          <h3 ref={title} tabIndex={-1}>Aperçu · {slotName(preview.slotId)} · révision {preview.revision}</h3>
          <p>{describe(preview.state)}</p>
          {preview.migrated && <small>Ancienne sauvegarde adaptée au vol par vaisseau.</small>}
          <small>L’original reste intact. La copie devient la partie active.</small>
          <div className={styles.row}>
            <button type="button" disabled={busy} onClick={() => run(async () => {
              activate((await store.importCopy(preview.source)).state);
            })}>Créer et charger la copie</button>
            <button type="button" disabled={busy} onClick={cancel}>Annuler</button>
          </div>
        </div>
      )}
      <span role="status">{busy ? 'Vérification en cours…' : notice}</span>
      {error && <span role="alert" className={styles.error}>{error}</span>}
    </section>
  );
}
