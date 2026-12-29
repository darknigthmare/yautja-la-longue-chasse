'use client';
import {useState,type ReactNode} from 'react';
import {RESIDENCE_SLOT_IDS_V149 as slots,RESIDENCE_SLOTS_V149 as storage,houseV149 as lookup} from '../systems/residenceV149';
import {fieldTitle} from './regionalTravels';
import {floorNames,type HouseRequest,type HouseDialog} from './regionalResidence';
import type {ChamberOrder} from './CivicSession';
import base from './CivicPanel.module.css';
import css from './ResidencePanel.module.css';

type Ask=(a:ChamberOrder)=>void;
type Props={v:HouseDialog;order:(r:HouseRequest)=>void};
const say=(text:string)=>text.replaceAll(' ; ','. ').replaceAll(' : ',' · ').replace(/HOME-CM\d\d/g,id=>lookup(id)?.title??id);
const rank={'young-blood':'Young Blood','unblooded':'Unblooded','blooded':'Blooded','elite':'Elite'};
const word={invited:'Attendu',arriving:'En route',present:'Au foyer',leaving:'Sur le retour',gone:'Rentré'};
const time=(n:number)=>Math.ceil(n)+' s';
function Address({v}:{v:HouseDialog}){
  const q=v.access;
  return <section className={css.side}>
    <small>Quartier {v.house.communityId}　/　{rank[v.house.minimumRank]}</small>
    <h3>{q.active?'Ton foyer':q.right?'Clé remise':'Maison du clan'}</h3>
    <p>{v.house.witnesses}</p>
    <div className={css.meter}>
      <label>Respect du quartier <b>{q.respect} / 100</b></label>
      <progress max={100} value={q.respect}/>
      {([['inhabit','Habiter'],['furnish','Aménager'],['receive','Recevoir à deux']] as const).map(([id,k])=>
        <div key={id} data-ready={q[id]}><span>{q[id]?'✓ ':''}{k}</span><b>{v.house.respect[id]}</b></div>)}
    </div>
    <div className={css.floor} aria-label="Pièces de la résidence">
      {(['P3','hall','P2','P1'] as const).map(k=><div key={k} data-here={v.position===k}>{floorNames[k]}</div>)}
    </div>
    <p>Tu es {v.atThreshold?'sur le seuil':v.position==='P1'?'dans l’entrée':v.position==='P2'?'près du couchage':v.position==='P3'?'dans l’atelier':'au centre'}.</p>
    <small>Les choix de cette maison suivent ta sauvegarde.</small>
  </section>;
}
function Confirm({label,children,run,id}:{label:string;children:ReactNode;run:()=>void;id:string}){
  const [yes,set]=useState(false);
  return yes?<div className={css.confirm}>
    <p>{children}</p>
    <button onClick={run} data-confirm={id}>Confirmer · {label}</button>
    <button onClick={()=>set(false)}>Annuler</button>
  </div>:<button data-decision={id} onClick={()=>set(true)}>{label}</button>;
}
function Key({v,order}:Props){
  const {access:a,house:h,mission:q,proof}=v;
  return <>
    <small>Engagement local　/　Sortie {v.serial}</small>
    <h3>{h.mission.title}</h3>
    <p>{say(h.mission.actions)}</p>
    <ol className={css.progress}>{proof.map(o=>
      <li key={o.action} data-ready={o.ok}><b>{o.ok?'✓':'○'}</b> {fieldTitle[o.action]}</li>)}</ol>
    {!q&&<button disabled={!a.rank||!v.atThreshold} data-home-choice="accept" onClick={()=>order({kind:'accept'})}>Accepter la mission au seuil</button>}
    {q?.status==='active'&&<p>Fais valider toutes les étapes au cours de la même sortie. Retourne au poste du guide pour un nouveau départ.</p>}
    {q?.status==='completed'&&q.choice===null&&<>
      <h3>Itinéraire du quartier</h3>
      {v.atThreshold&&h.mission.choices.map((text,choice)=><Confirm key={text} id={'route'+choice} label={text}
        run={()=>order({kind:'route',choice})}>Le quartier gardera ce choix pour la suite de l’expédition.</Confirm>)}
    </>}
    {q?.choice!=null&&<p>Itinéraire retenu · {h.mission.choices[q.choice]}</p>}
    {!v.atThreshold&&(!q||!a.right||!v.active)&&<p>Approche du seuil blanc, puis ouvre la maison avec H.</p>}
    {a.right&&!v.active&&<button data-home-choice="activate" disabled={!a.inhabit||!v.atThreshold}
      onClick={()=>order({kind:'activate'})}>Établir mon foyer ici</button>}
    {a.right&&v.active&&!a.active&&<p>Pour déménager, prépare les caisses à {v.active.title}.</p>}
    {a.missing.map(line=><p className={css.hint} key={line}>{say(line)}</p>)}
    {v.condition?.note&&<button disabled={!v.atThreshold} data-home-choice="inspect" onClick={()=>order({kind:'inspect'})}>Examiner la marque au seuil</button>}
    {v.reminders.map(n=><button key={n.id} data-reminder={n.id} onClick={()=>order({kind:'read',id:n.id})}>{n.title}</button>)}
  </>;
}
function Items({v,order}:Props){
  const {position,access}=v;
  const room=v.rooms.find(q=>q.id.endsWith('-'+position));
  const places=slots.filter(k=>storage[k].room===position);
  return <>
    <small>Pièces et équipement</small>
    <h3>{room?.title??'Le registre de la maison'}</h3>
    <p>{room?say(room.equipment):'En entrant, l’atelier est à gauche et le couchage à droite.'}</p>
    {v.goods.length>0&&<div className={css.prose}>
      <b>Artisan du quartier · {v.marks} marques</b>
      <p>Chaque rapport vérifié apporte deux marques. Les achats se font dans l’atelier, avec la confiance requise pour habiter ici.</p>
      {v.goods.map(g=><button key={g.item} data-buy={g.item} disabled={position!=='P3'||v.marks<g.price}
        onClick={()=>order({kind:'buy',item:g.item})}>{g.item} · {g.price} marques · {g.left} en réserve</button>)}
    </div>}
    {access.active&&<>
      {position==='P2'&&<div className={css.choices}>
        {(['Contre le mur intérieur','Face à l’ouverture'] as const).map((text,i)=><button key={text} data-bed={i}
          aria-pressed={i===v.arrangement} onClick={()=>order({kind:'bed',position:i as 0|1})}>{text}</button>)}
      </div>}
      <h3>Originaux</h3>
      {v.displays.map(o=>{
        const q=o.location;
        return <div key={o.id} className={css.prose}>
          <b>{o.label}</b>
          <p>{q.kind==='room'?storage[q.slotId].label:q.kind==='carried'?'Porté':q.kind==='unmounted'?'Décroché':'Emballé'}</p>
          {!v.transfer&&places.map(k=><button key={k} data-place={k}
            disabled={q.kind==='room'&&q.slotId===k||k==='display'&&!access.furnish}
            onClick={()=>order({kind:'place',objectId:o.id,slotId:k})}>{storage[k].label}</button>)}
        </div>;
      })}
      {!v.displays.length&&<p>Aucun original à installer ici.</p>}
      <p>Rejoins la pièce voulue pour utiliser ses supports. Chaque original occupe un seul emplacement.</p>
    </>}
  </>;
}
function Guests({v,order}:Props){
  const {envoy}=v,full=v.guests>=v.capacity;
  return <>
    <small>Hospitalité　/　{v.guests} sur {v.capacity} places</small>
    <h3>La visite du clan</h3>
    <p>Ferme le registre pour laisser venir les invités. Leur visite dure trente secondes après leur arrivée.</p>
    {v.people.map(p=><button key={p.id} data-guest={p.id} disabled={full||!!p.when||!p.walk}
      onClick={()=>order({kind:'invite',id:p.id})}>
      <b>{p.name} · {p.role}</b>　{p.when?word[p.when.stage]+' · '+time(p.when.remainingSeconds):p.walk?'Inviter · '+time(p.walk):'Route fermée'}
    </button>)}
    <h3>Autres territoires</h3>
    {envoy?<p>{envoy.who.name} · {envoy.stage==='present'?'Au foyer':envoy.stage==='arriving'?'Depuis la corniche':'Sur le retour'} · {time(envoy.remainingSeconds)}</p>:
      v.embassy.length?v.embassy.map(g=><button key={g.origin} data-embassy={g.origin} disabled={full}
      onClick={()=>order({kind:'receive',from:g.origin})}>Inviter {g.name} · {g.place}</button>):<p>Remets un rapport dans un autre territoire pour inviter sa gardienne des récits.</p>}
    {v.history.length>0&&<p>Déjà reçus · {v.history.join(' · ')}</p>}
  </>;
}
function Stories({v,order}:Props){
  return <>
    <small>{v.scenes.filter(a=>a.done).length} sur {v.scenes.length} histoires vécues</small>
    {v.scenes.map(a=><div key={a.id} className={css.prose} data-story={a.id}>
      <h3>{a.done?'✓ ':''}{a.name}</h3>
      {a.done?<><p>{a.options[a.choice!].text}</p><p>{say(a.after!)}</p></>:<>
        <p>{say(a.trigger)}</p>
        <progress value={a.count} max={a.steps.length} aria-label="Gestes effectués"/>
        <small>{a.count} sur {a.steps.length} gestes</small>
        {a.count>0&&<p>{say(a.steps[a.count-1])} · fait</p>}
        {a.missing.length?<p className={css.hint}>Il manque {a.missing.map(say).join(' ou ')}.</p>:
          a.count<a.steps.length?<button data-gesture={a.count} onClick={()=>order({kind:'gesture',sceneId:a.id,index:a.count})}>
            {say(a.steps[a.count])}
          </button>:a.options.map(q=><div key={q.index}>
            {q.cost.map(c=><p key={c.item}>Atelier · {c.origin} · {c.have} / {c.quantity} × {c.item}</p>)}
            {q.cost.some(c=>c.have<c.quantity)?<button disabled>{q.text}</button>:
              <Confirm id={a.id+'-'+q.index} label={say(q.text)} run={()=>order({kind:'choose',sceneId:a.id,choice:q.index})}>
                Cette décision restera dans le registre du foyer.{q.cost.length?' Les matériaux indiqués seront prélevés.':''}
              </Confirm>}
          </div>)}
      </>}
    </div>)}
  </>;
}

function Move({v,order}:Props){
  const t=v.transfer,home=v.house.id;
  const destination=t&&lookup(t.toHouseId);
  const leaving=t?.fromHouseId===home;
  return <>
    <small>Un seul foyer actif</small>
    <h3>{destination?'Destination · '+destination.title:'Choisir une adresse'}</h3>
    {!t&&v.access.active&&<>
      {v.others.map(({goal,access})=><button key={goal.id} disabled={!access.inhabit} data-transfer={goal.id}
        onClick={()=>order({kind:'start-transfer',toHouseId:goal.id})}>
        Préparer le départ pour {goal.title}{access.inhabit?'':' · '+access.missing.map(say).join(' ')}
      </button>)}
      {!v.others.length&&<p>Obtiens une deuxième clé pour choisir une nouvelle adresse.</p>}
      <button data-stay disabled={!v.atThreshold} onClick={()=>order({kind:'stay'})}>Rester dans cette maison</button>
    </>}
    {t?.stage==='packing'&&leaving&&<>
      <p>Décroche les pièces exposées à l’atelier. Emballe chaque original à emporter. Ceux qui restent ici seront conservés à cette adresse.</p>
      {v.displays.map(o=>{
        const q=o.location,objectId=o.id;
        return <div key={objectId} className={css.prose}>
          <b>{o.label} · {q.kind==='transfer'?'En caisse':q.kind==='unmounted'?'Décroché':q.kind==='room'?storage[q.slotId].label:'Porté'}</b>
          {q.kind==='room'&&q.slotId==='display'?
            <button disabled={v.position!=='P3'} data-unmount={objectId} onClick={()=>order({kind:'unmount',objectId})}>Décrocher à l’atelier</button>:
            q.kind!=='carried'&&q.kind!=='transfer'&&<button data-pack={objectId} onClick={()=>order({kind:'pack',objectId})}>Emballer</button>}
          {(q.kind==='unmounted'||q.kind==='transfer')&&<button data-unpack={objectId} onClick={()=>order({kind:'unpack',objectId})}>Remettre en place</button>}
        </div>;
      })}
      <button data-transfer="cancel" onClick={()=>order({kind:'cancel-transfer'})}>Annuler les préparatifs</button>
      {v.atThreshold?<Confirm label="Partir avec les caisses" id="depart" run={()=>order({kind:'depart'})}>
        {v.displays.filter(o=>o.location.kind==='transfer').length} originaux voyagent. Confirme ensuite l’arrivée au nouveau seuil.
      </Confirm>:<p>Approche de la sortie pour confirmer ton dernier départ.</p>}
    </>}
    {t?.stage==='packing'&&!leaving&&<p>Reprends la préparation à {v.active?.title}.</p>}
    {t?.stage==='in-transit'&&<p>Le foyer demeure actif à {v.active?.title} jusqu’à l’arrivée effective des caisses.</p>}
    {t?.stage==='in-transit'&&t.toHouseId===home&&<button data-transfer="arrive" disabled={!v.atThreshold}
      onClick={()=>order({kind:'arrive'})}>Confirmer l’arrivée au seuil</button>}
    {t?.stage==='in-transit'&&t.toHouseId!==home&&<p>Rejoins la destination indiquée sur la carte des territoires.</p>}
  </>;
}
const pages={key:Key,rooms:Items,guests:Guests,stories:Stories,move:Move};
type Tab=keyof typeof pages;
const tabs:Record<Tab,string>={key:'Clé',rooms:'Pièces',guests:'Visites',stories:'Récits',move:'Transfert'};
export function ResidencePanel({v,ask}:{v:HouseDialog;ask:Ask}){
  const [picked,open]=useState<Tab>('key');
  const order=(request:HouseRequest)=>ask({do:'region',request:{order:'home',id:v.house.id,revision:v.revision,request}});
  const allowed=(tab:Tab)=>tab==='key'||tab==='rooms'||v.access.active||tab==='move'&&!!v.transfer;
  const page=allowed(picked)?picked:'key',View=pages[page];
  return <section className={base.map+' '+css.register} data-residence-page={page} role="dialog" aria-modal aria-label="Registre de la maison">
    <header>
      <div><small>MONDE NATAL　/　{floorNames[v.position]}</small><h2>{v.house.title}</h2></div>
      <button onClick={()=>ask({do:'close'})} data-civic-close>Retour <kbd>Échap</kbd></button>
    </header>
    <div className={base.selector}>
      {(Object.keys(tabs) as Tab[]).filter(allowed).map(tab=>
        <button key={tab} data-residence={tab} onClick={()=>open(tab)} aria-pressed={tab===page}>{tabs[tab]}</button>)}
    </div>
    <div className={css.sheet}>
      <Address v={v}/>
      <div className={css.content} key={page}><View v={v} order={order}/></div>
    </div>
    {v.answer&&<div className={css.answer} data-done={v.answer.ok} role="status">{say(v.answer.message)}</div>}
  </section>;
}
