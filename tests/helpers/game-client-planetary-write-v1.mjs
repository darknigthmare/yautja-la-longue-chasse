import { readPlanetaryClockV1 } from '../../app/game/systems/planetaryClockV1.ts';

/** Supply the ordinary, idle planetary session to extracted GameClient callbacks.
 * Keep explicitly supplied refs intact, and validate the fixture's own clock with
 * the production reader. This does not replace or bypass a campaign write gate. */
export function attachGameClientPlanetaryWriteV1(environment = {}) {
  const campaign = environment.saveRef?.current ?? environment.save;
  const defaults = {
    planetaryWriteStateRefV1: { current: { pending: null } },
    planetaryWriterOwnsRefV1: { current: false },
    planetaryClockRefV1: { current: readPlanetaryClockV1(campaign?.planetaryClockV1, campaign?.createdAt) },
    planetarySceneOpenV1: false,
    readPlanetaryClockV1,
  };
  for (const [name, value] of Object.entries(defaults)) {
    if (!Object.hasOwn(environment, name)) environment[name] = value;
  }
  return environment;
}
