import {useEffect,useRef,useState} from 'react';
import type {WebGLRenderer} from 'three';
import {playerLimbNeedsCareV1,playerLimbStatusV1,type PlayerInjuryModeV1} from '../systems/playerProstheticsV1';
import {eyeSlot,finishes,finishOf,pendingCare,recoverRate,siteWord,skinsAt,socketList,toSite,
  type MedicalOrder,type RecordSite,type Survivor,type Workshop} from './exoClinic';
import {faceInfo,maskId} from './visor';
import {alloys,armoursFor,nativeFit,packable,packs,sameCut,shellsFor,type Fitting,type TailorOrder} from './tailor';
import {hunterLook} from './yautjaRoster';
import {FittingRoom,type Detail,type Inspection} from './FittingRoom';
import css from './ClinicPanel.module.css';

type Result={ok:boolean;text:string};
export type ClinicProps={p:Survivor;at:Workshop;renderer:WebGLRenderer;
  ask:(a:MedicalOrder)=>Result|undefined;repair:(revision:number)=>Result|undefined;
  fit:(a:TailorOrder)=>Result|undefined};
const rooms={forge:'Forge du clan',field:'Examen sur le terrain','ship-medbay':'Infirmerie du bord','clan-lodge':'Maison du clan'};
const sites:RecordSite[]=[...socketList,'torso'];
const modes:Record<PlayerInjuryModeV1,string>={standard:'Standard',assisted:'Assisté',severe:'Sévère'};
const parts:Record<Detail,string>={figure:'En pied',head:'Tête',chest:'Buste',stride:'Jambes'};
const partAt=(v:RecordSite)=>v.endsWith('Eye')?'head':v.endsWith('Leg')?'stride':'chest';
const viewName=(yaw:number)=>Math.abs(yaw)<.04?'Face':Math.abs(Math.abs(yaw)-Math.PI)<.04?'Dos':
  (yaw>0?'Droite':'Gauche')+' · '+Math.round(Math.abs(yaw)*180/Math.PI)+'°';
const format=(i:number)=>i.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
const angle=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));

function Mirror({renderer,q,turn}:{renderer:WebGLRenderer;q:Inspection;turn:(v:number)=>void}){
  const node=useRef<HTMLCanvasElement>(null),room=useRef<FittingRoom|null>(null);
  const [unavailable,fail]=useState(false);
  const current=useRef(q);
  const drag=useRef<{x:number;yaw:number;id:number}|null>(null);
  useEffect(()=>{
    const r=new FittingRoom(renderer,node.current!,()=>fail(true));room.current=r;
    const watcher=new ResizeObserver(()=>r.inspect(current.current));
    watcher.observe(node.current!);
    return ()=>{watcher.disconnect();room.current=null;r.dispose();};
  },[renderer]);
  useEffect(()=>{
    current.current=q;
    room.current?.inspect(q);
  },[q]);
  return <div className={css.image}>
    <span aria-hidden="true">⌖</span>
    <canvas ref={node} role="img" aria-label={'Tenue · '+parts[q.detail]+' · '+viewName(q.yaw)}
      onPointerDown={e=>{drag.current={x:e.clientX,yaw:q.yaw,id:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId);}}
      onPointerMove={e=>{const a=drag.current;if(a?.id===e.pointerId)turn(angle(a.yaw+(e.clientX-a.x)*.014));}}
      onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}/>
    <i className={css.wait} data-error={unavailable||undefined}>{unavailable?'Aperçu indisponible':'Ajustement des pièces…'}</i>
    <small data-clinic-angle>{viewName(q.yaw)}</small>
    <small>{format(hunterLook(q.p.hunter).height)} m</small>
  </div>;
}

export function ClinicPanel({p,at,renderer,ask,repair,fit}:ClinicProps){
  const {revision,care}=p,h=hunterLook(p.hunter),mask=faceInfo(p.mask);
  const medical=at==='ship-medbay'||at==='clan-lodge',forge=at==='forge'||at==='clan-lodge';
  const need=pendingCare(p);
  const [page,setPage]=useState<'gear'|'limbs'|'care'>(at==='ship-medbay'||need.length&&medical?'care':'gear');
  const [spot,pick]=useState<RecordSite>(()=>sites.find(t=>need.includes(toSite(t)))??'leftArm');
  const [proposed,confirm]=useState<{target:RecordSite;revision:number}>();
  const [notice,report]=useState<Result>();
  const [draft,setDraft]=useState<Fitting>(()=>p.dress??nativeFit());
  const [yaw,turn]=useState(0),[detail,zoomOn]=useState<Detail>('figure');
  const [zoom,setZoom]=useState(1),[uncovered,reveal]=useState(false);
  const panel=useRef<HTMLDivElement>(null);
  const limb=care.limbs[toSite(spot)],linked=!!limb.prosthesis,needs=playerLimbNeedsCareV1(limb);
  const metal=p.gear.bag.metal,crystal=p.gear.bag.crystal;
  const blocked=!!mask.operation||mask.location==='ground';
  const plates=shellsFor(h),suits=armoursFor(h),altered=!sameCut(draft,p.dress??nativeFit());
  const arm=draft.armour?hunterLook(draft.armour):h,helmet=draft.plate?hunterLook(draft.plate):h;
  const display=page==='gear'?draft:p.dress??nativeFit();
  const id=maskId(helmet.id);
  const condition=id&&id===p.mask.unit?.maskId?p.mask.unit.condition:p.mask.locker.find(o=>o.id===id)?.condition??100;
  const q={yaw,detail,zoom,uncovered,fit:display,p};
  const go=(d:Detail)=>{zoomOn(d);setZoom(1);};
  const text=(out?:Result)=>{confirm(undefined);report(out);};
  const focus=(t:RecordSite)=>{
    pick(t);text();go(partAt(t));
    reveal(t.endsWith('Eye'));
    turn(t==='torso'?0:(t.startsWith('left')?-1:1)*(t.endsWith('Eye')?.51:1.04));
  };
  const pageTo=(next:typeof page)=>{
    setPage(next);text();panel.current?.scrollIntoView({block:'start',inline:'nearest'});
    if(next==='limbs')focus(spot==='torso'?'leftArm':spot);
    else if(next==='gear'){go('figure');turn(0);reveal(false);}
    else focus(spot);
  };
  const apply=(d:Fitting)=>{
    setDraft(d);text();
    const out=fit({fit:d,revision});
    text(out);
  };
  const canRepair=forge&&!blocked&&metal>0&&crystal>0;
  const crest=display.plate?hunterLook(display.plate):h;
  const sensor=crest.mask&&!uncovered;
  const request=(type:'restore'|'stabilize')=>text(ask({type,target:spot,revision}));
  return <div className={css.room} data-clinic={at}>
    <div className={css.stage}>
      <div className={css.caption}><div><small>Inspection · {sensor?'Masque':'Visage nu'}</small>
        <h3>{h.name}</h3></div><b>{altered&&page==='gear'?'Aperçu':'En service'}</b></div>
      <Mirror renderer={renderer} q={q} turn={turn}/>
      <div className={css.angles}>
        {([['Face',0],['Profil',Math.PI/2],['Dos',Math.PI]] as const).map(([v,a])=>
          <button key={v} data-clinic-view={v} aria-pressed={Math.abs(yaw-a)<.04} onClick={()=>turn(a)}>{v}</button>)}
        <select aria-label="Cadrage" value={detail} onChange={e=>go(e.target.value as Detail)}>
          {Object.entries(parts).map(([k,v])=><option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <label className={css.zoom}>Zoom<input type="range" min=".8" max="1.8" step=".05" value={zoom}
        onChange={e=>setZoom(Number(e.target.value))}/><b>× {format(zoom)}</b></label>
      <button data-clinic-bare disabled={!crest.mask} onClick={()=>{
        reveal(!uncovered);go('head');turn(uncovered?0:1.24);
      }}>{!crest.mask?'Visage découvert':uncovered?'Revoir le masque':'Examiner le visage sans masque'}</button>
    </div>
    <div className={css.controls} ref={panel}>
      <div className={css.status}><strong>{rooms[at]}</strong><span>{need.length?need.length+' à soigner':'Fonctions rétablies'}</span></div>
      <div className={css.pages}>
        {([['gear','Arsenal D'],['limbs','Prothèses'],['care','Infirmerie']] as const).map(([key,title])=>
          <button key={key} data-clinic-tab={key} aria-pressed={page===key} onClick={()=>pageTo(key)}>{title}</button>)}
      </div>
      {notice&&<p role="status" data-error={!notice.ok||undefined}>{notice.text}</p>}
      {page==='gear'?<>
        <div className={css.plate}>
          <div className={css.status}><strong>{mask.where}</strong><span>{mask.condition===undefined?'—':Math.ceil(mask.condition)+' %'}</span></div>
          {mask.condition!==undefined&&<meter min={0} max={100} value={mask.condition} aria-label="État du masque"/>}
          {mask.anchor?<p>{mask.world} · {mask.anchor.lat.toFixed(5)}° {mask.anchor.lon.toFixed(5)}° · {format(mask.anchor.height)} m
            {mask.anchor.below&&' · Galerie'}<br/>Revenez à moins de 1,95 m et pressez M.</p>:
            <p>M · Retirer ou remettre. Maj + M · Déposer. Les optiques et le voile se coupent à la déconnexion.</p>}
          {!!mask.id&&mask.condition!==undefined&&mask.condition<100&&<>
            <button data-clinic-repair disabled={!canRepair} onClick={()=>text(repair(revision))}>Réparer à la forge</button>
            <small>Métal {metal}/1 · Cristal {crystal}/1</small>
          </>}
        </div>
        <label>Masque · {plates.length+1} choix
          <select data-clinic-shell value={draft.plate} onChange={e=>{
            setDraft({...draft,plate:e.target.value});go('head');turn(-.39);reveal(false);text();
          }}>
            <option value="">D’origine · {h.mask?h.name:'Visage nu'}</option>
            {plates.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        {id&&<small>État de la pièce essayée · {condition} %</small>}
        <label>Armure · {suits.length+1} choix
          <select data-clinic-suit value={draft.armour} onChange={e=>{
            const armour=e.target.value,target=armour?hunterLook(armour):h;
            setDraft({...draft,armour,pack:packable(target)?draft.pack:'native'});
            go('figure');turn(-.37);reveal(false);text();
          }}>
            <option value="">D’origine · {h.name}</option>
            {suits.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        {arm.id===helmet.id?<p>{arm.text}</p>:<p>Coque · {helmet.name}<br/>Harnois · {arm.name} · Gabarit ajusté à {format(h.height)} m.</p>}
        <div className={css.status}><strong>Alliage</strong><span>{alloys[draft.alloy].name}</span></div>
        <div className={css.color}>
          {(Object.keys(alloys) as Fitting['alloy'][]).map(k=><button key={k} data-alloy={k}
            aria-label={alloys[k].name} title={alloys[k].name} aria-pressed={draft.alloy===k}
            onClick={()=>{setDraft({...draft,alloy:k});text();}}>
            <i style={{backgroundColor:'#'+alloys[k].metal.toString(16).padStart(6,'0')}}/></button>)}
        </div>
        <label>Harnais dorsal
          <select data-clinic-pack value={draft.pack} disabled={!packable(arm)} onChange={e=>{
            setDraft({...draft,pack:e.target.value as Fitting['pack']});go('chest');turn(Math.PI);text();
          }}>
            {Object.entries(packs).map(([id,label])=><option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        {!packable(arm)&&<small>Le dos de cette armure est déjà occupé.</small>}
        <div className={css.options}>
          <button data-clinic-fit disabled={!forge||blocked||!altered} onClick={()=>apply(draft)}>Ajuster la tenue</button>
          <button data-clinic-native onClick={()=>{setDraft(nativeFit());go('figure');turn(0);reveal(false);text();}}>Essayer l’original</button>
          {altered&&<button onClick={()=>{setDraft(p.dress??nativeFit());text();}}>Annuler l’essai</button>}
        </div>
        <p>{blocked?'Rapportez le masque avant tout échange.':!forge?'Essayage libre. L’ajustement se fait à la forge du bord ou en ville.':
          'L’ajustement conserve votre stature, vos armes, vos blessures et l’usure de chaque masque.'}</p>
      </>:<>
        <div className={css.grid}>
          {(page==='limbs'?socketList:sites).map(t=>{
            const a=care.limbs[toSite(t)];
            return <button key={t} data-clinic-site={t} aria-pressed={t===spot} onClick={()=>focus(t)}>
              <span>{siteWord(t)}</span>
              <small data-wound={playerLimbNeedsCareV1(a)||undefined}>{page==='limbs'&&t!=='torso'?finishes[finishOf(p,t)]:playerLimbStatusV1(a)}</small>
            </button>;
          })}
        </div>
        {page==='limbs'&&spot!=='torso'?<>
          <div className={css.status}><strong>{siteWord(spot)}</strong><span>{linked?'Implant médical':'Habillage amovible'}</span></div>
          <div className={css.options}>
            {skinsAt(spot).map(k=><button key={k} data-finish={k}
              aria-pressed={(p.appearance[spot]??'none')===k}
              disabled={at==='field'||(p.appearance[spot]??'none')===k}
              onClick={()=>text(ask({type:'finish',target:spot,finish:k,revision}))}>
                {k==='none'&&linked?'Finition médicale':finishes[k]}</button>)}
          </div>
          <p>Les habillages sont amovibles. Ils préservent les fonctions et la nature du membre.
            {eyeSlot(spot)&&' Le relais optique reste sous la coque quand elle est fermée.'}
            {at==='field'&&' Ajustement à la forge ou à l’infirmerie.'}</p>
          {linked&&<small>Reconstruction du {limb.prosthesis!.installedAt.slice(0,10)} · {playerLimbStatusV1(limb)}</small>}
        </>:<>
          <div className={css.status}><strong>{siteWord(spot)}</strong><span>{playerLimbStatusV1(limb)}</span></div>
          <p>{!needs?'Aucun soin requis sur cette zone.':limb.stabilized?'Blessure stabilisée. Soin définitif disponible.':
            'Blessure grave. Stabilisez ou rétablissez la fonction.'} Mobilité de récupération · {Math.round(100*recoverRate(p))} %.</p>
          {needs&&<div className={css.options}>
            {!limb.stabilized&&<button data-stabilize disabled={!medical} onClick={()=>request('stabilize')}>Stabiliser</button>}
            <button data-restore disabled={!medical} onClick={()=>request('restore')}>{linked?'Réparer la prothèse':'Rétablir naturellement'}</button>
            {spot!=='torso'&&!linked&&limb.condition==='disabled'&&<button data-reconstruct disabled={!medical}
              onClick={()=>{report(undefined);confirm({target:spot,revision});}}>Choisir une reconstruction</button>}
          </div>}
          {proposed&&<div className={css.confirm} role="group" aria-label="Confirmation de la reconstruction">
            <strong>{siteWord(proposed.target)} · Reconstruction définitive</strong>
            <p>Vous conservez cette prothèse après la guérison. Le soin naturel reste possible tant que vous n’avez pas confirmé.</p>
            <div className={css.options}>
              <button onClick={()=>confirm(undefined)}>Annuler</button>
              <button data-install disabled={!medical||proposed.revision!==revision}
                onClick={()=>text(ask({type:'install',...proposed,confirmed:true}))}>Confirmer la prothèse</button>
            </div>
          </div>}
          <label>Récupération
            <select data-clinic-mode value={care.mode} disabled={!medical} onChange={e=>{
              text(ask({type:'mode',mode:e.target.value as PlayerInjuryModeV1,revision}));
            }}>
              {Object.entries(modes).map(([v,name])=><option key={v} value={v}>{name}</option>)}
            </select>
          </label>
          <p>{medical?'Soins essentiels gratuits.':'Rendez-vous à l’infirmerie du bord ou chez le soigneur de la cité.'}
            {' '}En mode assisté, les blessures graves restent au dossier sans réduire la mobilité de récupération.
            Le mode sévère abaisse le seuil de blessure.</p>
          <details>
            <summary>{care.traumas.length} blessures graves · {care.receipts.length} interventions</summary>
            {care.receipts.slice(-8).reverse().map(v=><small key={v.id}>
              {v.at.slice(0,10)} · {v.locationId==='ship-medbay'?'Bord':'Cité'} · {v.slot?siteWord(sites.find(t=>toSite(t)===v.slot)!):''}
              {' '}{{install:'Reconstruction',restore:'Rétablissement',stabilize:'Stabilisation','set-mode':'Règle'}[v.action]}
            </small>)}
          </details>
        </>}
      </>}
    </div>
  </div>;
}
