/** A valid completed travel receipt for tests that exercise the entire arsenal.
 * Tests for refusal deliberately retain defaultSave's earlier chronology. */
export function confirmedBadlandsEraFixtureV1(api, createdAt = '2026-12-04T10:00:00.000Z') {
  const route = api.SPACE_ROUTES_V159[0];
  return { createdAt, spaceRoutesV159: {
    ...api.createSpaceRoutesV159(createdAt), tripSequence: 220,
    location: { kind: 'system', systemId: route.systems[1] }, currentSystemId: route.systems[1],
    arrivals: [{ tripId: 'voyage-v159-220', routeId: route.id,
      fromSystemId: route.systems[0], toSystemId: route.systems[1], legs: route.legs }],
  } };
}
