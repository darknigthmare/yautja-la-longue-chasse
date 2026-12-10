'use strict';
window.CinderContracts = (() => {
  const all=window.HuntContracts,T=window.HuntTerrain;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const wrap=n=>((n%4)+4)%4;
  const compass=['Est','Sud','Ouest','Nord'];
  function candidateSites(m,count){
    const lengths=T.field(m,m.start.x,m.start.y);
    const pts=m.rooms.filter(p=>dist(p,m.start)>3&&dist(p,m.exit)>3).sort((a,b)=>
      lengths[Math.floor(a.x)+Math.floor(a.y)*m.w]-lengths[Math.floor(b.x)+Math.floor(b.y)*m.w]||a.index-b.index);
    return Array.from({length:count},(_,i)=>pts[Math.floor((i+.65)*pts.length/count)]);
  }
  function makeMap(quest,leg){
    const spec=quest.stages[leg],index=all.indexOf(quest);
    const m=T.build(29+index,leg,{kind:'recover',target:1,layout:spec.layout},quest.world);
    m.q=quest.unlock;m.s=leg;m.contractId=quest.id;m.contractPhase=leg;m.echo=null;m.clanMarks=[];m.boss=false;m.enemies=[];m.caches=[];m.hazards=[];
    const sites=candidateSites(m,spec.places.length);
    m.nodes=sites.map((r,i)=>({x:r.x,y:r.y,id:i,done:false,label:spec.places[i],artId:window.CinderFieldArt?.contract?.(quest.id,leg,i)||null,orientation:0}));
    m.center={x:(m.w-1)/2+.5,y:(m.h-1)/2+.5};
    if(!T.floor(m,m.center.x,m.center.y)){const center=m.rooms.slice().sort((a,b)=>dist(a,m.center)-dist(b,m.center))[0];m.center={x:center.x,y:center.y};}
    if(['parry','duel'].includes(spec.method)){
      const r=sites[0];m.nodes=[{...m.nodes[0],x:r.x,y:r.y}];
      m.enemies=[{id:0,type:quest.actor==='enforcer'?'sentinel':quest.actor,x:r.x+.8,y:r.y,hp:100,max:100,face:0,wind:0,cool:1.35,stun:0,homeX:r.x,homeY:r.y}];
    }
    if(['listen','stealth'].includes(spec.method)){
      m.enemies=sites.map((r,i)=>({id:i,type:'ranger',x:r.x+1.75,y:r.y,hp:100,max:100,face:0,wind:0,cool:0,stun:0,homeX:r.x+1.75,homeY:r.y}));
    }
    return m;
  }
  function initial(quest,leg){
    const m=makeMap(quest,leg);
    return {leg,player:{...m.start,face:0,hp:100},done:m.nodes.map(()=>false),angles:m.nodes.map(()=>0),
      held:null,progress:0,bait:false,animal:null,opponent:null,elapsed:0,clock:0,scan:0,guard:0,alert:0,tool:0,stun:0,registered:false};
  }
  function open(config){
    if(document.querySelector('#clan-contracts'))return;
    const {state,chapter,onSave,onBack,assist,reduce}=config;
    const dialog=document.createElement('dialog');dialog.id='clan-contracts';dialog.setAttribute('aria-label','Contrats des clans');
    const page=document.createElement('article');dialog.append(page);document.body.append(dialog);
    const records=state.records||(state.records={});
    const down=new Set(),listeners=[];
    let practice=null,quest=null,r=null,m=null,spec=null,view=null,field=null,ui=null,screen='board',raf=0,last=0,saveTimer=0,active=false,pulse=0;
    const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
    const btn=(text,cb,accent=false)=>{const b=el('button',text,accent?'primary':'outline');b.type='button';b.onclick=cb;return b;};
    const save=()=>onSave(state);
    function clearKeys(){down.clear();last=0;}
    function switchView(name){screen=name;active=false;cancelAnimationFrame(raf);clearKeys();page.replaceChildren();page.scrollTop=0;dialog.scrollTop=0;}
    function exit(){if(screen==='field')snapshot();cancelAnimationFrame(raf);clearKeys();for(const [o,k,f] of listeners)o.removeEventListener(k,f);active=false;dialog.close();dialog.remove();save();onBack();}
    function bind(o,k,f){o.addEventListener(k,f);listeners.push([o,k,f]);}
    function heading(label,title){page.append(el('small',label,'eyebrow'),el('h2',title,'dialogTitle'));}
    function portrait(q){
      if(window.CinderSceneArt?.portrait)return window.CinderSceneArt.portrait(q);
      const image=el('img');image.src='art/clans/'+q.id.toLowerCase()+'.webp';
      image.alt=q.giver+' de la maison '+q.clan;image.onerror=()=>image.remove();return image;
    }
    const currentEntry=()=>practice||records[quest.id];
    function doneCount(){return Object.values(records).filter(row=>typeof row.ending==='number').length;}
    function board(){
      switchView('board');practice=null;quest=null;r=null;heading('BRASSARD · '+doneCount()+' / 9 RITES ACQUITTÉS','Les contrats des clans');
      page.append(el('p','Les loges confient leurs propres rites au chasseur. Tu peux quitter un contrat et le reprendre depuis ce journal. Les deux décisions de chaque loge ont des effets distincts.'));
      const available=all.filter(q=>q.unlock<=chapter&&!Number.isInteger(records[q.id]?.ending));
      if(available.length){const recommended=available.find(q=>records[q.id]?.run)||available.at(-1);page.append(btn('Suivre un contrat proposé · '+recommended.title,()=>offer(recommended),true));}
      for(let world=0;world<3;world++){
        const group=el('section',null,'cc-list');group.append(el('h3',T.names[world]));
        for(const q of all.filter(v=>v.world===world)){
          const row=records[q.id],complete=Number.isInteger(row?.ending);
          const b=btn(q.title+' · '+(q.unlock>chapter?'après l’arrivée en Q'+String(q.unlock+1).padStart(2,'0'):complete?'acquitté':row?.run?'en cours':q.discipline),()=>offer(q));
          b.disabled=q.unlock>chapter;group.append(b);
        }page.append(group);
      }
      page.append(btn('Retour à la chronique',exit));
    }
    function offer(q){
      switchView('offer');quest=q;const row=currentEntry(),complete=Number.isInteger(row?.ending);
      heading(T.names[q.world]+' · '+q.clan,q.title);
      if(complete){
        const end=q.endings[row.ending],dossier=el('div',null,'cc-offer'),copy=el('div');
        copy.append(el('h3',end.mark));window.CinderSceneArt?.gesture(copy,window.CinderFieldArt.outcome(q.id,row.ending));copy.append(el('p',end.reply));if(q.voice?.replies?.[row.ending])copy.append(el('blockquote',q.giver+' — « '+q.voice.replies[row.ending]+' »'));dossier.append(portrait(q),copy);page.append(dossier);
        if(practice)page.append(el('p','Issue de la reconstitution. La marque conservée par la maison reste « '+q.endings[records[q.id].ending].mark+' ».'));
        else{
          page.append(el('p','Le signe du contrat est visible près du point d’insertion des secteurs de ce monde. Le cercle peut aussi rejouer les trois épreuves et leur autre issue.'));
          page.append(btn('Rejouer en reconstitution',()=>{practice={run:initial(q,0),fieldSeconds:0};r=practice.run;briefing();}));
        }
        page.append(btn('Retour aux contrats',board,true));return;
      }
      const dossier=el('div',null,'cc-offer'),dialogue=el('div');dialogue.append(el('strong',q.giver+' · '+q.clan),el('p',q.offer));if(q.voice?.open)dialogue.append(el('blockquote',q.giver+' — « '+q.voice.open+' »'));
      dossier.append(portrait(q),dialogue);page.append(dossier);
      q.stages.forEach((stage,i)=>page.append(el('p',(i+1)+'. '+stage.area+' — '+stage.places.join(' / '),'cc-leg')));
      page.append(btn(row?.run?'Reprendre le contrat':'Accepter le contrat',()=>{
        const entry=records[q.id]||(records[q.id]={});r=entry.run||(entry.run=initial(q,0));save();
        if(r.leg>=q.stages.length)verdict();else briefing();
      },true),btn('Autres contrats',board));
    }
    function briefing(){
      switchView('brief');spec=quest.stages[r.leg];heading(quest.title+' · ÉTAPE '+(r.leg+1)+' / 3',spec.area);
      if(practice)page.append(el('p','Reconstitution du cercle. Seul le premier jugement reste inscrit au journal.'));
      page.append(el('p',spec.instruction),el('p',spec.places.join('  ›  '),'rewards'),btn('Entrer sur le terrain',start,true),btn('Revenir aux contrats',board));
    }
    function notice(text){if(ui)ui.status.textContent=text;}
    function counts(){return r.done.filter(Boolean).length;}
    function needed(){return spec.method==='parry'?3:r.done.length;}
    function complete(){return spec.method==='parry'?r.progress>=3:r.done.every(Boolean);}
    function updateHUD(){
      const n=spec.method==='parry'?r.progress:counts();
      ui.progress.textContent=(complete()?'Épreuve accomplie · rejoins le carré vert pour quitter le secteur.':spec.instruction)+' · '+n+'/'+needed();
      ui.health.textContent='Vitalité '+Math.ceil(r.player.hp)+' %'+(r.held!==null?' · Transport en cours':'')+(r.bait?' · Leurres posés':'')+(r.scan>0?' · Spectre thermique':'');
      const point=nowTarget();
      ui.target.textContent=complete()?'Point de retour':point?.label||'Cherche le prochain repère';
    }
    function applySnapshot(){
      m=makeMap(quest,r.leg);spec=quest.stages[r.leg];
      m.nodes.forEach((node,i)=>{node.done=!!r.done[i];node.orientation=r.angles[i]||0;});
      if(r.opponent&&['duel','parry'].includes(spec.method))Object.assign(m.enemies[0],r.opponent);
      if(['lure','stalk'].includes(spec.method)&&!r.animal){const n=m.nodes[0];r.animal={x:n.x+1,y:n.y,face:0};}
      view=window.HuntPaint.bake(m);
    }
    function snapshot(){
      if(!r||!m)return;
      r.done=m.nodes.map(n=>n.done);r.angles=m.nodes.map(n=>n.orientation);
      if(['parry','duel'].includes(spec.method)){const e=m.enemies[0];r.opponent={x:e.x,y:e.y,hp:e.hp,cool:e.cool,wind:e.wind,stun:e.stun,face:e.face};}
      currentEntry().run=r;if(!practice)save();
    }
    function nowTarget(){
      if(complete())return null;
      if(spec.method==='match'){
        if(r.held!==null)return m.nodes[r.held===0?3:2];
        return m.nodes.find((n,i)=>i<2&&!n.done);
      }
      if(['parry','duel'].includes(spec.method))return {...m.enemies[0],label:spec.places[Math.min(r.progress,spec.places.length-1)]};
      if(spec.method==='stalk')return {...r.animal,label:m.nodes.find(n=>!n.done)?.label};
      return m.nodes.find(n=>!n.done);
    }
    function start(){
      switchView('field');applySnapshot();active=true;pulse=0;saveTimer=0;
      heading(quest.title+' · '+T.names[quest.world],spec.area);
      const toolbar=el('div',null,'cc-toolbar'),frame=el('div',null,'cc-frame'),canvas=el('canvas');
      canvas.width=700;canvas.height=398;canvas.tabIndex=0;canvas.setAttribute('aria-label',spec.area+' · terrain du contrat');
      const progress=el('p'),status=el('p'),target=el('strong'),health=el('small');status.setAttribute('role','status');
      frame.append(canvas,target,health);const controls=el('div',null,'cc-actions');
      for(const [label,act] of [['Interagir · E','act'],['Scanner · V','scan'],['Parer · R','guard'],['Lames · Espace','strike'],['Esquiver · Maj','dash']])controls.append(btn(label,()=>action(act)));
      const pad=el('div',null,'cc-pad');for(const [side,arrow] of [['up','▲'],['left','◀'],['down','▼'],['right','▶']]){
        const b=btn(arrow,()=>{});b.setAttribute('aria-label',{up:'Monter',left:'Gauche',right:'Droite',down:'Descendre'}[side]);
        b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down.add(side);};
        b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>down.delete(side);pad.append(b);
      }
      toolbar.append(btn('Carte · M',atlas),btn(practice?'Quitter la reconstitution':'Suspendre le contrat',()=>{snapshot();board();}));
      page.append(frame,progress,status,controls,pad,toolbar);ui={canvas,progress,status,target,health};
      field={player:r.player,clock:r.clock,kind:'recover',scan:0,immune:0,guard:0,roll:0,strike:0,shot:0,tracking:false,unlocked:false,fx:[],bullets:[]};
      notice('Déplace-toi avec les flèches, ZQSD ou WASD. La carte montre les repères et les routes.');updateHUD();canvas.focus({preventScroll:true});raf=requestAnimationFrame(frameTick);
    }
    function atlas(){
      if(screen!=='field')return;snapshot();switchView('map');heading(quest.title,spec.area+' · carte');
      const mapCanvas=window.HuntPaint.mapImage(m,field);
      const g=mapCanvas.getContext('2d'),n=mapCanvas.width/m.w;
      if(spec.method==='inward'){g.fillStyle='#f4b7f7';g.fillRect((m.center.x-.45)*n,(m.center.y-.45)*n,n,n);}
      m.nodes.forEach((p,i)=>{if(!p.done){g.fillStyle='#fff3c8';g.font='bold 11px sans-serif';g.fillText(String(i+1),p.x*n+5,p.y*n);}});
      page.append(mapCanvas,el('p',spec.places.map((v,i)=>(i+1)+' · '+v).join('   /   ')),el('p','Point clair · chasseur. Losanges ambre · lieux du rite. Carré vert · retour. Carré violet · centre de la halle.'),btn('Retour au terrain',start,true));
    }
    function register(index,msg){
      if(m.nodes[index].done)return;m.nodes[index].done=true;r.done[index]=true;
      notice(msg||m.nodes[index].label+' · relevé validé.');updateHUD();snapshot();
    }
    function checkExit(){
      if(screen!=='field'||!complete())return false;
      if(dist(r.player,m.exit)>1.85){notice('Rejoins le point de retour indiqué sur la carte.');return true;}
      snapshot();const old=r;const total=(currentEntry().fieldSeconds||0)+old.elapsed;currentEntry().fieldSeconds=total;
      switchView('report');heading(quest.title,spec.area+' · retour');page.append(el('p',spec.success));
      if(old.leg===2){r=initial(quest,2);r.leg=3;currentEntry().run=r;if(!practice)save();page.append(btn('Entendre la maison',verdict,true));}
      else{r=initial(quest,old.leg+1);currentEntry().run=r;if(!practice)save();page.append(btn('Poursuivre le contrat',briefing,true));}
      page.append(btn(practice?'Quitter la reconstitution':'Suspendre ici',board));return true;
    }
    function verdict(){
      switchView('choice');heading(quest.clan+' · PAROLE DU CLAN',quest.title);
      const dossier=el('div',null,'cc-offer');dossier.append(portrait(quest),el('p',quest.stages.at(-1).success));page.append(dossier);
      quest.endings.forEach((end,i)=>{
        const group=el('div',null,'cc-decision');group.append(el('p',end.reply),btn(end.label,()=>{
          const final={ending:i,fieldSeconds:currentEntry().fieldSeconds||0};
          if(practice)practice=final;else{records[quest.id]=final;save();}offer(quest);
        }));page.append(group);
      });page.append(btn('Décider plus tard',board));
    }
    function work(node){
      snapshot();switchView('tool');heading(spec.area,node.label);
      const idx=node.id;
      const back=btn('Retour au terrain',start);
      const finish=msg=>{m.nodes[idx].done=true;r.done[idx]=true;r.tool=0;snapshot();start();notice(msg);};
      const panel=el('div',null,'cc-work'),read=el('p',null,'puzzleText');panel.append(read);page.append(panel);
      if(['orient','inward'].includes(spec.method)){
        const dest=spec.method==='inward'?m.center:(m.nodes[idx+1]||m.exit);
        const rad=Math.atan2(dest.y-node.y,dest.x-node.x),goal=wrap(Math.round(rad/(Math.PI/2)));
        const rose=el('canvas');rose.width=190;rose.height=125;rose.setAttribute('role','img');
        rose.setAttribute('aria-label','Gisement mesuré vers '+compass[goal]);panel.prepend(rose);
        function paintRose(){
          const g=rose.getContext('2d');g.clearRect(0,0,190,125);g.fillStyle='#101c18';g.fillRect(0,0,190,125);g.strokeStyle='#7a9b85';g.beginPath();g.arc(95,62,39,0,Math.PI*2);g.stroke();
          g.fillStyle='#c7cfbb';g.font='12px sans-serif';for(let j=0;j<4;j++)g.fillText(compass[j],87+Math.cos(j*Math.PI/2)*59,64+Math.sin(j*Math.PI/2)*52);
          for(const [a,c,len] of [[rad,'#edb86e',34],[node.orientation*Math.PI/2,'#98dcd0',23]]){g.strokeStyle=c;g.lineWidth=3;g.beginPath();g.moveTo(95,62);g.lineTo(95+Math.cos(a)*len,62+Math.sin(a)*len);g.stroke();}
          read.textContent='Mire · '+compass[node.orientation]+'   /   gisement en ambre';
        }
        paintRose();panel.append(btn('Tourner ↶',()=>{node.orientation=wrap(node.orientation-1);paintRose();snapshot();}),btn('Tourner ↷',()=>{node.orientation=wrap(node.orientation+1);paintRose();snapshot();}),btn('Ancrer la visée',()=>{
          if(node.orientation===goal)finish(node.label+' est orienté vers son témoin.');else read.textContent='Les repères divergent. Corrige la direction turquoise.';
        },true));
      }else if(spec.method==='snare'){
        const safe=2+(idx%3);let load=7;
        const refresh=()=>read.textContent='Tension '+load+'  /  encoche de sécurité '+safe;
        refresh();panel.append(btn('Délester −1',()=>{load=Math.max(0,load-1);refresh();}),btn('Retendre +1',()=>{load=Math.min(9,load+1);refresh();}),btn('Retirer la dent',()=>{
          if(load===safe)finish('Dent retirée. La gueule de vase peut franchir ce piège.');else read.textContent='Le ressort tient encore la mâchoire. Ajuste la tension.';
        },true));
      }else{
        const low=3+idx,high=low+1;let heat=1,stroke=0,rafHeat=0;
        const gauge=el('progress');gauge.max=100;gauge.setAttribute('aria-label','Position du marteau');panel.prepend(gauge);
        const render=()=>{read.textContent='Chaleur '+heat+' / cible '+low+'–'+high+' · frappe entre 30 et 75 %';};
        const swing=t=>{if(screen!=='tool'||!dialog.open||!panel.isConnected)return;stroke=(Math.sin(t*(assist?.00145:.0022))+1)*50;gauge.value=stroke;rafHeat=requestAnimationFrame(swing);};
        render();rafHeat=requestAnimationFrame(swing);
        panel.append(btn('Chauffer +1',()=>{heat=Math.min(9,heat+1);render();}),btn('Refroidir −1',()=>{heat=Math.max(0,heat-1);render();}),btn('Frapper',()=>{
          if(heat>=low&&heat<=high&&stroke>=30&&stroke<=75){cancelAnimationFrame(rafHeat);finish('La pièce conserve le profil demandé.');}
          else read.textContent=heat<low?'Le métal est trop froid.':heat>high?'Refroidis la pièce avant de frapper.':'Le marteau a dévié. Reprends au milieu de sa course.';
        },true));
      }
      page.append(back);
    }
    function action(which){
      if(screen!=='field')return;
      const p=r.player,method=spec.method,enemy=m.enemies[0],nodes=m.nodes;
      if(which==='guard'){if(r.guard<=0&&r.stun<=0){r.guard=assist?.93:.68;r.stun=.94;}return;}
      if(which==='dash'){
        if(r.stun>.2)return;r.stun=.86;field.immune=.55;field.roll=.4;
        for(let i=0;i<8;i++)T.move(m,p,Math.cos(p.face)*.18,Math.sin(p.face)*.18);return;
      }
      if(which==='strike'){
        if(method!=='duel'){notice('Ce rite demande un autre geste. Consulte la consigne du terrain.');return;}
        if(r.stun>.22||!enemy||enemy.hp<=0)return;r.stun=.42;field.strike=.32;
        if(dist(p,enemy)>1.75||!T.sight(m,p,enemy)){notice('La lame doit porter au contact.');return;}
        if(enemy.stun>0||enemy.wind>0||enemy.cool>1.05){enemy.hp=Math.max(0,enemy.hp-(enemy.stun>0?38:23));notice('Touche franche enregistrée.');if(enemy.hp===0){register(0,'L’adversaire cède le passage.');}}
        else notice('Sa garde ferme l’axe. Pare ou attends le départ du coup.');
        return;
      }
      if(which==='scan'){
        if(method==='listen'||quest.id==='C06'){r.alert=0;Object.assign(p,lastSafe());notice('La loge a vu le biomask. Repars du dernier poste validé.');return;}
        r.scan=6;
        if(method==='stalk'){
          const idx=nodes.findIndex(n=>!n.done);if(idx<0)return;
          const d=dist(p,r.animal);
          if(d<1.8){notice('Le coureur a bondi. Reprends ton observation à distance.');const away=Math.atan2(r.animal.y-p.y,r.animal.x-p.x);for(let i=0;i<7;i++)T.move(m,r.animal,Math.cos(away)*.27,Math.sin(away)*.27);return;}
          if(d>5.2||dist(r.animal,nodes[idx])>2.3||!T.sight(m,p,r.animal)){notice('Observe la bête à deux à cinq pas, près du prochain passage.');return;}
          register(idx,'Passage du coureur mesuré sans rompre sa course.');return;
        }
        notice('Lecture thermique active.');return;
      }
      if(which!=='act')return;
      if(checkExit())return;
      if(method==='duel'||method==='parry'){notice(method==='parry'?'Utilise Parer au départ du cercle orange.':'Utilise les lames dans une ouverture de garde.');return;}
      const n=nodes.filter(n=>!n.done&&dist(p,n)<=1.8&&T.sight(m,p,n)).sort((a,b)=>dist(a,p)-dist(b,p))[0];
      if(!n){
        if(method==='lure'&&r.bait&&dist(p,r.animal)<5){r.tool=8;notice('Le leurre garde la gueule de vase dans ton sillage.');}
        else notice('Rejoins un repère ambre. La carte donne les passages praticables.');return;
      }
      if(method==='stalk'){action('scan');return;}
      if(method==='trace'){if(r.scan<=0){action('scan');return;}register(n.id);return;}
      if(method==='listen'){
        if(down.size){notice('Lâche les directions pour écouter à l’arrêt.');return;}
        if(r.alert>.5){notice('Un veilleur te voit. Place la niche entre lui et toi.');return;}
        const phrases=quest.id==='C09'?['La pierre pleine rend un son bref, sans prolongement.','La niche du brasier répond deux fois. Une seconde cavité s’ouvre derrière elle.','La dalle rend un grave continu, puis le retour presque muet de l’alcôve.']:['Un claquement sec descend l’écorce. Il vient de la rive.','Deux coups espacés se répondent sous le ponton.','Un souffle long remonte le bois creux. Le porche reste audible depuis ici.'];
        config.sound?.([260,440,175][n.id],.16+n.id*.08);
        if(n.id===1)window.setTimeout(()=>{if(dialog.isConnected&&screen==='field')config.sound?.(385,.12);},220);
        register(n.id,phrases[n.id]);return;
      }
      if(method==='stealth'){if(r.alert>.5){notice('Tu es exposé. Attends le passage du regard ou approche par l’autre côté.');return;}register(n.id);return;}
      if(method==='match'){
        if(n.id<2){
          if(r.held!==null){notice('Le harnais ne porte qu’une pièce. Place d’abord celle que tu transportes.');return;}
          r.held=n.id;register(n.id,n.label+' placé dans le harnais.');return;
        }
        if(r.held===null){notice('Il faut d’abord trouver une pièce à porter.');return;}
        if(n.id!==(r.held===0?3:2)){notice('Les attaches ne correspondent pas. Essaie l’autre support.');return;}
        r.held=null;register(n.id,'La pièce s’emboîte dans son support.');return;
      }
      if(n.id!==nodes.findIndex(n=>!n.done)){notice('Commence par « '+nodes.find(n=>!n.done).label+' ».');return;}
      if(method==='carry'){
        r.held=n.id===0?0:null;register(n.id,n.id===0?'Objet fixé au harnais. Rejoins le destinataire.':spec.success);return;
      }
      if(method==='lure'){
        if(n.id===0){r.bait=true;r.tool=8;register(0,'Le leurre est amorcé. Garde la bête à portée pendant le rabattage.');return;}
        if(dist(n,r.animal)>3.7){r.tool=8;notice('La bête doit franchir ce repère. Reviens à sa hauteur et réactive le leurre.');return;}
        r.tool=8;register(n.id);return;
      }
      work(n);
    }
    function lastSafe(){
      const previous=m.nodes.filter(n=>n.done).at(-1);return previous?{x:previous.x,y:previous.y}:m.start;
    }
    const navigation=new Map();
    function pursue(actor,goal,speed,dt){
      const mx=Math.floor(goal.x),my=Math.floor(goal.y),key=m.seed+'/'+mx+'/'+my;
      let next=goal;if(!T.sight(m,actor,goal)){
        if(!navigation.has(key)){if(navigation.size>12)navigation.clear();navigation.set(key,T.field(m,goal.x,goal.y));}
        next=T.step(m,actor,goal,navigation.get(key));
      }
      const d=dist(actor,next);if(d<.08)return;
      actor.face=Math.atan2(next.y-actor.y,next.x-actor.x);
      const step=Math.min(speed*dt,d);T.move(m,actor,Math.cos(actor.face)*step,Math.sin(actor.face)*step);
    }
    function spar(dt){
      const h=m.enemies[0],p=r.player;if(!h||h.hp<=0||complete())return;
      h.cool=Math.max(0,h.cool-dt);h.stun=Math.max(0,h.stun-dt);
      if(h.stun>0)return;
      if(h.wind>0){
        h.wind-=dt;if(h.wind>0)return;
        if(dist(h,p)<=1.9&&T.sight(m,h,p)){
          if(r.guard>0){
            h.stun=1.25;notice('Parade reconnue. Le poignet est ouvert.');
            if(spec.method==='parry'){r.progress++;if(r.progress>=3){m.nodes[0].done=true;r.done[0]=true;h.hp=0;}updateHUD();snapshot();}
          }else if(field.immune<=0){
            p.hp=Math.max(0,p.hp-(assist?9:17));field.immune=.55;notice('Touche du champion. Garde la prochaine ouverture.');
            if(!p.hp){Object.assign(p,m.start,{hp:100});h.x=h.homeX;h.y=h.homeY;h.hp=100;r.progress=0;notice('Le juge te remet en position. Reprends cet échange.');snapshot();}
          }
        }h.cool=1.65;return;
      }
      const d=dist(h,p);
      if(d<1.45&&h.cool===0){h.face=Math.atan2(p.y-h.y,p.x-h.x);h.wind=assist?.95:.74;notice('Le champion engage. Pare maintenant.');}
      else if(d>1.05&&d<(h.homeX===h.x&&h.homeY===h.y?8:12))pursue(h,p,2.1,dt);
      else if(d>=12)pursue(h,{x:h.homeX,y:h.homeY},1.6,dt);
      m.nodes[0].x=h.x;m.nodes[0].y=h.y;
    }
    function watchers(dt){
      const p=r.player;let spotted=false;
      m.enemies.forEach((enemy,i)=>{
        enemy.face=((i*.9)+Math.sin(r.clock*.58+i*2.2)*2.65);
        const d=dist(p,enemy),angle=Math.atan2(p.y-enemy.y,p.x-enemy.x);
        if(d<4.2&&Math.cos(angle-enemy.face)>.87&&T.sight(m,p,enemy))spotted=true;
      });
      r.alert=Math.max(0,Math.min(1,r.alert+(spotted?dt*(assist?.53:.84):-dt*1.18)));
      if(r.alert>=1){Object.assign(p,lastSafe());r.alert=0;notice('Le veilleur t’a repéré. Repars depuis la dernière marque.');}
    }
    function project(o){
      const canvas=ui.canvas,p=r.player,scale=Math.min(canvas.width/860,canvas.height/490)*42;
      const cx=m.w*scale<canvas.width?m.w/2:Math.max(canvas.width/(2*scale),Math.min(m.w-canvas.width/(2*scale),p.x));
      const cy=m.h*scale<canvas.height?m.h/2:Math.max(canvas.height/(2*scale),Math.min(m.h-canvas.height/(2*scale),p.y));
      return {x:(o.x-cx)*scale+canvas.width/2,y:(o.y-cy)*scale+canvas.height/2,scale};
    }
    function extras(g){
      if(['listen','stealth'].includes(spec.method))for(const e of m.enemies){
        const p=project(e);g.beginPath();g.moveTo(p.x,p.y);g.arc(p.x,p.y,4.2*p.scale,e.face-.51,e.face+.51);g.closePath();g.fillStyle='#f6ca5a39';g.fill();
      }
      if(r.animal){
        const what=spec.method==='stalk'?'coureur':'gueule',p=project(r.animal);
        if(!window.CinderActors?.draw(g,p.x,p.y,what,r.animal.face||0,reduce?0:r.clock,'walk')){
          g.save();g.translate(p.x,p.y);g.rotate(r.animal.face||0);g.fillStyle=what==='coureur'?'#c1b793':'#6e8874';g.strokeStyle='#24312b';g.lineWidth=2;
          g.beginPath();g.ellipse(0,0,what==='coureur'?12:16,6,0,0,Math.PI*2);g.fill();g.stroke();g.beginPath();g.ellipse(11,0,6,4,0,0,Math.PI*2);g.fill();for(let i=0;i<4;i++){const x=i<2?-6:6,y=i%2?4:-4;g.beginPath();g.moveTo(x,y);g.lineTo(x-3,y*2);g.stroke();}g.restore();
        }
      }
      if(spec.method==='inward'){const a=project(m.center);g.strokeStyle='#f0b9fd';g.strokeRect(a.x-6,a.y-6,12,12);}
    }
    function frameTick(time){
      if(!active||!dialog.open||screen!=='field')return;
      const dt=last?Math.max(0,Math.min(.05,(time-last)/1000)):0;last=time;
      if(!document.hidden){
        r.clock+=dt;r.elapsed+=dt;saveTimer+=dt;pulse+=dt;
        const p=r.player,dx=Number(down.has('right'))-Number(down.has('left')),dy=Number(down.has('down'))-Number(down.has('up')),len=Math.hypot(dx,dy);
        p.moving=!!len;
        if(len){p.face=Math.atan2(dy,dx);T.move(m,p,dx/len*dt*(r.held!==null?3.5:4.35),dy/len*dt*(r.held!==null?3.5:4.35));}
        for(const key of ['scan','guard','stun','tool'])r[key]=Math.max(0,r[key]-dt);
        for(const key of ['immune','roll','strike'])field[key]=Math.max(0,field[key]-dt);
        if(['duel','parry'].includes(spec.method))spar(dt);
        if(['listen','stealth'].includes(spec.method)&&!complete())watchers(dt);
        if(r.animal&&!complete()){
          const next=m.nodes.find(n=>!n.done);
          if(spec.method==='stalk'&&next)pursue(r.animal,next,3.45,dt);
          if(spec.method==='lure'&&r.bait&&dist(p,r.animal)<(r.tool>0?8:5)&&dist(p,r.animal)>1.1)pursue(r.animal,p,4.1,dt);
        }
        if(saveTimer>2.2){saveTimer=0;snapshot();}
      }
      field.player=r.player;field.clock=r.clock;field.guard=r.guard;field.scan=r.scan;field.unlocked=complete();
      const g=ui.canvas.getContext('2d');window.HuntPaint.draw(g,ui.canvas,m,field,view,{reduce});extras(g);
      if(pulse>.16){pulse=0;updateHUD();}
      raf=requestAnimationFrame(frameTick);
    }
    const movement={ArrowUp:'up',KeyW:'up',KeyZ:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',KeyQ:'left',ArrowRight:'right',KeyD:'right'};
    const moves={KeyE:'act',KeyV:'scan',KeyR:'guard',Space:'strike',ShiftLeft:'dash',ShiftRight:'dash'};
    bind(dialog,'keydown',e=>{
      if(screen!=='field')return;
      if(movement[e.code]){e.preventDefault();down.add(movement[e.code]);}
      else if(moves[e.code]){e.preventDefault();if(!e.repeat)action(moves[e.code]);}
      else if(e.code==='KeyM'){e.preventDefault();atlas();}
    });
    bind(dialog,'keyup',e=>{if(movement[e.code])down.delete(movement[e.code]);});
    bind(window,'blur',()=>{if(screen==='field'){clearKeys();snapshot();}});
    bind(window,'pagehide',()=>{if(screen==='field')snapshot();});
    bind(document,'visibilitychange',()=>{if(screen==='field'){clearKeys();snapshot();}});
    bind(dialog,'cancel',e=>{e.preventDefault();if(screen==='board')exit();else if(screen==='field'){snapshot();board();}else if(screen==='map')start();else board();});
    dialog.showModal();const first=all.find(q=>q.id===config.offered&&q.unlock<=chapter);if(first)offer(first);else board();dialog.querySelector('button:not(:disabled)')?.focus();
  }
  return {open,makeMap};
})();
