import {ToolPanel} from './FieldToolPanel';
import type {ToolDesk} from './fieldBench';
import {ClinicPanel,type ClinicProps} from './ClinicPanel';
import {BayBook,type BayProps} from './BayBook';
import {MissionBoard} from './MissionHud';
import type {MissionRegister} from './exoMissions';
import type {MissionAction} from './exoMissionSession';
import {CityBook} from './ExoCityHud';
import type {FindRegister} from './spaceFinds';
import type {CityRegister} from './exoCityRules';
import {useEffect,useRef,useState} from 'react';
import tuning from './data/exoHuntTuning.json';
import {exoHuntBody,exoSpecies,exoSurveyProgress,sameExoWorld,type ExoWorld,type Niche} from './exoBestiary';
import {exoHonorValue,exoTrophies} from './exoTrophies';
import type {ExoHuntState} from './exoHuntState';
import {SIGNS,STELAE,chronicleOf,decipher,learnedSigns,newRuinRegister,type RuinRegister} from './exoRuins';
import {ExoCalls,type CallAction} from './ClanCalls';
import {HonorPage,type HonorBook} from './HonorPage';
import {honorRank,shunned,summons,type HearingAct} from './exoHonor';
import {MandateBoard,type MandateBook} from './MandateBoard';
import {mandateTuning} from './exoMandates';
import type {MandateAction} from './exoMandateSession';
import {ExoForge} from './ExoForge';
import {ExoArmory,type ArmsBook} from './ExoArmory';
import {ExoHunters,type KinBook} from './ExoHunters';
import type {GearRegister} from './exoGear';
import type {GearAction} from './exoGearSession';
import type {CallRegister} from './exoCalls';
import {Inscription} from './ExoRuinHud';
import stones from './ExoRuins.module.css';
import {styleNote} from './exoHuntSession';
import {worldName} from './ExoHuntHud';
import type {ArmSlot} from './exoArsenal';
import {Naturalist} from './ExoWildHud';
import {TitanBook} from './ExoTitanHud';
import type {TitanRegister} from './exoTitanRules';
import {RaceBook,type RaceBookProps} from './RaceHud';
import {StableBook} from './ExoMountHud';
import {KennelBook} from './ExoHoundHud';
import {PartyBook} from './ExoPartyHud';
import type {PartyBook as Party} from './exoPartySession';
import type {PartnerId} from './exoParty';
import {EventTally} from './ExoEventHud';
import type {KennelBook as Kennel} from './exoHoundSession';
import type {KennelAction} from './exoHounds';
import type {StableEntry} from './exoMountSession';
import type {StableAction} from './exoMounts';
import {lessons,rivalName,rivalTuning,type RivalRegister} from './exoRivals';
import {ecologyOf} from './exoLineages';
import type {NaturalistRegister} from './exoNaturalist';
import {adviseVision,visionName} from './exoVision';
import css from './ExoHunt.module.css';
import {BannedBook} from './ExoBannedHud';
import type {BannedRegister} from './exoBanned';

type Alcoves={plan:import('./convoy').AlcovePlan;install:(id:string,revision:number,cost:number)=>void};
function Expansion({plan,install}:Alcoves){
  const [confirm,review]=useState(false);
  return <section className={css.alcoves} data-alcoves={plan.slots}>
    <h3>Salle des trophées · {plan.slots} alcôves</h3>
    <p>{plan.slots===4?'Deux alcôves hautes ajoutent 24 supports et confient au pilote un porteur personnel.':''}</p>
    {plan.why?<p role="status">{plan.why}</p>:
      confirm?<><p>Le clan prélèvera {plan.cost} marques sur les {plan.marks} acquises.</p>
        <button data-refit="yes" onClick={()=>install(plan.id!,plan.revision,plan.cost)}>Confirmer les travaux</button>
        <button onClick={()=>review(false)}>Renoncer</button></>:
      <button data-refit="review" onClick={()=>review(true)}>Agrandir · {plan.cost} marques</button>}
  </section>;
}
type Props={tools?:ToolDesk;alcoves?:Alcoves;clinic?:ClinicProps;race?:RaceBookProps;bay?:BayProps;party?:Party|null;partner?:(id:PartnerId,comes:boolean)=>void;honor?:HonorBook|null;plead?:(a:HearingAct)=>void;mandates?:MandateBook|null;mandate?:(a:MandateAction)=>void;/** Page opened at once, when a door of the city asks for it. */ first?:'forge'|'arms'|'vivarium'|'mounts'|'clinic'|'wall'|'species'|'honor';events?:{followed:number;stones:number}|null;hounds?:Kennel|null;kennel?:(a:KennelAction)=>void;missions?:{register:MissionRegister;order:string;warning:string;locked:boolean}|null;mission?:(a:MissionAction)=>void;finds?:FindRegister|null;banned?:{register:BannedRegister;warning:string}|null;kin?:KinBook|null;wear?:(id:string)=>void;mounts?:{list:StableEntry[];warning:string;free:boolean}|null;stable?:(a:StableAction)=>void;arms?:ArmsBook|null;arm?:(slot:ArmSlot,id:string)=>void;rivals?:{register:RivalRegister;warning:string}|null;wild?:NaturalistRegister|null;titans?:TitanRegister|null;cities?:CityRegister|null;duels?:readonly {system:string;body:string;name:string}[]|null;gear?:{register:GearRegister;warning:string}|null;equip?:(a:GearAction)=>void;save:ExoHuntState;ruins?:RuinRegister|null;calls?:{register:CallRegister;locked:boolean}|null;aboard?:boolean;answer?:(a:CallAction)=>void;here?:ExoWorld;onClose:()=>void};
const niches=Object.keys(tuning.bestiary.species) as Niche[];
const role:Record<Niche,string>={grazer:'Brouteur',runner:'Coureur',stalker:'Rôdeur',alpha:'Dominant'};
const kelvin=(n:number)=>(n>0?'+':n<0?'−':'')+Math.abs(n)+' K';
const arms={blade:'Lames',plasma:'Plasma',lance:'Lance'};

/** One skull per niche: brow, muzzle and horns change, never the framing. */
function Skull({niche}:{niche:Niche}){
  const wide=niche==='grazer',thin=niche==='runner',big=niche==='alpha';
  // Left half only, mirrored: a skull seen from the front.
  const horn=big?'M24 17C13 19 5 12 7 2c4 7 10 9 19 8z':thin?'M28 13C24 9 23 5 26 0c1 5 2 8 5 11z':
    wide?'M20 18c-4-2-7 0-8 4 4 0 6 1 8 2z':'M22 16 15 6l11 6z';
  const bone=wide?'M32 9C23 9 17 15 17 23c0 4 2 5 3 8-1 3-1 5 0 8l3 11c1 5 4 8 9 9z':
    thin?'M32 10c-8 0-12 5-12 12 0 4 2 6 3 9l3 14 3 14c1 2 2 3 3 3z':
    'M32 9C22 9 16 15 15 23c0 4 3 6 5 8-1 3 0 5 1 8l4 9c2 3 4 4 7 4z';
  const teeth=wide?'M27 58v4M30 59v4':thin?'M30 60v4':'M23 45l2 14 4-9zM29.5 51l1.2 6 1.3-6z';
  const half=<><path d={horn}/><path d={bone}/><path d={teeth}/>
    <path className={css.socket} d="M20 25c2-3 7-2 8.5 1 .5 3-1.5 6-4.5 6s-5-3-4-7zM32 40l-3 6 3 2z"/>
    <path className={css.seam} d="M21 21c3-2 6-2 8 1"/></>;
  return <svg viewBox="0 0 64 66" aria-hidden="true" className={css.skull}>{half}<g transform="matrix(-1 0 0 1 64 0)">{half}</g></svg>;
}

/** Everything read so far, with today's knowledge of the signs: old lines clear up by themselves. */
function Ruins({register:r}:{register?:RuinRegister|null}){
  if(!r?.visits.length)return <p className={css.empty}>Aucune inscription relevée. Le masque signale les vestiges proches quand vous marchez ou survolez un monde lointain.</p>;
  const learned=learnedSigns(r);
  return <div className={stones.pages}><p className={stones.count}>Signes compris {learned} / {SIGNS} · Bâtisseurs inconnus</p>
    {[...r.visits].reverse().map(v=>{
      const c=chronicleOf(r,v);
      return <article key={[v.system,v.body,v.x,v.y,v.z].join('/')} data-book-ruin={v.read.length}><h3>{c.title}<span>{v.read.length} / {STELAE}</span></h3>
        <small>{worldName(v)}</small>
        {c.lines.map((line,i)=>v.read.includes(i)?<Inscription key={i} words={decipher(line,learned)}/>:<p key={i} className={stones.missing}>Stèle non lue</p>)}</article>;
    })}</div>;
}

/** The beasts that remember the hunter: what each one carries, what each one learnt. */
function Rivals({register,warning}:{register:RivalRegister;warning:string}){
  const list=[...register.beasts].sort((a,b)=>Number(a.felled!==null)-Number(b.felled!==null)||b.seen-a.seen);
  return <>{warning&&<p className={css.empty}>{warning}</p>}
    {!list.length&&<p className={css.empty}>Aucune bête ne vous connaît. Un prédateur qui survit à deux blessures, ou qui vous laisse au sol, reçoit un nom et s’en souvient.</p>}
    {list.map(b=>{
      const {blade,plasma,lance}=b.scars,learnt=lessons(b);
      return <article key={b.system+b.body+b.seed} data-book-rival={b.felled===null?'alive':'felled'}><h3>{rivalName(b)}<span>{b.felled===null?'En vie':'Abattue'}</span></h3>
        <small>{role[b.niche]} · {worldName(b)}</small>
        <ul className={css.species}><li data-seen={true}><Skull niche={b.niche}/><div><dl>
          <dt>Rencontres</dt><dd>{b.meets}{b.wins?' · vous a vaincu '+b.wins+' fois':''}</dd>
          <dt>Cicatrices</dt><dd>{[[blade,'lames'],[plasma,'plasma'],[lance,'lance']].filter(([n])=>n).map(([n,w])=>n+' '+w).join(' · ')||'Aucune'}</dd>
          <dt>A appris</dt><dd>{learnt.map(l=>rivalTuning.words[l]).join(' · ')||'Rien encore'}</dd>
        </dl></div></li></ul></article>;
    })}</>;
}

export function ExoHuntBook({tools,alcoves,clinic,race,bay,party,partner,honor,plead,mandates,mandate,first,events,hounds,kennel,missions,mission,finds,banned,kin,wear,mounts,stable,rivals,save,ruins,duels,gear,equip,calls,wild,titans,cities,arms:armory,arm,aboard=false,answer,here,onClose}:Props){
  const close=here?'Reprendre la chasse':'Fermer';
  const [page,setPage]=useState<'tools'|'clinic'|'vivarium'|'wall'|'species'|'ruins'|'forge'|'calls'|'arms'|'flora'|'peoples'|'titans'|'cities'|'rivals'|'mounts'|'kennel'|'kin'|'honor'>(first??(aboard&&honor&&summons(honor.register,save).length?'honor':undefined)??(aboard&&!exoTrophies(save).length||(calls?.register.active||missions?.register.active)&&aboard?'calls':'wall'));
  const back=useRef<HTMLButtonElement>(null),panel=useRef<HTMLElement>(null);
  useEffect(()=>{back.current?.focus();},[]);
  useEffect(()=>{
    panel.current?.querySelector('nav button[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  },[page]);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.code==='KeyL'&&!e.repeat&&!(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)){e.preventDefault();onClose();return;}
      if(e.key!=='Tab')return;
      const stops=[...panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,summary')??[]];
      const edge=e.shiftKey?stops[0]:stops[stops.length-1];
      if(document.activeElement===edge){e.preventDefault();(e.shiftKey?stops[stops.length-1]:stops[0]).focus();}
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[onClose]);
  const trophies=exoTrophies(save).sort((a,b)=>b.value-a.value);
  const worlds=[...save.catalogue].sort((a,b)=>Number(!!here&&sameExoWorld(b,here))-Number(!!here&&sameExoWorld(a,here)));
  if(here&&!worlds.some(w=>sameExoWorld(w,here)))worlds.unshift({...here,sightings:[],core:false});
  return <div className={css.shade}><section ref={panel} className={css.book} role="dialog" aria-modal="true" aria-label="Trophées et espèces">
    <header>
      <div><h2>Chasses lointaines</h2><p>Honneur <strong data-book-honor>{save.honor}</strong><span>{trophies.length} trophée{trophies.length>1?'s':''}</span></p></div>
      <button ref={back} onClick={onClose}>{close}</button>
    </header>
    <nav aria-label="Registre">
      <button aria-pressed={page==='wall'} onClick={()=>setPage('wall')}>Trophées</button>
      {tools&&<button data-book-tool aria-pressed={page==='tools'} onClick={()=>setPage('tools')}>Outil de terrain</button>}
      {honor&&<button aria-pressed={page==='honor'} onClick={()=>setPage('honor')}>Rang</button>}
      {clinic&&<button data-book-clinic aria-pressed={page==='clinic'} onClick={()=>setPage('clinic')}>Corps et tenue</button>}
      <button aria-pressed={page==='species'} onClick={()=>setPage('species')}>Espèces</button>
      <button aria-pressed={page==='ruins'} onClick={()=>setPage('ruins')}>Vestiges</button>
      {rivals&&<button aria-pressed={page==='rivals'} onClick={()=>setPage('rivals')}>Rivales</button>}
      {wild&&<button aria-pressed={page==='flora'} onClick={()=>setPage('flora')}>Herbier</button>}
      {wild&&<button aria-pressed={page==='peoples'} onClick={()=>setPage('peoples')}>Peuples</button>}
      {bay&&<button data-book-vivarium aria-pressed={page==='vivarium'} onClick={()=>setPage('vivarium')}>Vivier</button>}
      {mounts&&<button aria-pressed={page==='mounts'} onClick={()=>setPage('mounts')}>Montures</button>}
      {hounds&&<button aria-pressed={page==='kennel'} onClick={()=>setPage('kennel')}>Chenil</button>}
      {titans&&<button aria-pressed={page==='titans'} onClick={()=>setPage('titans')}>Colosses</button>}
      {cities&&<button aria-pressed={page==='cities'} onClick={()=>setPage('cities')}>Cités</button>}
      {kin&&<button aria-pressed={page==='kin'} onClick={()=>setPage('kin')}>Chasseur</button>}
      {armory&&<button aria-pressed={page==='arms'} onClick={()=>setPage('arms')}>Arsenal</button>}
      {gear&&<button aria-pressed={page==='forge'} onClick={()=>setPage('forge')}>Équipement</button>}
      {calls&&<button aria-pressed={page==='calls'} onClick={()=>setPage('calls')}>Appels</button>}
    </nav>
    <div className={css.pages} key={page}>
      {page==='species'&&events&&<EventTally {...events}/>}
      {page==='wall'&&alcoves&&<Expansion {...alcoves}/>}
      {page==='wall'&&banned&&<BannedBook {...banned}/>}
      {page==='wall'&&!!duels?.length&&<p className={css.tally} data-book-duels={duels.length}>Duels gagnés dans le vide {duels.length} · {duels.slice(-6).map(d=>d.name).join(', ')}</p>}
      {page==='wall'&&finds&&Object.values(finds.counts).some(Boolean)&&<p className={css.tally} data-book-finds>Signaux suivis · Épaves {finds.counts.wreck}, dont {finds.erased} effacées · Capsules {finds.counts.capsule} · Saluts {finds.counts.kin} · Filons {finds.counts.lode}</p>}
      {tools&&page==='tools'?<ToolPanel {...tools}/>:clinic&&page==='clinic'?<ClinicPanel {...clinic}/>:bay&&page==='vivarium'?<BayBook {...bay}/>:kin&&wear&&page==='kin'?<>{party&&<PartyBook book={party} ask={partner}/>}<ExoHunters book={kin} wear={wear}/></>:armory&&arm&&page==='arms'?<ExoArmory book={armory} arm={arm}/>:hounds&&page==='kennel'?<KennelBook book={hounds} answer={kennel}/>:mounts&&page==='mounts'?<>{race&&<RaceBook {...race}/>}<StableBook book={mounts} answer={stable}/></>:rivals&&page==='rivals'?<Rivals {...rivals}/>:cities&&page==='cities'?<CityBook register={cities}/>:titans&&page==='titans'?<TitanBook register={titans}/>:wild&&(page==='flora'||page==='peoples')?<Naturalist register={wild} page={page}/>:page==='honor'&&honor&&plead?<HonorPage book={honor} hunt={save} aboard={aboard} here={here} act={plead}/>:page==='calls'&&calls&&answer?<>{honor&&shunned(honor.register,save)&&<p className={css.empty} role="status" data-calls-shunned>Les anciens ne confient rien à qui doit encore répondre. Voir la page Rang.</p>}{missions&&mission&&<MissionBoard {...missions} aboard={aboard} act={mission}/>}{mandates&&mandate&&honor&&<MandateBoard book={mandates} open={honorRank(honor.register,save,honor.marks).index>=mandateTuning.rank&&!shunned(honor.register,save)} aboard={aboard} act={mandate}/>}<ExoCalls calls={calls.register} locked={calls.locked} hunt={save} ruins={ruins??newRuinRegister()} aboard={aboard} act={answer}/></>:page==='forge'&&gear&&equip?<ExoForge register={gear.register} aboard={aboard} warning={gear.warning} act={equip}/>:page==='ruins'?<Ruins register={ruins}/>:page==='wall'?trophies.length?<ul className={css.wall}>{trophies.map(t=><li key={t.id} data-book-trophy={t.niche}>
        <Skull niche={t.niche}/><strong>{exoSpecies(t,t.niche)?.name}</strong>
        <small>{styleNote[t.style]} · {arms[t.weapon]}</small><small>{worldName(t)}</small><b>+{t.value}</b></li>)}</ul>:
        <p className={css.empty}>Le mur est nu. Abattez un rôdeur ou un dominant, rejoignez son corps et maintenez E pour prélever son crâne.</p>:
        <>{worlds.length>0&&<p className={css.tally}>Espèces relevées {worlds.reduce((n,w)=>n+w.sightings.length,0)} · Mondes complets {worlds.filter(w=>w.sightings.length===niches.length).length} / {worlds.length}</p>}
        {!worlds.length&&<p className={css.empty}>Aucune espèce relevée. Sur un monde lointain, placez une bête dans l’axe et analysez-la.</p>}
        {worlds.map(w=>{
          const p=exoSurveyProgress(save.catalogue,w);
          return <article key={w.system+w.body}>
            <h3>{worldName(w)}<span>{p.cards.length} / {niches.length}{w.core?' · Carotte analysée':''}</span></h3>
            <ul className={css.species}>{niches.map(n=>{
              const seen=w.sightings.some(s=>s.niche===n),card=seen?exoSpecies(w,n):undefined;
              if(!card)return <li key={n} data-seen={false}><Skull niche={n}/><div><strong>Non relevé</strong><small>{role[n]}</small></div></li>;
              return <li key={n} data-seen={true} data-book-species={n}><Skull niche={n}/><div><strong>{card.name}</strong>
                <small>{role[n]} · {card.temperament} · Adulte type · {(card.lengthCm/100).toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})} m</small>
                <small>{ecologyOf(w,exoHuntBody(w)!.biome).beasts[n].note}</small>
                <dl>
                  <dt>Régime</dt><dd>{card.diet}</dd>
                  <dt>Attaque</dt><dd>{card.attack}</dd>
                  <dt>Point faible</dt><dd>{card.weakSpot}</dd>
                  <dt>Chaleur</dt><dd>{kelvin(card.thermalDeltaK)} sur le sol · vision conseillée : {visionName(adviseVision(card.thermalDeltaK))}</dd>
                  {card.huntValue>0&&<><dt>Honneur</dt><dd>Jusqu’à {exoHonorValue(card.huntValue,'duel','blade')}, affrontée de face aux lames</dd></>}
                </dl></div></li>;
            })}</ul></article>;
        })}</>}
    </div>
  </section></div>;
}
