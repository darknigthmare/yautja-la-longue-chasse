/** Read-only input policy, shared by native simulation and browser drivers. */
const center=actor=>({x:actor.x+actor.width/2,y:actor.y+actor.height/2});

/** The closed thermal gate only blocks the upper route. Walk off the platform
 * and remain below the real gate until the body has fully crossed. */
export function decideIceThermalBypassV112(game,target,memory){
  const gate=game.world.platforms.find(platform=>platform.id==='ice-region-thermal-return-gate'&&platform.collision==='solid');
  const player=game.player;
  const end=gate&&gate.x+gate.width;
  if(!gate||player.x>=end){delete memory.iceLowerPass;return null;}
  const blockedAbove=player.y<gate.y+gate.height;
  if(!memory.iceLowerPass&&!(target.x>=end&&player.x+player.width>=gate.x-12&&blockedAbove)){
    return null;
  }
  memory.iceLowerPass=true;
  const support=game.world.platforms.find(platform=>Math.abs(platform.y-player.y-player.height)<2&&
    player.x+player.width>platform.x&&player.x<platform.x+platform.width);
  const exitEdge=(support?.x??gate.x)-player.width-4;
  return {direction:blockedAbove?'left':'right',target:{x:blockedAbove?exitEdge:end+player.width,y:game.world.floorY}};
}

export function decideHuntCampaignInputV112(game,tick,memory,strategy='mixed'){
  const held=[],pressed=[],player=game.player,pc=center(player);
  const ritual=game.trophyRitual;
  if(game.trophyExtracting&&ritual){
    if(ritual.phase==='cue'&&ritual.cueElapsedSeconds>=.48)pressed.push(ritual.sequence[ritual.cueIndex]);
    return{held,pressed,reason:'native trophy glyph'};
  }
  // Browser control reacts in tenths of a second: heal earlier, but keep the last charge for the Apex.
  const apexFight=game.boss.active&&game.boss.alive,ratio=player.health/player.maxHealth;
  const reserve=!apexFight&&player.medicomps<=1&&ratio>=.35;
  if(ratio<.7&&player.medicomps>0&&player.healCooldown<=0&&!reserve)pressed.push('heal');
  if(player.scanCooldown<=0&&game.scanNodes.some(node=>!node.scanned&&Math.hypot(node.x-pc.x,node.y-pc.y)<450))pressed.push('scan');
  let target=game.scanNodes.find(node=>!node.scanned),reason='trace';
  if(!target){target=game.recoveryNodes.find(node=>!node.recovered);reason='technology';}
  if(!target){target=center(game.boss);reason=game.boss.alive?'apex':'apex trophy';}
  const purgePending=game.bossMechanics.missionId==='volcano-bad-blood'&&game.bossMechanics.purgeSeconds!==null&&!game.bossMechanics.purgeResolved;
  if(purgePending){target=game.purgeConsoleNodes.filter(node=>!node.recovered).sort((a,b)=>Math.abs(a.x-pc.x)-Math.abs(b.x-pc.x))[0]??target;reason='purge console';}
  const leaveGuardianAsh=game.bossMechanics.missionId==='ruins-ancient-guardian'&&game.boss.active&&game.boss.alive&&pc.x<game.world.bossArena.x+200;
  if(leaveGuardianAsh){target={x:game.world.bossArena.x+300,y:game.world.floorY-50};reason='leave ash before guardian';}
  if(game.phase==='extraction'){target={x:game.world.extraction.x,y:game.world.floorY-50};reason='extraction';}
  const enemies=game.enemies.filter(enemy=>enemy.active&&enemy.alive);
  if(game.boss.active&&game.boss.alive)enemies.push(game.boss);
  const nearest=enemies.map(enemy=>({enemy,point:center(enemy),range:Math.hypot(center(enemy).x-pc.x,center(enemy).y-pc.y)})).sort((a,b)=>a.range-b.range)[0];
  const fight=nearest&&nearest.range<(strategy==='rush'?100:strategy==='melee'?260:570)&&game.phase!=='extraction'&&!purgePending&&!leaveGuardianAsh;
  let pointer=null;
  if(fight){
    const {enemy,point,range}=nearest;target=point;reason='combat:'+enemy.id;
    const gap=Math.abs(point.x-pc.x)-(player.width+enemy.width)/2;
    const dodge=enemy.telegraph>0&&gap<100&&player.grounded&&player.stamina>25;
    const apexDodge=enemy.boss&&dodge&&player.melee.phase==='idle'&&
      (player.melee.defensePhase??'neutral')==='neutral'&&
      (player.melee.defenseCooldownSeconds??0)<=Number.EPSILON;
    if(apexDodge){
      held.push('down',point.x>pc.x?'left':'right');
      pressed.push('jump');
    }else if(strategy==='mixed'&&!game.energyWeaponsLocked&&(range>180||Math.abs(point.y-pc.y)>65)&&player.energy>=34){
      if(player.activeWeaponSlot!==1)pressed.push('weaponTwo');
      held.push('aim');pointer={x:point.x-game.cameraX,y:point.y-(game.cameraY??0)};
      if(player.weaponChargeSeconds>=.8&&player.weaponCooldown<=0)pressed.push('weapon');
    }else{
      if(player.activeWeaponSlot!==0)pressed.push('weaponOne');
      // The native swing uses player.facing, which only turns on movement while melee is idle.
      const behind=(point.x-pc.x)*(player.facing??1)<0&&Math.abs(point.x-pc.x)>8;
      if(behind&&gap<95&&player.melee.phase==='idle'){
        held.push(point.x>pc.x?'right':'left');
      }else if(gap<95&&Math.abs(point.y-pc.y)<140&&player.melee.phase==='idle'&&player.stamina>=20){
        if(tick%3!==0)held.push('down');
        pressed.push('melee');
      }
    }
    // A valid Apex dodge owns this tick's movement. Keep the inherited patrol steering.
    if(apexDodge||gap<55)target={...target,x:pc.x};
    if(!apexDodge&&range<260&&player.grounded&&tick>=(memory.nextJump??0)){
      pressed.push('jump');held.push('jump');memory.nextJump=tick+66;memory.jumpUntil=tick+12;
    }
    if(dodge&&!enemy.boss){
      held.push('down',point.x>pc.x?'left':'right');pressed.push('jump');
    }
  }
  if(reason==='technology'||reason==='purge console'||reason==='apex trophy'){
    if(Math.abs(target.y-pc.y)<95)delete memory.dropTargetX;
    if(player.grounded&&target.y-pc.y>100){
      const feet=player.y+player.height;
      const support=game.world.platforms.find(platform=>Math.abs(platform.y-feet)<3&&
        player.x+player.width>platform.x&&player.x<platform.x+platform.width);
      if(support&&(memory.dropTargetX===undefined||Math.abs(memory.dropTargetX-pc.x)<18)){
        const left=support.x-player.width-25,right=support.x+support.width+player.width+25;
        memory.dropDirection??=Math.abs(pc.x-left)<Math.abs(pc.x-right)?-1:1;
        memory.dropTargetX=memory.dropDirection<0?left:right;
      }
    }
    if(memory.dropTargetX!==undefined){target={...target,x:memory.dropTargetX};reason='descend by support edge';}
  }else{delete memory.dropTargetX;delete memory.dropDirection;}
  const lowerPass=decideIceThermalBypassV112(game,target,memory);
  if(lowerPass){
    memory.jumpUntil=-1;
    memory.stuckTicks=0;
    memory.previousX=player.x;
    return {held:[lowerPass.direction],pressed:pressed.filter(action=>action==='heal'||action==='scan'),
      pointer:null,reason:'passage bas sous la grille cryothermique',target:lowerPass.target};
  }
  const dx=target.x-pc.x;
  const stop=reason==='trace'?140:reason==='technology'?25:reason==='extraction'?45:reason==='apex trophy'?30:6;
  if(Math.abs(dx)>stop)held.push(dx>0?'right':'left');
  if(((reason==='technology'&&Math.abs(dx)<80)||(reason==='purge console'&&Math.abs(dx)<80)||(reason==='apex trophy'&&Math.abs(dx)<100)||
    (reason==='extraction'&&Math.abs(dx)<100))&&tick>=(memory.nextInteractTick??0)){
      pressed.push('interact');memory.nextInteractTick=tick+30;
  }
  if(game.boss.active&&!game.boss.scanned&&Math.hypot(center(game.boss).x-pc.x,center(game.boss).y-pc.y)<440&&player.scanCooldown<=0)pressed.push('scan');
  const movement=held.includes('right')||held.includes('left');
  if(movement&&Math.abs(player.x-memory.previousX)<.2&&player.grounded)memory.stuckTicks++;else memory.stuckTicks=0;
  if(memory.stuckTicks>15&&player.grounded&&!held.includes('down')){pressed.push('jump');held.push('jump');memory.stuckTicks=0;memory.jumpUntil=tick+22;}
  if(tick<memory.jumpUntil)held.push('jump');
  if(leaveGuardianAsh&&player.grounded&&tick>=(memory.nextJump??0)){
    pressed.push('jump');held.push('jump');memory.nextJump=tick+66;memory.jumpUntil=tick+12;
  }
  memory.previousX=player.x;
  return{held:[...new Set(held)],pressed:[...new Set(pressed)],pointer,reason,target};
}

/** Keep native input neutral while the two-stage Medicomp can run safely. */
export function coverMedicompTreatmentV112(game, decision){
  const player=game.player;
  const treatment=player.medicompTreatment;
  const requested=decision.pressed.includes('heal')||treatment?.phase==='application';
  if(!requested&&!treatment)return decision;
  const withoutHeal={...decision,pressed:decision.pressed.filter(action=>action!=='heal')};
  if(!player.grounded||player.climbing||player.melee.phase!=='idle'||player.melee.defensePhase!=='neutral'||
    game.trophyExtracting||game.trophyVictory&&!game.trophyVictory.complete||
    game.huntRites.operation||game.huntRites.carryingCorpseId||game.riteMenuCorpseId||
    game.dropShip?.phase==='boarding'||game.dropShip?.phase==='departure')return withoutHeal;

  const centerX=player.x+player.width/2,centerY=player.y+player.height/2;
  const near=(actor,range)=>actor.active&&actor.alive&&Math.hypot(
    actor.x+actor.width/2-centerX,actor.y+actor.height/2-centerY)<range;
  const onHazard=game.world.hazards.some(region=>
    player.x<region.x+region.width&&player.x+player.width>region.x&&
    player.y<region.y+region.height&&player.y+player.height>region.y);
  if(onHazard||game.enemies.some(enemy=>near(enemy,440))||near(game.boss,680))return withoutHeal;

  if(treatment&&!treatment.interrupted)return {held:[],pressed:[],pointer:null,reason:'let the native Medicomp finish'};
  if(!requested)return withoutHeal;
  return {held:[],pressed:['heal'],pointer:null,reason:'begin or resume the native Medicomp under cover'};
}
