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
  let state = null, paused = false, last = performance.now(), autosave = 0, storageStatus = 'Sauvegarde locale indépendante';
  const clearInput = () => Object.keys(input).forEach(k => delete input[k]);
  const key = (cid, kind = 'auto') => `${storagePrefix}.${cid}.${kind}`;
  const blocked = () => paused || !$('menu').hidden || !$('codexPanel').hidden || document.hidden;
  async function loadArt() {
    await Promise.all(pictures.map(async sheet => {
      const img = new Image();
      img.src = sheet.image;
      await img.decode();
      for (const name of Object.keys(sheet.frames)) sources[name] = img;
    }));
    renderCodex();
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
      storageStatus = `${kind === 'manual' ? 'Sauvegarde manuelle' : 'Point automatique'} · ${state.campaign === 'predator' ? 'Dek' : 'Weyland-Yutani'}`;
    } catch {storageStatus = 'Échec de sauvegarde : stockage bloqué ou plein.';}
    $('storage').textContent = storageStatus;
  }
  window.addEventListener('pagehide', () => persist());
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== location.origin ||
        event.data !== 'yautja:badlands:suspend') return;
    clearInput();
    if (state) {
      paused = true;
      persist();
      showEvent();
    }
  });
  function start(cid, resume) {
    const saved = resume ? candidates(cid)[0] : null;
    if (resume && !saved) {storageStatus = 'Aucune sauvegarde valide pour cette campagne.'; $('storage').textContent = storageStatus; return;}
    state = saved ? saved.state : G.create(cid); paused = false; clearInput();
    $('menu').hidden = true; $('closeMenu').hidden = false; autosave = 0; showEvent(); canvas.focus();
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
    if ($('menu').hidden && $('codexPanel').hidden) $('confirm').focus();
  }
  function pauseGame() {if (!state || !$('menu').hidden || !$('codexPanel').hidden) return; paused = !paused; clearInput(); if (paused) persist(); showEvent();}
  function openMenu() {persist(); clearInput(); $('menu').hidden = false; $('closeMenu').hidden = !state; document.querySelector('[data-new]').focus();}
  function updateHud() {
    $('storage').textContent = storageStatus;
    if (!state) return;
    const spec = G.scene(state), w = G.weapon(state), ammo = state.ammo[state.gear[state.player.selected]];
    $('episode').textContent = `${state.campaign === 'predator' ? 'DEK' : 'WEYLAND-YUTANI'} · ${spec.chapter}/${D.campaigns.find(c => c.id === state.campaign).scenes.length}`;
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
    const count = state.nodes.filter(n => n.taken).length;
    $('status').textContent = state.phase === 'exit' ? 'Sas ouvert : rejoindre la sortie et utiliser E.' : `${state.message} ${state.nodes.length ? `${count}/${state.nodes.length}` : `${state.enemies.filter(e => e.hp > 0).length} menace(s)`}`;
  }
  function renderCodex() {
    $('artGrid').replaceChildren();
    for (const [name, frame] of Object.entries(frames)) {
      const figure = document.createElement('figure');
      const icon = document.createElement('canvas');
      icon.width = 168; icon.height = 116;
      drawIcon(icon, name);
      const caption = document.createElement('figcaption');
      caption.textContent = frame.label;
      figure.append(icon, caption);
      $('artGrid').append(figure);
    }
    $('chapters').replaceChildren();
    for (const c of D.campaigns) {const h = document.createElement('h3'), ol = document.createElement('ol'); h.textContent = `${c.title} · ${c.scenes.length}`; for (const s of c.scenes) {const li = document.createElement('li'); li.textContent = `${s.title} — ${s.bridge ? 'raccord original' : 'hérité v0.1'}`; ol.append(li);} $('chapters').append(h, ol);}
  }
  const lane = d => 628 - d * 88;
  function drawIcon(icon, name) {
    const context = icon.getContext('2d');
    const [sx, sy, width, height] = frames[name].rect;
    const scale = Math.min((icon.width - 6) / width, (icon.height - 6) / height);
    context.clearRect(0, 0, icon.width, icon.height);
    context.drawImage(sources[name], sx, sy, width, height,
      (icon.width - width * scale) / 2, (icon.height - height * scale) / 2, width * scale, height * scale);
  }
  // The atlas frames are cropped to their alpha bounds. Keep the feet on the lane
  // and the source aspect ratio for long creatures, vines and machinery.
  function sprite(name, x, y, height, facing = -1, maxWidth = height * 1.9) {
    const [sx, sy, width, sh] = frames[name].rect;
    const scale = Math.min(height / sh, maxWidth / width);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-facing, 1);
    ctx.drawImage(sources[name], sx, sy, width, sh, -width * scale / 2, -sh * scale, width * scale, sh * scale);
    ctx.restore();
  }
  const groupedEnemies = {
    bone_bison_boss: 'bone_bison', dek_boss: 'dek_organic', dek_target: 'dek',
    kalisk_ally: 'kalisk', kalisk_boss: 'kalisk', kwei_spar: 'kwei',
    luna_bug_boss: 'luna_bug', njohrr_boss: 'njohrr', njohrr_script: 'njohrr',
    tessa_loader_boss: 'power_loader'
  };
  const windupArt = {
    bone_bison: 'bison_charge', genna_vulture: 'vulture_dive', kalisk: 'kalisk_strike',
    spike_pod: 'spike_pod_active', explosive_grub: 'explosive_grub_weapon',
    imbre_anguis: 'squirt_cannon'
  };
  const calmArt = {tree_vine: 'vine_rest', luna_bug: 'luna_rest'};
  function enemyArt(enemy) {
    const base = groupedEnemies[enemy.id] || enemy.id;
    return (enemy.windup > 0 ? windupArt[base] : calmArt[base]) || base;
  }
  const chapters = Object.fromEntries(D.campaigns.flatMap(c => c.scenes.map(s => [s.id, s.chapter])));
  function playerArt(spec, moving, carrying) {
    if (state.campaign === 'weyland') {
      if (state.gear.includes('power_loader')) return 'power_loader';
      return moving ? 'tessa_walk' : 'tessa';
    }
    if (spec.id === 'pred_pod') return 'escape_pod';
    if (spec.environment === 'SPACE') return 'kwei_ship';
    if (carrying) return 'dek_carries_thia';
    if (spec.chapter >= chapters.pred_return) return 'dek_final';
    if (spec.chapter >= chapters.pred_organic) return 'dek_organic';
    return 'dek';
  }
  function drawnCompanion(companion, spec, moving) {
    if (companion.id === 'Bud') {
      if (spec.chapter >= chapters.pred_return) return 'bud_poncho';
      return moving ? 'bud_run' : 'bud';
    }
    if (companion.id === 'Thia') return spec.chapter < chapters.pred_rescue ? 'thia_torso' : 'thia';
    return 'containment_drones';
  }
  // These are dressing, not combat targets or extra objectives.
  function drawScenery(spec, cam) {
    const slide = (worldX, factor = .34) => worldX - cam * factor;
    if (spec.environment === 'GENNA') {
      for (let i = 0; i < 8; ++i) {
        const x = slide(i * 303 - 100);
        sprite(i % 3 === 0 ? 'genna_shrub' : 'genna_tree', x, 395 + (i % 3) * 10, 170 + (i % 3) * 50);
      }
    }
    if (spec.environment === 'LAB' || spec.environment === 'BASE') {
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
  }
  function nodeArt(spec, index) {
    if (spec.environment === 'SPACE') return 'ship_controls';
    if (spec.environment === 'SHIP') return spec.objectiveType === 'collect' ? 'gear_case' : 'ship_controls';
    if (spec.environment === 'GENNA') {
      if (spec.id === 'pred_imbre') return 'imbre_anguis';
      return spec.objectiveType === 'collect' ? (index % 2 ? 'antidote' : 'gear_case') : 'scanner_yautja';
    }
    if (spec.environment === 'YAUTJA') return spec.objectiveType === 'collect' ? 'gear_case' : 'scanner_yautja';
    return spec.objectiveType === 'collect' ? 'scanner' : 'relay_wy';
  }
  function draw() {
    const spec = state ? G.scene(state) : {environment: 'GENNA', width: 2600}, env = spec.environment;
    const bg = ctx.createLinearGradient(0,0,0,720); bg.addColorStop(0,env === 'YAUTJA' ? '#3d221e' : env === 'SPACE' ? '#0c132d' : '#203a30'); bg.addColorStop(1,'#030b07'); ctx.fillStyle = bg; ctx.fillRect(0,0,1280,720);
    const cam = state ? Math.max(0, Math.min(spec.width - 1280,state.player.x - 420)) : 0;
    for(let i=0;i<28;i++) {const x = i*150 - (cam*.3)%150; ctx.fillStyle = i%2 ? '#10271ddd' : '#142e2388'; if(env === 'GENNA') {ctx.beginPath();ctx.moveTo(x,600);ctx.lineTo(x+25,100+(i%5)*35);ctx.lineTo(x+95,600);ctx.fill();} else if(env === 'SPACE') {ctx.fillStyle='#d2d7cb';ctx.fillRect(x,(i*83)%430,2,2);} else {ctx.fillRect(x,180+(i%3)*70,110,380);ctx.strokeStyle='#476053';ctx.strokeRect(x+20,240+(i%3)*70,70,110);}}
    if (!state) return;
    drawScenery(spec, cam);
    ctx.font='13px system-ui';
    for(let d=3;d>=0;d--) {
      const y=lane(d);ctx.strokeStyle = d===state.player.depth?'#b3bc70':'#3a5141';ctx.lineWidth=d===state.player.depth?2:1;ctx.beginPath();ctx.moveTo(0,y+8);ctx.lineTo(1280,y+8);ctx.stroke();ctx.fillStyle='#a4b59e';ctx.fillText(`PLAN ${d+1}`,12,y+28);
      for(const n of state.nodes) if(n.depth===d&&!n.taken) {const x=n.x-cam;const i=state.nodes.indexOf(n); sprite(nodeArt(spec, i),x,y,48);ctx.fillStyle='#e5efb6';ctx.fillText(`[E] ${i+1}`,x-14,y-57);}
      const actors = state.enemies.filter(e=>e.depth===d&&e.hp>0).map(e=>({x:e.x,kind:'enemy',e}));
      const carryThia = state.campaign==='predator' && spec.chapter < chapters.pred_rescue;
      state.companions.filter(c=>c.depth===d && !(carryThia && c.id==='Thia')).forEach(c=>actors.push({x:c.x,kind:'companion',c}));
      if(state.player.depth===d) actors.push({x:state.player.x,kind:'player'});
      actors.sort((a,b)=>a.x-b.x);
      for(const a of actors) {
        const x=a.x-cam;
        if(x < -150 || x > 1430) continue;
        ctx.fillStyle='#0007';ctx.beginPath();ctx.ellipse(x,y+2,28,7,0,0,Math.PI*2);ctx.fill();
        if(a.kind==='enemy') {const e=a.e,h=/boss|kalisk|loader/.test(e.id)?140:90;sprite(enemyArt(e),x,y,h,e.x<state.player.x?1:-1);ctx.fillStyle='#17120e';ctx.fillRect(x-36,y-h-15,72,6);ctx.fillStyle=e.windup>0?'#f1cc6c':'#cb7b59';ctx.fillRect(x-36,y-h-15,72*e.hp/e.maxHp,6);if(e.windup>0){ctx.strokeStyle='#f1cc6c';ctx.beginPath();ctx.arc(x,y-40,42,0,Math.PI*2);ctx.stroke();}}
        else if (a.kind === 'companion') {
          const moving = Math.abs(a.c.x - state.player.x) > 100;
          sprite(drawnCompanion(a.c, spec, moving), x, y, a.c.id === 'Bud' ? 56 : 88, state.player.facing);
        } else {
          const p = state.player;
          const carrying = carryThia && state.companions.some(c => c.id === 'Thia');
          const name = playerArt(spec, Boolean(input.left || input.right), carrying);
          sprite(name, x, y - p.z, name === 'power_loader' ? 142 : spec.environment === 'SPACE' ? 120 : 108, p.facing);
        }
      }
      for(const shot of state.shots) if(shot.depth===d){ctx.strokeStyle='#e6c39a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(shot.x-cam,y-43);ctx.lineTo(shot.end-cam,y-43);ctx.stroke();}
      for(const hit of state.hits) if(hit.depth===d){ctx.strokeStyle='#d2ed9a';ctx.beginPath();ctx.arc(hit.x-cam,y-45,10+30*(.3-hit.ttl),0,Math.PI*2);ctx.stroke();}
    }
    const exit=spec.width-110-cam; if (spec.environment === 'BASE' || spec.environment === 'LAB') sprite('lab_door',exit,622,155);ctx.strokeStyle=state.phase==='exit'?'#bbdf8d':'#50604e';ctx.lineWidth=4;ctx.strokeRect(exit-22,470,44,150);ctx.fillStyle='#cbdbc0';ctx.fillText('SAS · E',exit-25,455);
    ctx.fillStyle='#14231a';ctx.fillRect(150,683,980,5);ctx.fillStyle='#b7cb7f';ctx.fillRect(150,683,980*state.player.x/spec.width,5);
  }
  function loop(now) {
    const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
    if(state&&!blocked()) {const phase=state.phase;state=G.step(state,dt,input);if(state.phase!==phase){clearInput();persist();showEvent();}autosave+=dt;if(autosave>5&&['play','exit'].includes(state.phase)){persist();autosave=0;}}
    draw();updateHud();requestAnimationFrame(loop);
  }
  const actions={KeyQ:'depth',Space:'jump',KeyE:'interact',KeyV:'cycle',KeyR:'reload',KeyH:'heal'};
  const held={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyF:'fire'};
  window.addEventListener('keydown',e=>{
    if(e.code==='Escape'){pauseGame();return;}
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
  $('closeMenu').onclick=()=>{$('menu').hidden=true;clearInput();showEvent();canvas.focus();};
  $('codex').onclick=()=>{clearInput();$('codexPanel').hidden=false;$('closeCodex').focus();};
  $('closeCodex').onclick=()=>{$('codexPanel').hidden=true;clearInput();showEvent();canvas.focus();};

  if(query.get('qa')==='1') {globalThis.BADLANDS_DEBUG={snapshot:()=>state?JSON.parse(G.serialize(state)):null,input:()=>({...input})};const cid=query.get('campaign'),sid=query.get('scene');try{if(cid&&sid){state=G.create(cid,sid);$('menu').hidden=true;showEvent();}}catch{storageStatus='Paramètres de scène invalides : retour au menu.';}}
  loadArt().then(() => {
    document.querySelectorAll('[data-new], [data-resume]').forEach(button => { button.disabled = false; });
    document.body.dataset.runtime = 'ready';
    requestAnimationFrame(loop);
  }).catch(() => {
    document.body.dataset.runtime = 'error';
    $('menuTitle').textContent = 'Impossible de charger les illustrations du DLC.';
  });
})();
