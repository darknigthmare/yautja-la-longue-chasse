'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const terrain=window.HuntTerrain,paint=window.HuntPaint,missions=window.CAMPAIGN;
  const modal=$('modal'),body=$('modalBody'),canvas=$('screen'),ctx=canvas.getContext('2d');
  const params=new URLSearchParams(location.search),owner=params.get('chronique');
  const validOwner=!!owner&&/^[\w:.+\-]{1,96}$/.test(owner);
  const saveKey='yautja.trois-cendres.v1.'+(validOwner?owner:'libre');
  const archives=params.get('archives')==='1'&&parent===window;
  const worldArt=['orun-kel','nemethis','varkhess'];
  const whoArt={biomask:'field/pilot-mask',chasseur:'hunter','sa’ren':'portraits/saren',vharak:'portraits/vharak',keshra:'portraits/keshra',pilote:'actors/pilote',passeuse:'actors/passeuse',er:'actors/er',enforcer:'actors/enforcer',enforcers:'actors/enforcer'};
  const fresh=()=>({v:1,q:0,s:0,phase:'intro',ending:null,elapsed:0,field:null,log:[],rewards:[],echoes:[],codex:[],gestures:{},contracts:{records:{}}});
  let data=fresh(),opts={assist:false,mute:true,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches};
  let storageOK=true;
  try{
    const o=JSON.parse(localStorage.getItem('yautja.trois-cendres.reglages')||'null');
    if(o)for(const name of ['assist','mute','reduce'])if(typeof o[name]==='boolean')opts[name]=o[name];
    const d=JSON.parse(localStorage.getItem(saveKey)||'null');
    if(d&&d.v===1&&Number.isInteger(d.q)&&missions[d.q]&&Number.isInteger(d.s)&&missions[d.q].sectors[d.s]&&['intro','field','story','evidence','transit','outro','choice','ending'].includes(d.phase)){
      data={...fresh(),...d};if(!Array.isArray(data.log))data.log=[];
    }
  }catch{storageOK=false;}

  // Accept chapter checkpoints from the first release without assigning fictional choices.
  const recorded={};
  for(const [role,spec] of Object.entries(window.CINDER_GESTURES)){
    const saved=data.gestures?.[role];
    if(spec.choices.some(choice=>choice.id===saved))recorded[role]=saved;
  }
  data.gestures=recorded;

  if(validOwner){
    const hostChapter=params.get('chapitre'),hostVerdict=params.get('verdict');
    if(/^[0-8]$/.test(hostChapter)&&Number(hostChapter)>data.q){
      Object.assign(data,{q:Number(hostChapter),s:0,phase:'intro',field:null});
    }
    if(hostVerdict==='mercy'||hostVerdict==='enforcers'){
      data.q=missions.length-1;data.s=missions.at(-1).sectors.length-1;data.phase='ending';data.field=null;
      data.ending=hostVerdict==='mercy'?'mercy':'custody';
      data.rewards=['Anneau des trois cendres',data.ending==='mercy'?'Déposition de Keshra':'Sceau de comparution'];
    }
  }
  function postChapter(){
    if(validOwner&&parent!==window&&location.origin!=='null')parent.postMessage({type:'trois-cendres:chapitre',chapitre:data.q},location.origin);
  }
  function returnLink(box){
    if(archives)box.append(button('Retour aux archives',()=>{
      if(document.referrer&&new URL(document.referrer).origin===location.origin&&history.length>1)history.back();
      else location.assign('/');
    }));
  }
  let map,stage,backdrop,flow,playerTile=-1,launched=false,persistClock=0,noticeLeft=0,frameLast=0,context=null;
  let modalLock=true,simulationOriginal=null,snapshotting=false,excursion=false;
  const held=new Set();
  const mission=()=>missions[data.q],sector=()=>mission().sectors[data.s];
  const sceneSet=()=>window.SCENES?.['Q'+String(data.q+1).padStart(2,'0')]||{};
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const blocked=()=>Boolean(document.querySelector('dialog[open]'));
  function elt(tag,text,cls) {const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;}
  function button(label,fn,primary=false){const el=elt('button',label,primary?'primary':'');el.type='button';el.addEventListener('click',fn);return el;}
  function open(eyebrow,title,locked=true){
    held.clear();modalLock=locked;body.replaceChildren(elt('span',eyebrow,'eyebrow'),elt('h2',title,'dialogTitle'));if(!modal.open)modal.showModal();
    body.scrollTop=0;modal.scrollTop=0;return body;
  }
  function close(){if(modal.open)modal.close();held.clear();canvas.focus({preventScroll:true});}
  modal.addEventListener('cancel',e=>{e.preventDefault();if(!modalLock)close();});
  function photo(slug,cls,alt){
    const el=elt('img',undefined,cls);el.src='art/'+slug+'.webp';el.alt=alt;el.addEventListener('error',()=>el.remove());return el;
  }
  function notice(message,seconds=3){$('notice').textContent=message;noticeLeft=seconds;}
  function sound(freq=400,span=.07){
    if(opts.mute)return;
    try{
      if(!context)context=new AudioContext();
      if(context.state==='suspended')void context.resume().catch(()=>{});
      const osc=context.createOscillator(),gain=context.createGain();osc.type='sine';osc.frequency.setValueAtTime(freq,context.currentTime);osc.frequency.exponentialRampToValueAtTime(freq*.66,context.currentTime+span);
      gain.gain.setValueAtTime(.045,context.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,context.currentTime+span);osc.connect(gain).connect(context.destination);osc.start();osc.stop(context.currentTime+span);
    }catch{/* Gameplay also works without Web Audio. */}
  }
  function postVerdict(){
    if(data.phase!=='ending'||!['mercy','custody'].includes(data.ending)||parent===window||location.origin==='null')return;
    parent.postMessage({type:'trois-cendres:verdict',verdict:data.ending==='mercy'?'mercy':'enforcers'},location.origin);
  }
  function capture(){
    if(!stage||!map)return null;
    const {x,y,hp,energy,face}=stage.player;
    return {player:{x,y,hp,energy,face},nodes:map.nodes.map(n=>({done:n.done,prepared:!!n.prepared,delivered:!!n.delivered,maskView:n.maskView,x:n.x,y:n.y})),
      echoCollected:!!map.echo?.collected,enemies:map.enemies.map(e=>({id:e.id,x:e.x,y:e.y,hp:e.hp,cool:e.cool})),caches:map.caches.map(c=>c.used),clanUsed:[...stage.clanUsed],shroud:stage.shroud,guard:stage.guard,scan:stage.scan,clock:stage.clock,bossPhase:stage.bossPhase,wardTriggered:stage.wardTriggered,sealWitness:stage.sealWitness};
  }
  function persist(){
    if(snapshotting)return;
    if(data.phase==='field'&&stage)data.field=capture();
    try{localStorage.setItem(saveKey,JSON.stringify(data));storageOK=true;}
    catch{if(storageOK)notice('Stockage indisponible. Garde cette page ouverte pour conserver ta partie.',8);storageOK=false;}
  }
  function phase(next){data.phase=next;persist();}
  function log(message){if(!data.log.includes(message)){data.log.push(message);if(data.log.length>250)data.log.shift();}}
  function panel(){
    const q=mission(),s=sector();
    $('missionNr').textContent='MISSION '+String(data.q+1).padStart(2,'0')+' / '+String(missions.length).padStart(2,'0');
    $('title').textContent=q.title;$('fieldName').textContent=terrain.names[q.world];
    $('sectorNo').textContent='SECTEUR '+(data.s+1)+' / '+q.sectors.length;
    $('sectorName').textContent=s.name;$('brief').textContent=s.brief;$('objective').textContent=s.objective;
    $('hint').textContent=s.hint||'Consulte la carte du secteur pour tracer ta route.';
    if(!map||!stage)return;
    const n=stage.kind==='rescue'?map.nodes.filter(n=>n.delivered).length:map.nodes.filter(n=>n.done).length;
    if(stage.kind==='duel'&&map.nodes.some(n=>!n.done)){
      $('progression').textContent='Leurres actifs · Scanne puis neutralise les deux projecteurs marqués en ambre. '+map.nodes.filter(n=>n.done).length+' / 2';return;
    }
    $('progression').textContent=stage.unlocked?'Passage ouvert · rejoins le carré vert sur la carte.':stage.kind==='duel'?'Adversaires désarmés · '+map.enemies.filter(e=>e.hp<=0).length+' / 2':(stage.kind==='rescue'?'Groupes à l’abri':'Repères validés')+' · '+n+' / '+map.nodes.length;
  }
  function build(resume=false){
    const s=sector();map=terrain.build(data.q,data.s,s,mission().world);
    if(data.q===4&&data.s===1){
      const net=map.nodes[0];
      map.erShelter={x:net.finalX??net.x,y:net.finalY??net.y};
    }
    stage={player:{...map.start,hp:100,energy:100,face:0},kind:s.kind,tracking:s.kind==='track',mentor:[0,8].includes(data.q)&&s.kind==='talk',unlocked:false,clock:0,scan:0,guard:0,immune:0,strike:0,shot:0,roll:0,hazard:0,quiet:6,fx:[],bullets:[],clanUsed:[],shroud:0,bossPhase:1,wardTriggered:false,sealWitness:null};
    if(resume&&data.field){
      const f=data.field,p=f.player;
      if(p&&terrain.floor(map,p.x,p.y))Object.assign(stage.player,{x:p.x,y:p.y,hp:clamp(Number(p.hp)||1,1,100),energy:clamp(Number(p.energy)||0,0,100),face:Number(p.face)||0});
      if(Array.isArray(f.nodes))f.nodes.forEach((a,i)=>{const n=map.nodes[i];if(!n||!a)return;n.done=!!a.done;n.prepared=!!a.prepared;if(data.q===0&&data.s===0)n.maskView=[1,2].includes(a.maskView)?a.maskView:0;n.delivered=n.done&&!!a.delivered;if(terrain.floor(map,a.x,a.y)){n.x=a.x;n.y=a.y;}});
      if(Array.isArray(f.enemies))f.enemies.forEach((a,i)=>{const e=map.enemies[i];if(!e||!a)return;e.hp=Number.isFinite(a.hp)?clamp(a.hp,0,e.max):e.max;if(Number.isFinite(a.cool))e.cool=clamp(a.cool,0,4);if(terrain.floor(map,a.x,a.y)){e.x=a.x;e.y=a.y;}});
      if(Array.isArray(f.caches))f.caches.forEach((v,i)=>{if(map.caches[i])map.caches[i].used=!!v;});
      stage.clanUsed=Array.isArray(f.clanUsed)?f.clanUsed:[];stage.shroud=clamp(Number(f.shroud)||0,0,8);
      stage.guard=clamp(Number(f.guard)||0,0,8);stage.scan=clamp(Number(f.scan)||0,0,14);
      stage.sealWitness=f.sealWitness===0||f.sealWitness===1?f.sealWitness:null;
      stage.clock=Number(f.clock)||0;stage.wardTriggered=!!f.wardTriggered;stage.bossPhase=clamp(Number(f.bossPhase)||1,1,3);
    }
    if(map.echo){map.echo.solved=data.echoes.includes(map.echo.i);map.echo.collected=map.echo.solved||(resume&&!!data.field?.echoCollected);}
    stage.actorType=stage.mentor?'saren':s.kind==='rescue'?'passager':s.kind==='talk'?(data.q===3?'passeuse':'pilote'):null;
    for(const n of map.nodes)if(stage.actorType)n.actorType=stage.actorType;
    clanMarks();
    playerTile=-1;backdrop=paint.bake(map);unlock(false);panel();refreshHUD();draw();
  }
  function sequence(lines,onDone,caption){
    const script=Array.isArray(lines)?lines:[];let i=0;
    function show(){
      if(i>=script.length){close();onDone();return;}
      const row=script[i],box=open(caption||mission().title,'Transmission '+(i+1)+' / '+script.length);
      const panel=elt('div',undefined,'speaker');const label=row.who||'Journal';
      const actor=whoArt[label.toLocaleLowerCase('fr').split('·')[0].trim()];
      if(actor)panel.append(photo(actor,'','Portrait de '+label));
      const copy=elt('div');copy.append(elt('strong',label),elt('p',row.text||row));panel.append(copy);box.append(panel);
      box.append(button(i+1===script.length?'Terminer la transmission':'Réplique suivante',()=>{i++;show();},true));
      if(i<script.length-1)box.append(button('Lire la transcription',()=>{
        const transcript=open(caption||mission().title,'Transcription');for(const r of script){const line=elt('p');line.append(elt('strong',(r.who||'Journal')+' — '),document.createTextNode(r.text||r));transcript.append(line);}
        transcript.append(button('Reprendre la chasse',()=>{close();onDone();},true));
      }));
    }
    show();
  }
  function startIntro(){
    const q=mission();sequence(sceneSet().intro||q.intro,()=>{phase('field');startSector();},terrain.names[q.world]+' · '+q.title);
  }
  function startSector(){
    const s=sector();const box=open(terrain.names[mission().world]+' / '+mission().title,s.name);
    if(s.kind==='duel'){
      const tableau=elt('div',undefined,'duelCover');tableau.append(photo('vharak','','Vharak au creuset'),photo('keshra','','Keshra au creuset'));box.append(tableau);
    }
    else if(data.s===0)box.append(photo(worldArt[mission().world],'worldCover','Paysage de '+terrain.names[mission().world]));
    box.append(elt('p',s.brief),elt('p',s.objective,'rewards'),elt('p',s.hint||''));
    box.append(button('Entrer sur le terrain',()=>{
      close();panel();
      if(s.kind==='duel'&&stage.clock<=.01&&sceneSet().duelIntro?.length)sequence(sceneSet().duelIntro,()=>canvas.focus(),s.name);
    },true));
  }
  function finishSector(){
    if(data.phase!=='field')return;
    log(terrain.names[mission().world]+' · '+sector().name+' — '+sector().objective);
    data.field=null;phase('story');afterSite();
  }
  function afterSite(){
    const tale=sector().story;
    const go=()=>{
      if(data.s+1<mission().sectors.length){data.s++;data.field=null;build();phase('field');startSector();}
      else if(data.q<missions.length-1&&window.CinderEvidence){phase('evidence');evidence();}
      else{phase('outro');outro();}
    };
    if(tale?.length)sequence(tale,go,sector().name);else go();
  }
  function transit(){close();window.CinderTransit.open(data.q,()=>{phase('outro');outro();});}
  function evidence(){
    close();window.CinderEvidence.open(data.q,()=>{
      if(data.q===2||data.q===5){phase('transit');transit();}
      else{phase('outro');outro();}
    });
  }
  function outro(){sequence(sceneSet().outro||mission().outro,()=>{
    if(data.q===missions.length-1){phase('choice');choose();}
    else{data.q++;data.s=0;data.field=null;build();phase('intro');postChapter();startIntro();}
  },mission().title);}
  function choose(){
    const box=open('VARKHESS · LA SENTENCE','Keshra tend la poignée de son sabre.');
    box.append(photo('keshra','worldCover','Keshra'),elt('p','Sa’ren attend ta décision. La pilote et les familles du convoi sont présentes.'));
    if(data.gestures.keshra==='broadcast')box.append(elt('p','La pilote confirme la réception de l’empreinte dans chaque maison. Chacune pourra désormais interroger Keshra sur sa signature.'));
    if(data.gestures.keshra==='seal')box.append(elt('p','Tu ouvres le scellé devant la pilote. Elle confronte la signature de Keshra au registre, puis contresigne la pièce pour le quai.'));
    for(const [value,label] of [['mercy','Épargner Keshra'],['custody','La livrer aux Enforcers']])box.append(button(label,()=>{
      data.ending=value;data.rewards=['Anneau des trois cendres',value==='mercy'?'Déposition de Keshra':'Sceau de comparution'];
      phase('ending');postVerdict();ending(true);
    },value==='mercy'));
  }
  function ending(withScene=false){
    const summary=()=>{const name=terrain.names[2],box=open(name+' / ÉPILOGUE',data.ending==='mercy'?'La parole rendue':'Le cercle des témoins');
      box.append(elt('p','Les douze passagers sont revenus. Le registre des noms et ton verdict entrent dans les archives du clan.'),elt('p','Récompenses · '+data.rewards.join(' · '),'rewards'),elt('p','Temps sur le terrain · '+Math.floor(data.elapsed/60)+' min.'));
      box.append(button('Relire l’épilogue',()=>ending(true),true),button('Journal de l’expédition',()=>journal(summary)),button('Rejouer le duel',()=>{
        const box=open('SIMULATION DU CLAN','Rejouer l’affrontement ?');box.append(elt('p','Cette reprise du combat est une simulation. Le verdict de ta campagne reste inscrit.'),button('Entrer dans la simulation',()=>{
          simulationOriginal=data;snapshotting=true;data=structuredClone(data);data.phase='field';data.field=null;build();close();notice('Simulation du duel. Le verdict du clan est conservé.',5);
        },true),button('Retour',summary));
      }));returnLink(box);
    };
    if(withScene)sequence(window.SCENES?.[data.ending],summary,'VARKHESS · ÉPILOGUE');else summary();
  }
  function restoreOriginal(){
    if(simulationOriginal){data=simulationOriginal;simulationOriginal=null;}
    data.phase='ending';snapshotting=false;build();ending();
  }
  function launch(){
    launched=true;postChapter();build(data.phase==='field');close();
    if(data.phase==='intro')startIntro();
    else if(data.phase==='story')afterSite();
    else if(data.phase==='evidence')evidence();
    else if(data.phase==='transit')transit();
    else if(data.phase==='outro')outro();
    else if(data.phase==='choice')choose();
    else if(data.phase==='ending'){postVerdict();ending();}
    else notice('Balise retrouvée. Reprise au dernier point enregistré.',3);
  }
  function titleScreen(){
    const box=open('YAUTJA · CAMPAGNE CROSSOVER','Le Serment des Trois Cendres');
    box.append(photo(worldArt[mission().world],'worldCover','Les terres de '+terrain.names[mission().world]),elt('p','Un Yautja en bure Jedi garde un masque sur les salines. Sa pilote et douze voyageurs manquent à l’appel. Leur dernière transmission porte deux signatures étrangères.'));
    box.append(elt('p','3 planètes  ·  9 quêtes  ·  Sauvegarde automatique','rewards'));
    box.append(button(data.elapsed>0||data.phase!=='intro'?'Reprendre la chronique':'Commencer la chasse',launch,true),button('Commandes et réglages',()=>options(titleScreen)));
    returnLink(box);
    if(!storageOK)box.append(elt('p','Le stockage de ce navigateur est indisponible. La progression dure le temps de la session.'));
  }
  function unlock(announce=true){
    const complete=stage.kind==='duel'?map.enemies.every(e=>e.hp<=0):map.nodes.every(n=>stage.kind==='rescue'?n.delivered:n.done);
    if(complete&&!stage.unlocked&&announce){sound(720,.18);notice('Objectif atteint. Rejoins la balise d’extraction.',4);}
    stage.unlocked=complete;
  }
  function readEcho(){
    const e=map.echo,[title,source,terminal,question,answers,key,finding]=e.data;
    const box=open(e.arc+' · ENQUÊTE ANNEXE',title);
    box.append(elt('p',source));
    if(!e.collected){box.append(elt('p','Un second relevé permet de comprendre cet indice. Sa position apparaît en violet sur la carte.'),button('Emporter le relevé',()=>{e.collected=true;close();persist();},true));return;}
    box.append(elt('p',terminal),elt('p',question,'rewards'));
    const response=elt('p');response.setAttribute('role','status');
    for(const [i,label] of answers.entries())box.append(button(label,()=>{
      if(i!==key){response.textContent='Cette interprétation laisse un détail inexpliqué. Compare les deux relevés.';sound(100);return;}
      e.solved=true;if(!data.echoes.includes(e.i))data.echoes.push(e.i);log(e.arc+' · '+finding);
      const arcCount=data.echoes.filter(id=>Math.floor(id/5)===mission().world).length;
      if(arcCount===5&&!data.codex.includes(e.arc))data.codex.push(e.arc);
      if(excursion&&simulationOriginal){
        simulationOriginal.echoes=[...data.echoes];simulationOriginal.codex=[...data.codex];simulationOriginal.log=[...data.log];
        try{localStorage.setItem(saveKey,JSON.stringify(simulationOriginal));}catch{}
      }
      const done=open(e.arc+' · ARCHIVES',title);done.append(elt('p',finding),elt('p',arcCount===5?'Notice complète ajoutée au codex du clan.':'Fragments retrouvés sur ce monde · '+arcCount+' / 5'),button('Revenir au terrain',close,true));persist();
    }));
    box.append(response,button('Revenir au terrain',close));
  }
  function nearest(list,limit){const p=stage.player;return list.filter(x=>distance(x,p)<=limit&&terrain.sight(map,p,x)).sort((a,b)=>distance(a,p)-distance(b,p))[0];}
  function contextAction(){
    const p=stage.player;
    const team=map.nodes.filter(n=>n.done&&!n.delivered);
    if(stage.kind==='rescue'&&distance(p,map.start)<2&&team.some(n=>distance(n,map.start)<4))return ['shelter','Mettre les groupes à l’abri'];
    if(map.echo&&!map.echo.solved){
      const e=map.echo;
      if(!e.collected&&distance(p,e.source)<1.6)return ['echo','Examiner une trace annexe'];
      if(e.collected&&distance(p,e.terminal)<1.6)return ['echo','Recouper les traces annexes'];
    }
    if(stage.unlocked&&distance(p,map.exit)<1.8)return ['exit',map.boss?'Rejoindre Sa’ren':'Quitter le secteur'];
    const n=nearest(map.nodes.filter(n=>!n.done),1.8);
    if(n&&stage.kind==='duel')return ['ward',stage.scan>0?'Neutraliser le projecteur':'Scanner le projecteur',n];
    if(n&&n.finalX!==undefined&&!n.prepared)return ['prepare',window.HuntProcedures[data.q+'.'+data.s][1],n];
    if(n&&data.q===0&&data.s===0&&!snapshotting)return ['mask','Examiner le biomask de la pilote',n];
    if(n)return ['node',({talk:'Établir le contact',track:stage.scan>0?'Relever la trace':'Scanner la trace',relay:'Accorder le relais',rescue:'Délier le groupe',recover:'Extraire l’enregistrement',forge:'Purger le conduit'})[stage.kind],n];
    const clan=nearest(map.clanMarks||[],1.3);
    if(clan)return ['clan',clan.offer?'Entendre la maison':clan.outcome.use,clan];
    const c=nearest(map.caches.filter(c=>!c.used),1.3);if(c)return ['cache','Utiliser le médicomp',c];
    return null;
  }
  const signalWords=['Onde','Crête','Écho','Creux'];
  function tune(n,forge){
    const id=map.seed+n.id*47,keys=forge?['Admission','Dérivation','Évent','Retour']:signalWords;
    const order=[id%4,(id+1+(id%3))%4,(id+2+Math.floor(id/4)%2)%4];
    if(forge){order[0]=id%4;order[1]=(id+2)%4;order[2]=(id+1)%4;}
    let at=0;
    function show(error=''){
      const box=open(forge?'MANIFOLD · SÉCURITÉ THERMIQUE':'BIOMASQUE · SYNCHRONISATION',forge?'Purger le circuit':'Rejouer le signal');
      const explain=forge?'Le registre de maintenance indique dans quel ordre isoler trois vannes.':'Le masque a décomposé la dernière impulsion en trois motifs. Transmets la même suite.';
      box.append(elt('p',explain),elt('p',order.map(k=>keys[k]).join('  ›  '),'puzzleText'),elt('p',error||'Étape '+(at+1)+' sur '+order.length));
      keys.forEach((label,k)=>box.append(button(label,()=>{
        if(k!==order[at]){at=0;sound(110);show('Circuit réarmé. Reprends au premier motif.');return;}
        at++;sound(300+at*120);
        if(at===order.length){close();claim(n);}else show();
      })));box.append(button('Revenir au terrain',close));
    }
    show();
  }
  function prepare(n){
    const [place,action,report,method]=window.HuntProcedures[data.q+'.'+data.s];
    if(method==='trace'&&stage.scan<=0){scan();return;}
    const finish=()=>{
      n.x=n.finalX;n.y=n.finalY;n.prepared=true;
      close();notice(report,5);panel();persist();
    };
    if(method==='trace'){finish();return;}
    const box=open(sector().name+' · RECONNAISSANCE',place);
    if(method==='align'){
      const dx=n.finalX-n.x,dy=n.finalY-n.y;
      const bearing=Math.atan2(dy,dx);
      const labels=['Est','Sud','Ouest','Nord'];
      const correct=(Math.round(bearing/(Math.PI/2))+4)%4;
      const canvas=elt('canvas');canvas.width=240;canvas.height=106;canvas.className='bearing';
      canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Le retour du signal pointe vers '+labels[correct]);
      const g=canvas.getContext('2d');g.fillStyle='#101c17';g.fillRect(0,0,240,106);g.strokeStyle='#536658';g.lineWidth=1;
      for(const radius of [14,29,42]){g.beginPath();g.arc(120,53,radius,0,Math.PI*2);g.stroke();}
      g.fillStyle='#bacabb';g.font='11px sans-serif';for(const [j,k] of labels.entries())g.fillText(k,117+Math.cos(j*Math.PI/2)*69,56+Math.sin(j*Math.PI/2)*43);
      g.strokeStyle='#eac485';g.lineWidth=3;g.beginPath();g.moveTo(120,53);g.lineTo(120+Math.cos(bearing)*41,53+Math.sin(bearing)*41);g.stroke();
      box.append(elt('p',action+' en orientant le capteur vers le retour dominant.'),canvas);
      const message=elt('p');message.setAttribute('role','status');
      labels.forEach((label,j)=>box.append(button(label,()=>{if(j===correct)finish();else message.textContent='Retour trop faible. Suis le segment ambre depuis le centre.';})));
      box.append(message);
    }else if(method==='bleed'){
      box.append(elt('p',action+'. La jauge doit revenir au repère sûr avant l’ouverture.'),elt('p',report));
      const target=2+(n.id+data.q+data.s)%4;let pressure=target+(n.id%2===0?2:-1);
      const gauge=elt('p','','puzzleText');const refresh=()=>{gauge.textContent='Pression '+pressure+'   /   repère sûr '+target;};refresh();box.append(gauge);
      box.append(button('Dériver −1',()=>{pressure=Math.max(0,pressure-1);refresh();}),button('Compenser +1',()=>{pressure=Math.min(9,pressure+1);refresh();}),button('Verrouiller la dérivation',()=>{if(pressure===target)finish();else gauge.textContent+=' · hors repère';},true));
    }else{
      box.append(elt('p',report),button(action,finish,true));
    }
    box.append(button('Revenir au terrain',close));
  }
  function inspectMask(n){
    const view=n.maskView||0;
    const box=open('ORUN-KEL · LA TENTE SOUS LA QUILLE',['Le biomask dans la paume','L’envers du masque','Une jugulaire fermée'][view]);
    const views=[
      ['field/pilot-mask','Face du biomask de la pilote'],
      ['inspect/pilot-mask-reverse','Revers du biomask, la sangle traverse la coque sous la mentonnière'],
      ['inspect/pilot-mask-clasp','Gros plan de la broche engagée dans le cuir']
    ];
    const [art,description]=views[view];box.append(photo(art,'maskInspection',description));
    if(view===0){
      box.append(elt('p','Le biomask repose de face dans ta paume. Le haut-parleur vibre sous tes doigts. Sa’ren attend que l’appel ait fini de tourner.'),
        elt('p','Biomask · voix de la pilote — '+window.SCENES.Q01.intro[1].text,'rewards'));
    }else{
      if(view===1)box.append(elt('p','La mentonnière est tournée vers toi. Les deux bouts de cuir se rejoignent sous la coque. Le sel cache la broche.'));
      else{
        box.append(elt('p','Sous le sel, la broche traverse encore le cuir. La sangle a gardé son réglage.'));
        for(const line of window.CINDER_MASK){
          const entry=elt('p');entry.append(elt('strong',line.who+' — '),document.createTextNode(line.text));box.append(entry);
        }
      }
    }
    if(view<2)box.append(button(view===0?'Retourner le biomask':'Examiner la jugulaire',()=>{
      n.maskView=view+1;persist();inspectMask(n);
    },true));
    else box.append(button('Inscrire le témoignage',()=>{
      log('Orun-Kel · La voix vient du biomask. Sa jugulaire est bouclée. La personne qui l’a déposé demeure inconnue.');
      close();finishClaim(n);
    },true));
    box.append(button('Revenir au terrain',close));
  }
  function fieldGesture(role,finish){
    const entry=window.CINDER_GESTURES[role],box=open(entry.place,entry.title);
    window.CinderSceneArt?.gesture?.(box,entry.item);
    for(const [speaker,line] of entry.lines){
      const p=elt('p');p.append(elt('strong',speaker+' — '),document.createTextNode(line));box.append(p);
    }
    box.append(elt('p',entry.action));
    for(const choice of entry.choices){
      const detail=elt('span',choice.hint),action=button(choice.label,()=>{
        data.gestures[role]=choice.id;
        close();finish(choice.id);
      });
      detail.id='gesture-'+choice.id;action.setAttribute('aria-describedby',detail.id);
      const row=elt('p');row.append(action,document.createTextNode(' '),detail);box.append(row);
    }
  }
  function claim(n){
    if(!snapshotting&&data.q===4&&data.s===1&&!data.gestures.saren){
      fieldGesture('saren',choice=>{
        if(choice==='brace')stage.guard=8;
        else{stage.shroud=8;for(const e of map.enemies){e.alert=0;e.wind=0;}}
        finishClaim(n);
        notice(choice==='brace'?'Er mène le groupe. Sous le filet, ta garde couvre ses premiers pas.':'Er suit la sangle. Les roseaux couvrent votre sortie.',5);
      });
      return;
    }
    if(!snapshotting&&data.q===7&&data.s===4&&!data.gestures.vharak){
      fieldGesture('vharak',choice=>{
        finishClaim(n);
        notice(choice==='silence'?'La bobine se tait. La piste de retour quitte son logement.':'Accusé de réception de la patrouille. Tu arrêtes la bobine.',5);
      });
      return;
    }
    finishClaim(n);
  }
  function finishClaim(n){
    n.done=true;sound(630,.1);
    if(stage.kind==='rescue')notice('Le groupe te suit. Reconduis-le au cercle violet d’insertion.',5);
    else notice(sector().clue||'Relevé enregistré · '+n.mark,3);
    unlock();panel();persist();
  }
  function interact(){
    const action=contextAction();if(!action){notice('Approche un repère doré. La carte affiche les passages praticables.');return;}
    const [type,,n]=action;
    if(type==='ward'){
      if(stage.scan<=0){scan();return;}
      const finalProjector=map.nodes.filter(projector=>!projector.done).length===1;
      const disable=()=>{
        n.done=true;sound(450);panel();persist();
        notice(finalProjector?'Leurs signatures sont nettes. Les deux porteurs redeviennent vulnérables.':'Premier projecteur neutralisé. Rejoins l’autre côté de la halle.',4);
      };
      if(finalProjector&&!snapshotting&&!data.gestures.keshra){
        fieldGesture('keshra',()=>{stage.sealWitness=n.id;disable();});
      }
      else disable();
      return;
    }
    if(type==='clan'){
      if(n.offer){contracts(close,n.contract.id);return;}
      const box=open(n.contract.clan+' · '+n.contract.giver,n.outcome.mark);
      box.append(elt('p',n.outcome.reply));
      if(!stage.clanUsed.includes(n.contract.id))box.append(button(n.outcome.use,()=>{
        const perk=n.outcome.perk,p=stage.player;
        if(perk==='heal')p.hp=Math.min(100,p.hp+32);
        if(perk==='cell')p.energy=100;
        if(perk==='scan')stage.scan=14;
        if(perk==='guard')stage.guard=4;
        if(perk==='cover'){stage.shroud=8;for(const e of map.enemies){e.alert=0;e.wind=0;}}
        stage.clanUsed.push(n.contract.id);persist();close();notice(({heal:'Médicomp de la maison utilisé.',cell:'Réserve du brassard rechargée.',scan:'Relevé thermique de la loge actif.',guard:'Garde du cercle active.',cover:'Route discrète active pendant huit secondes.'})[perk]);
      },true));
      box.append(button('Repartir',close));return;
    }
    if(type==='mask'){inspectMask(n);return;}
    if(type==='echo'){readEcho();return;}
    if(type==='prepare'){prepare(n);return;}
    if(type==='exit'){if(excursion){returnFromVisit();return;}if(snapshotting){restoreOriginal();return;}finishSector();return;}
    if(type==='cache'){n.used=true;stage.player.hp=Math.min(100,stage.player.hp+43);stage.player.energy=100;notice('Médicomp utilisé. Réserve rechargée.');persist();return;}
    if(type==='shelter'){
      const group=map.nodes.filter(n=>n.done&&!n.delivered&&distance(n,map.start)<4);
      group.forEach(n=>{n.delivered=true;});notice('Le groupe rejoint l’abri.');unlock();panel();persist();return;
    }
    if(stage.tracking&&stage.scan<=0){scan();return;}
    if(stage.kind==='relay'||stage.kind==='forge'){tune(n,stage.kind==='forge');return;}
    if(stage.kind==='recover'){
      const box=open('BIOMASQUE · MÉMOIRE',sector().name);box.append(elt('p',sector().clue||sector().brief),elt('p','Le cristal répond à la sonde du brassard.'),button('Copier le relevé',()=>{close();claim(n);},true));return;
    }
    if(stage.kind==='talk'){const box=open('LIAISON DE PROXIMITÉ',sector().name);
      if(stage.mentor)box.append(photo('saren','worldCover','Sa’ren, manteau de voyage'));
      box.append(elt('p',sector().clue||sector().brief),button('Inscrire le témoignage',()=>{close();claim(n);},true));return;
    }
    claim(n);
  }
  function scan(){
    if(stage.scan>0){notice('Spectre thermique actif. Lis les pistes à proximité.');return;}
    if(stage.player.energy<12){notice('Le masque recharge sa réserve.');return;}
    stage.player.energy-=12;stage.scan=7;sound(540,.16);notice('Spectre ouvert · traces, contacts et signatures thermiques.',2);
  }
  function direction(a,b){const d=distance(a,b)||1;return {x:(b.x-a.x)/d,y:(b.y-a.y)/d};}
  function fx(x,y,color,radius){stage.fx.push({x,y,color,radius,time:.45});}
  function damageEnemy(e,amount,plasma=false){
    if(map.boss&&map.nodes.some(n=>!n.done)){fx(e.x,e.y,'#90b9d1',25);return;}
    if(map.boss&&plasma&&e.stun<=0&&e.wind<=0){
      const toHunter=Math.atan2(stage.player.y-e.y,stage.player.x-e.x);
      if(Math.cos(toHunter-e.face)>.4){fx(e.x,e.y,'#f5ad81',23);sound(770);return;}
    }
    e.hp=Math.max(0,e.hp-amount);e.alert=7;stage.quiet=0;fx(e.x,e.y,'#e7c689',19);
    if(map.boss&&!stage.wardTriggered&&map.enemies.reduce((sum,e)=>sum+e.hp/e.max,0)<=1.35){
      stage.wardTriggered=true;
      for(const n of map.nodes)n.done=false;
      let effect='';
      if(data.gestures.vharak==='silence'){
        const master=map.enemies.find(enemy=>enemy.type==='vharak');
        master.wind=0;master.cool=4;effect=' La bobine muette retarde la prochaine attaque de Vharak.';
      }else if(data.gestures.vharak==='witness'){
        stage.scan=14;effect=' La patrouille t’envoie la fréquence. Ton spectre thermique est déjà ouvert.';
      }
      notice('Deux projecteurs brouillent les porteurs. Scanne puis interagis aux deux bords de la halle.'+effect,8);
      panel();persist();
    }
    if(e.hp===0){e.wind=0;sound(170,.12);if(map.boss)notice(e.type==='vharak'?'Vharak est désarmé.':'Keshra laisse tomber sa lame.',3);unlock();panel();persist();}
  }
  function attack(){
    if(stage.strike>0)return;const p=stage.player,e=nearest(map.enemies.filter(e=>e.hp>0),1.8);
    stage.strike=.34;fx(p.x+Math.cos(p.face)*.4,p.y+Math.sin(p.face)*.4,'#f8e9c1',24);sound(230);
    if(!e)return;p.face=Math.atan2(e.y-p.y,e.x-p.x);damageEnemy(e,(opts.assist?37:27)*(e.stun>0?1.35:1));
  }
  function fire(x,y,hasAim=false){
    const p=stage.player;if(stage.shot>0)return;
    if(p.energy<17){notice('Réserve trop faible pour le plasma.',1.5);return;}
    const e=hasAim?{x,y}:nearest(map.enemies.filter(e=>e.hp>0),8.5);
    if(e)p.face=Math.atan2(e.y-p.y,e.x-p.x);const dx=Math.cos(p.face),dy=Math.sin(p.face);
    stage.shot=.45;p.energy-=17;stage.bullets.push({x:p.x,y:p.y,dx,dy,speed:12,ttl:.85,good:true,damage:opts.assist?48:38,color:'#a8eddd'});sound(650,.09);
  }
  function roll(){
    const p=stage.player;if(stage.roll>0||p.energy<12)return;
    stage.roll=1.2;stage.immune=.55;p.energy-=12;const a=movement(),theta=a.x||a.y?Math.atan2(a.y,a.x):p.face;p.face=theta;
    for(let i=0;i<8;i++)terrain.move(map,p,Math.cos(theta)*.2,Math.sin(theta)*.2);fx(p.x,p.y,'#b6d7ca',28);sound(310);
  }
  function guard(){if(stage.guard<=0&&stage.player.energy>=9){stage.player.energy-=9;stage.guard=.75;fx(stage.player.x,stage.player.y,'#9befe4',23);sound(470);}}
  function hit(amount,source){
    const p=stage.player;if(stage.immune>0)return;
    if(stage.guard>0){if(source){source.stun=1.45;source.wind=0;source.cool=1.3;}p.energy=Math.min(100,p.energy+10);stage.immune=.24;sound(850);notice('Parade · l’adversaire perd sa garde.',1.4);return;}
    p.hp=Math.max(0,p.hp-amount*(opts.assist?.45:1));stage.immune=.67;stage.quiet=0;fx(p.x,p.y,'#f17967',27);sound(95);
    if(p.hp===0)knockout();
  }
  function knockout(){
    const box=open('MÉDICOMP · RAPPEL D’URGENCE','Le masque perd le signal');
    box.append(elt('p',map.boss?'Sa’ren te remet sur pied à l’entrée du creuset. Les deux adversaires reprennent position.':'Le médicomp te ramène à la balise. Tes relevés et les groupes déjà à l’abri sont conservés.'));
    box.append(button('Reprendre à la balise',()=>{
      if(map.boss)build();else{
        const p=stage.player;Object.assign(p,map.start,{hp:100,energy:100});stage.bullets=[];stage.immune=2;
        for(const e of map.enemies){e.x=e.homeX;e.y=e.homeY;e.alert=0;e.wind=0;e.cool=2;}
        for(const n of map.nodes)if(n.done&&!n.delivered&&stage.kind==='rescue')Object.assign(n,map.start);
      }
      close();persist();refreshHUD();
    },true));
  }
  function movement(){return {x:Number(held.has('right'))-Number(held.has('left')),y:Number(held.has('down'))-Number(held.has('up'))};}
  function towards(who,to,speed,dt){
    const d=distance(who,to);if(d<.05)return;const dir=direction(who,to),len=Math.min(d,speed*dt);
    terrain.move(map,who,dir.x*len,dir.y*len);
  }
  function resumeFollow(e,dt,d){
    const p=stage.player;
    if(d<1||e.stun>0)return;
    let target=terrain.step(map,e,p,flow);
    if(e.type==='keshra'&&d>2.7&&d<7&&terrain.sight(map,e,p)){
      const master=map.enemies.find(f=>f.type==='vharak'&&f.hp>0);
      if(master){const flank=direction(master,p);const side={x:p.x-flank.y*2.3,y:p.y+flank.x*2.3};
        if(terrain.floor(map,side.x,side.y)&&terrain.sight(map,e,side)&&distance(e,side)>.85)target=side;}
    }
    towards(e,target,e.type==='keshra'?3.05:e.type==='stalker'?2.7:e.type==='vharak'?2.15:1.95,dt);
    e.face=Math.atan2(target.y-e.y,target.x-e.x);
  }
  function bolt(e,a,speed,color,amount){stage.bullets.push({x:e.x,y:e.y,dx:Math.cos(a),dy:Math.sin(a),speed,ttl:1.9,good:false,damage:amount,color,source:e.id});}
  function enemies(dt){
    const p=stage.player,remaining=map.enemies.filter(e=>e.hp>0).length;
    const newPhase=map.boss?(remaining===1?3:map.enemies.reduce((total,e)=>total+e.hp/e.max,0)<1.35?2:1):1;
    if(newPhase>stage.bossPhase){stage.bossPhase=newPhase;if(newPhase===3)notice('L’autre lame est au sol. Surveille la contre-attaque.',4);}
    for(const e of map.enemies){
      if(e.hp<=0)continue;
      e.cool=Math.max(0,e.cool-dt);e.stun=Math.max(0,e.stun-dt);
      let d=distance(e,p);const sith=e.type==='vharak'||e.type==='keshra',visible=stage.shroud<=0&&d<9&&terrain.sight(map,e,p);
      if(visible||sith)e.alert=6;else e.alert=Math.max(0,e.alert-dt);
      if(e.stun>0)continue;
      if(e.wind>0){
        e.wind-=dt;if(e.wind>0)continue;
        if(e.mode==='shot'||e.mode==='wave'){bolt(e,e.face,e.mode==='wave'?4.4:5.5,'#ff9d71',e.mode==='wave'?18:12);
          if(e.mode==='wave'&&newPhase>1){bolt(e,e.face+.32,4.4,'#ff9772',15);bolt(e,e.face-.32,4.4,'#ff9772',15);}}
        else if(e.mode==='dash'){for(let i=0;i<11;i++){terrain.move(map,e,Math.cos(e.face)*.25,Math.sin(e.face)*.25);if(distance(e,p)<.78)hit(18,e);}}
        else if(d<(sith?2.15:1.75)&&terrain.sight(map,e,p))hit(sith?22:12,e);
        e.cool=(sith&&newPhase===3?.71:sith&&newPhase===2?1.02:1.5)+(e.id%3)*.18;continue;
      }
      if(!e.alert){if(distance(e,{x:e.homeX,y:e.homeY})<3)towards(e,{x:e.homeX,y:e.homeY},.55,dt);continue;}
      const range=e.type==='ranger'?5.7:e.type==='vharak'?5.4:e.type==='keshra'?3.9:1.35;
      if(visible&&d<range&&e.cool===0){
        e.face=Math.atan2(p.y-e.y,p.x-e.x);e.mode=e.type==='ranger'?'shot':e.type==='vharak'&&d>1.9?'wave':e.type==='keshra'&&d>1.4?'dash':'slash';
        e.wind=(opts.assist?.98:.67)*(e.type==='stalker'?.85:1);continue;
      }
      if(d>range*.77||!visible)resumeFollow(e,dt,d);
      if(blocked())return;
    }
  }
  function bullets(dt){
    for(const b of stage.bullets){
      b.ttl-=dt;if(b.ttl<=0)continue;b.x+=b.dx*b.speed*dt;b.y+=b.dy*b.speed*dt;
      if(!terrain.floor(map,b.x,b.y)){b.ttl=0;continue;}
      if(b.good){const e=map.enemies.find(e=>e.hp>0&&distance(b,e)<.59);if(e){damageEnemy(e,b.damage,true);b.ttl=0;}}
      else if(distance(b,stage.player)<.49){hit(b.damage,map.enemies[b.source]);b.ttl=0;}
    }
    stage.bullets=stage.bullets.filter(b=>b.ttl>0);
  }
  function update(dt){
    const p=stage.player,m=movement();data.elapsed+=dt;stage.clock+=dt;stage.quiet+=dt;
    for(const k of ['guard','immune','scan','strike','shot','roll','hazard','shroud'])stage[k]=Math.max(0,stage[k]-dt);
    p.moving=!!(m.x||m.y);
    if(p.moving){
      p.face=Math.atan2(m.y,m.x);const mag=Math.hypot(m.x,m.y),speed=stage.guard>0?2.3:4.2;
      terrain.move(map,p,m.x/mag*speed*dt,m.y/mag*speed*dt);
    }
    p.energy=Math.min(100,p.energy+dt*(stage.scan>0?2.8:6.2));
    if(stage.quiet>10)p.hp=Math.min(100,p.hp+dt*(opts.assist?2.5:1.2));
    const tile=Math.floor(p.x)+Math.floor(p.y)*map.w;
    if(playerTile!==tile){flow=terrain.field(map,p.x,p.y);playerTile=tile;}
    enemies(dt);if(blocked())return;bullets(dt);if(blocked())return;
    if(stage.hazard<=0&&map.hazards.some(h=>distance(h,p)<.45)){
      stage.hazard=1.4;hit(6,null);if(blocked())return;
    }
    if(stage.kind==='rescue')for(const n of map.nodes){
      if(n.done&&!n.delivered&&distance(n,p)>.8)towards(n,terrain.step(map,n,p,flow),4.4,dt);
    }
    for(const f of stage.fx)f.time-=dt;stage.fx=stage.fx.filter(f=>f.time>0);
    if(noticeLeft>0){noticeLeft-=dt;if(noticeLeft<=0)$('notice').textContent='';}
    persistClock+=dt;if(persistClock>3){persistClock=0;persist();}
  }
  function refreshHUD(){
    const p=stage.player;$('hp').value=p.hp;$('energy').value=p.energy;$('scanMark').hidden=stage.scan<=0;
    $('contracts').disabled=snapshotting;
    const action=contextAction(),prompt=$('prompt');prompt.hidden=!action;
    if(action)prompt.textContent='E · '+action[1];
    const boss=$('bossHud');boss.hidden=!map.boss;
    if(map.boss)boss.textContent=map.enemies.map(e=>(e.type==='vharak'?'Vharak':'Keshra')+' '+Math.round(e.hp/e.max*100)+' %').join('   /   ');
  }
  function draw(){if(map&&stage)paint.draw(ctx,canvas,map,stage,backdrop,opts);}
  function frame(now){
    const dt=Math.min(.045,(now-frameLast)/1000||0);frameLast=now;
    if(launched&&data.phase==='field'&&!blocked()&&!document.hidden){update(dt);refreshHUD();draw();}
    requestAnimationFrame(frame);
  }
  function visitOptions(back){
    const box=open('MÉMOIRE DE NAVIGATION','Revisiter les secteurs',true);
    box.append(elt('p','Repars sur la trace d’un fragment annexe. À ton retour, tu reprendras exactement où tu as laissé ta chronique.'));
    const list=elt('div');let count=0;
    for(const [q,m] of missions.entries())for(const [s,region] of m.sectors.entries()){
      if(q>data.q||(q===data.q&&s>=data.s&&data.phase!=='ending'))continue;
      const item=window.HuntEchoes.site(q,s,m.world);
      if(!item||data.echoes.includes(item.i))continue;
      count++;list.append(button(terrain.names[m.world]+' · '+region.name,()=>{
        if(data.phase==='field')data.field=capture();
        simulationOriginal=data;data=structuredClone(data);snapshotting=true;excursion=true;
        Object.assign(data,{q,s,phase:'field',field:null});build();
        for(const n of map.nodes){n.done=true;n.delivered=true;}unlock(false);panel();
        close();notice('Retour sur les lieux · repère le losange violet. Le journal permet de regagner ta chronique à tout moment.',7);
      }));
    }
    if(!count)box.append(elt('p','Aucun fragment manquant dans les secteurs déjà franchis.'));
    box.append(list,button('Retour au journal',back,true));
  }
  function returnFromVisit(){
    data=simulationOriginal;simulationOriginal=null;snapshotting=false;excursion=false;
    build(data.phase==='field');persist();close();
    if(data.phase==='ending')ending();else notice('Retour à la campagne.',3);
  }
  function clanMarks(){
    map.clanMarks=[];if(snapshotting||map.boss)return;
    const quests=window.HuntContracts.filter(q=>q.world===map.world&&q.unlock<=data.q);
    const points=[[2,0],[0,-2],[-2,0]];
    quests.forEach((q,i)=>{
      const rec=data.contracts?.records?.[q.id],ending=Number.isInteger(rec?.ending)?q.endings[rec.ending]:null;
      const a=points[i];const x=map.start.x+a[0],y=map.start.y+a[1];
      if(!terrain.floor(map,x,y))return;
      map.clanMarks.push({x,y,label:ending?.mark||q.giver,actorType:ending?null:q.actor,objectType:ending?window.CinderFieldArt?.outcome(q.id,rec.ending):null,contract:q,outcome:ending,offer:!ending});
    });
  }
  function contracts(back=close,offered){
    if(snapshotting)return;
    data.contracts ||= {records:{}};
    persist();close();
    window.CinderContracts.open({state:data.contracts,chapter:data.phase==='ending'?8:data.q,
      offered,assist:opts.assist,reduce:opts.reduce,sound,onSave:updated=>{data.contracts=updated;persist();},
      onBack:()=>{clanMarks();draw();back();}});
  }
  function journal(back=close){
    const box=open('ARCHIVES DU BRASSARD','Journal de l’expédition',back!==close);
    box.append(elt('p',terrain.names[mission().world]+' · '+mission().title+' · '+sector().name,'rewards'));
    for(const [role,entry] of Object.entries(window.CINDER_GESTURES)){
      const choice=entry.choices.find(choice=>choice.id===data.gestures[role]);
      if(!choice)continue;
      const details=elt('details');details.append(elt('summary',entry.place+' · '+entry.title));
      window.CinderSceneArt?.gesture?.(details,entry.item);details.append(elt('p',choice.result));box.append(details);
    }
    if(data.log.length){const list=elt('ol');for(const line of data.log.slice().reverse())list.append(elt('li',line));box.append(list);}
    else box.append(elt('p','Tes objectifs accomplis et tes découvertes seront consignés ici.'));
    if(data.echoes?.length)box.append(elt('p','Enquêtes annexes · '+window.HuntEchoes.titles.map((title,i)=>title+' '+data.echoes.filter(n=>Math.floor(n/5)===i).length+'/5').join(' · ')));
    if(data.codex?.length)box.append(elt('p','Notices complètes · '+data.codex.join(' · ')));
    if(data.rewards?.length)box.append(elt('p',data.rewards.join(' · ')));
    if(excursion)box.append(button('Retour à ma chronique',returnFromVisit,true));
    else if(!snapshotting)box.append(button('Contrats des clans',()=>contracts(()=>journal(back))),button('Revisiter les secteurs',()=>visitOptions(()=>journal(back))));
    window.CinderSceneArt?.equipment(box,data.q,data.s,data.ending);
    box.append(button('Fermer le journal',back,true));
  }
  function showMap(){
    const box=open(terrain.names[mission().world]+' · TOPOGRAPHIE',sector().name,false);box.append(paint.mapImage(map,stage),elt('p','Point clair · ta position   /   losanges ambre · objectifs   /   carré vert · extraction   /   cercle violet · départ et abri  /  losange violet · enquête annexe facultative  /  cuivre · maison et marque de contrat.'),elt('p',sector().hint||''),button('Revenir au terrain',close,true));
  }
  const actionDefs=[
    ['interact','Interagir','E',interact],['attack','Lames','Espace',attack],['fire','Plasma','F',()=>fire()],
    ['guard','Parer','R',guard],['roll','Esquiver','Maj',roll],['scan','Scanner','V',scan]
  ];
  function options(back=close){
    const box=open('BRASSARD DU CHASSEUR','Commandes et réglages',back!==close);
    box.append(elt('p','Flèches, ZQSD ou WASD pour marcher. Sur écran tactile, utilise la croix directionnelle. Les actions sont aussi accessibles avec les boutons sous le terrain.'));
    box.append(elt('p','E interagit à portée. Espace frappe avec les lames. F vise automatiquement un contact visible. R pare une attaque annoncée par un cercle orange. Maj esquive dans la direction de marche. V active le scanner. M ouvre la carte et J le journal.'));
    box.append(elt('p','Pour relever une piste, ouvre le scanner au premier indice puis suis sa signature jusqu’au second repère. Aux antennes, oriente le capteur selon le segment ambre du compas. Les organes sous pression doivent être ramenés à leur repère sûr avant la manœuvre. Un calque d’inventaire permet de reconnaître la pièce correspondante plus loin.'));

    box.append(elt('p','Loin des combats, le médicomp restaure lentement la vitalité. Les caisses vertes rechargent immédiatement. La réserve alimente le plasma, la parade, le scanner et l’esquive.'));
    for(const [key,label] of [['assist','Assistance combat'],['mute','Mode silencieux'],['reduce','Mouvements visuels réduits']]){
      const b=button(label+' · '+(opts[key]?'activé':'désactivé'),()=>{opts[key]=!opts[key];try{localStorage.setItem('yautja.trois-cendres.reglages',JSON.stringify(opts));}catch{}options(back);});
      b.setAttribute('aria-pressed',String(opts[key]));box.append(b);
    }
    returnLink(box);
    box.append(elt('p','L’assistance augmente les dégâts de tes armes, ralentit les préparations ennemies et réduit les dégâts reçus.'),button('Retour',back,true));
  }
  function doAction(fn){if(!launched||data.phase!=='field'||blocked())return;fn();refreshHUD();}
  const keys={ArrowLeft:'left',KeyA:'left',KeyQ:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',KeyZ:'up',ArrowDown:'down',KeyS:'down'};
  const actionKeys={KeyE:interact,Space:attack,KeyF:()=>fire(),KeyR:guard,ShiftLeft:roll,ShiftRight:roll,KeyV:scan,KeyM:showMap,KeyJ:()=>journal(),Escape:options};
  window.addEventListener('keydown',e=>{
    if(blocked()||!launched||data.phase!=='field')return;
    if(keys[e.code]){e.preventDefault();held.add(keys[e.code]);}
    else if(actionKeys[e.code]){e.preventDefault();if(!e.repeat||e.code==='Space')doAction(actionKeys[e.code]);}
  });
  window.addEventListener('keyup',e=>{if(keys[e.code])held.delete(keys[e.code]);});
  window.addEventListener('blur',()=>{held.clear();if(launched)persist();});
  document.addEventListener('visibilitychange',()=>{held.clear();frameLast=performance.now();if(launched)persist();});
  window.addEventListener('pagehide',()=>{if(launched)persist();});
  for(const el of document.querySelectorAll('[data-move]')){
    const dir=el.dataset.move;
    el.addEventListener('pointerdown',e=>{if(blocked())return;e.preventDefault();el.setPointerCapture(e.pointerId);held.add(dir);});
    for(const t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,()=>held.delete(dir));
  }
  for(const [id,name,key,fn] of actionDefs){
    const b=button(name,()=>doAction(fn));b.id='action-'+id;b.append(elt('kbd',key));$('controls').append(b);
  }
  $('contracts').addEventListener('click',()=>doAction(()=>contracts()));
  $('journal').addEventListener('click',()=>doAction(()=>journal()));$('options').addEventListener('click',()=>doAction(()=>options()));$('map').addEventListener('click',()=>doAction(showMap));
  if(!Array.isArray(missions)||missions.length!==9){const box=open('CHRONIQUE','Données de mission indisponibles');box.append(elt('p','Ouvre la campagne depuis son dossier complet.'));return;}
  build(data.phase==='field');titleScreen();postVerdict();requestAnimationFrame(frame);
})();
