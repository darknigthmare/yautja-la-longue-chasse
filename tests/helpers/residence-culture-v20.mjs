/** Declared prerequisites for the residence QA: the rank and regional field
 * receipts are prepared. Acquisition, guest routes, visits and scene actions
 * use the production reducers. No village movement/combat is simulated. */
export function createResidenceCultureFixtureV20({ R, L }, houseId = 'HOME-CM15', guestIds = ['guide']) {
  const unwrap = result => {
    if (!result.ok) throw Error(result.reason);
    return result.state;
  };
  const house = R.houseV149(houseId);
  const context = { rankId: 'elite', atHouseId: houseId, regionAllowed: () => true,
    runId: 'culture-visit-v20', guestsPresent: [], invitationPending: false };
  let residence = unwrap(R.acceptHouseMissionV149(R.emptyResidenceV149(), houseId, context));
  for (let run = 0; run < 4; run++) for (const action of ['survey', 'track', 'recover', 'ward', 'challenge', 'report']) {
    residence = R.recordResidenceFieldEventV149(residence, {
      regionId: house.regionId, runId: `culture-prerequisite-${run}`, action,
    }).state;
  }
  residence = unwrap(R.chooseHouseRouteV149(residence, houseId, 0, context));
  residence = unwrap(R.activateFirstResidenceV149(residence, houseId, context));
  residence = unwrap(R.placeObjectV149(residence, R.TRAVEL_CONTAINER_ID_V149, 'chest', context));
  let life = L.emptyResidenceLifeV150();
  for (const id of guestIds) life = unwrap(L.inviteGuestV150(life, residence, id, context));
  const region = tick => ({ regionId: house.regionId, runId: context.runId, tick, zone: 'village', buildingId: null });
  life = L.settleResidenceLifeV150(life, residence, region(0)).state;
  const walks = guestIds.map(id => Math.ceil(L.routeLengthV150(L.guestRouteV150(houseId, id)) / L.GUEST_SPEED_V150 * 60));
  const longest = Math.max(0, ...walks), stay = L.GUEST_STAY_SECONDS_V150 * 60;
  const ticks = { arrived: longest + 1, firstDeparted: Math.min(...walks) + stay + 1,
    departed: longest + stay + 1, gone: longest * 2 + stay + 1 };
  return { house, context, residence, life, region, ticks, walks };
}

export function residenceCultureContextV20(S, fixture, tick, life = fixture.life) {
  const guests = S.guestsAtHouseV154(life, fixture.house.id, { runId: fixture.context.runId, tick });
  return { ...fixture.context, guestsPresent: guests.present, invitationPending: guests.pending };
}
