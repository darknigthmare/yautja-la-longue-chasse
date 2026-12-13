/** The Isles V1 · reads the streets of the streamed map into a road graph for islesTrafficRoadV1.ts.
 * The map paints its street tiles (islesArchipelagoGenV1.ts): 1 pavement, 2 pedestrian crossing, 3 asphalt carriageway,
 * 4 road of the network. A street is a band of carriageway tiles that runs straight along x or along z; where a band along x
 * meets a band along z there is a junction. The reader gives, for a window of tiles:
 *  - a node per junction, with lights where two wide streets cross, a give way where a lane meets a wider street, and the
 *    priority to the right elsewhere; a node at each end of a street, which is a gate when the street leaves the window;
 *  - a segment per stretch of street between two nodes, with its width, its speed limit, its pedestrian crossings and, on a
 *    street wide enough to keep its kerb lanes for parking, a parallel place every few metres where no prop already stands.
 * Read once per window (it samples every tile of it), never per frame. Roads that run on a slant are not read. */
import type {IslesMapV1} from "./islesMapV1";
import type {IslesTrafficControlV1, IslesTrafficGraphSourceV1, IslesTrafficNodeSourceV1, IslesTrafficPlaceSourceV1, IslesTrafficSegmentSourceV1} from "./islesTrafficRoadV1";

/** The `road.map` section of islesTrafficV1.json (tiles, metres, km/h). */
export interface IslesTrafficMapRulesV1 {
  /** Shortest straight run of carriageway that makes a street; it must be longer than the widest street is wide. */
  minRunTiles: number;
  /** A band wider than this is a square or a car park, not a street. */
  maxWidthTiles: number;
  /** A street that goes on at least this far beyond its last junction gets an end node. */
  endMinTiles: number;
  /** An end this close to the edge of the window is a gate. */
  gateMarginTiles: number;
  /** Two streets at least this wide get lights where they cross. */
  signalMinWidthMeters: number;
  /** A street this much narrower than the one it meets gives way to it. */
  yieldWidthGapMeters: number;
  /** A street at least this wide keeps its two kerb lanes for parking. */
  parkMinWidthMeters: number;
  /** Speed limit by width of street: pairs `[width from, km/h]`, in rising order of width. */
  speedKmhByWidth: [number, number][];
}
/** The parts of the traffic rules the reader needs. */
export interface IslesTrafficMapReadRulesV1 { keepSide: number; map: IslesTrafficMapRulesV1; parking: {placeLengthMeters: number} }
/** Window of tiles to read: `tx0 <= tx < tx1`, `tz0 <= tz < tz1`. */
export interface IslesTrafficWindowV1 { tx0: number; tz0: number; tx1: number; tz1: number }

/** A street found on the map. `lo` and `hi` bound its width (tiles, `hi` excluded), `from` and `to` its length. */
interface Band { along: "x" | "z"; lo: number; hi: number; from: number; to: number; cuts: {at: number; other: Band; node: string}[]; major: boolean }

/** Straight runs of carriageway of each line of tiles, joined line after line into bands. `drive(a, c)` reads a tile at
 * `a` along the street and `c` across it. A band keeps the length all its lines share, so its lanes never leave the asphalt
 * where the edge of a town is ragged. */
function bandsOf(along: "x" | "z", a0: number, a1: number, c0: number, c1: number, drive: (a: number, c: number) => boolean, rules: IslesTrafficMapRulesV1): Band[] {
  const done: Band[] = [];
  let open: Band[] = [];
  for (let c = c0; c <= c1; c++) {
    const next: Band[] = [];
    for (let a = a0; c < c1 && a < a1; a++) {
      if (!drive(a, c)) continue;
      const start = a;
      while (a < a1 && drive(a, c)) a++;
      if (a - start < rules.minRunTiles) continue;
      const band = open.find(item => item.hi === c && Math.min(item.to, a) - Math.max(item.from, start) >= rules.minRunTiles);
      if (band) { band.hi = c + 1; band.from = Math.max(band.from, start); band.to = Math.min(band.to, a); open.splice(open.indexOf(band), 1); next.push(band); }
      else next.push({along, lo: c, hi: c + 1, from: start, to: a, cuts: [], major: false});
    }
    done.push(...open);
    open = next;
  }
  return done.filter(band => band.hi - band.lo <= rules.maxWidthTiles);
}

/** Reads the streets of a window of the map into a graph source (see the header). The node ids are made of the tile of the
 * junction, so the same junction keeps its id from one window to the next. */
export function islesTrafficGraphFromMapV1(map: Pick<IslesMapV1, "tileMeters" | "sample">, window: IslesTrafficWindowV1, rules: IslesTrafficMapReadRulesV1): IslesTrafficGraphSourceV1 {
  const M = rules.map, tile = map.tileMeters, wide = window.tx1 - window.tx0, deep = window.tz1 - window.tz0;
  if (!map.sample || wide <= 0 || deep <= 0) return {nodes: [], segments: []};
  const marks = new Uint8Array(wide * deep), props = new Uint8Array(wide * deep);
  for (let tz = 0; tz < deep; tz++) for (let tx = 0; tx < wide; tx++) {
    const read = map.sample(window.tx0 + tx, window.tz0 + tz) as {mark?: number; prop?: unknown};
    marks[tz * wide + tx] = read.mark ?? 0;
    if (read.prop) props[tz * wide + tx] = 1;
  }
  const markAt = (tx: number, tz: number) => tx < 0 || tz < 0 || tx >= wide || tz >= deep ? 0 : marks[tz * wide + tx];
  const drive = (tx: number, tz: number) => { const mark = markAt(tx, tz); return mark === 2 || mark === 3 || mark === 4; };
  const rows = bandsOf("x", 0, wide, 0, deep, (a, c) => drive(a, c), M), columns = bandsOf("z", 0, deep, 0, wide, (a, c) => drive(c, a), M);
  const metres = (band: Band) => (band.hi - band.lo) * tile, middle = (band: Band) => (band.lo + band.hi) / 2;
  /** World point of a place `a` tiles along a band (window tiles), on its middle line. */
  const world = (band: Band, a: number) => band.along === "x" ? {x: (window.tx0 + a) * tile, z: (window.tz0 + middle(band)) * tile} : {x: (window.tx0 + middle(band)) * tile, z: (window.tz0 + a) * tile};
  const nodes = new Map<string, IslesTrafficNodeSourceV1>();
  const nodeAt = (band: Band, a: number, more: Partial<IslesTrafficNodeSourceV1>): string => {
    const at = world(band, a), id = "j" + Math.round(at.x / tile) + ":" + Math.round(at.z / tile);
    if (!nodes.has(id)) nodes.set(id, {id, x: at.x, z: at.z, ...more});
    return id;
  };
  for (const row of rows) for (const column of columns) {
    if (column.lo >= row.to || column.hi <= row.from || row.lo >= column.to || row.hi <= column.from) continue;
    const narrow = Math.min(metres(row), metres(column)), gap = metres(row) - metres(column);
    const control: IslesTrafficControlV1 = narrow >= M.signalMinWidthMeters ? "feux" : Math.abs(gap) >= M.yieldWidthGapMeters ? "cedez" : "droite";
    if (control === "cedez") (gap > 0 ? row : column).major = true;
    const node = nodeAt(row, middle(column), {control});
    row.cuts.push({at: middle(column), other: column, node});
    column.cuts.push({at: middle(row), other: row, node});
  }
  const speedOf = (width: number) => M.speedKmhByWidth.reduce((best, [from, kmh]) => width >= from ? kmh : best, M.speedKmhByWidth[0]?.[1] ?? 30);
  const segments: IslesTrafficSegmentSourceV1[] = [];
  for (const band of [...rows, ...columns]) {
    band.cuts.sort((p, q) => p.at - q.at);
    // A street alone in the window is kept only when it is long (a road that crosses the window).
    if (!band.cuts.length && band.to - band.from < 3 * M.minRunTiles) continue;
    const limit = band.along === "x" ? wide : deep, stops: {at: number; node: string}[] = band.cuts.map(cut => ({at: cut.at, node: cut.node}));
    const first = stops[0]?.at ?? band.to, last = stops[stops.length - 1]?.at ?? band.from, half = (band.hi - band.lo) / 2;
    if (first - band.from >= M.endMinTiles + half) stops.unshift({at: band.from, node: nodeAt(band, band.from, {gate: band.from <= M.gateMarginTiles})});
    if (band.to - last >= M.endMinTiles + half) stops.push({at: band.to, node: nodeAt(band, band.to, {gate: limit - band.to <= M.gateMarginTiles})});
    const width = metres(band), kerbParking = width >= M.parkMinWidthMeters;
    /** A tile of the band: `a` along, `c` across (window tiles). */
    const read = (a: number, c: number, from: Uint8Array) => { const tx = band.along === "x" ? a : c, tz = band.along === "x" ? c : a; return tx < 0 || tz < 0 || tx >= wide || tz >= deep ? 0 : from[tz * wide + tx]; };
    // The right of a lane (islesTrafficRoadV1): heading +x keeps to -z, heading +z keeps to +x, times keepSide.
    const kerbOf = (side: "ab" | "ba") => ((band.along === "x") === (side === "ab")) === (rules.keepSide >= 0) ? band.lo : band.hi - 1;
    for (let i = 0; i + 1 < stops.length; i++) {
      const a = stops[i], b = stops[i + 1], length = (b.at - a.at) * tile;
      if (a.node === b.node || length <= 0) continue;
      const crossings: number[] = [];
      for (let t = Math.ceil(a.at); t < Math.floor(b.at); t++) {
        let painted = false;
        for (let c = band.lo; c < band.hi && !painted; c++) painted = read(t, c, marks) === 2;
        if (!painted) continue;
        const start = t;
        while (t + 1 < Math.floor(b.at) && Array.from({length: band.hi - band.lo}, (_, k) => read(t + 1, band.lo + k, marks)).includes(2)) t++;
        crossings.push(((start + t + 1) / 2 - a.at) * tile);
      }
      const places: IslesTrafficPlaceSourceV1[] = [];
      if (kerbParking) for (const side of ["ab", "ba"] as const) {
        for (let at = rules.parking.placeLengthMeters; at < length; at += rules.parking.placeLengthMeters) {
          // The place lies behind `at`: no prop may stand on the kerb tiles it covers.
          const dir = side === "ab" ? 1 : -1, head = a.at + at / tile, tail = head - dir * rules.parking.placeLengthMeters / tile;
          let taken = false;
          for (let t = Math.floor(Math.min(head, tail)); t <= Math.floor(Math.max(head, tail) - 1e-9) && !taken; t++) taken = read(t, kerbOf(side), props) === 1 || read(t, kerbOf(side), marks) !== 3;
          if (!taken) places.push({at, side, kind: "créneau"});
        }
      }
      segments.push({id: a.node + "-" + b.node, a: a.node, b: b.node, street: (band.along === "x" ? "rue-z" : "rue-x") + (window[band.along === "x" ? "tz0" : "tx0"] + band.lo),
        width, speedLimit: speedOf(width), major: band.major, kerbParking, crossings, places});
    }
  }
  const used = new Set(segments.flatMap(segment => [segment.a, segment.b]));
  return {nodes: [...nodes.values()].filter(node => used.has(node.id)), segments};
}
