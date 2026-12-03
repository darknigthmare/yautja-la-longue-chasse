import { spaceSystemNameV159 } from "./systems/spaceRoutesV159";
import type { SpaceItineraryV159 } from "./systems/spaceRoutesV159";
import styles from "./HomeworldRouteDiagramM034.module.css";

type Branch = { id: string; name: string; itinerary: SpaceItineraryV159 };
type Node = { key: string; system: string; depth: number; rows: number[]; parent?: Node; routeId?: string };
type Props = { origin: string; branches: Branch[]; planned?: string; preview?: string; sealed?: boolean };

const rowY = (row: number) => 24 + row * 43;

export default function HomeworldRouteDiagramM034({ origin, branches, planned, preview, sealed }: Props) {
  const root: Node = { key: origin, system: origin, depth: 0, rows: [] };
  const nodes = new Map([[root.key, root]]);
  const ends = branches.map(({ itinerary }, row) => {
    let node = root;
    node.rows.push(row);
    for (const { route, toSystemId } of itinerary.segments) {
      const key = node.key + "/" + route.id;
      let next = nodes.get(key);
      if (!next) {
        next = { key, parent: node, system: toSystemId, routeId: route.id, depth: node.depth + 1, rows: [] };
        nodes.set(key, next);
      }
      next.rows.push(row);
      node = next;
    }
    return node;
  });
  if (!branches.length) return null;
  const depth = Math.max(1, ...ends.map(node => node.depth));
  const x = (node: Node) => 12 + node.depth * 151 / depth;
  const y = (node: Node) => rowY(node.rows.reduce((sum, row) => sum + row, 0) / node.rows.length);
  const state = (rows: number[]) => rows.some(row => branches[row].id === planned) ? "retained"
    : rows.some(row => branches[row].id === preview) ? "preview" : "available";
  const trace = (ax: number, ay: number, bx: number, by: number) =>
    `M ${ax} ${ay} H ${ax+(bx-ax)*.3} L ${ax+(bx-ax)*.72} ${by} H ${bx}`;
  const focus = branches.find(branch => branch.id === preview) ?? branches.find(branch => branch.id === planned);
  return <figure className={styles.map} data-route-diagram-m034>
    <figcaption>Carte des routes <span>Départ · {spaceSystemNameV159(origin)}</span></figcaption>
    <svg role="img" aria-label={"Tracés des destinations depuis " + spaceSystemNameV159(origin)} viewBox={`0 0 400 ${rowY(branches.length-1)+25}`}>
      {Array.from(nodes.values()).map(node => node.parent && <path key={node.key}
        d={trace(x(node.parent),y(node.parent),x(node),y(node))} data-segment={node.routeId}
        data-emphasis={state(node.rows)} className={styles.line}><title>{spaceSystemNameV159(node.parent.system)+" → "+spaceSystemNameV159(node.system)}</title></path>)}
      {branches.map((branch,i) => {
        const tone=state([i]), end=ends[i], destinationY=rowY(i);
        return <g key={branch.id} data-route-target={branch.id} data-emphasis={tone}>
          <path className={styles.local} d={trace(x(end),y(end),211,destinationY)} />
          <path className={styles.target} d={`M 211 ${destinationY-5} l 5 5 -5 5 -5 -5 Z`} />
          <text className={styles.name} x={224} y={destinationY-1}>{branch.name}</text>
          <text className={styles.status} x={224} y={destinationY+11}>{tone==="retained"?(sealed?"Manifeste scellé":"Route désignée"):tone==="preview"?"Aperçu":branch.itinerary.legs ? branch.itinerary.legs+" étapes":"Destination locale"}</text>
        </g>;
      })}
      {Array.from(nodes.values()).map(node => <circle key={node.key} cx={x(node)} cy={y(node)} r={node===root?5:3.5}
        data-system={node.system} data-emphasis={state(node.rows)} className={styles.node}><title>{spaceSystemNameV159(node.system)}</title></circle>)}
    </svg>
    {focus && <p aria-live="polite">{spaceSystemNameV159(origin)}
      {focus.itinerary.segments.map(segment => <span key={segment.route.id}> → {spaceSystemNameV159(segment.toSystemId)}</span>)}
      {" · "}{focus.name}{!focus.itinerary.segments.length && " · destination locale"}</p>}
  </figure>;
}
