/** The film curve of the Isles at eye level: bright lights roll off instead of burning, shadows keep their depth.
 * The renderer's exposure is its strength, so that no program is ever compiled again: 0 (map, visions) leaves the picture as it was. */
import {CustomToneMapping, ShaderChunk, type Color, type WebGLRenderer} from "three";

/** Strength at eye level, and what the curve keeps of a mid grey: the same setting as the worlds in full 3D. */
export const islesFilm = {strength: 0.7, exposure: 0.6, level: 0.78} as const;

const plain = "vec3 CustomToneMapping( vec3 color ) { return color; }";
/** ACES curve in Narkowicz's fitted form, mixed by the exposure. */
export const islesFilmGlsl = `vec3 CustomToneMapping( vec3 color ) {
  vec3 x = max( color, vec3( 0. ) ) * ${islesFilm.exposure.toFixed(2)};
  return mix( color, x * ( 2.51 * x + .03 ) / ( x * ( 2.43 * x + .59 ) + .14 ) / ${islesFilm.level.toFixed(2)}, toneMappingExposure );
}`;

/** Sets the curve once on a new renderer, at rest. */
export function installIslesFilmV1(renderer: WebGLRenderer): void {
  ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(plain, islesFilmGlsl);
  renderer.toneMapping = CustomToneMapping; renderer.toneMappingExposure = 0;
}

/** The same curve on a linear colour. three lays the haze after the curve: its colour takes it here, or the horizon would part from the sky. */
export function filmIslesColorV1(color: Color, strength: number): Color {
  const roll = (value: number) => {
    const x = Math.max(0, value) * islesFilm.exposure;
    return value + (x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14) / islesFilm.level - value) * strength;
  };
  return color.setRGB(roll(color.r), roll(color.g), roll(color.b));
}
