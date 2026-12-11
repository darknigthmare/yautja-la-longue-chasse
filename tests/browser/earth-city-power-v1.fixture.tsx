import React from 'react';
import { createRoot } from 'react-dom/client';
import EarthRealtimeV1 from '../../app/game/EarthRealtimeV1';
import { defaultSave } from '../../app/game/save';
import { selectUserHunterVariant } from '../../app/game/userHunterVariants';

/** Real React handoff, native hunt, checkpoint codec and localStorage. The QA
 * state hook only positions a test body beside fixtures; real E events execute
 * interactions. No gameplay function or persistence service is mocked. */
const owner = '2026-12-11T08:00:00.000Z';
const save = defaultSave(owner);
const appearance = new URLSearchParams(location.search).get('variant') === '1'
  ? selectUserHunterVariant(save.appearance, 'spiderman-hunter-01') : save.appearance;
(window as unknown as { __earthCityInteractCode: string }).__earthCityInteractCode = save.settings.controlBindings['hunt.interact'][0];
(window as unknown as { __HUNT_QA_EXPOSE__: boolean }).__HUNT_QA_EXPOSE__ = true;
const request = { mission: 'contract' as const, contractId: 'T-NY-SKINNER' };
createRoot(document.getElementById('root')!).render(<EarthRealtimeV1 request={request}
  ownerSaveCreatedAt={owner} loadout={save.loadout} inventory={save.inventory} appearance={appearance}
  difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings}
  huntAccessibility={save.settings.huntAccessibility} reducedGore={true} screenShake={false}
  highContrastVision={false} onComplete={() => {}} onExit={() => {}} />);
