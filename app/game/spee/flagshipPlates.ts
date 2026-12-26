import * as T from 'three';
import type { Panels } from './Panels';
import { MATTER_GLSL, matterShade, matterTexture, sheen } from './matter';

// Patine en coordonnées locales, y compris sur les pièces mobiles. La même couche de
// métal battu est lue à trois tailles : la tôle vue de loin, puis ses bosses, puis ses rayures.
export const patina: T.MeshStandardMaterial['onBeforeCompile'] = shader => {
  shader.uniforms.mMap = {value: matterTexture()};
  shader.vertexShader = 'varying vec3 metalPoint, metalOut;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    metalPoint = position; metalOut = normal;`);
  shader.fragmentShader = `
    varying vec3 metalPoint, metalOut;
    float metalCave, metalRub;
    ${MATTER_GLSL}
  ` + shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    vec3 metalFace = normalize(metalOut);
    vec4 plate = mLook(metalPoint, metalFace, 2., .045, 1.6), dents = mLook(metalPoint.yzx + .3, metalFace.yzx, 2., .27, .8), lines = mLook(metalPoint, metalFace, 2., 1.4, .22);
    metalCave = smoothstep(.36, .74, plate.z * .3 + dents.z * .45 + lines.z * .25);
    metalRub = plate.w * .4 + dents.w * .35 + lines.w * .25 - .5;
    // La suie coule vers l'arrière et reste dans les creux ; les arêtes frottées gardent leur éclat.
    float run = mLook(metalPoint * vec3(1., 1., .16), metalFace, 2., .5, 0.).w;
    diffuseColor.rgb *= (.3 + .5 * metalCave) * (.66 + .66 * run);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.06, .048, .036), .5 * smoothstep(.56, .8, run * .5 + metalRub + .3 * (1. - metalCave)));
  `).replace('#include <roughnessmap_fragment>', `
    #include <roughnessmap_fragment>
    roughnessFactor = clamp(roughnessFactor + .75 * metalRub + .16 * (1. - metalCave), .2, .9);`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n    normal = mTilt(metalPoint, vViewPosition, normal, vec2(0.));')
    .replace('#include <emissivemap_fragment>', sheen('metalnessFactor*.8', .35, 'metalCave'))
    .replace('#include <aomap_fragment>', matterShade('mix(1., metalCave, .6)'));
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
