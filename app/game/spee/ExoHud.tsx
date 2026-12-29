import {clinging,findGrip} from './fieldTraversal';
import {fieldAtlas} from './fieldAtlas';
import {digCount} from './digSites';
import type {CSSProperties,ReactNode} from 'react';
import {ExoHuntHud} from './ExoHuntHud';
import {GauntletPanel,TechLine,type Wrist} from './ExoTechHud';
import type {TechKind} from './exoTech';
import {CallLine} from './ClanCalls';
import {OutingLine} from './OutingHud';
import type {CallProgress} from './exoCalls';
import {CampBearing,FirePanel} from './ExoCampHud';
import {WarPanel} from './WarHud';
import type {WarFieldReadout} from './exoWarSession';
import {MissionBearing,MissionLine,MissionPanel} from './MissionHud';
import type {MissionReadout} from './exoMissionSession';
import {HamletBearing,WildPanel} from './ExoWildHud';
import {BannedPanel} from './ExoBannedHud';
import {ReservePanel} from './ReserveHud';
import {ArenaPanel} from './ArenaHud';
import {HomePanel} from './HomeHud';
import type {HomeReadout} from './exoHomeSession';
import type {ArenaReadout} from './exoArenaSession';
import {RitesPanel} from './RitesHud';
import type {RitesReadout} from './exoRitesSession';
import type {ReserveReadout} from './exoReserveSession';
import type {BannedReadout} from './exoBannedSession';
import type {WildReadout} from './exoWildSession';
import type {CampReadout} from './exoCampSession';
import {MountBearing,MountPanel} from './ExoMountHud';
import type {MountReadout} from './exoMountSession';
import {HoundPanel} from './ExoHoundHud';
import {PartyPanel} from './ExoPartyHud';
import type {PartyReadout} from './exoPartySession';
import type {HoundReadout} from './exoHoundSession';
import {RuinBearing,StelaPanel} from './ExoRuinHud';
import type {RuinReadout} from './exoRuinSession';
import type {GearReadout} from './exoGearSession';
import type {HuntReadout} from './exoHuntSession';
import type {LeapReadout} from './exoLeapSession';
import type {HuntCommand} from './inputs';
import {BOARD_RANGE,LAND_HEIGHT,DIG_LIMIT,type ExoAction} from './exoSurface';
import {makeTerrain,rangeTo,travel} from './exoTerrain';
import {sideTarget,slideTarget,slideAt,networkCount,LINK_PITCH,exitDistance,MAX_SECTIONS,galleryFront} from './gallery';
import {fallAt,aimSlope,volumeGrid,fallTarget} from './voxel';
import {GALLERY_REACH} from './exoGalleries';
import {BiosphereReadout} from './BiosphereReadout';
import {exoWeather} from './exoWeather';
import {airLayer} from './airLayers';
import {ClimateEdge,ClimateLines} from './ExoClimateHud';
import {EventLines,ImpactAlert,WrathAlert,WrathLines} from './ExoEventHud';
import type {WrathReadout} from './exoWrathSession';
import type {EventReadout} from './exoEventSession';
import type {ClimateReadout} from './exoClimateSession';
import {identityOf} from './exoIdentity';
import {starLanding} from './starflight';
import type {SpeeState} from './simulation';
import {expeditionHull} from './hull';
import base from './SpeeMode.module.css';
import css from './ExoHud.module.css';

const phaseName={approach:'Approche',ascent:'Ascension',flight:'Vol libre',landed:'Au sol',foot:'Exploration'};
const heading=(r:number)=>String(Math.round(r*180/Math.PI+360)%360).padStart(3,'0')+'°';
import {TrailBearing} from './TrailBearing';
import type {TrophyRitualAction} from '../systems/trophyRitual';
import {FieldBearing} from './FieldBearing';
const distance=(n:number)=>n<1000?Math.round(n)+' m':(n/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' km';
type Fires={fire:()=>void;fireAnswer:(index:number)=>void;fireConfirm:()=>void;fireLeave:()=>void};
type Props={trail?:import('./trailStatus').TrailStatus;sign?:(v:TrophyRitualAction)=>void;field?:import('./FieldBearing').FieldBearingData;visor?:import('./visor').MaskInfo;companion?:{text:string;action:string};skip?:()=>void;rites?:RitesReadout|null;reserve?:ReserveReadout|null;arena?:ArenaReadout|null;clash?:WarFieldReadout|null;retreat?:()=>void;council?:(alternate?:boolean)=>void;home?:HomeReadout|null;street?:import('./CivicSession').Street;guide?:()=>void;knock?:(cargo?:boolean)=>void;wrath?:WrathReadout|null;event?:EventReadout|null;hound?:HoundReadout|null;party?:PartyReadout|null;climate?:ClimateReadout|null;mission?:MissionReadout|null;errand?:{act:()=>void;close:()=>void};banned?:BannedReadout|null;defy?:()=>void;wrist?:Wrist|null;gauntlet?:(kind?:TechKind|'page'|null)=>void;mount?:MountReadout|null;leap?:LeapReadout|null;wild?:WildReadout|null;camp?:CampReadout|null;fires?:Fires;call?:CallProgress|null;ruins?:RuinReadout|null;stela?:()=>void;gear?:GearReadout|null;harvest?:()=>void;consult?:(action?:import('./cityLife').CivicAction)=>void;hunt?:HuntReadout|null;hunter?:(a:HuntCommand|'thermal')=>void;hold?:(down:boolean)=>void;pull?:(key:'KeyR'|'Digit6',down:boolean)=>void;s:SpeeState;act:(a:ExoAction)=>void;view:()=>void;pad:ReactNode};
export function ExoHud({trail,sign,field,visor,companion,skip,rites,reserve,arena,clash,retreat,council,home,street,guide,knock,event,wrath,hound,party,climate,mission,errand,s,act,view,pad,banned,defy,wrist,gauntlet,hunt,hunter,hold,pull,ruins,stela,call,gear,harvest,consult,camp,fires,wild,leap,mount:steed}:Props){
  const log=s.space!,f=log.interstellar!,e=log.exo!,b=starLanding(f);
  if(!b)return null;
  const {phase,onFoot}=e,landed=phase==='landed',assist=phase==='approach'||phase==='ascent';
  const ship=e.ship&&rangeTo(e,trail?.ship??e.ship,b.radius);
  const ground=e.floor;
  const tunnel=onFoot&&log.exoGalleries?.length?
    makeTerrain(b,log.exoDigs,f.systemId,log.exoGalleries).passage(e,e.underground):null;
  const volume=tunnel?.site.volume,rock=volume&&fallAt(volume),slope=aimSlope(e.pitch);
  const joined=!!tunnel?.local.junction,up=e.pitch>=LINK_PITCH;
  const slide=tunnel?.local.slide;
  const blocked=tunnel?.site.blocked||!!rock||!!slide;
  const yaw=tunnel?e.heading-travel(tunnel.site,tunnel.site.heading+Math.atan2(tunnel.t,tunnel.d),
    Math.hypot(tunnel.d,tunnel.t),b.radius).turn:e.heading;
  const side=tunnel&&joined&&sideTarget(tunnel.local,tunnel.d,tunnel.t,yaw);
  const target=tunnel&&joined&&slideTarget(tunnel.local,tunnel.d,tunnel.t,yaw);
  const rubble=tunnel&&slide?Math.abs(slideAt(tunnel.local)-tunnel.d):Infinity;
  const depth=tunnel?tunnel.d-galleryFront(tunnel.local):0;
  const collapse=volume&&tunnel&&fallTarget(volume,depth,tunnel.t,tunnel.floor,
    yaw-tunnel.site.heading);
  const remaining=tunnel?(joined?exitDistance(tunnel.local,tunnel.d,tunnel.t):rock?Math.hypot(tunnel.d-galleryFront(tunnel.local)-rock.d,tunnel.t-rock.t,tunnel.floor-rock.y):
    volume?Math.hypot(tunnel.d,tunnel.t):galleryFront(tunnel.local)-tunnel.d):0;
  const instruction=joined?(slide?'Raccord effondré à '+rubble.toFixed(1)+' m · G à moins de 5 m':
    target?'⌫ pour effondrer le raccord · B vers une paroi pour percer':
    'Vise une paroi entre les arceaux ambrés · B sortie · I vers une galerie parallèle'):tunnel?.open?'Rampe · Suivez les repères ambrés vers le front de taille':
    rock?'Éboulement · G à moins de 4,8 m pour déblayer':
    volume?'I pour percer · Vise vers le haut ou le bas pour changer de niveau · Repères cyan vers la sortie':
    tunnel?blocked?'Éboulement · G à moins de 3 m pour déblayer':
    tunnel.site.sections===MAX_SECTIONS?'I pour creuser · B en visant vers le haut pour relier':
    'À moins de 3 m · I pour creuser · B pour prolonger ou relier en visant vers le haut':
    'B · Galerie à 3 m G · Forage à 5 m Maj G · Tranchée';
  const streetWalk=!!street&&!!hunt&&!hunt.threats.length&&!hunt.sight&&!hunt.trophy;
  const boards=!trail?.ship&&(!ship||ship.distance<=BOARD_RANGE);
  const hunting=!!hunt&&onFoot&&!tunnel,town=wild?.city,reading=!!mission?.memory||!!ruins?.text||!!camp?.talk||!!town?.notice,facing=!!ruins?.stela&&onFoot&&!tunnel&&!hunt?.trophy,
    busy=reading||hunting&&(hunt.threats.length>0||!!hunt.sight||!!hunt.trophy||!!banned&&(banned.fights||banned.known))||hunting&&!!(wild?.snare||wild?.gather||wild?.held||wild?.titan?.near||wild?.titan?.ride||town?.inside||town?.level)||hunting&&!!(steed?.buck||steed?.wild?.near);
  // An errand in hand leaves one arrow on the glass.
  const survey=field&&!tunnel&&!reading&&!wrist?.open?field:undefined;
  const campaign=trail&&sign&&!tunnel&&!reading&&!wrist?.open?trail:undefined;
  const trailPanel=campaign&&sign&&<TrailBearing sign={sign} read={campaign} act={v=>v==='scan'?hunter?.('scan'):act('interact')}/>;
  // Keep the four signs clear of the pad and of the blurred
  // instrument panels, which would otherwise trap their position.
  if(campaign?.ritual)return <section aria-label="Rite de la prise" data-exo-body={b.id}>{trailPanel}</section>;
  const course=onFoot&&!tunnel&&fieldAtlas(b)?.locate(e)?.site.lanes;
  const grip=course&&!leap?.phase&&!reading&&!hunt?.trophy&&findGrip(e,b);
  const plain=!course&&!survey&&!busy&&!reserve&&!arena&&!clash&&!home&&!(mission?.here&&mission.step!=='avenge'&&mission.step!=='report');
  const gesture=onFoot&&!tunnel&&!reading&&!hunt?.trophy?mission?.act:null;
  const post=hunting&&!!town?.post&&!town.post.blocked&&!hunt.trophy&&!wild?.gather;
  const mount=hunting&&!!wild?.titan?.grab&&!boards&&!hunt.trophy&&!wild.gather&&!steed?.offer,saddled=!!(steed?.ride||steed?.buck),riding=!!wild?.titan?.ride||saddled;
  const vein=!saddled&&!mission?.act&&!steed?.offer&&!facing&&!tunnel&&!hunt?.trophy&&!wild?.gather?gear?.vein:null;
  // A calm animal in the axis must not hide the fire at hand.
  const outside=onFoot&&!tunnel&&!reading&&!hunt?.threats.length&&!hunt?.trophy&&!facing&&!vein&&!wild?.gather&&!town?.inside&&!!fires&&!mission?.act&&!saddled&&!steed?.offer;
  // A shelter is offered when it can be paid for, or folded where it stands.
  const tent=outside&&!hunt?.sight&&!ruins?.here&&!camp?.host&&(camp?.fold||camp?.afford)&&hunter;
  // Nobody drills next to a fire: its own gestures take the row.
  const halt=outside&&!!(camp?.host||camp?.home||camp?.fold);
  const sky=exoWeather(b,e,f.time),own=identityOf(b);
  const action=(a:ExoAction,key:string,name:string,active=false,disabled=false)=>
    <button className={active?base.primary:undefined} data-exo-action={a} disabled={disabled}
      onClick={event=>{act(a);event.currentTarget.blur();}}><kbd>{key}</kbd>{name}</button>;
  // Hands at work: the picture tells it, the glass keeps only the share done.
  const atWork=!!rites?.rite?.progress&&hunting&&!hunt.threats.length;
  return <section aria-label="Exploration planétaire" className={atWork?css.atWork:undefined} data-exo-body={b.id}
    data-exo-galleries={log.exoGalleries?.length??0} data-exo-layer={tunnel?e.underground?'tunnel':'ramp':'surface'}
    data-exo-penetrated={!!volume&&depth>=1.5} data-exo-volume={volume?.strokes.length} data-exo-cavern={volume&&!!volumeGrid(volume).caverns}
    data-exo-accesses={tunnel&&networkCount(tunnel.local)||undefined} data-exo-slide={slide} data-exo-linked={joined} data-exo-sections={tunnel?.site.sections} data-exo-blocked={blocked}
    data-exo-altitude={e.altitude} data-exo-ground={ground} data-exo-lat={e.lat} data-exo-lon={e.lon} data-exo-heading={e.heading}>
    {climate&&onFoot&&<ClimateEdge climate={climate}/>}
    <div className={base.mission+' '+css.place} data-region-walk={street?.road&&!reading||undefined} data-civic-strip={street?true:undefined}>
      <div className={base.eyebrow}>{b.kind==='moon'?'Lune':'Planète'} · {phaseName[phase]}</div>
      <h2>{b.name}</h2>
      {trailPanel}
      {course&&!reading&&(grip||e.perch)&&<div className={css.field} data-grip={e.perch?.mode??'reach'}>
        <div>{e.perch?.mode==='swim'?('Nage · '+Math.max(0,fieldAtlas(b)!.sites[0].origin.level-ground-e.perch.lift-1.69).toFixed(1)+' m sous l’eau'):
          clinging(e)?e.perch?.mode==='swing'?'Balancement':'Escalade':e.perch?.mode==='deck'?'Passage haut':e.perch?.mode==='drop'?'Chute':'Prise à portée'}</div>
        <em>{e.perch?.mode==='swim'?'Avancer en visant le fond pour plonger. Relâcher pour remonter.':
          clinging(e)?'Avancer pour monter · N bondir'+(e.perch?.mode==='swing'?' · Gauche ou droite pour s’élancer':''):
          e.perch?.mode==='deck'?'N · Bondir vers la prochaine branche':''}</em>
      </div>}
      {survey&&<FieldBearing cue={survey} act={a=>a==='scan'?hunter?.('scan'):act('interact')}/>}
      {!campaign&&<small data-exo-signature={own.key}><b>{survey?.site.survey?.region.name??street?.road?.name??own.name}</b></small>}
      {!campaign&&!survey&&!onFoot&&(reserve ? <small data-reserve-flight={reserve.phase}>
        {reserve.phase==='extract'?landed?'Extraction · Espace pour décoller':'Extraction · Rejoignez l’orbite':
          'Chasse en cours · Retour en orbite sans récompense'}</small>:<small>{own.note}</small>)}
      {!tunnel&&<small data-exo-weather={sky.kind}>{sky.name} · Vent {Math.round(sky.wind)} m/s</small>}
      {climate&&onFoot&&<ClimateLines climate={climate}/>}
      {event&&onFoot&&<EventLines event={event}/>}
      {wrath&&onFoot&&<WrathLines wrath={wrath}/>}
      {leap&&<small data-exo-gravity={leap.weight.toFixed(3)}>Gravité {leap.weight.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})} g</small>}
      {hunting&&hunt.air&&<small data-exo-air>{hunt.air}</small>}
      <small className={onFoot&&!tunnel?css.coordinates:undefined}>{e.lat.toFixed(5)}° · {e.lon.toFixed(5)}°</small>
      {!course&&!survey&&hunt?.outing&&!tunnel&&!reserve&&!arena&&!clash&&!home&&<OutingLine o={hunt.outing} skip={skip}/>}
      {call&&<CallLine call={call}/>}
      {mission&&<MissionLine mission={mission}/>}
      {!campaign&&<BiosphereReadout log={log}/>}
    </div>
    {!town?.notice&&<div className={base.telemetry+' '+css.telemetry} data-civic-strip={street?true:undefined}>
      <small>{tunnel?joined?'Sortie la plus proche':blocked?'Éboulement':volume?'Sortie · à vol d’oiseau':'Front de taille':onFoot?expeditionHull(s).label:'Hauteur sol'}</small>
      <strong>{tunnel?remaining.toFixed(1)+' m':distance(ship?.distance??e.altitude)}</strong>
      {tunnel&&<div className={css.layer}>↓ {(-tunnel.floor).toFixed(1)} m · {joined?networkCount(tunnel.local)+' accès'+(tunnel.local.junction?.loops?' · Boucles '+tunnel.local.junction.loops:''):volume?(volumeGrid(volume).caverns?'Grotte · ':'Forages · ')+volume.strokes.length+'/64':'Tronçon '+tunnel.site.sections+'/'+MAX_SECTIONS}</div>}
      {!onFoot&&<small data-air-layer>{airLayer(b,e.altitude)?.name??'Hors de l’air'}</small>}
      <small>Cap {heading(e.heading)} · {e.motion.toFixed(1)} m/s</small>
      <small>{onFoot?'Forages '+digCount(log.exoDigs)+' · Sites '+(log.exoDigs?.length??0)+' / '+DIG_LIMIT:'Rayon '+distance(b.radius)}</small>
      {ship&&<div className={css.compass}>
        {tunnel&&<span>{expeditionHull(s).label} · {distance(ship.distance)}</span>}
        <b style={{transform:'rotate('+(ship.bearing-e.heading)+'rad)'}}>↑</b> {heading(ship.bearing)}
      </div>}
    </div>}
    {(!onFoot||streetWalk&&!street?.here&&!street?.road)&&hunt?.notice&&<strong role="status" className={css.brief} data-tone={hunt.notice.tone}>{hunt.notice.text}</strong>}
    {hunting&&!streetWalk&&!camp?.talk&&!mission?.memory&&hunter&&hold&&<ExoHuntHud visor={visor} companion={companion} hunt={hunt} guard={climate} act={hunter} hold={hold} pull={pull}/>}
    {hunting&&!streetWalk&&hunt.tech&&!camp?.talk&&!mission?.memory&&gauntlet&&<TechLine tech={hunt.tech} trail={hunt.trail}/>}
    {hunting&&hunt.tech&&!camp?.talk&&gauntlet&&wrist?.open&&<GauntletPanel tech={hunt.tech} wrist={wrist} press={gauntlet}/>}
    {wild&&hunting&&(!reading||town?.notice)&&hold&&<WildPanel wild={wild} hold={hold} consult={action=>consult?.(action)} quiet={!hunt.sight&&!hunt.threats.length}/>}
    {rites&&hunting&&hold&&!reading&&!camp?.talk&&!hunt.threats.length&&<RitesPanel r={rites} method={()=>hunter?.('rite:method')} hold={hold} next={()=>hunter?.('rite')} free={!hunt.trophy}/>}
    {reserve&&hunting&&hold&&!reading&&<ReservePanel r={reserve} hold={hold}/>}
    {home&&hunting&&!reading&&<HomePanel r={home} street={street} guide={guide} act={()=>knock?.()} load={()=>knock?.(true)}/>}
    {arena&&hunting&&!reading&&<ArenaPanel r={arena} ask={extra=>council?.(extra)}/>}
    {clash&&hold&&!reading&&<WarPanel w={clash} hold={hold} retreat={()=>retreat?.()}/>}
    {banned&&hunting&&hold&&!reading&&<BannedPanel foe={banned} hold={hold} call={()=>defy?.()}/>}
    {steed&&hunting&&hold&&!reading&&<MountPanel mount={steed} hold={hold} quiet={!hunt.sight&&!hunt.threats.length}/>}
    {hound&&hunting&&hunter&&!reading&&!camp?.talk&&!mission?.memory&&<HoundPanel hound={hound} act={hunter}/>}
    {party&&hunting&&hunter&&!reading&&!camp?.talk&&!mission?.memory&&<PartyPanel party={party} act={hunter} over={!!hound?.here}/>}
    {steed&&hunting&&plain&&<MountBearing mount={steed}/>}
    {wild&&!tunnel&&plain&&e.altitude<26000&&<HamletBearing wild={wild}/>}
    {ruins&&!tunnel&&plain&&<RuinBearing ruins={ruins}/>}
    {camp&&!tunnel&&plain&&<CampBearing camp={camp}/>}
    {event&&onFoot&&<ImpactAlert event={event}/>}
    {wrath&&onFoot&&!event?.threat&&!camp?.talk&&!mission?.memory&&<WrathAlert wrath={wrath}/>}
    {mission&&!tunnel&&!busy&&<MissionBearing mission={mission}/>}
    {mission&&errand&&<MissionPanel mission={mission} next={errand.act} close={errand.close}/>}
    {camp&&fires&&<FirePanel camp={camp} pick={fires.fireAnswer} confirm={fires.fireConfirm} close={fires.fireLeave}/>}
    {leap?.tree&&!leap.phase&&!busy&&hunting&&<div className={css.leap} data-exo-tree><em>N · Monter à l’arbre</em></div>}
    {leap?.phase&&<div className={css.leap} data-exo-leap={leap.phase} data-exo-high={leap.high.toFixed(1)} data-ready={leap.blade||undefined} data-exo-limb={leap.limb??undefined} data-exo-road={leap.limb?leap.ahead:undefined}>
      {leap.phase==='crouch'?<><i style={{'--fill':Math.round(leap.charge*100)+'%'} as CSSProperties}/>{leap.charge>=1?'Pleine détente':'Détente'}</>:
        leap.high>1.5&&<b>{leap.high.toFixed(leap.high<10?1:0).replace('.',',')} m</b>}
      {leap.limb==='stand'&&<em>{leap.ahead?'Avancer · Courir':'Regarder une autre branche'} · N Bondir · Reculer · Descendre</em>}
      {leap.phase==='air'&&!leap.limb&&leap.high>5&&!leap.dive&&<em>Bondir encore · Plonger</em>}
      {leap.phase==='air'&&leap.blade&&<span>Lames prêtes</span>}</div>}
    {ruins&&stela&&<StelaPanel ruins={ruins} close={stela}/>}
    <div className={base.prompt+' '+css.notice} data-hunting={hunting||undefined}>
      {f.warning?<strong role="status">{f.warning}</strong>:onFoot?hunting?hunt.core&&!busy&&!facing?<small>E · Analyser la carotte profonde</small>:null:<small>{instruction}</small>:
        assist?<small>Guidage vertical · Cap libre</small>:landed?null:
        <small>{e.altitude>LAND_HEIGHT?'Descendez à moins de 40 m pour vous poser':'Pose possible'}</small>}
    </div>
    <div className={base.actions+' '+(hunting&&!streetWalk?css.hunting:'')}>
      {streetWalk&&hunter&&<button data-exo-action="book" onClick={()=>hunter('book')}><kbd>L</kbd>Registre</button>}
      {gesture&&errand&&<button className={base.primary} data-exo-action="errand" aria-disabled={!!gesture.blocked||undefined} onClick={event=>{errand.act();event.currentTarget.blur();}}><kbd>E</kbd>{gesture.blocked||gesture.label}</button>}
      {facing&&stela&&!reading&&<button className={base.primary} data-exo-action="read" onClick={event=>{stela();event.currentTarget.blur();}}><kbd>E</kbd>{ruins.stela!.read?'Relire la stèle':'Lire la stèle'}</button>}
      {post&&!town!.notice&&consult&&<button className={base.primary} data-exo-action="consult" onClick={event=>{consult();event.currentTarget.blur();}}><kbd>E</kbd>Consulter la borne</button>}
      {grip&&!riding&&action('interact','E',clinging(e)?'Relâcher':grip.source.kind==='vine'?'Saisir la liane':grip.source.kind==='rope'?'Saisir la corde':'S’agripper',true)}
      {mount&&action('interact','E','Grimper',true)}
      {hunting&&!hunt.trophy&&(steed?.ride?action('interact','E','Mettre pied à terre'):steed?.offer&&action('interact','E',steed.offer.type==='ride'?'Monter '+steed.offer.name:'Sauter sur son dos',true))}
      {hunting&&hunter&&steed?.own?.here&&!saddled&&!busy&&<button data-exo-action="mount" onClick={event=>{hunter('mount');event.currentTarget.blur();}}><kbd>U</kbd>Siffler</button>}
      {vein&&harvest&&!mount&&!(banned&&(banned.fights||banned.call||banned.gather))&&<button className={base.primary} data-exo-action="harvest" aria-disabled={!vein.room||undefined} onClick={event=>{harvest();event.currentTarget.blur();}}>
        <kbd>E</kbd>{vein.hot!==undefined?vein.hot?vein.name+' · '+vein.hot+' s':vein.room?'Ramasser · '+vein.name+' +'+vein.amount:'Paquetage plein':vein.room?'Extraire · '+vein.name+' +'+vein.amount:'Paquetage plein'}</button>}
      {outside&&(camp?.host||camp?.home)&&<button className={base.primary} data-exo-action={camp.host?'talk':'rest'} onClick={event=>{fires.fire();event.currentTarget.blur();}}>
        <kbd>E</kbd>{camp.host?'S’asseoir avec '+camp.host.name:'Veiller au feu · '+camp.rest}</button>}
      {tent&&!gesture&&<button data-exo-action="camp" onClick={event=>{tent('camp');event.currentTarget.blur();}}><kbd>K</kbd>{camp!.fold?'Replier le camp':'Dresser le camp'}</button>}
      {onFoot&&!course&&!busy&&!saddled&&(tunnel?blocked:!ruins?.here&&!halt&&!home)&&action('dig','G',blocked?'Déblayer':'Forer',!!blocked,slide?rubble>5:remaining>(rock?4.8:GALLERY_REACH))}
      {onFoot&&!course&&!tunnel&&!busy&&!saddled&&!ruins?.here&&!halt&&!home&&!town?.inside&&<>
        {action('trench','Maj G','Tranchée')}
        {!!log.exoDigs?.length&&action('backfill','⌫','Remblayer')}
      </>}
      {tunnel?.underground&&!busy&&!saddled&&joined&&action('bore','B',side?'Percer à '+(side>0?'droite':'gauche'):'Viser une paroi',!!side,!side)}
      {tunnel?.underground&&!busy&&!saddled&&joined&&side&&action('carve','I','Liaison souterraine')}
      {tunnel?.underground&&!busy&&!saddled&&joined&&!slide&&action('collapse','⌫',target?'Éboulement · '+target+'/3':'Viser le raccord',false,!target)}
      {tunnel?.underground&&!busy&&!saddled&&!blocked&&!joined&&action('carve','I',!volume?'Forage libre':slope===0?'Horizontal':slope>0?'Montée':'Descente',
        !!volume,!volume&&remaining>GALLERY_REACH)}
      {tunnel?.underground&&!busy&&!saddled&&volume&&!blocked&&action('collapse','⌫',collapse===undefined?'Plafond à 3,2 m requis':'Éboulement',false,collapse===undefined)}
      {onFoot&&!course&&!busy&&!saddled&&!blocked&&!volume&&!joined&&(tunnel||!ruins?.here&&!halt&&!home)&&action('bore','B',tunnel?up?'Relier / seconde sortie':'Prolonger':'Percer une galerie',!hunting,
        remaining>GALLERY_REACH||!up&&tunnel?.site.sections===MAX_SECTIONS)}
      {!tunnel&&!vein&&!gesture&&!mount&&!riding&&!(hunting&&steed?.offer)&&!post&&!(outside&&(camp?.host||camp?.home))&&(!hunting||boards&&!hunt.trophy&&!wild?.gather)&&(!assist||e.altitude<=LAND_HEIGHT)&&action('interact','E',onFoot?'Embarquer':landed?'Sortir':'Se poser',!onFoot,
        ship?ship.distance>BOARD_RANGE:e.altitude>LAND_HEIGHT)}
      {!onFoot&&action('land','N',assist?'Pilotage libre':'Rejoindre l’orbite')}
      {!(riding&&!steed?.ride)&&!mission?.memory&&<button onClick={event=>{view();event.currentTarget.blur();}}><kbd>V</kbd>{s.third?'Vue interne':'Vue arrière'}</button>}
    </div>
    {!hunting&&<div className={base.instructions}>ZQSD · Déplacement Maj · Accélérer {onFoot?'Espace maintenu · Bondir':'Espace / C · Monter / Descendre'}</div>}
    {pad}
  </section>;
}
