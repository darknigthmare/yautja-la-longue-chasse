"use client";

/* eslint-disable @next/next/no-img-element -- user-supplied native PNG sources */
import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {RECENT_SPRITE_LIBRARY_V85,RECENT_SPRITE_ASSETS_V85,RECENT_SPRITE_KINDS_V85,
 normalizeRecentSpriteTextV85,recentSpritePreferredCountV85,type RecentSpriteSourceV85} from './systems/recentSpriteLibraryV85';
import {RECENT_SPRITE_CODEX_V85} from './systems/recentSpriteCodexV85';
import styles from './RecentSpriteLibraryV85.module.css';

const PAGE_SIZE=18;
function SourceImageV85({asset,thumbnail=false}:{asset:RecentSpriteSourceV85;thumbnail?:boolean}){
 const[status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 // Very tall source sheets can exceed 50 million pixels. Keep their native
 // bytes accessible without decoding several of them just by opening a page.
 const largeReference=asset.kind==='reference'&&asset.width*asset.height>12_000_000;
 const[requested,setRequested]=useState(!largeReference);
 if(largeReference&&thumbnail)return<div className={styles.thumbnail}><p className={styles.imageStatus}>Planche originale<br/>{asset.width} × {asset.height}</p></div>;
 if(!requested)return<div className={styles.imageSurface}><p className={styles.imageStatus}>Source entière de grand format ({asset.width} × {asset.height}). Elle est conservée sans découpage. Son chargement peut demander beaucoup de mémoire.</p><button type="button" onClick={()=>setRequested(true)}>Afficher cette source grand format</button></div>;
 return<div className={thumbnail?styles.thumbnail:styles.imageSurface} data-source-status-v85={status}>
  <img src={asset.src} alt={thumbnail?'':asset.label} width={asset.width||1024} height={asset.height||1536}
   loading={thumbnail?'lazy':'eager'} decoding="async" hidden={status==='error'} onLoad={()=>setStatus('ready')} onError={()=>setStatus('error')}/>
  {status==='error'&&<p className={styles.imageStatus}>Source indisponible à cet emplacement.</p>}
  {!thumbnail&&status==='loading'&&<p className={styles.imageStatus} role="status">Chargement de l’image…</p>}
 </div>;
}

/** Read-only source library. Root owns opening, closing and pausing the game;
 * this panel owns filters/focus and never mutates progression or character art. */
export default function RecentSpriteLibraryV85({onClose}:{onClose:()=>void}){
 const titleId=useId(),panel=useRef<HTMLElement>(null),closeButton=useRef<HTMLButtonElement>(null);
 const[query,setQuery]=useState(''),[kind,setKind]=useState(''),[pack,setPack]=useState(''),[group,setGroup]=useState('');
 const[includeHistory,setIncludeHistory]=useState(false),[page,setPage]=useState(0),[selectedId,setSelectedId]=useState('');
 useEffect(()=>{const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;closeButton.current?.focus();
  const keydown=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();onClose();return;}
   if(event.key!=='Tab')return;const controls=Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, a[href]')??[]),first=controls[0],last=controls.at(-1);
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  };window.addEventListener('keydown',keydown);return()=>{window.removeEventListener('keydown',keydown);previous?.focus();};
 },[onClose]);
 const groups=useMemo(()=>Array.from(new Map(RECENT_SPRITE_ASSETS_V85.map(asset=>[asset.groupId,asset.groupLabel])).entries()).sort((a,b)=>a[1].localeCompare(b[1],'fr')),[]);
 const results=useMemo(()=>{const search=normalizeRecentSpriteTextV85(query);
  return RECENT_SPRITE_ASSETS_V85.filter(asset=>(includeHistory||asset.preferredVersion)&&(!kind||asset.kind===kind)&&(!pack||asset.packId===pack)&&(!group||asset.groupId===group)
   &&(!search||normalizeRecentSpriteTextV85(`${asset.label} ${asset.groupLabel} ${asset.roleLabel} ${asset.identityId} ${asset.sourceStatus} ${asset.sourcePath}`).includes(search)));
 },[query,kind,pack,group,includeHistory]);
 const currentPage=Math.min(page,Math.max(0,Math.ceil(results.length/PAGE_SIZE)-1)),visible=results.slice(currentPage*PAGE_SIZE,(currentPage+1)*PAGE_SIZE);
 const selected=results.find(asset=>asset.id===selectedId)??visible[0],record=selected?RECENT_SPRITE_CODEX_V85.find(item=>item.source.id===selected.id):null;
 const resetPage=()=>{setPage(0);setSelectedId('');};
 return<div className={styles.overlay}><section ref={panel} className={styles.library} role="dialog" aria-modal="true" aria-labelledby={titleId} data-recent-sprite-library-v85="true">
  <header className={styles.header}><div><p className={styles.eyebrow}>ARCHIVES VISUELLES · CHASSE ET MONDE NATAL</p><h2 id={titleId}>Personnages, équipements et décors</h2></div><button ref={closeButton} type="button" onClick={onClose} aria-label="Fermer la bibliothèque">Fermer</button></header>
  <p>Consultez les variantes documentées par clan, lignée et fonction. Les images sont présentées dans leur orientation d’origine ; les poses fixes et les versions antérieures gardent leur fiche source.</p>
  <div className={styles.recoveredPacks} aria-label="Raccourcis des sources">
   <button type="button" data-recovered-pack="customisation" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('archive-customisation-lot05-20261204');resetPage();}}>Customisation · {RECENT_SPRITE_LIBRARY_V85.nativeArchiveCustomisationFiles20261204} sélections</button>
   <button type="button" data-recovered-pack="customisation-pr257" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('customisation-lot08-pr257-sources');resetPage();}}>Customisation · LOT08 · {recentSpritePreferredCountV85('customisation-lot08-pr257-sources')} sources courantes</button>
   <button type="button" data-recovered-pack="customisation-pr257-lot09" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('customisation-lot09-pr257-sources');resetPage();}}>Customisation · LOT09 · {recentSpritePreferredCountV85('customisation-lot09-pr257-sources')} sources courantes</button>
   <button type="button" data-recovered-pack="customisation-pr257-lot10" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('customisation-lot10-pr257-sources');resetPage();}}>Customisation · LOT10 · {recentSpritePreferredCountV85('customisation-lot10-pr257-sources')} équipements courants</button>
   <button type="button" data-recovered-pack="customisation-pr257-lot12" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('customisation-lot11-12-pr257-sources-20261205');resetPage();}}>Customisation · LOT11–12 · Greyback / canon Assassin</button>
   <button type="button" data-recovered-pack="customisation-pr257-lot13" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('customisation-lot13-pr257-sources-20261205');resetPage();}}>Customisation · LOT13 · Alpha / hache Viking / marteau Norse</button>
   <button type="button" data-recovered-pack="predator-2018-reconstructed-sources" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('predator-2018-reconstruction-sources-20261205');resetPage();}}>The Predator 2018 · Fugitive reconstruit</button>
   <button type="button" data-recovered-pack="kok-ursa-portrait-sources" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('kok-ursa-portrait-sources-20261205');resetPage();}}>Killer of Killers · portrait d’Ursa</button>
   <button type="button" data-recovered-pack="predator2-harrigan-portrait-sources" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('predator2-harrigan-portrait-sources-20261205');resetPage();}}>Predator 2 · portrait de Harrigan</button>
   <button type="button" data-recovered-pack="phg-v182-archive-sources" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(true);setPack('phg-v182-archive-sources-20261205');resetPage();}}>PHG V182 · Shock Gauntlet · archive provisoire</button>
   <button type="button" data-recovered-pack="xeno-reconstructed-states" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('xeno-prime-reconstruction-20261204');resetPage();}}>Xeno Prime · {RECENT_SPRITE_LIBRARY_V85.nativeXenoReconstructedStates20261204} états reconstruits</button>
   <button type="button" data-recovered-pack="badlands-reconstructed-sources" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('badlands-recovery-20261204-sources');resetPage();}}>Badlands · {RECENT_SPRITE_LIBRARY_V85.nativeBadlandsReconstructedSources20261204} sources reconstruites</button>
   <button type="button" data-recovered-pack="badlands-v15-native" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('badlands-v15-native-20261204');resetPage();}}>Badlands · V15 · {RECENT_SPRITE_LIBRARY_V85.nativeBadlandsV15Sources20261204} originaux publiés</button>
   <button type="button" data-recovered-pack="badlands-lighting-studies" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('badlands-lighting-studies-20261204');resetPage();}}>Badlands · {RECENT_SPRITE_LIBRARY_V85.nativeBadlandsLightingStudies20261204} luminaires documentés</button>
   <button type="button" data-recovered-pack="rts-v238-sources" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('rts-v238-pr254-sources-20261204');resetPage();}}>RTS V238 · {RECENT_SPRITE_LIBRARY_V85.nativeRtsV238Sources20261204} originaux / {RECENT_SPRITE_LIBRARY_V85.nativeRtsV238RuntimeImages20261204} images</button>
   {RECENT_SPRITE_LIBRARY_V85.rtsV239V241Recovery20261205.versions.map(lot=><button type="button" key={lot.version} data-recovered-pack={`rts-v${lot.version}-sources`} onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack(`rts-v${lot.version}-pr254-sources-20261205`);resetPage();}}>RTS V{lot.version} · {lot.originalSources} originaux / {lot.runtimeImages} images</button>)}
   <button type="button" data-recovered-pack="rts-v242-sources" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('rts-v242-pr254-sources-20261205');resetPage();}}>RTS V242 · {RECENT_SPRITE_LIBRARY_V85.rtsV242Recovery20261205.originalSources} originaux / {RECENT_SPRITE_LIBRARY_V85.rtsV242Recovery20261205.runtimeImages} images</button>
   <button type="button" data-recovered-pack="homeworld-v241-sources" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('homeworld-v241-pr255-sources-20261204');resetPage();}}>Homeworld V241 · {RECENT_SPRITE_LIBRARY_V85.nativeHomeworldV241Webps20261204} WebP / {RECENT_SPRITE_LIBRARY_V85.nativeHomeworldV241Pngs20261204} PNG</button>
   <button type="button" data-recovered-pack="homeworld-mmk-pass7-sources" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('homeworld-mmk-pass7-source-access-20261204');resetPage();}}>Homeworld MMK · {RECENT_SPRITE_LIBRARY_V85.nativeHomeworldMmkSources20261204} sources courantes</button>
   <button type="button" data-recovered-pack="homeworld-v236-sources" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('homeworld-v236-pr255-sources-20261204');resetPage();}}>Homeworld V236 · {RECENT_SPRITE_LIBRARY_V85.nativeHomeworldV236Originals20261204} PNG / {RECENT_SPRITE_LIBRARY_V85.nativeHomeworldV236Derivatives20261204} WebP</button>
   <button type="button" data-recovered-pack="homeworld" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('archive-homeworld-batch50-20261204');resetPage();}}>Homeworld · {RECENT_SPRITE_LIBRARY_V85.nativeArchiveHomeworldFiles20261204} décors</button>
   <button type="button" data-recovered-pack="trophy-gallery" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('archive-trophy-gallery-v1-20261204');resetPage();}}>Galerie des trophées · {RECENT_SPRITE_LIBRARY_V85.nativeArchiveTrophyGalleryFiles20261204} décors</button>
   <button type="button" data-recovered-pack="pit-references" onClick={()=>{setQuery('');setKind('');setGroup('');setIncludeHistory(false);setPack('archive-pit-references-v1-20261204');resetPage();}}>The PIT · {RECENT_SPRITE_LIBRARY_V85.nativeArchivePitReferenceFiles20261204} références</button>
  </div>
  <p>Les lots proposent leurs versions de travail retenues, avec revue et provenance. Les raccourcis d’archives provisoires activent l’historique ; les études de corps, pièces et décors restent identifiés par leur rôle.</p>
  {pack==='homeworld-v241-pr255-sources-20261204'&&<p data-homeworld-v241-source-summary>{RECENT_SPRITE_LIBRARY_V85.nativeHomeworldV241Sources20261204} sources : {RECENT_SPRITE_LIBRARY_V85.nativeHomeworldV241Webps20261204} composants WebP, {RECENT_SPRITE_LIBRARY_V85.nativeHomeworldV241ComponentSheets20261204} planches PNG et {RECENT_SPRITE_LIBRARY_V85.nativeHomeworldV241Compositions20261204} compositions PNG. Les compositions sont des références fixes sur fond sombre.</p>}
  {pack==='homeworld-mmk-pass7-source-access-20261204'&&<p data-homeworld-mmk-source-summary>{RECENT_SPRITE_LIBRARY_V85.nativeHomeworldMmkMarketSources20261204} sources de marché, {RECENT_SPRITE_LIBRARY_V85.nativeHomeworldMmkMountSources20261204} du secteur des montures et {RECENT_SPRITE_LIBRARY_V85.nativeHomeworldMmkKennelSources20261204} des chenils. Ces décors et accessoires fixes conservent leurs identités et leurs états documentés.</p>}
  {pack==='homeworld-v236-pr255-sources-20261204'&&<p data-homeworld-v236-source-summary>{RECENT_SPRITE_LIBRARY_V85.nativeHomeworldV236Objects20261204} objets distincts : chaque PNG original et son WebP de diffusion représentent le même poste, coffre ou mémorial. Les WebP publiés sont des dérivés réduits et encodés avec pertes.</p>}
  {pack.startsWith('customisation-lot')&&<p data-customisation-current-selection>{RECENT_SPRITE_LIBRARY_V85.archivedCustomisationSources20261205} anciennes vues de corps ont été retirées de la sélection courante pour leurs tenues humaines. Elles restent consultables en activant l’historique.</p>}
  {pack==='customisation-lot11-12-pr257-sources-20261205'&&<p data-customisation-lot12-summary>Greyback équipé : une vue de face. Assassin : un canon de poignet isolé. Les deux sources conservent leurs détails et leurs limites de référence.</p>}
  {pack==='customisation-lot13-pr257-sources-20261205'&&<p data-customisation-lot13-summary>Alpha équipé : une étude de face issue de sa référence NECA. Hache Viking et marteau Norse : deux armes entières de Hunting Grounds, avec leurs références de production.</p>}
  {/^rts-v(239|240|241|242)-pr254-sources-20261205$/.test(pack)&&<p data-rts-current-source-summary>Les originaux et leurs images extraites montrent les mêmes sujets. Chaque image conserve le lien vers sa planche ; les essais écartés ne font pas partie de cette sélection.</p>}
  {pack==='rts-v242-pr254-sources-20261205'&&<p data-rts-v242-source-summary>Pisteurs et piégeurs : 32 poses. Voyageurs humains : 16 poses. Empreintes et piège : quatre objets ou états indépendants. Les mains de portage restent vides pour recevoir le piège séparé.</p>}
  {pack==='predator-2018-reconstruction-sources-20261205'&&<p data-predator-2018-source-summary>Fugitive : nouvelle reconstruction en vue de trois quarts, à comparer aux références officielles. L’essai Upgrade reste écarté pour ses articulations de figurine ; aucune version corrigée n’a été produite.</p>}
  {pack==='kok-ursa-portrait-sources-20261205'&&<p data-kok-ursa-portrait-summary>Ursa : portrait de trois quarts d’après deux photogrammes officiels. Les références du visage, de la coiffure et du costume sont consultables dans sa fiche.</p>}
  {pack==='predator2-harrigan-portrait-sources-20261205'&&<p data-predator2-harrigan-portrait-summary>Mike Harrigan : portrait candidat de trois quarts d’après un photogramme officiel de Predator 2. Sa fiche donne accès au PNG original et à la référence du visage, de la chemise et de la sangle.</p>}
  {pack==='phg-v182-archive-sources-20261205'&&<p data-phg-v182-archive-summary>Archive provisoire V182 : {RECENT_SPRITE_LIBRARY_V85.phgV182ArchiveRecovery20261205.originalConcepts} concept de Shock Gauntlet et {RECENT_SPRITE_LIBRARY_V85.phgV182ArchiveRecovery20261205.derivativePngs} dérivés, soit {RECENT_SPRITE_LIBRARY_V85.phgV182ArchiveRecovery20261205.archivePngEntries} fichiers pour {RECENT_SPRITE_LIBRARY_V85.phgV182ArchiveRecovery20261205.distinctPngContents} images distinctes. Les découpes, masques et phases lumineuses restent des études non équipables ; la phase 04 et le masque rouge sont identiques. La source a été détourée lors de sa production initiale. {includeHistory?'Les sources provisoires sont affichées.':'Activez l’historique pour consulter ce lot.'}</p>}
  <p className={styles.notice}>{RECENT_SPRITE_LIBRARY_V85.uniqueReferencedHashes.toLocaleString('fr')} empreintes natives distinctes référencées, dont {RECENT_SPRITE_LIBRARY_V85.nativeEnforcerAlternativeFilesV107} poses alternatives V107 des mêmes identités, {RECENT_SPRITE_LIBRARY_V85.nativeEnforcerFilesV611} Enforcers V6.11, {RECENT_SPRITE_LIBRARY_V85.nativeEnforcerFilesV612} Enforcers V6.12, {RECENT_SPRITE_LIBRARY_V85.nativeEnforcerFilesV613} Enforcers V6.13, {RECENT_SPRITE_LIBRARY_V85.nativeEnforcerFilesV614} Enforcers V6.14, {RECENT_SPRITE_LIBRARY_V85.nativeNpcFilesV615} jeunes enfants V6.15, {RECENT_SPRITE_LIBRARY_V85.nativeRecoveredFilesV87} PNG récupérés en V87, {RECENT_SPRITE_LIBRARY_V85.nativeRecoveredFilesV88} planches historiques retrouvées en V88, {RECENT_SPRITE_LIBRARY_V85.nativeReferenceFilesV89} références Badlands ajoutées en V89 et les {RECENT_SPRITE_LIBRARY_V85.nativeGarrisonFilesV86} individus de garnison V6.8. Les poses fixes, cavaliers assemblés, illustrations et reconstitutions restent identifiés comme tels ; aucune nouvelle animation n’est déduite d’un PNG.</p>
  <div className={styles.filters}>
   <label>Rechercher<input type="search" value={query} maxLength={120} placeholder="Clan, rôle, Kalisk, texture…" onChange={event=>{setQuery(event.target.value);resetPage();}}/></label>
   <label>Famille<select value={kind} onChange={event=>{setKind(event.target.value);resetPage();}}><option value="">Toutes les familles</option>{RECENT_SPRITE_KINDS_V85.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
   <label>Pack<select value={pack} onChange={event=>{setPack(event.target.value);resetPage();}}><option value="">Tous les packs</option>{RECENT_SPRITE_LIBRARY_V85.packs.filter(item=>item.pngEntriesImported>0).map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
   <label>Clan ou groupe<select value={group} onChange={event=>{setGroup(event.target.value);resetPage();}}><option value="">Tous les groupes</option>{groups.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
  </div>
  <label className={styles.history}><input type="checkbox" checked={includeHistory} onChange={event=>{setIncludeHistory(event.target.checked);resetPage();}}/>Inclure les anciennes versions et sources provisoires</label>
  <p className={styles.count} role="status" aria-live="polite">{results.length.toLocaleString('fr')} fiche(s) · page {results.length?currentPage+1:0} sur {Math.ceil(results.length/PAGE_SIZE)}</p>
  {selected&&<figure className={styles.viewer} data-selected-sprite-v85={selected.id}>
   <SourceImageV85 key={selected.id} asset={selected}/><figcaption><div><h3>{selected.label}</h3><p>{selected.groupLabel} · {selected.roleLabel||selected.kind} · {selected.version}</p>
    <p>{selected.width} × {selected.height} · {selected.pose}</p><p className={styles.status}>Statut source : {selected.sourceStatus}{selected.producerStatus?' · '+selected.producerStatus:''}</p>
    {selected.archiveSelectionReason&&<p className={styles.notice} data-archived-source-selection>Source écartée de la sélection courante : {selected.archiveSelectionReason}</p>}
    <p>{selected.sourceNote}</p><p>{selected.sourceArchive}{selected.insideArchive?' → '+selected.insideArchive:''}</p>
    <details><summary>Identité et provenance</summary><p>Identité : {selected.identityId}</p><p>Fichier : {selected.sourcePath}</p><p className={styles.hash}>SHA256 {selected.sha256}</p>
     {selected.sourceDelivery&&<p><a href={selected.sourceDelivery.url} target="_blank" rel="noopener noreferrer">Livraison Git publiée · PR #{selected.sourceDelivery.pullRequest}</a></p>}
     {record&&<ul>{record.constraints.map((constraint,index)=><li key={index}>{constraint}</li>)}</ul>}
     {!!record?.historicalVariants.length&&<p>Autres fiches de cette identité : {record.historicalVariants.length}. Activez l’historique pour les consulter.</p>}
    </details>
    {!!selected.sourceReferences?.length&&<details data-source-references-v85><summary>Bases natives de comparaison</summary>{selected.sourceReferenceBasis&&<p>{selected.sourceReferenceBasis}</p>}{selected.sourceReferences.map((reference,index)=>typeof reference==='string'
    ?<p key={`${reference}-${index}`}><a data-source-reference-url-v85 href={reference} target="_blank" rel="noopener noreferrer" style={{overflowWrap:'anywhere'}}>{reference}</a></p>
    :<figure key={reference.id}>
    <figcaption>{reference.id} · {reference.label}</figcaption><a href={reference.src} target="_blank" rel="noopener noreferrer"><img src={reference.src} alt={`Base native ${reference.id} · ${reference.label}`} width={reference.width} height={reference.height} loading="lazy" style={{width:'100%',height:300,objectFit:'contain'}}/></a>
    <p>{reference.width} × {reference.height} · <a href={reference.src} target="_blank" rel="noopener noreferrer">Ouvrir cette base native</a></p>
    {reference.publicationUrl&&<p><a data-source-reference-publication-v85 href={reference.publicationUrl} target="_blank" rel="noopener noreferrer">Publication source · {reference.publicationLabel??reference.label}</a></p>}
    </figure>)}</details>}
   </div><a href={selected.src} target="_blank" rel="noopener noreferrer">Image originale</a></figcaption>
  </figure>}
  <div className={styles.grid}>{visible.map(asset=><button type="button" key={asset.id} className={styles.card} aria-pressed={asset.id===selected?.id} onClick={()=>setSelectedId(asset.id)}>
   <SourceImageV85 asset={asset} thumbnail/><strong>{asset.label}</strong><small>{asset.groupLabel} · {asset.version}</small><small>{asset.preferredVersion?'Version préférée de cette identité':'Version conservée ou provisoire'}</small>
  </button>)}</div>
  {!results.length&&<p>Aucune source ne correspond à ces filtres. <button type="button" onClick={()=>{setQuery('');setKind('');setPack('');setGroup('');resetPage();}}>Réinitialiser</button></p>}
  {results.length>PAGE_SIZE&&<nav className={styles.pagination} aria-label="Pages de la bibliothèque"><button type="button" disabled={currentPage===0} onClick={()=>{setPage(currentPage-1);setSelectedId('');}}>Page précédente</button><button type="button" disabled={(currentPage+1)*PAGE_SIZE>=results.length} onClick={()=>{setPage(currentPage+1);setSelectedId('');}}>Page suivante</button></nav>}
  <footer className={styles.footer}>L’archive V85 conserve les {RECENT_SPRITE_LIBRARY_V85.summary.metadataOnlyNpcVariants} fiches documentaires du pack PNJ V84. Les 640 PNG originaux restaurés sont consultables dans la galerie des variantes V84. Ces dessins sont des poses fixes ; les cycles natifs de marche et les autres animations conservent leurs systèmes dédiés.</footer>
 </section></div>;
}
