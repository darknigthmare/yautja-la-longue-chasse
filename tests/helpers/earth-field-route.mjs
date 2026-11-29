/**
 * Search the real reducer for a short route that reaches the archive without
 * leaking a discretion clue. Mode, posture and cycle turns are part of the state.
 */
export function solveEarthField(api, contract, maxTurns = 90) {
  const directions = ["left", "right", "up", "down"];
  const modes = contract.visorModes ?? ["normal", "thermal", "movement"];
  const tactics = ["strike", "parry", "dodge", "feint", "pursue", "identify", "harvest"];
  const remember = view => [
    view.stage, view.x, view.lane, view.turn, view.mode, view.crouched,
    view.alert, view.completed.length, JSON.stringify(view.hunt ?? null), ...Object.values(view.choices),
  ].join("|");
  const entry = { view: api.createEarthFieldView(contract), parent: null, command: null };
  const queue = [entry];
  const visited = new Set([remember(entry.view)]);
  for (let i = 0; i < queue.length; i++) {
    const { view } = queue[i];
    if (view.stage === "archived") {
      const orders = [];
      for (let node = queue[i]; node.command; node = node.parent) orders.push(node.command);
      return { view, orders: orders.reverse() };
    }
    if (view.turn >= maxTurns) continue;
    const goal = api.earthFieldGoal(contract, view);
    const commands = api.earthFieldHuntPending(view)
      ? tactics.map(action => ({ kind: "hunt-act", action }))
      : [
          ...directions.map(direction => ({ kind: "move", direction })),
          ...modes.map(mode => ({ kind: "mode", mode })),
          { kind: "crouch" }, { kind: "wait" }, { kind: "extract" },
        ];
    if (api.earthFieldCanInteract(contract, view)) {
      if (goal.choices) commands.push(...goal.choices.map(({ id }) => ({ kind: "interact", choice: id })));
      else commands.push({ kind: "interact" });
    }
    for (const command of commands) {
      const next = api.advanceEarthField(contract, view, command);
      if (!next || next.stage === "withdrawn" || next.exposure) continue;
      const key = remember(next);
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push({ view: next, parent: queue[i], command });
    }
  }
  return null;
}
