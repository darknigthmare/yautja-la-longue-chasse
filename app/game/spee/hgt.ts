// HGT grid posts cover a whole degree, including all four edges. The file
// name is the south-west corner, but samples start in the north-west.
const VOID = -32768;

// Coordinates computed as whole arcseconds can round just off a post. Snap
// by less than a micrometre so an adjacent void with zero weight is ignored.
function snap(value: number) {
  const post = Math.round(value);
  return Math.abs(value - post) < 1e-9 ? post : value;
}

/** Uncompressed SRTM1 or SRTM3. Keeps a read-only view over the caller's
 * buffer. Heights are signed metres, normally relative to the EGM96 geoid. */
export function readHGT(buffer: ArrayBuffer, filename: string) {
  const match = /^([NS])(\d{2})([EW])(\d{3})\.hgt$/i.exec(filename);
  if (!match) throw new RangeError('Nom HGT attendu au format N43E007.hgt');
  const south = Number(match[2]) * (match[1].toUpperCase() === 'S' ? -1 : 1);
  const west = Number(match[4]) * (match[3].toUpperCase() === 'W' ? -1 : 1);
  if (south < -90 || south >= 90 || west < -180 || west >= 180) {
    throw new RangeError('Coordonnées de la tuile HGT hors limites');
  }
  const size = Math.sqrt(buffer.byteLength / 2);
  if (size !== 1201 && size !== 3601) {
    throw new RangeError('Fichier HGT brut attendu de 1 201 ou 3 601 points par côté');
  }

  const data = new DataView(buffer);
  const at = (col: number, row: number) => data.getInt16(2 * (row * size + col), false);
  const sample = (lat: number, lon: number) => {
    if (west === -180 && lon === 180) lon = -180;
    if (west === 179 && lon === -180) lon = 180;
    if (!(lat >= south && lat <= south + 1 && lon >= west && lon <= west + 1)) return null;
    const u = snap((lon - west) * (size - 1));
    const v = snap((south + 1 - lat) * (size - 1));
    const left = Math.floor(u), right = Math.ceil(u);
    const top = Math.floor(v), bottom = Math.ceil(v);
    const a = at(left, top), b = at(right, top), c = at(left, bottom), d = at(right, bottom);
    if (a === VOID || b === VOID || c === VOID || d === VOID) return null;
    const dx = u - left, dy = v - top;
    return (a + dx * (b - a)) * (1 - dy) + (c + dx * (d - c)) * dy;
  };
  return { sample, resolutionM: size === 1201 ? 93 : 31, id: filename.slice(0, 7).toUpperCase() };
}
