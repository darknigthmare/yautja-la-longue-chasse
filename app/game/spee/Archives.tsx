import { useEffect, useRef, useState } from 'react';
import { BODY } from './solar';
import { phaseNames, siteFor, type SpeeState } from './simulation';
import type { SpeeStore } from './storage';
import { restoreExpedition } from './expeditionArchive';
import {starSystem} from './starCatalog';
import type {PageInfo} from './systemVolume';
import type { Register } from './earthRegister';
import {archiveSize,systemReport} from './systemMemory';
import {personalSummary} from './personalRecords';
import styles from './Archives.module.css';

type Props = {
  store: SpeeStore;
  state: SpeeState;
  forArchive?: () => SpeeState;
  register?: Register;
  onLoad: (state: SpeeState, register?: Register, localResume?:boolean) => void;
  onBusy?: (busy: boolean) => void;
};
type Preview = Awaited<ReturnType<SpeeStore['previewImport']>> & {source:Blob};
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

const windowSize=24;
type Report=ReturnType<typeof systemReport>[number];
type Shelf={state:SpeeState;store?:SpeeStore;sample?:Report[];count?:number};
function Worlds({state,store,sample,count}:Shelf){
  const [open,show]=useState(false);
  const [id,pick]=useState('');
  const [start,turn]=useState(0);
  const [list,fill]=useState<PageInfo[]>([]);
  const [saved,read]=useState<Report>();
  const [problem,refuse]=useState('');
  const [query,search]=useState('');
  const [usage,measure]=useState<StorageEstimate>();
  const log=state.space,rev=store?.revision;
  const disk=store?.volume;
  const rows=open&&log?[...systemReport(log),...sample??[]]:[];
  const items=[...rows,...list.filter(v=>!rows.some(r=>r.id===v.id)).map(v=>({id:v.id,name:starSystem(v.id)?.name??v.id,dormant:true}))];
  const chosen=id||items[0]?.id;
  const local=rows.find(q=>q.id===chosen);
  const found=!!local;
  const row=local??(saved?.id===chosen?saved:undefined);
  useEffect(()=>{
    if(!open||!store)return;
    let active=true;
    store.listWorlds(start,windowSize).then(
      entries=>{if(active)fill(entries);},
      e=>{if(active)refuse(errorText(e));}
    );
    navigator.storage?.estimate?.().then(v=>{if(active)measure(v);}).catch(()=>{});
    return ()=>{active=false;};
  },[store,rev,open,start]);
  useEffect(()=>{
    if(!open||!store||found||!chosen)return;
    let active=true;
    store.worldReport(state,chosen).then(record=>{
      if(!active)return;
      read(record);
      refuse(record?'':'Aucune trace enregistrée à cette adresse.');
    },e=>{if(active)refuse(errorText(e));});
    return ()=>{active=false;};
  },[store,rev,open,state,found,chosen]);
  if(!log||!log.systemArchive&&!log.biosphere&&!log.exoDigs?.length&&!log.exoGalleries?.length&&!disk?.count&&!count)return null;
  const total=disk?.count??count??0;
  const bytes=(disk?.bytes??0)+(log.systemArchive?archiveSize(log.systemArchive):0);
  const go=(offset:number)=>{turn(offset);fill([]);pick('');refuse('');search('');};
  const choose=(q:string)=>{pick(q);read(undefined);refuse('');};
  return <details className={styles.worlds} data-system-memory onToggle={e=>show(e.currentTarget.open)}>
    <summary>Mémoire des mondes · {total+(log.systemArchive?.length??0)} en réserve</summary>
    {open&&<div className={styles.entries}>
      {store&&total>windowSize&&<>
        <div className={styles.row}>
          <button type="button" disabled={!start} onClick={()=>go(Math.max(0,start-windowSize))}>Précédents</button>
          <small>{start+1}–{Math.min(start+windowSize,total)} sur {total}</small>
          <button type="button" disabled={start+windowSize>=total} onClick={()=>go(start+windowSize)}>Suivants</button>
        </div>
        <form className={styles.row} onSubmit={e=>{e.preventDefault();choose(query.trim().toLowerCase());}}>
          <input aria-label="Adresse du système" value={query} maxLength={128} placeholder="sys-…" onChange={e=>search(e.target.value)}/>
          <button type="submit" disabled={!query.trim()}>Retrouver</button>
        </form>
      </>}
      {!!items.length&&<select aria-label="Système conservé" value={chosen} onChange={e=>choose(e.target.value)}>
        {chosen&&!items.some(r=>r.id===chosen)&&<option value={chosen}>{chosen}</option>}
        {items.map(r=><option key={r.id} value={r.id}>{r.name} · {r.dormant?'en réserve':'résident'}</option>)}
      </select>}
      {problem&&<small role="alert" className={styles.error}>{problem}</small>}
      {row?<><small>{row.id} · {row.dormant?Math.floor(row.seconds)+' s de simulation à rattraper':'dernière surface chargée'}</small>
      <dl>
        <div><dt>Mondes</dt><dd>{row.bodies}</dd></div>
        <div><dt>Forages</dt><dd>{row.digs} · {row.depth} m</dd></div>
        <div><dt>Accès souterrains</dt><dd>{row.galleries}</dd></div>
        {!!row.couriers&&<div><dt>Courriers</dt><dd>{row.couriers} · {row.rescued} sauvés · {row.towed} remorqués</dd></div>}
        {!!row.cities&&<>
          <div><dt>Cités</dt><dd>{row.cities} · {row.population.toLocaleString('fr')} habitants</dd></div>
          <div><dt>Équipements publics</dt><dd>{row.works}</dd></div>
          <div><dt>Envois remis</dt><dd>{row.routes}</dd></div>
        </>}
        <div><dt>Régions</dt><dd>{row.regions}</dd></div>
        <div><dt>Effectif estimé</dt><dd>{row.animals}</dd></div>
        <div><dt>Naissances</dt><dd>{row.births}</dd></div>
        <div><dt>Filiations</dt><dd>{row.lineages} · G{row.generation}</dd></div>
        <div><dt>Refuges rejoints</dt><dd>{row.evacuations}</dd></div>
        <div><dt>Parcelles en reprise</dt><dd>{row.patches}</dd></div>
      </dl></>:!problem&&<small>{total?'Lecture du système…':'Aucun sol répertorié.'}</small>}
      {sample?<small>{total} systèmes vérifiés · aperçu des {sample.length} premiers.</small>:
        <small>{Math.ceil(bytes/1024).toLocaleString('fr')} Kio de traces · Restauration automatique à la descente. Le temps avance en jeu.</small>}
      {usage?.quota&&usage.usage!==undefined?<><meter aria-label="Espace utilisé par le site" value={usage.usage} max={usage.quota}/>
        <small>Stockage du site · {Math.ceil(usage.usage/1048576).toLocaleString('fr')} / {Math.floor(usage.quota/1048576).toLocaleString('fr')} Mio estimés</small></>:null}
    </div>}
  </details>;
}

function HunterRecords({state}:{state:SpeeState}) {
  const personal = personalSummary(state.records);
  if (!personal?.count) return null;
  return <p data-hunt-records={personal.count}>
    Honneur {personal.honor} · Trophées {personal.trophies} · Mondes étudiés {personal.worlds}
  </p>;
}

export default function Archives({ store, state, register, onLoad, onBusy, forArchive }: Props) {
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

  function activate(next: SpeeState, restored?: Register, localResume=false) {
    const id = store.slotId;
    setSelected(id);
    setSlots(ids => ids.includes(id) ? ids : [...ids, id]);
    setPreview(null);
    onLoad(next, restored,localResume);
    setNotice('Partie chargée · ' + describe(next));
  }

  async function download(whole = false) {
    const file=await store.exportFile(forArchive?.()??state,whole?register:undefined);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = (whole ? 'spee-expedition-' : 'spee-') + store.slotId + '-r' + (store.revision || 1) + (file.type==='application/json'?'.json':'.spee');
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setNotice('Téléchargement demandé.');
  }

  async function inspect(file?: File) {
    const source=file??await store.previousFile(target);
    if (source === null) throw new Error('Aucune version précédente pour cette partie.');
    setPreview({source,...await store.previewImport(source)});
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
      {!preview&&<HunterRecords state={state}/>}
      {!preview&&<Worlds key={store.slotId} state={state} store={store}/>}
      <fieldset className={styles.actions} disabled={busy || !!preview}>
        {slots.length > 0 && (
          <div className={styles.row}>
            <select aria-label="Partie à charger" value={target} onChange={event => setSelected(event.target.value)}>
              {slots.map(id => <option key={id} value={id}>{slotName(id)}{id === store.slotId && ' · active'}</option>)}
            </select>
            <button type="button" onClick={() => run(async () => {
              const next = await store.load(target);
              if (!next) throw new Error('Cette sauvegarde est introuvable.');
              activate(next,undefined,true);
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
          <input ref={input} hidden type="file" accept=".json,.spee,application/json,application/x-spee-worlds" aria-label="Fichier SPEE"
            onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              opener.current = importButton.current;
              void run(() => inspect(file));
            }} />
          {register && <button type="button" data-spee-action="save-all" onClick={() => run(() => download(true))}>Expédition complète ↓</button>}
          <small>Mission active · 512 Kio. Registres du chasseur · 4 Mio. Les mondes utilisent l’espace disponible. Garde une copie JSON ou .spee hors du navigateur.</small>
        </div>
      </fieldset>
      {preview && (
        <div className={styles.preview}>
          <h3 ref={title} tabIndex={-1}>Aperçu · {slotName(preview.slotId)} · révision {preview.revision}</h3>
          <p>{describe(preview.state)}</p>
          <HunterRecords state={preview.state}/>
          <Worlds state={preview.state} sample={preview.worldSample} count={preview.worldCount}/>
          {preview.migrated && <small>Ancienne sauvegarde adaptée au vol par vaisseau.</small>}
          <small>La mission d’origine reste disponible. La copie devient la partie active.</small>
          {preview.bundle && <p>Cette archive contient {preview.bundle.sites} installations, {preview.bundle.cells} cellules et {preview.bundle.register.reports.length} relevés. Restaurer le tout remplace aussi le paquetage, les bases et le Registre partagés par les parties de ce navigateur.</p>}
          <div className={styles.row}>
            <button type="button" disabled={busy} onClick={() => run(async () => {
              activate((await store.importCopy(preview.source)).state);
            })}>{preview.bundle?'Copier la mission seule':'Créer et charger la copie'}</button>
            {preview.bundle && register && <button type="button" data-spee-action="restore-all" disabled={busy} onClick={() => run(async () => {
              const box = preview.bundle!;
              const next = await store.importCopy(preview.source);
              let restored: Register;
              try { restored = restoreExpedition(box, register); }
              catch {
                activate(next.state);
                throw new Error('Mission copiée. Le stockage a refusé la restauration du terrain. Le paquetage et le Registre locaux sont conservés.');
              }
              activate(next.state, restored);
            })}>Copier la mission et remplacer le terrain</button>}
            <button type="button" disabled={busy} onClick={cancel}>Annuler</button>
          </div>
        </div>
      )}
      <span role="status">{busy ? 'Vérification en cours…' : notice}</span>
      {error && <span role="alert" className={styles.error}>{error}</span>}
    </section>
  );
}
