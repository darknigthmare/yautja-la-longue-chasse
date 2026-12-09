(() => {
  'use strict';
  const G = globalThis.BADLANDS_V2, D = G.data, $ = id => document.getElementById(id);
  const canvas = $('game'), ctx = canvas.getContext('2d'), input = {};
  const query = new URLSearchParams(location.search || globalThis.BADLANDS_TEST_QUERY || '');
  const owner = query.get('owner');
  const canSave = owner === null || (owner.length <= 100 && Number.isFinite(Date.parse(owner)));
  const storagePrefix = owner === null ? 'badlands.v2' : 'badlands.v2.owner.' + encodeURIComponent(owner);
  const pictures = globalThis.BADLANDS_PICTURES;
  const frames = Object.assign({}, ...pictures.map(sheet => sheet.frames));
  const sources = {};
  const backgrounds = {};
  const Kit = globalThis.BADLANDS_HUNT_KIT, Field = globalThis.BADLANDS_FIELD_ART;
  const Codex = globalThis.BADLANDS_CODEX;
  const titleOf = cid => cid === 'expedition' ? 'HÉRITAGES DE PRIME' : cid === 'predator' ? 'DEK' : 'WEYLAND-YUTANI';
  let state = null, paused = false, last = performance.now(), autosave = 0, storageStatus = 'Sauvegarde locale indépendante';
  let audioContext = null, soundEnabled = true;
  const activeCues = new Set();
  function stopCues() {
    for (const oscillator of activeCues) {try {oscillator.stop();} catch { /* Already ended. */ }}
    activeCues.clear();
  }
  function unlockAudio() {
    if (!soundEnabled) return;
    try {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) return;
      audioContext ||= new Audio();
      if (audioContext.state === 'suspended') audioContext.resume().catch(()=>{});
    } catch { /* The same event is also displayed and captioned. */ }
  }
  function arrivalCue() {
    if (!soundEnabled || !audioContext || audioContext.state !== 'running') return;
    // Original instrument cue. No sampled film speech or imitation of a voice.
    const now=audioContext.currentTime;
    for (let i=0;i<3;i++) {
      const oscillator=audioContext.createOscillator(),gain=audioContext.createGain(),start=now+i*.14;
      oscillator.type='sine';oscillator.frequency.setValueAtTime(330+i*110,start);
      oscillator.frequency.exponentialRampToValueAtTime(220+i*70,start+.12);
      gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.035,start+.015);
      gain.gain.exponentialRampToValueAtTime(.001,start+.15);
      oscillator.connect(gain);gain.connect(audioContext.destination);activeCues.add(oscillator);
      oscillator.onended=()=>{activeCues.delete(oscillator);oscillator.disconnect();gain.disconnect();};
      oscillator.start(start);oscillator.stop(start+.16);
    }
  }
  const clearInput = () => {Object.keys(input).forEach(k => delete input[k]);stopCues();};
  const key = (cid, kind = 'auto') => `${storagePrefix}.${cid}.${kind}`;
  const overlayOpen = () => ['menu','codexPanel','kitPanel','preyPanel'].some(id => !$(id).hidden);
  const blocked = () => paused || overlayOpen() || document.hidden;
  async function loadArt() {
    await Promise.all(pictures.map(async sheet => {
      const img = new Image();
      img.src = sheet.image;
      await img.decode();
      for (const name of Object.keys(sheet.frames)) sources[name] = img;
    }));
    await Promise.all(Object.entries(globalThis.BADLANDS_BACKDROPS).map(async ([name, data]) => {
      const img = new Image();
      img.src = data;
      await img.decode();
      backgrounds[name] = img;
    }));
  }
  function candidates(cid) {
    const all = [];
    if (!canSave) return all;
    try {
      for (const kind of ['manual','auto']) for (const suffix of ['', '.bak']) {
        const raw = localStorage.getItem(key(cid, kind) + suffix);
        if (!raw) continue;
        try {const v = JSON.parse(raw); const restored = G.restore(v); if (restored.campaign === cid) all.push({state: restored, time: v.savedAt || 0});} catch { /* Try other slot/backup, do not overwrite it. */ }
      }
      const legacy = owner === null && localStorage.getItem('tantalus.badlands.v0.1.0');
      if (!all.length && legacy) {const restored = G.restore(legacy); if (restored.campaign === cid) all.push({state: restored, time: 0});}
    } catch {storageStatus = 'Stockage indisponible : partie jouable sans sauvegarde.';}
    return all.sort((a, b) => b.time - a.time);
  }
  function persist(kind = 'auto') {
    if (!state) return;
    if (!canSave) {
      $('storage').textContent = 'Profil invalide · sauvegarde indisponible.';
      return;
    }
    try {
      const target = key(state.campaign, kind), previous = localStorage.getItem(target);
      if (previous) {try {G.restore(previous); localStorage.setItem(target + '.bak', previous);} catch { /* Preserve a valid backup. */ }}
      localStorage.setItem(target, JSON.stringify({...state, savedAt: Date.now()}));
      storageStatus = `${kind === 'manual' ? 'Sauvegarde manuelle' : 'Point automatique'} · ${titleOf(state.campaign)}`;
    } catch {storageStatus = 'Échec de sauvegarde : stockage bloqué ou plein.';}
    $('storage').textContent = storageStatus;
  }
  window.addEventListener('pagehide', () => persist());
  function suspendSession() {
    clearInput();
    if (state && !paused) {
      paused = true;
      persist();
      showEvent();
    }
  }
  document.addEventListener('freeze', suspendSession);
  window.addEventListener('message', event => {
    if (event.source === window.parent && event.origin === location.origin &&
        event.data === 'yautja:badlands:suspend') suspendSession();
  });
  function start(cid, resume) {
    const saved = resume ? candidates(cid)[0] : null;
    if (resume && !saved) {storageStatus = 'Aucune sauvegarde valide pour cette campagne.'; $('storage').textContent = storageStatus; return;}
    state = saved ? saved.state : G.create(cid); paused = false; clearInput();
    for (const id of ['menu','kitPanel','preyPanel','codexPanel']) $(id).hidden = true;
    $('closeMenu').hidden = false; autosave = 0; showEvent();
    if(['play','exit'].includes(state.phase))canvas.focus();
  }
  function run(action) {
    if (!state || blocked()) return;
    const oldScene = state.scene, oldPhase = state.phase;
    state = G.action(state, action);
    if (state.scene !== oldScene || state.phase !== oldPhase) {clearInput(); persist(); showEvent();}
    updateHud();
  }
  function showEvent() {
    if (!state) {$('event').hidden = true; return;}
    const visible = ['intro','outcome','dead','finished'].includes(state.phase) || paused;
    $('event').hidden = !visible;
    if (!visible) return;
    $('eventTitle').textContent = paused ? 'Partie en pause' : state.phase === 'intro' ? G.scene(state).title : state.phase === 'dead' ? 'Chasse interrompue' : state.phase === 'finished' ? 'Campagne terminée' : 'Étape accomplie';
    $('eventText').textContent = paused ? 'La simulation, les attaques et les minuteries sont suspendues.' : state.phase === 'intro' ? `${G.scene(state).objective} ${state.message}` : state.message;
    $('confirm').textContent = paused ? 'Reprendre' : state.phase === 'dead' ? 'Recommencer la scène' : state.phase === 'finished' ? 'Campagnes' : 'Continuer';
    if (!overlayOpen()) $('confirm').focus();
  }
  function pauseGame() {if (!state || overlayOpen()) return; paused = !paused; clearInput(); if (paused) persist(); showEvent();}
  function openMenu() {persist(); clearInput(); for (const id of ['kitPanel','preyPanel','codexPanel']) $(id).hidden = true; $('menu').hidden = false; $('closeMenu').hidden = !state; document.querySelector('[data-new]').focus();}
  function updateHud() {
    $('storage').textContent = storageStatus;
    if (!state) return;
    const spec = G.scene(state), w = G.weapon(state), ammo = state.ammo[state.gear[state.player.selected]];
    $('episode').textContent = `${titleOf(state.campaign)} · ${state.campaign === 'expedition' ? spec.location : `${spec.chapter}/${D.campaigns.find(c => c.id === state.campaign).scenes.length}`}`;
    $('title').textContent = spec.title; $('objective').textContent = spec.objective;
    $('provenance').textContent = spec.bridge ? 'RACCORD ORIGINAL · PAS UNE SCÈNE CERTIFIÉE DU FILM' : 'SCÈNE HÉRITÉE v0.1 · REVUE LORE DÉTAILLÉE RESTANTE';
    $('health').value = state.player.hp;
    const held = state.gear[state.player.selected];
    const icon = $('gearIcon');
    icon.hidden = !held;
    if (held && icon.dataset.item !== held) {
      drawIcon(icon, held);
      icon.dataset.item = held;
    }
    $('weapon').textContent = w.name + (w.kind === 'ranged' ? ` · ${ammo.loaded}/${ammo.reserve}` : '');
    $('resources').textContent = `Plan ${state.player.depth + 1}/4 · Soins ${state.player.medkits}${state.player.reload > 0 ? ' · Rechargement…' : ''}`;
    $('kitStatus').textContent = Kit.summary(state);
    const skiff=state.huntKit?.skiff;
    const nearSkiff=skiff && Kit.layout(state).skiff && (skiff.mounted ||
      (state.player.depth===skiff.depth && Math.abs(state.player.x-skiff.x)<130));
    $('vehicleButton').hidden=!nearSkiff || !['play','exit'].includes(state.phase);
    $('vehicleButton').disabled=blocked();
    $('vehicleButton').textContent=skiff?.mounted?'Y · Descendre du skiff':'Y · Piloter le skiff';
    const count = state.nodes.filter(n => n.taken).length;
    $('status').textContent = state.phase === 'exit' ? 'Sas ouvert : rejoindre la sortie et utiliser E.' : `${state.message} ${state.nodes.length ? `${count}/${state.nodes.length}` : `${state.enemies.filter(e => e.hp > 0).length} menace(s)`}`;
  }
  function renderCodex() {
    $('artGrid').replaceChildren();
    for (const [name, frame] of Object.entries(frames)) {
      const figure = document.createElement('figure');
      const icon = document.createElement('canvas');
      icon.className = 'codex-thumb';
      icon.setAttribute('aria-hidden', 'true');
      icon.width = 168;
      icon.height = 116;
      drawIcon(icon, name);
      const caption = document.createElement('figcaption');
      caption.textContent = frame.label;
      figure.append(icon, caption);
      if (frame.notes) {
        const note = document.createElement('small');
        note.textContent = frame.notes;
        figure.append(note);
      }
      $('artGrid').append(figure);
    }
    $('chapters').replaceChildren();
    for (const c of D.campaigns) {const h = document.createElement('h3'), ol = document.createElement('ol'); h.textContent = `${c.title} · ${c.scenes.length}`; for (const s of c.scenes) {const li = document.createElement('li'); li.textContent = `${s.title} — ${s.bridge ? 'raccord original' : 'hérité v0.1'}`; ol.append(li);} $('chapters').append(h, ol);}
    if ($('codexCategory').options.length === 1) {
      for (const category of [...new Set(Codex.entries.map(e => e.category))]) {
        const option = document.createElement('option'); option.value = category; option.textContent = category; $('codexCategory').append(option);
      }
    }
    $('referenceList').replaceChildren();
    for (const source of Codex.sources) {
      const p = document.createElement('p'), a = document.createElement('a');
      a.href = source.url; a.textContent = source.title; a.target = '_blank'; a.rel = 'noopener noreferrer';
      p.append(a); $('referenceList').append(p);
    }
    renderLore();
  }
  function renderLore() {
    const search = $('codexSearch').value.toLocaleLowerCase('fr'), category = $('codexCategory').value;
    const list = Codex.entries.filter(e => (category === 'all' || e.category === category) && `${e.title} ${e.summary}`.toLocaleLowerCase('fr').includes(search));
    $('loreGrid').replaceChildren(); $('codexCount').textContent = `${list.length} / ${Codex.entries.length} entrées`;
    const labels = {confirmed:'Référence attestée',adaptation:'Adaptation du jeu',original:'Création originale','reference-pending':'Référence à préciser'};
    for (const e of list) {
      const card = document.createElement('article'), cat = document.createElement('small'), h = document.createElement('h3'), p = document.createElement('p'), status = document.createElement('span');
      cat.textContent = e.category;h.textContent = e.title;p.textContent = e.summary;status.className='state';status.textContent=labels[e.provenance] || e.provenance;card.append(cat,h,status,p);
      const details = document.createElement('details'), summary = document.createElement('summary'), note = document.createElement('p');
      summary.textContent='Références et état de réalisation';note.textContent=`Images : ${Codex.statusLabels[e.artStatus] || e.artStatus}. Gameplay : ${Codex.statusLabels[e.gameplayStatus] || e.gameplayStatus}.`;
      details.append(summary,note);
      for (const id of e.sourceIds) {
        const source = Codex.sources.find(s => s.id === id);if(!source)continue;
        const a = document.createElement('a');a.href=source.url;a.textContent=source.title;a.target='_blank';a.rel='noopener noreferrer';const row=document.createElement('p');row.append(a);details.append(row);
      }
      card.append(details);$('loreGrid').append(card);
    }
  }
  const lane = d => {
    if (state?.scene==='bl_cockpit' && backgrounds['kwei-cockpit-screen']) return 680-d*18;
    if (state && ['bl_cave','bl_trial','pred_crystal_cave','pred_trial_exit'].includes(state.scene)) return 526-d*11;
    return 628-d*88;
  };
  function drawIcon(icon, name) {
    const context = icon.getContext('2d');
    if (!frames[name]) return;
    const [sx, sy, width, height] = frames[name].rect;
    const scale = Math.min((icon.width - 6) / width, (icon.height - 6) / height);
    context.clearRect(0, 0, icon.width, icon.height);
    context.drawImage(sources[name], sx, sy, width, height,
      (icon.width - width * scale) / 2, (icon.height - height * scale) / 2, width * scale, height * scale);
  }
  // The atlas frames are cropped to their alpha bounds. Keep the feet on the lane
  // and the source aspect ratio for long creatures, vines and machinery.
  function sprite(name, x, y, height, facing = -1, maxWidth = height * 1.9) {
    if (!frames[name]) return;
    const [sx, sy, width, sh] = frames[name].rect;
    const scale = Math.min(height / sh, maxWidth / width);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-facing, 1);
    const w=width*scale,h=sh*scale,paint=()=>ctx.drawImage(sources[name],sx,sy,width,sh,-w/2,-h,w,h);
    const motion=state?.huntKit?.motion,gesture=state?.huntKit?.gesture;
    const hair=name==='dek_unarmed'?(motion?.dreadAngle||0)*facing:0;
    const greeting=name==='dek_unarmed'&&gesture?Math.sin(Math.PI*gesture.elapsed/gesture.duration):0;
    if(Math.abs(hair)>.0005 || greeting>.001) {
      // Limited source regions provide layered 2D motion. These are neither a
      // skeletal rig nor new hand/mandible poses; untouched pixels stay fixed.
      const regions=[];
      if(Math.abs(hair)>.0005)regions.push({angle:hair,pivot:[.4,.03],points:[[.37,0],[.7,.02],[.89,.23],[.85,.31],[.78,.28],[.71,.17],[.57,.09],[.38,.035]]});
      if(greeting>.001)regions.push({angle:-1.6*greeting,pivot:[.22,.36],points:[[.23,.35],[.27,.39],[.2,.5],[.18,.57],[.07,.59],[0,.54],[.06,.48],[.13,.41]]});
      const path=points=>{points.forEach(([u,v],i)=>{const a=-w/2+u*w,b=-h+v*h;if(i)ctx.lineTo(a,b);else ctx.moveTo(a,b);});ctx.closePath();};
      ctx.save();ctx.beginPath();ctx.rect(-w/2,-h,w,h);for(const r of regions)path(r.points);ctx.clip('evenodd');paint();ctx.restore();
      for(const r of regions) {
        const px=-w/2+r.pivot[0]*w,py=-h+r.pivot[1]*h;
        ctx.save();ctx.translate(px,py);ctx.rotate(r.angle);ctx.translate(-px,-py);ctx.beginPath();path(r.points);ctx.clip();paint();ctx.restore();
      }
    } else paint();
    ctx.restore();
  }
  sprite.warp=(name,x,y,height,facing,maxWidth,angle)=>{
    if(!frames[name])return;
    if(Math.abs(angle)<.0005){sprite(name,x,y,height,facing,maxWidth);return;}
    const [sx,sy,sw,sh]=frames[name].rect,scale=Math.min(height/sh,maxWidth/sw),w=sw*scale,h=sh*scale;
    ctx.save();ctx.translate(x,y);ctx.scale(-facing,1);
    for(let i=0;i<12;i++){
      const t=i/12,fall=Math.max(0,(t-.4)/.6),shift=-angle*facing*h*fall*fall;
      const sourceHeight=Math.min(sh*(1-t),sh/12+1);
      ctx.drawImage(sources[name],sx,sy+sh*t,sw,sourceHeight,-w/2+shift,-h+h*t,w,sourceHeight*scale);
    }
    ctx.restore();
  };
  sprite.segment = (name, region, x, y, width, height) => {
    if (!frames[name]) return;
    const [sx,sy,sw,sh]=frames[name].rect,[rx,ry,rw,rh]=region;
    ctx.drawImage(sources[name],sx+sw*rx,sy+sh*ry,sw*rw,sh*rh,x,y,width,height);
  };
  const {chapters, enemyArt, playerArt, drawnCompanion, nodeArt} = globalThis.BADLANDS_ROLES;
  // These are dressing, not combat targets or extra objectives.
  const sceneProps = {
    wy_recovery: [['injecteur_bleu_tessa', 690, 352, 28]],
    wy_transfer: [['conteneur_sas_wy', 950, 391, 112]],
    wy_experiment: [['raccord_sondes', 620, 367, 36]],
    wy_decommission: [['bracelet_contention_wy', 585, 364, 28]],
    wy_breach: [['lecteur_oculaire_wy', 1220, 280, 46]],
    pred_spike_field: [['ossements_puffer', 445, 430, 49], ['vulture_au_nid', 1100, 340, 98]],
    pred_gear_check: [['boitier_dek_ouvert', 760, 385, 65]],
    pred_salvage: [['boitier_dek_ouvert', 830, 385, 65]],
    pred_organic: [['nourriture_squirt', 600, 405, 36]],
    pred_njohrr: [['petits_os_desert', 1020, 416, 28]],
    pred_free_kalisk: [['cage_wy', 1040, 397, 144]],
    pred_approach: [['fleur_noire_bouton', 585, 410, 48]]
  };
  function drawScenery(spec, cam) {
    const slide = (worldX, factor = .34) => worldX - cam * factor;
    if (spec.environment === 'GENNA' && !backgrounds.genna) {
      for (let i = 0; i < 8; ++i) {
        const x = slide(i * 303 - 100);
        sprite(i % 3 === 0 ? 'genna_shrub' : 'genna_tree', x, 395 + (i % 3) * 10, 170 + (i % 3) * 50);
      }
    }
    if ((spec.environment === 'LAB' || spec.environment === 'BASE') && !backgrounds.lab) {
      for (let i = 0; i < 5; ++i) {
        sprite('wy_light', slide(i * 410 + 120), 153, 38);
        sprite(i % 2 ? 'lab_console' : 'rack_wy', slide(i * 410 + 240), 372, 100);
      }
    }
    const sceneDecor = {
      wy_recovery: 'repair_capsule', wy_briefing: 'projector', wy_transport: 'kalisk_cryo',
      wy_experiment: 'medical_console', wy_cockpit: 'ship_controls', pred_camp: 'camp_fire',
      pred_spike_field: 'antidote', pred_wreckage: 'vulture_perched', pred_lab: 'medical_console',
      pred_mother_ship: 'mother_ship', pred_watch: 'camp_fire'
    };
    const decor = sceneDecor[spec.id];
    if (decor) sprite(decor, slide(935), decor === 'mother_ship' ? 278 : 395, decor === 'mother_ship' ? 230 : 112);
    for (const [name, worldX, bottom, height] of sceneProps[spec.id] || []) {
      if (frames[name]) sprite(name, slide(worldX), bottom, height);
    }
  }
  function draw() {
    const spec = state ? G.scene(state) : {environment: 'GENNA', width: 2600}, env = spec.environment;
    const bg = ctx.createLinearGradient(0,0,0,720); bg.addColorStop(0,env === 'YAUTJA' ? '#3d221e' : env === 'SPACE' ? '#0c132d' : '#203a30'); bg.addColorStop(1,'#030b07'); ctx.fillStyle = bg; ctx.fillRect(0,0,1280,720);
    const cam = state ? Math.max(0, Math.min(spec.width - 1280,state.player.x - 420)) : 0;
    const namedBackdrop = spec.backdrop || ({pred_crystal_cave:'amber-cave',pred_trial_exit:'amber-cave',pred_trophy_room:'kwei-trophy-room',pred_gear_check:'kwei-trophy-room',wy_trophy_deck:'kwei-trophy-room',pred_hunt_atlas:'kwei-cockpit',pred_navigation:'kwei-cockpit',wy_cockpit:'kwei-cockpit',pred_father:'prime-coast',pred_return:'prime-coast',pred_njohrr:'prime-coast'}[spec.id]);
    const coastProps=namedBackdrop==='prime-coast' && backgrounds['prime-coast-layered'] && frames.amengi_guard_left && frames.amengi_guard_right && frames.coastal_skeleton;
    const trophyProps=namedBackdrop==='kwei-trophy-room' && backgrounds['trophy-room-layered'] && frames.trophy_wall;
    const backdrop = (coastProps&&backgrounds['prime-coast-layered']) || (trophyProps&&backgrounds['trophy-room-layered']) ||
      (namedBackdrop==='kwei-cockpit' && backgrounds['kwei-cockpit-screen']) || backgrounds[namedBackdrop || {GENNA: 'genna', LAB: 'lab', BASE: 'lab', YAUTJA: 'clan'}[env]];
    if (backdrop) {
      const scale = Math.max(1280 / backdrop.width, 720 / backdrop.height);
      const width = backdrop.width * scale, height = backdrop.height * scale;
      const progress = Math.min(1, cam / Math.max(1, spec.width - 1280));
      ctx.drawImage(backdrop, -(width - 1280) * progress, (720 - height) / 2, width, height);
      ctx.fillStyle = 'rgba(5,15,12,.23)';
      ctx.fillRect(0,0,1280,720);
    } else for(let i=0;i<28;i++) {const x = i*150 - (cam*.3)%150; ctx.fillStyle = i%2 ? '#10271ddd' : '#142e2388'; if(env === 'GENNA') {ctx.beginPath();ctx.moveTo(x,600);ctx.lineTo(x+25,100+(i%5)*35);ctx.lineTo(x+95,600);ctx.fill();} else if(env === 'SPACE') {ctx.fillStyle='#d2d7cb';ctx.fillRect(x,(i*83)%430,2,2);} else {ctx.fillRect(x,180+(i%3)*70,110,380);ctx.strokeStyle='#476053';ctx.strokeRect(x+20,240+(i%3)*70,70,110);}}
    if (!state) return;
    Field.arrival(ctx,state,sprite,name=>Boolean(frames[name]));
    drawScenery(spec, cam);
    Field.world(ctx,state,cam,lane,sprite,name=>Boolean(frames[name]),{coastProps:Boolean(coastProps),trophyProps:Boolean(trophyProps)});
    ctx.font='13px system-ui';
    for(let d=3;d>=0;d--) {
      const y=lane(d);ctx.strokeStyle = d===state.player.depth?'#dba36b66':'#b89c6822';ctx.lineWidth=d===state.player.depth?2:1;ctx.beginPath();ctx.moveTo(0,y+8);ctx.lineTo(1280,y+8);ctx.stroke();
      if (d===state.player.depth) {ctx.fillStyle='#d5b894';ctx.fillText(`PLAN ${d+1}`,12,y+21);}
      for(const n of state.nodes) if(n.depth===d&&!n.taken && spec.id!=='bl_cockpit') {const x=n.x-cam;const i=state.nodes.indexOf(n); sprite(nodeArt(spec, i),x,y,48);ctx.fillStyle='#e5cbb0';ctx.fillText(`[E] ${i+1}`,x-14,y-57);}
      const actors = state.enemies.filter(e=>e.depth===d&&e.hp>0).map(e=>({x:e.x,kind:'enemy',e}));
      const carryThia = state.campaign==='predator' && spec.chapter < chapters.pred_rescue;
      state.companions.filter(c=>c.depth===d && !(carryThia && c.id==='Thia')).forEach(c=>actors.push({x:c.x,kind:'companion',c}));
      if(state.player.depth===d) actors.push({x:state.player.x,kind:'player'});
      actors.sort((a,b)=>a.x-b.x);
      for(const a of actors) {
        const x=a.x-cam;
        if(x < -150 || x > 1430) continue;
        ctx.fillStyle='#0007';ctx.beginPath();ctx.ellipse(x,y+2,28,7,0,0,Math.PI*2);ctx.fill();
        if(a.kind==='enemy') {const e=a.e,h=/boss|kalisk|loader|prime_serpent/.test(e.id)?140:90;sprite(enemyArt(e),x,y,h,e.x<state.player.x?1:-1,e.id==='prime_serpent'?360:h*1.9);ctx.fillStyle='#17120e';ctx.fillRect(x-36,y-h-15,72,6);ctx.fillStyle=e.windup>0?'#f1cc6c':'#cb7b59';ctx.fillRect(x-36,y-h-15,72*e.hp/e.maxHp,6);if(e.windup>0){ctx.strokeStyle='#f1cc6c';ctx.beginPath();ctx.arc(x,y-40,42,0,Math.PI*2);ctx.stroke();}}
        else if (a.kind === 'companion') {
          const moving = Math.abs(a.c.x - state.player.x) > 100;
          sprite(drawnCompanion(a.c, spec, moving), x, y, a.c.id === 'Bud' ? 56 : 88, state.player.facing);
        } else {
          const p = state.player;
          const carrying = carryThia && state.companions.some(c => c.id === 'Thia');
          const mounted=state.huntKit?.skiff?.mounted;
          const seated=mounted && frames.dek_skiff_seated;
          const name = seated?'dek_skiff_seated':playerArt(state, spec, !mounted && Boolean(input.left || input.right), carrying);
          const bottom=y-p.z-(mounted?(seated?30:35):0),height=mounted?(seated?88:83):name === 'power_loader' ? 142 : spec.environment === 'SPACE' ? 120 : 108;
          ctx.save();
          if (mounted && !seated) {
            // The cockpit occludes the legs; the upper-body source is still the
            // existing whole sprite, not a new fully articulated riding pose.
            ctx.beginPath();ctx.rect(x-80,y-180,160,119);ctx.clip();
            ctx.translate(x,bottom);ctx.rotate(p.facing*.12);ctx.translate(-x,-bottom);
          }
          sprite(name, x, bottom, height, p.facing,seated?100:height*1.9);
          if (spec.environment !== 'SPACE') {
            if (mounted && !seated) {ctx.translate(x,bottom);ctx.scale(.77,.77);Field.player(ctx,state,0,0,sprite,name=>Boolean(frames[name]));}
            else if(seated) { /* Clothing and seated limbs belong to this explicit keypose. */ }
            else Field.player(ctx,state,x,bottom,sprite,name=>Boolean(frames[name]));
          }
          ctx.restore();
        }
      }
      for(const shot of state.shots) if(shot.depth===d){
        if(shot.kind==='wristblade'&&frames.wristblade_dart&&sources.wristblade_dart){
          const progress=Math.max(0,Math.min(1,1-shot.ttl/.2));
          sprite('wristblade_dart',shot.x+(shot.end-shot.x)*progress-cam,y-37,12,shot.end>=shot.x?-1:1,76);
        }else{ctx.strokeStyle=shot.kind==='plasma'?'#ff3e25':'#e6c39a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(shot.x-cam,y-43);ctx.lineTo(shot.end-cam,y-43);ctx.stroke();}
      }
      for(const hit of state.hits) if(hit.depth===d){ctx.strokeStyle='#d2ed9a';ctx.beginPath();ctx.arc(hit.x-cam,y-45,10+30*(.3-hit.ttl),0,Math.PI*2);ctx.stroke();}
    }
    Field.overlay(ctx,state,cam,lane);
    const exit=spec.width-110-cam, exitY=lane(0); if (spec.environment === 'BASE' || spec.environment === 'LAB') sprite('lab_door',exit,exitY,155);ctx.strokeStyle=state.phase==='exit'?'#f2c184':'#74604e';ctx.lineWidth=3;ctx.strokeRect(exit-22,exitY-150,44,150);ctx.fillStyle='#e3c4a0';ctx.fillText('PASSAGE · E',exit-40,exitY-163);
    if (state.scene==='bl_cockpit' && state.expedition?.arrivalAt != null && state.elapsed-state.expedition.arrivalAt<6) {ctx.fillStyle='#160c08dd';ctx.fillRect(400,185,480,50);ctx.fillStyle='#ffc38a';ctx.font='16px system-ui';ctx.fillText('SIGNATURE DE VAISSEAU EN APPROCHE',452,215);}
    const progressY=state.scene==='bl_cockpit'&&backgrounds['kwei-cockpit-screen']?709:683;
    ctx.fillStyle='#14231a';ctx.fillRect(150,progressY,980,5);ctx.fillStyle='#b7cb7f';ctx.fillRect(150,progressY,980*state.player.x/spec.width,5);
  }
  function loop(now) {
    const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
    if(state&&!blocked()) {const phase=state.phase,announced=state.expedition?.arrivalAnnounced;state=G.step(state,dt,input);if(state.phase!==phase){clearInput();persist();showEvent();}if(!announced&&state.expedition?.arrivalAnnounced)arrivalCue();autosave+=dt;if(autosave>5&&['play','exit'].includes(state.phase)){persist();autosave=0;}}
    draw();updateHud();requestAnimationFrame(loop);
  }
  const actions={KeyQ:'depth',Space:'jump',KeyE:'interact',KeyV:'cycle',KeyY:'skiff-toggle',KeyR:'reload',KeyH:'heal',KeyM:'scan',KeyG:'grapple',KeyB:'grapple-swing',KeyT:'sword-style',KeyC:'trap-disarm',KeyU:'trap-recover',KeyI:'greeting',KeyL:'toy-parry',Digit1:'sword-toggle',Digit2:'grapple',Digit3:'shield-toggle',Digit4:'triangle-trap',Digit5:'blade-throw',Digit6:'blade-strike',Digit7:'blade-detach',Digit8:'blade-recover',Digit9:'blade-reload',Digit0:'crystal-strike'};
  const held={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyF:'fire'};
  window.addEventListener('keydown',e=>{
    unlockAudio();
    if(e.code==='Escape'){e.preventDefault();for(const id of ['preyPanel','kitPanel','codexPanel'])if(!$(id).hidden){closePanel(id);return;}pauseGame();return;}
    if (['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)) return;
    if(e.code==='Tab'&&!overlayOpen()&&state&&!paused){e.preventDefault();openKit();return;}
    if(e.code==='KeyP'&&state&&!overlayOpen()&&!paused){e.preventDefault();openPrey();return;}
    if(!state||blocked()||!['play','exit'].includes(state.phase))return;
    if(held[e.code]){e.preventDefault();input[held[e.code]]=true;}
    if(actions[e.code]){e.preventDefault();if(!e.repeat)run(actions[e.code]);}
  });
  window.addEventListener('keyup',e=>{if(held[e.code])delete input[held[e.code]];});
  window.addEventListener('blur',()=>{clearInput();if(state&&!blocked()){paused=true;persist();showEvent();}});
  document.addEventListener('visibilitychange',()=>{clearInput();if(document.hidden&&state){paused=true;persist();showEvent();}});
  document.querySelectorAll('[data-hold]').forEach(b=>{
    b.addEventListener('pointerdown',e=>{e.preventDefault();if(blocked()||!state)return;b.setPointerCapture(e.pointerId);input[b.dataset.hold]=true;});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>{delete input[b.dataset.hold];});
  });
  document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>run(b.dataset.action));
  document.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>start(b.dataset.new,false));
  document.querySelectorAll('[data-resume]').forEach(b=>b.onclick=()=>start(b.dataset.resume,true));
  $('confirm').onclick=()=>{if(paused){paused=false;showEvent();canvas.focus();return;}if(state.phase==='finished'){openMenu();return;}run(state.phase==='dead'?'retry':'confirm');canvas.focus();};
  $('save').onclick=()=>persist('manual');$('pause').onclick=pauseGame;$('menuButton').onclick=openMenu;
  document.addEventListener('pointerdown',unlockAudio,{capture:true});
  $('soundButton').onclick=()=>{soundEnabled=!soundEnabled;stopCues();if(soundEnabled)unlockAudio();$('soundButton').setAttribute('aria-pressed',String(soundEnabled));$('soundButton').textContent=soundEnabled?'Son : oui':'Son : non';};
  $('vehicleButton').onclick=()=>run('skiff-toggle');
  $('closeMenu').onclick=()=>{$('menu').hidden=true;clearInput();showEvent();canvas.focus();};
  function closePanel(id) {$(id).hidden=true;clearInput();showEvent();if(!overlayOpen()&&!paused&&['play','exit'].includes(state?.phase))canvas.focus();}
  function runPanelAction(id, action) {
    $(id).hidden=true;paused=false;clearInput();showEvent();run(action);
    if(['play','exit'].includes(state?.phase))canvas.focus();
  }
  function openKit() {
    if(!state||!$('menu').hidden)return;clearInput();const c=Kit.capabilities(state);
    $('kitReadout').textContent=Kit.summary(state)||'Équipement synthétique : arme, scanner et réparation.';
    const tech=new Set(['grapple','grapple-swing','shield-toggle','triangle-trap','trap-disarm','trap-recover','blade-throw','blade-strike','blade-detach','blade-recover','blade-reload']);
    for(const b of document.querySelectorAll('[data-kit-action]')) {
      const a=b.dataset.kitAction;
      b.disabled=(tech.has(a)&&!c.tech)||(['sword-toggle','sword-style'].includes(a)&&!c.sword)||(a==='greeting'&&!c.greeting)||(a==='scan'&&!c.scan)||(a==='rearm'&&!c.rearm)||(a==='crystal-strike'&&!c.cave)||(a==='skiff-toggle'&&!Kit.layout(state).skiff)||(a.startsWith('toy-')&&!c.toy)||(a==='tunic-toggle'&&(!state.expedition||!frames.tunic));
    }
    $('kitPanel').hidden=false;$('closeKit').focus();
  }
  function openPrey() {
    if(!state||!$('menu').hidden)return;clearInput();const available=globalThis.BADLANDS_EXPEDITION.consoleAvailable(state);
    $('preyHint').textContent=available?'Sélectionner la proie. Le passage lance la route choisie.':'Approcher la console du cockpit au deuxième plan pour sélectionner une chasse.';
    $('preyGrid').replaceChildren();
    for(const prey of globalThis.BADLANDS_EXPEDITION_DATA.preys) {
      const card=document.createElement('article'),icon=document.createElement('canvas'),h=document.createElement('h3'),p=document.createElement('p'),note=document.createElement('p'),button=document.createElement('button');
      icon.width=240;icon.height=150;drawIcon(icon,prey.art);h.textContent=prey.title;p.textContent=prey.habitat;note.textContent=prey.note;
      card.dataset.selected=String(state.expedition?.prey===prey.id);button.textContent=`Choisir · ${prey.objective}`;button.disabled=!available;
      button.onclick=()=>{runPanelAction('preyPanel',`prey:${prey.id}`);persist();showEvent();};
      card.append(icon,h,p,note,button);$('preyGrid').append(card);
    }
    $('preyPanel').hidden=false;$('closePrey').focus();
  }
  $('kitButton').onclick=openKit;$('touchKit').onclick=openKit;$('preyButton').onclick=openPrey;
  $('closeKit').onclick=()=>closePanel('kitPanel');$('closePrey').onclick=()=>closePanel('preyPanel');
  document.querySelectorAll('[data-kit-action]').forEach(b=>b.onclick=()=>runPanelAction('kitPanel',b.dataset.kitAction));
  $('codex').onclick=()=>{if (!$('artGrid').childElementCount) renderCodex();clearInput();$('codexPanel').hidden=false;$('closeCodex').focus();};
  $('closeCodex').onclick=()=>closePanel('codexPanel');
  $('codexSearch').oninput=renderLore;$('codexCategory').onchange=renderLore;
  for(const panel of document.querySelectorAll('[role="dialog"]'))panel.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return;const focusable=[...panel.querySelectorAll('button:not(:disabled),input,select,a,summary')].filter(el=>el.getClientRects().length);
    const first=focusable[0],last=focusable.at(-1);if(!first)return;
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  });

  if(query.get('qa')==='1') {globalThis.BADLANDS_DEBUG={snapshot:()=>state?JSON.parse(G.serialize(state)):null,input:()=>({...input})};const cid=query.get('campaign'),sid=query.get('scene');try{if(cid&&sid){state=G.create(cid,sid);$('menu').hidden=true;showEvent();}}catch{storageStatus='Paramètres de scène invalides : retour au menu.';}}
  loadArt().then(() => {
    if(backgrounds['prime-coast'])$('menu').style.backgroundImage=`linear-gradient(90deg,#09070570,#09070530),url("${backgrounds['prime-coast'].src}")`;
    document.querySelectorAll('[data-new], [data-resume]').forEach(button => { button.disabled = false; });
    document.body.dataset.runtime = 'ready';
    requestAnimationFrame(loop);
  }).catch(() => {
    document.body.dataset.runtime = 'error';
    $('menuTitle').textContent = 'Impossible de charger les illustrations du DLC.';
  });
})();
