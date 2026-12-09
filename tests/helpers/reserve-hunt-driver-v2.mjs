/** Test pilot: reads authored geometry and emits ordinary player controls.
 * It never changes actors, timers, health, scenes or checkpoint data. */
export function reserveHuntDriverV2(worlds) {
  let cached = null;
  // Keep a small steering margin beyond the player's real 18-unit collider:
  // the eight digital directions cannot hit an arbitrarily exact grid corner.
  const radius = 30, cell = 32;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const sign = n => n > 4 ? 1 : n < -4 ? -1 : 0;
  const segmentClear = (scene, a, b, clearance) => {
    const count = Math.ceil(distance(a, b) / 12);
    for (let i = 0; i <= count; i++) if (!worlds.reserveScenePointClearV2(scene,
      { x: a.x + (b.x - a.x) * i / Math.max(1, count), y: a.y + (b.y - a.y) * i / Math.max(1, count) }, clearance)) return false;
    return true;
  };
  function localPath(scene, from, to, preyTarget = false) {
    if (scene.mode === 'side') return [to];
    const clear = point => worlds.reserveScenePointClearV2(scene, point, radius);
    const line = (a, b, clearance = radius) => segmentClear(scene, a, b, clearance);
    if (line(from, to)) return [to];
    const point = (x, y) => ({ x: radius + x * cell, y: radius + y * cell });
    const cols = Math.floor((scene.width - radius * 2) / cell), rows = Math.floor((scene.height - radius * 2) / cell);
    const nearest = (at, connectorRadius = radius, maximumDistance = Infinity) => {
      let candidate = null, best = maximumDistance;
      for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) {
        const p = point(x, y), d = distance(p, at);
        if (d < best && clear(p) && line(at, p, connectorRadius)) { best = d; candidate = { x, y }; }
      }
      return candidate;
    };
    // A dodge can finish on legal floor inside the steering margin. Rejoin a
    // fully clear grid node with the real collider; all subsequent graph edges
    // and path simplification retain the wider margin.
    const approach = preyTarget && !clear(to);
    // The target may fit closer to cover than our navigation envelope. A clear
    // nearby node is enough for capture (85); the last sight line is never a
    // movement edge, and its endpoint remains fully clear at radius 30.
    const start = nearest(from, clear(from) ? radius : worlds.RESERVE_TERRAIN_METRICS_V2.actorRadius);
    const goal = nearest(to, approach ? 0 : radius, approach ? 64 : Infinity);
    if (!start || !goal) throw Error(`No walkable endpoint in ${scene.id}`);
    const key = (x, y) => `${x},${y}`, goalKey = key(goal.x, goal.y), startKey = key(start.x, start.y);
    const queue = [{ ...start, key: startKey, cost: 0, score: 0 }], costs = new Map([[startKey, 0]]), previous = new Map();
    const visited = new Set();
    while (queue.length) {
      queue.sort((a, b) => a.score - b.score);
      const at = queue.shift();
      if (visited.has(at.key)) continue;
      visited.add(at.key);
      if (at.key === goalKey) {
        const route = approach ? [] : [to]; let cursor = goalKey;
        while (cursor) { const [x, y] = cursor.split(',').map(Number); route.unshift(point(x, y)); cursor = previous.get(cursor); }
        const simplified = []; let anchor = from;
        for (let i = 0; i < route.length; i++) if (i === route.length - 1 || !line(anchor, route[i + 1])) { simplified.push(route[i]); anchor = route[i]; }
        return simplified;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const x = at.x + dx, y = at.y + dy, nextKey = key(x, y);
        if (x < 0 || y < 0 || x > cols || y > rows || visited.has(nextKey) || !line(point(at.x, at.y), point(x, y))) continue;
        const cost = at.cost + Math.hypot(dx, dy);
        if (cost >= (costs.get(nextKey) ?? Infinity)) continue;
        costs.set(nextKey, cost); previous.set(nextKey, at.key);
        queue.push({ x, y, key: nextKey, cost, score: cost + Math.hypot(x - goal.x, y - goal.y) });
      }
    }
    throw Error(`No physical route in ${scene.id}`);
  }
  /** @returns {import('../../app/game/systems/reserveHuntSimulationV1').ReserveHuntInputV1} */
  function toward(field, target) {
    const scene = worlds.reserveHuntSceneV2(field.worldId, field.hybrid.sceneId), motion = field.hybrid.player;
    const preyTarget = field.prey.some(prey => prey.id === target.id);
    const approach = preyTarget && scene.mode !== 'side' && !worlds.reserveScenePointClearV2(scene, target, radius);
    const key = `${scene.id}:${Math.round(target.x / 16)}:${Math.round(target.y / 16)}:${approach}`;
    const endpoint = cached?.points.at(-1);
    const staleApproach = approach && endpoint && (distance(endpoint, target) > 64 || !segmentClear(scene, endpoint, target, 0));
    if (!cached || cached.key !== key || staleApproach || field.tick - cached.tick > 240) cached = { key, tick: field.tick,
      points: localPath(scene, field.player, target, preyTarget) };
    while (cached.points.length > 1 && distance(field.player, cached.points[0]) < 10) cached.points.shift();
    const next = cached.points[0] ?? target, dx = next.x - field.player.x, dy = next.y - field.player.y;
    let move = sign(dx), moveY = scene.mode === 'side' ? 0 : sign(dy);
    if (scene.mode === 'isometric') {
      // Input is screen-relative, unlike the stored ground coordinates.
      move = sign((dx - dy) * .72); moveY = sign((dx + dy) * .36);
    }
    const aheadGap = scene.mode === 'side' && scene.gaps.some(gap => move > 0
      ? field.player.x >= gap.x - 57 && field.player.x < gap.x + gap.width
      : move < 0 && field.player.x <= gap.x + gap.width + 57 && field.player.x > gap.x);
    return { move, moveY, jump: !!aheadGap && motion.grounded && !motion.previousJump };
  }
  /** @returns {import('../../app/game/systems/reserveHuntSimulationV1').ReserveHuntInputV1} */
  function travel(field, targetSceneId) {
    if (field.phase === 'insertion') return {};
    const world = worlds.reserveHuntWorldV2(field.worldId), scene = worlds.reserveHuntSceneV2(field.worldId, field.hybrid.sceneId);
    if (scene.id === targetSceneId) return {};
    const route = worlds.reserveSceneRouteV2(world, scene.id, targetSceneId, field.player.mounted);
    if (!route || route.length < 2) throw Error(`No scene route ${scene.id} → ${targetSceneId}`);
    const portal = scene.portals.find(p => p.targetSceneId === route[1]);
    if (distance(field.player, portal) < portal.radius - 14) return { interact: !field.hybrid.player.previousInteract };
    return toward(field, portal);
  }
  return { toward, travel, distance };
}
