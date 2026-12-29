import {useState} from 'react';
import {exoHuntBody} from './exoBestiary';
import {rangeTo} from './exoTerrain';
import {starSystem} from './starCatalog';
import {atVivarium,adult,bayOf,backAtCarrier,cardOfPet,climateFor,climates,fitError,floorCapacity,
  foodFor,foods,kinError,lessonNames,lessonPrice,locker,manifest,needRest,nurserySeconds,oldEnough,
  sizeOf,supper,vulnerable,type Bay,type BayResult,type Bed,type CareCommand,type Pet} from './wildCargo';
import {advantage,boutOf,cueForMove,moves,trialError,trialFee,trainingTime,wordForMove,type Move} from './trialCircle';
import type {SpeeState} from './simulation';
import type {BayAction} from './BaySession';
import css from './BayBook.module.css';

const beds:Record<Bed,string>={cradle:'Caisson au sol',transport:'Soute · Stase',pen:'Enclos',egg:'Berceau',escort:'Compagnon au sol'};
type Order=(action:BayAction,id:string,choice?:string)=>BayResult;
export type BayProps={state:SpeeState;order:Order};
const num=(n:number)=>n.toLocaleString('fr',{maximumFractionDigits:2});
const dimension=(n:{length:number;width?:number;beam?:number;height:number})=>
  [n.length,n.width??n.beam!,n.height].map(num).join(' × ')+' m';
const status=(m:Pet)=>m.bed==='pen'?(m.quarantine?'Quarantaine':m.rest?'Repos':m.age<adult?'Croissance':beds[m.bed]):beds[m.bed];
const seconds=(n:number)=>Math.ceil(n)+' s';

function Meter({label,n,bad=false}:{label:string;n:number;bad?:boolean}){
  return <div className={css.measure} data-bad={bad||undefined}>
    <span>{label}</span><b>{Math.round(n)} %</b>
    <div><i style={{width:n+'%'}}/></div>
  </div>;
}
function File({b,m,state:s,order}:{b:Bay;m:Pet}&BayProps){
  const [alias,rename]=useState(m.name),[pick,choose]=useState(''),[sure,confirm]=useState<BayAction>();
  const yard=backAtCarrier(s),field=!!s.space?.exo?.onFoot;
  const command=(action:BayAction,option?:string)=>{
    if((action==='give'||action==='release')&&sure!==action){confirm(action);return;}
    confirm(undefined);order(action,m.id,option);
  };
  const button=(act:BayAction,title:string,reason:string|boolean=false,option?:string)=>
    <button data-care={act} data-caution={sure===act||undefined} onClick={()=>command(act,option)}
      disabled={!!reason} title={typeof reason==='string'?reason:undefined}>{sure===act?'Confirmer · ':''}{title}</button>;
  const size=sizeOf(m),card=cardOfPet(m),home=exoHuntBody(m.from)!,best=climateFor(m),meal=foodFor(m);
  const x=b.residents.find(n=>n.id===pick),others=b.residents.filter(n=>n.id!==m.id&&n.bed==='pen');
  const breeding=kinError(b,m,x),blocked=needRest(m),ban=trialError(m),limit=fitError(s,b,m);
  const active=b.caravan?.id===m.id?b.caravan:undefined;
  const away=field&&s.space?.interstellar?.systemId===m.from.system&&s.space.exo?.body===m.from.body?
    rangeTo(s.space.exo,m.from.site,home.radius):undefined;
  const pen=m.bed==='pen'||m.bed==='egg';
  const care=(a:CareCommand,title:string,reason:string|boolean=false)=>button(a,title,reason);
  return <div className={css.file} data-animal={m.id}>
    <div className={css.head}>
      <div><span>{card.name} · {foods[meal]}</span>
        <h3>{m.name}</h3>
        <small>{dimension(size)} {m.age<adult&&'à l’âge adulte'} · {m.generation?'Génération '+m.generation:'Souche sauvage'}</small>
      </div>
      <div className={css.tag} data-danger={vulnerable(m)||undefined}>
        {status(m)} {m.quarantine>0&&m.bed==='pen'?seconds(m.quarantine):m.rest?seconds(m.rest):''}
      </div>
    </div>
    <div className={css.stats}>
      <Meter n={m.health} label="Santé" bad={m.health<55}/>
      <Meter n={m.food} label="Satiété" bad={m.food<25}/>
      <Meter n={100-m.fatigue} label="Énergie" bad={m.fatigue>68}/>
      <Meter n={m.bond} label="Confiance"/>
    </div>
    {m.bed==='egg'?<section><Meter label="Incubation" n={100*(1-m.incubation/nurserySeconds(m))}/>
      <p>{best===m.mode?'Éclosion dans '+seconds(m.incubation):'Éclosion suspendue · Réglez le climat'}</p></section>:
      !oldEnough(m)&&<section><Meter label="Croissance" n={100*m.age/adult}/>
        <p>Adulte dans {seconds(adult-m.age)} en bonne santé dans son climat.</p></section>}
    {yard&&m.bed==='transport'&&<section>
      <strong>Déchargement</strong>
      <p>La place {m.stall+1} est réservée. Le contrôle sanitaire commence en enclos.</p>
      {button('house','Installer au vivier')}
    </section>}
    {field&&m.bed!=='pen'&&m.bed!=='egg'&&<section>
      <strong>Sur le terrain</strong>
      <p>{m.quarantine?'Faites le contrôle sanitaire à bord du vaisseau-mère.':!m.lessons?'Le rappel s’apprend dans le vivier.':
        active?.order==='trail'?'Recherche les empreintes près de vous.':active?.wait?'Attend au poste.':'Départ et retour près de la navette.'}</p>
      <div className={css.row}>
        {m.bed==='transport'&&button('deploy','Sortir en escorte',!m.lessons||!!m.quarantine)}
        {active&&<>{button('recall',m.rescue?'Secourir · '+seconds(m.rescue):'Rappeler')}{button('load','Charger en soute')}</>}
        {m.bed==='escort'&&<>{button('wait','Attendre',m.lessons<2)}{button('quick','Pister',m.lessons<3)}</>}
        {button('release','Relâcher',!away||away.distance>150)}
      </div>
    </section>}
    {pen&&<section>
      <div className={css.row}><strong>Climat de l’enclos</strong><small>Recommandé · {climates[best]}</small></div>
      <div className={css.row}>
        {Object.entries(climates).map(([v,label])=><button key={v} data-climate={v} aria-pressed={m.mode===v} disabled={!yard} onClick={()=>command('climate',v)}>{label}</button>)}
      </div>
      {m.strain>0&&<p role="alert">{m.strain>=60?'Mal de stase · Contrôle et soins nécessaires':'Inconfort · '+Math.round(m.strain)+' %'}</p>}
      {m.mode!==best&&<p role="alert">Climat inadapté · croissance et quarantaine suspendues.</p>}
    </section>}
    {yard&&m.bed==='pen'&&<>
      <section>
        <div className={css.row}>
          {care('feed','Nourrir · '+supper(m),m.food>92||b.stock[meal]<supper(m))}
          {care('tend','Soigner · 1',!b.stock.care||!m.quarantine&&!m.strain&&m.health>=100)}
          {care('fortify','Fortifier · '+(supper(m)+1)+' rations + 1 soin',!b.stock.care||m.food>82&&m.fatigue<24||!!m.quarantine||m.strain>=60)}
          {care('sleep','Repos · 24 s',!!m.rest||!!m.quarantine)}
          {care('stow','Embarquer',limit||!!m.quarantine||!!m.rest||!oldEnough(m))}
        </div>
        {limit&&<small>{limit}</small>}
      </section>
      <section>
        <strong>Apprentissage · {m.lessons} / {lessonNames.length}</strong>
        <p>{m.lessons?lessonNames.slice(0,m.lessons).join(' · '):'La première leçon autorise les sorties et l’entraînement.'}</p>
        <div className={css.row}>
          {m.lessons<lessonNames.length&&care('lesson',lessonNames[m.lessons]+' · '+lessonPrice(m),blocked||m.mode!==best||m.cooldown>0||b.stock[meal]<lessonPrice(m))}
          <small>{blocked||m.cooldown>0&&'Prochaine leçon dans '+seconds(m.cooldown)}</small>
        </div>
      </section>
      <section>
        <strong>La lice · {m.wins} victoires · {m.losses} défaites</strong>
        <p>{!atVivarium(s)?'Rejoignez le vivier par le plan du bord.':ban||'Trois touches gagnent une manche. Les trois manches forment le tournoi.'}</p>
        <div className={css.row}>
          {button('practice','Entraînement',ban||!atVivarium(s))}
          {button('tournament','Tournoi · 3 manches',ban||!atVivarium(s)||m.lessons<2)}
        </div>
      </section>
      <section>
        <strong>Descendance</strong>
        <div className={css.row}>
          <select aria-label="Second parent" value={pick} onChange={e=>choose(e.target.value)}>
            <option value="">Second parent</option>
            {others.map(v=><option key={v.id} value={v.id}>{v.name} · {cardOfPet(v).name}</option>)}
          </select>
          {button('clutch','Réserver un berceau · 2',breeding,pick)}
        </div>
        <p>{breeding||'Parents compatibles · Lignée distincte.'}</p>
      </section>
    </>}
    <section>
      <strong>{home.name} · {starSystem(m.from.system)?.name}</strong>
      <p>Lieu de capture · {m.from.site.lat.toFixed(5)}° {m.from.site.lon.toFixed(5)}°
        {away&&' · '+num(away.distance)+' m · azimut '+Math.round((away.bearing*180/Math.PI+360)%360)+'°'}</p>
      <p>Sorties {m.outings} · Repas {m.fed} · Soins {m.healed} · Repos {m.rests}</p>
      {m.line&&<p>Parents · {m.line.names.join(' et ')} · {m.line.elders.length} ascendants connus</p>}
      <div className={css.stats}>
        <Meter label="Teinte" n={100*m.traits.colour}/><Meter label="Motif" n={100*m.traits.signs}/>
        <Meter label="Allure" n={100*m.traits.pace}/><Meter label="Sang-froid" n={100*m.traits.nerve}/>
      </div>
    </section>
    <section className={css.row}>
      <input aria-label="Nom de l’animal" maxLength={20} value={alias} onChange={e=>rename(e.target.value)}/>
      {button('rename','Renommer',alias===m.name,alias)}
      {yard&&m.bed==='pen'&&button('give','Confier au refuge',!oldEnough(m)||!!m.quarantine||m.health<70)}
      {sure&&<button onClick={()=>confirm(undefined)}>Annuler</button>}
    </section>
  </div>;
}
export function BayBook({state:s,order}:BayProps){
  const [id,pick]=useState(''),[note,say]=useState<BayResult>();
  const b=s.bay??bayOf(),m=b.residents.find(n=>n.id===id)??b.residents[0];
  const room=locker(s),manifested=manifest(b);
  return <div className={css.bay} data-vivarium={b.residents.length}>
    <div className={css.intro}>
      <div><span>Vivier du clan</span><strong>{b.residents.length} / {floorCapacity} enclos</strong></div>
      <div><span>{room.label} · {manifested.length} / {room.places} places</span><strong>{dimension(room)}</strong></div>
      <div><span>Frondes {b.stock.fronds} · Viande {b.stock.meat} · Soins {b.stock.care}</span><strong>Réserve dans {seconds(b.garden)}</strong></div>
    </div>
    {note&&<p role="status" className={css.note} data-good={note.ok}>{note.message}</p>}
    <div className={css.layout}>
      <div className={css.list}>
        {Array.from({length:floorCapacity},(_,i)=>{
          const a=b.residents.find(v=>v.stall===i);
          return <button key={i} disabled={!a} aria-pressed={!!a&&a===m} data-stall={i+1}
            onClick={()=>{pick(a!.id);say(undefined);}}>
            <b>0{i+1}</b><span>{a?.name??'Libre'}{a&&<small>{status(a)}</small>}</span>
          </button>;
        })}
      </div>
      {m?<File key={m.id} b={b} m={m} state={s} order={(...args)=>{
        const result=order(...args);say(result);return result;
      }}/>:<div className={css.file}>
        <div className={css.head}><div><span>Sur les mondes lointains</span><h3>Ramener une bête vivante</h3></div></div>
        <section><strong>01 · Observer</strong>
          <p>À pied, visez un adulte et scannez son espèce avec X. Les jeunes, les femelles gestantes et les parents qui allaitent sont protégés.</p></section>
        <section><strong>02 · Approcher</strong>
          <p>Maj + X ou le bouton Vivier. Pour un herbivore, tendez une fronde à moins de 26 m, immobile, camouflage coupé. Pour un prédateur, posez le piège avec 4, puis approchez à moins de 5,5 m.</p></section>
        <section><strong>03 · Embarquer</strong>
          <p>Ramenez le caisson à la navette et utilisez E. Au vaisseau-mère, ouvrez le vivier pour décharger. Le contrôle sanitaire dure 36 s de jeu.</p></section>
        <section><strong>04 · Prendre soin</strong>
          <p>Réglez le climat, nourrissez et entraînez votre compagnon. Deux leçons ouvrent le tournoi. La Terre reste hors du circuit.</p></section>
      </div>}
    </div>
    <div className={css.foot}>
      <small>Temps suspendu dans le registre · Stase en soute · Repas automatiques à moins de 19 % si le stock suffit</small>
      <p>Tournois {b.played} · Victoires {b.wins} · Points {b.score} · Record {b.best} · Retours {b.returns} · Refuge {b.adoptions} · Disparus {b.lost}</p>
      {!!b.records.length&&<details><summary>Mémorial et départs · {b.records.length}</summary>
        {b.records.slice(0,72).map((v,i)=><p key={i}>{v.name} · {v.end==='returned'?'Retour au monde natal':v.end==='given'?'Refuge du clan':'Disparu'}</p>)}
      </details>}
    </div>
  </div>;
}

export function TrialHud({bay,call}:{bay:Bay;call:(a:Move|'finish'|'leave')=>void}){
  const t=bay.trial!,m=bay.residents.find(v=>v.id===t.id)!;
  const r=boutOf(t,m);
  const state=r.done?(r.won?'Victoire':'Fin de parcours'):r.moving?'En mouvement':
    r.last?r.last.point>0?'Touche pour '+m.name:r.last.point<0?'Touche adverse':'Sans touche':'À vous de jouer';
  return <div className={css.lice} data-lice={r.stage} data-moving={r.moving}>
    <div className={css.score}>
      <div><strong>{m.name}</strong><span>Élan {r.hero} / 7</span></div>
      <div><span>{r.label}</span><b>{r.us} · {r.them}</b></div>
      <div><strong>{r.name}</strong><span>Élan {r.other} / 7</span></div>
    </div>
    <div className={css.moves}>
      <div className={css.tell} role="status">
        <b>{state}</b>
        {!r.done&&<span>{r.moving?wordForMove[r.usMove!]+' contre '+wordForMove[r.next]:cueForMove[r.next]+' · '+(r.turn+1)+' / 9'}</span>}
        {r.done&&<span>{r.points} touches</span>}
        <button data-trial={r.done?'finish':'leave'} onClick={()=>call(r.done?'finish':'leave')}>{r.done?'Retour au vivier':'Se retirer'}</button>
      </div>
      {r.moving&&<progress value={t.elapsed} max={trainingTime} aria-label="Mouvement"/>}
      {!r.done&&<div className={css.choices}>{moves.map((a,i)=><button key={a} data-trial={a} disabled={r.moving||trialFee[a]>r.hero}
        data-forte={a===r.heroMove&&m.lessons>=2||undefined} onClick={e=>{call(a);e.currentTarget.blur();}}>
        <b>{i+1} · {wordForMove[a]} {trialFee[a]||''}</b><small>{advantage[a]}</small>
      </button>)}</div>}
    </div>
  </div>;
}
