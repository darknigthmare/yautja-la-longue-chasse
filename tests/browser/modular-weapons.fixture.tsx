/** Production components with an isolated, fully unlocked QA save. No campaign progress is changed. */
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import ProducedArsenalSection from '../../app/game/ProducedArsenalSection';
import ModularWeaponInspector from '../../app/game/ModularWeaponInspector';
import { HunterRigPreview } from '../../app/game/HunterRigPreview';
import { PRODUCED_ARSENAL, equipProducedArsenal } from '../../app/game/producedArsenal';
import { MODULAR_WEAPON_KITS } from '../../app/game/modularWeapons';
import { defaultSave, loadSave, writeSaveWithStatus } from '../../app/game/save';
import { WEAPONS, GEAR } from '../../app/game/data';
const key='yautja-modular-weapons-qa';
function initial(){
  if(localStorage.getItem(key))return loadSave(localStorage,key);
  const save=defaultSave('2026-12-07T12:00:00.000Z');
  save.inventory.unlockedWeaponIds=WEAPONS.map(w=>w.id);save.inventory.unlockedGearIds=GEAR.map(g=>g.id);
  return save;
}
function Fixture(){
  const [save,setSave]=useState(initial),[model,setModel]=useState('city-wrist-blades');
  const [facing,setFacing]=useState<1|-1>(1),[blades,setBlades]=useState(true),[aim,setAim]=useState(false);
  function equip(id:string){const result=equipProducedArsenal(save,id);if(!result.ok)return false;
    const written=writeSaveWithStatus(result.save,localStorage,key);if(!written.persisted)return false;
    setSave(loadSave(localStorage,key));return true;}
  function chooseKit(id:string){const kit=MODULAR_WEAPON_KITS.find(k=>k.id===id);if(!kit)return;
    setModel(kit.id);equip(kit.modelId);}
  return <>
    <header><p>YAUTJA · LA LONGUE CHASSE</p><h1>Arsenal — pièces et articulations</h1>
      <p>Recette des composants de production · {MODULAR_WEAPON_KITS.length} ensembles modulaires</p></header>
    <main className="workbench"><section>
      <label>Modèle de contrôle <select data-qa-model value={model} onChange={e=>chooseKit(e.target.value)}>
        {MODULAR_WEAPON_KITS.map(k=><option key={k.id} value={k.id}>{PRODUCED_ARSENAL.find(e=>e.id===k.modelId)?.label??k.id} · {k.visualId}</option>)}
      </select></label>
      <button data-qa-equip onClick={()=>chooseKit(model)}>Équiper le modèle</button>
      <ModularWeaponInspector key={model} visualId={model}/>
    </section><section>
      <div className="rig" data-qa-rig><HunterRigPreview appearance={save.appearance} armorId={save.loadout.armorId}
        weaponIds={save.loadout.weaponIds} gearIds={save.loadout.gearIds} size="100%" framing="contain"
        facing={facing} bladesExtended={blades} aiming={aim} /></div>
      <button data-qa-facing onClick={()=>setFacing(facing===1?-1:1)}>Changer de côté</button>
      <button data-qa-blades onClick={()=>setBlades(!blades)}>Rentrer / sortir les lames</button>
      <button data-qa-aim onClick={()=>setAim(!aim)}>Viser / repos</button>
      <p>Les pièces suivent les articulations du personnage. Les boutons modifient le véritable aperçu.</p>
    </section></main>
    <ProducedArsenalSection save={save} onEquip={equip}/>
    <script type="application/json" data-qa-state>{JSON.stringify(save)}</script>
  </>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
