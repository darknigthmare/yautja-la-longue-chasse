import * as T from 'three';
import type { Panels } from './Panels';

// Patine en coordonnées locales, y compris sur les pièces mobiles. Aucun
// sampler, aucune passe supplémentaire. Atténuer le grain sous le pixel.
export const patina: T.MeshStandardMaterial['onBeforeCompile'] = shader => {
  shader.vertexShader = 'varying vec3 metalPoint;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    metalPoint = position;`);
  shader.fragmentShader = `
    varying vec3 metalPoint;
    float fleck(vec3 cell) {
      vec3 p = fract(floor(cell) * vec3(.1031, .1099, .1177));
      p += dot(p, p.yzx + 31.71);
      return fract((p.x + p.z) * p.y);
    }
  ` + shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    float pixel = length(fwidth(metalPoint));
    float grain = (fleck(metalPoint * 36.) - .5) * (1. - smoothstep(.038, .115, pixel));
    float wear = (fleck(metalPoint * vec3(120., 114., 48.)) - .5) * (1. - smoothstep(.016, .055, pixel));
    diffuseColor.rgb *= .83 + .66 * grain + .45 * wear;
  `).replace('#include <roughnessmap_fragment>', `
    #include <roughnessmap_fragment>
    roughnessFactor = clamp(roughnessFactor - .21 * grain - .12 * wear, .32, .79);`);
};

type XYZ = [number, number, number];
export type Surface = (u: number, v: number, relief: number) => XYZ;
const { sin, cos, PI } = Math;

/** Grille orientée du nez vers l'arrière (u), de la crête vers le ventre (v).
 * Calculer les normales sur la grille indexée AVANT la mise en lot de Panels :
 * elles sont continues à l'intérieur d'une tôle, jamais entre deux tôles. */
export function patch(side: number, rows: number, cols: number, surface: Surface, tint?: T.Color,
  shade?: (u: number, v: number) => number) {
  const vertices: number[] = [], indices: number[] = [], colors: number[] = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const u = i / rows, v = j / cols;
    const [x, y, z] = surface(u, v, 0);
    vertices.push(side * x, y, z);
    if (shade && tint) {
      const light = shade(u, v);
      colors.push(tint.r * light, tint.g * light, tint.b * light);
    }
    if (!i || !j) continue;
    const d = i * (cols + 1) + j, a = d - cols - 2;
    if (side > 0) indices.push(a, d - 1, d, a, d, a + 1);
    else indices.push(a, d, d - 1, a, a + 1, d);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  if (colors.length) geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Peau, tuiles à bord rabattu et filets affleurants d'un même joint rigide. */
export function plating(batch: Panels, side: number) {
  function sheet(color: number, rows: number, cols: number, face: Surface, lit = false) {
    batch.add(patch(side, rows, cols, face), color, 0, 0, 0, lit);
  }

  function tile(color: number, rows: number, cols: number, rise: number, face: Surface) {
    // Deux rangées de plus pour le chanfrein : un fond oxydé, un filet poli,
    // puis le champ plus mat. Variation déterministe identique à bâbord/tribord.
    const [x, , z] = face(.5, .5, 0);
    const age = 13 * z + 7 * x;
    const pigment = new T.Color(color).multiplyScalar(.96 + .14 * cos(age));
    function bevel(t: number, n: number) {
      if (t === 0 || t === 1) return t;
      const a = (t * (n + 2) - 1) / n;
      return .033 + .934 * (a - .09 * sin(2 * PI * a));
    }
    const border = (u: number, v: number) => u === 0 || u === 1 || v === 0 || v === 1;
    const geo = patch(side, rows + 2, cols + 2, (u, v) => {
      const relief = border(u, v) ? .02 : .82 + .18 * sin(PI * u) * sin(PI * v);
      return face(bevel(u, rows), bevel(v, cols), rise * relief);
    }, pigment, (u, v) => {
      if (border(u, v)) return .26;
      const rim = Math.min(u * (rows + 2), v * (cols + 2), (1 - u) * (rows + 2), (1 - v) * (cols + 2));
      return (rim < 1.01 ? 1.63 : .74) + .165 * sin(27 * u + age) * cos(16 * v - age);
    });
    batch.add(geo, color, 0, 0, 0);
  }
  return { sheet, tile };
}
