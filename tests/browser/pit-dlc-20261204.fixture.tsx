// Real production components and engine; scripted inputs provide a reproducible CPU victory.
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import PitSelectionFlow from '../../app/game/PitSelectionFlow';
import PitDlcPackPanel from '../../app/game/PitDlcPackPanel';
import { usePitDlcProgress } from '../../app/game/usePitDlcProgress';
import { usePitDlc } from '../../app/game/usePitDlc';
import { createPitCombatState, stepPitCombat, type PitArenaId, type PitFighterId, type PitInput } from '../../app/game/systems/pitCombat';
import { isPitVersusFighterId, type PitVersusFighterId } from '../../app/game/systems/pitRosterExpansion';
import type { PitDlcPack } from '../../app/game/systems/pitDlcCatalogue';
import { refreshPitDlc } from '../../app/game/systems/pitDlcRuntime';
const owner = new URLSearchParams(location.search).get('owner') ?? '2026-12-04T10:00:00.000Z';
function Harness() {
 const detection = usePitDlc();
 const [profileOwner,setProfileOwner]=useState(owner);
 const progress = usePitDlcProgress(profileOwner);
 const [player, setPlayer] = useState<PitVersusFighterId>('jungle-hunter');
 const [opponent, setOpponent] = useState<PitVersusFighterId>('berserker');
 const [arena, setArena] = useState<PitArenaId>('arena-dlc-jungle-hunter-01');
 const [variant, setVariant] = useState<string|null>(null);
 const [result, setResult] = useState('idle');
 const [panel, setPanel] = useState(new URLSearchParams(location.search).get('view') === 'panel');
 function challenge(pack: PitDlcPack) {
  const fighter = pack.role === 'fighter' && isPitVersusFighterId(pack.fighterId) ? pack.fighterId : player;
  const rival: PitFighterId = pack.role === 'boss' ? pack.fighterId as PitFighterId : fighter === 'berserker' ? 'jungle-hunter' : 'berserker';
  let state = createPitCombatState(fighter, rival, {arenaId: pack.stageIds[0], variants:[null,null]});
  progress.begin(state, 'browser-' + crypto.randomUUID(), 'cpu');
  for(let guard=0; guard<25000 && state.phase!=='match-over';guard++) {
   const attacker=state.fighters[0], defender=state.fighters[1];
   let input: PitInput={};
   if(state.phase==='round') {
    const distance=defender.x-attacker.x;
    if(Math.abs(distance)>72) input=distance>0?{right:true}:{left:true};
    else if(defender.phase!=='knockdown'&&defender.wakeInvulnerabilityFrames===0&&attacker.phase==='idle') input={attack:'heavy'};
   }
   state=stepPitCombat(state,[input,{}]); progress.observe(state);
  }
  setResult(state.phase+':'+state.matchWinnerId);
 }
 return <main><header><strong>THE PIT · vérification des packs</strong><button onClick={()=>setPanel(!panel)}>Changer de vue</button><button onClick={()=>refreshPitDlc()}>Actualiser la détection</button><output data-detection>{detection.phase}</output><output data-result>{result}</output><output data-owner>{profileOwner}</output><select aria-label="Profil de vérification" value={profileOwner} onChange={event=>setProfileOwner(event.target.value)}><option value="2026-12-04T10:00:00.000Z">Profil A</option><option value="2026-12-04T11:00:00.000Z">Profil B</option></select></header>
  {panel?<PitDlcPackPanel fighterId={player} mode="cpu" locked={false} progressionReady={Boolean(progress.progress)} notice={progress.notice} completedChallengeIds={progress.progress?.completedChallengeIds} unlockedCosmeticIds={progress.progress?.unlockedCosmeticIds} equippedRewardIds={progress.equippedIds} onEquipReward={progress.equip} onFighterChange={setPlayer} onStageChange={id=>{setArena(id);setPanel(false);}} onChallenge={challenge}/>
  :<PitSelectionFlow playerId={player} opponentId={opponent} arenaId={arena} playerVariantId={variant} opponentVariantId={null} onPlayerVariantChange={setVariant} onOpponentVariantChange={()=>{}} mode="cpu" locked={false} imposed={false} eventOnly={false} playerPreview={<article><h3>{player}</h3></article>} opponentPreview={<article><h3>{opponent}</h3></article>} onPlayerChange={setPlayer} onOpponentChange={setOpponent} onArenaChange={setArena} onLaunch={()=>setResult('stage-selected:'+arena)} onExit={()=>{}} launchLabel="ENTRER DANS L’ARÈNE" launchDisabled={false} reducedMotion={false} highContrast={false}/>}<footer data-progress-count>{progress.progress?.completedChallengeIds.length??0} défis enregistrés · {progress.equipped.map(item=>item.label).join(' · ')}</footer>
 </main>;
}
createRoot(document.getElementById('root')!).render(<Harness/>);
