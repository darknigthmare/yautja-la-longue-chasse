/** Original low-poly costumes for the two Isles principals. Each moving
 * joint gets one indexed, vertex-coloured mesh, including all its details. */
import {BufferGeometry, Color, Float32BufferAttribute, Mesh, Vector3, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping,
  type Group, type Material, type MeshLambertMaterial, type Texture} from "three";

export type Triple = [number, number, number];
type Ring = [y: number, xRadius: number, zRadius: number, forward?: number];
const alloy = new Set(["#9c7846", "#c9b27a", "#8c9290", "#585c60", "#962f3f", "#d5d9d4"]);
const bevel = [[-.78, 1], [.78, 1], [1, .74], [1, -.74], [.78, -1], [-.78, -1], [-1, -.74], [-1, .74]];

export class IslesBossSculptV1 {
  private positions: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private tint = new Color();
  private alloy: number[] = [];
  private isMetal = 0;
  private vertex(x: number, y: number, z: number, light: number) {
    this.positions.push(x, y, z); this.alloy.push(this.isMetal);
    this.colors.push(this.tint.r * light, this.tint.g * light, this.tint.b * light);
  }

  private join(first: number, n: number, levels: number) {
    for (let j = 0; j < levels - 1; j++) for (let i = 0; i < n; i++) {
      const a = first + j * n + i, b = first + j * n + (i + 1) % n;
      this.indices.push(a, b, b + n, a, b + n, a + n);
    }
    const last = first + (levels - 1) * n;
    for (let i = 1; i < n - 1; i++) this.indices.push(first, first + i + 1, first + i, last, last + i, last + i + 1);
  }

  /** Horizontal cross sections, from soles upward. A negative count makes
   * a chamfered rectangular section for plate edges and fabric pouches. */
  shell(color: string, x: number, z: number, rings: Ring[], count = 12) {
    const first = this.positions.length / 3, n = count < 0 ? bevel.length : count;
    this.tint.set(color); this.isMetal = alloy.has(color) ? 1 : 0;
    for (let j = 0; j < rings.length; j++) {
      const [y, w, d, offset = 0] = rings[j];
      for (let i = 0; i < n; i++) {
        const a = i * 2 * Math.PI / n;
        const u = count < 0 ? bevel[i][0] : Math.sin(a), v = count < 0 ? bevel[i][1] : Math.cos(a);
        this.vertex(x + u * w, y, z + offset + v * d, (.7 + .48 * j / (rings.length - 1)) * (i % 3 === 0 ? 1.05 : .98));
      }
    }
    this.join(first, n, rings.length);
  }

  plate(color: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    const a = w / 2, b = h / 2, c = d / 2, lip = Math.min(.012, b * .38);
    this.shell(color, x, z, [[y - b, a * .88, c * .82], [y - b + lip, a, c],
      [y + b - lip, a, c], [y + b, a * .88, c * .82]], -1);
  }

  oval(color: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.shell(color, x, z, [[y - h, w * .17, d * .17], [y - h * .62, w * .81, d * .81], [y, w, d],
      [y + h * .62, w * .81, d * .81], [y + h, w * .17, d * .17]], 10);
  }

  trim(color: string, from: Triple, to: Triple, radius: number, end = radius) {
    const first = this.positions.length / 3;
    const axis = new Vector3().fromArray(to).sub(new Vector3().fromArray(from)).normalize();
    const u = new Vector3().crossVectors(axis, Math.abs(axis.x) < .9 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1)).normalize();
    const v = new Vector3().crossVectors(axis, u);
    this.tint.set(color); this.isMetal = alloy.has(color) ? 1 : 0;
    for (const p of [from, to]) for (let i = 0; i < 8; i++) {
      const r = p === from ? radius : end;
      const a = r * Math.cos(i * Math.PI / 4), b = r * Math.sin(i * Math.PI / 4);
      this.vertex(p[0] + a * u.x + b * v.x, p[1] + a * u.y + b * v.y, p[2] + a * u.z + b * v.z, i % 2 ? .93 : 1.08);
    }
    this.join(first, 8, 2);
  }

  mesh(parent: Group, material: Material, name: string) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("islesAlloy", new Float32BufferAttribute(this.alloy, 1));
    geometry.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices); geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, material);
    mesh.name = name; mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
}

/** Tileable linear wear masks, generated once per scene containing a boss.
 * The pattern follows each joint, including the inside of a moving elbow. */
export function islesCostumeTextureV1() {
  const size = 128, bytes = new Uint8Array(size * size * 4);
  let seed = 0xedb88320;
  for (let i = 0; i < bytes.length; i++) {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; bytes[i] = seed >>> 24;
  }
  const map = new DataTexture(bytes, size, size);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.minFilter = LinearMipmapLinearFilter; map.magFilter = LinearFilter;
  map.generateMipmaps = true; map.needsUpdate = true;
  return map;
}

export function islesCostumeFinishV1(material: MeshLambertMaterial, noise: Texture) {
  const original = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "-boss-costume";
  material.onBeforeCompile = function(shader, renderer) {
    original.call(this, shader, renderer);
    shader.uniforms.uCostumeGrain = {value: noise};
    shader.vertexShader = "attribute float islesAlloy; varying vec4 vCostume;\n"
      + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vCostume = vec4(position, islesAlloy);");
    shader.fragmentShader = "uniform sampler2D uCostumeGrain; varying vec4 vCostume;\n" + shader.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec2 weave = vCostume.xy + vCostume.z * vec2(.57,.74);
        vec4 grit = texture2D(uCostumeGrain, weave * 2.85);
        vec4 coarse = texture2D(uCostumeGrain, weave * .37);
        vec2 scores = texture2D(uCostumeGrain, weave * vec2(.92,3.8)).rg;
        float wear = vCostume.w * smoothstep(.60,.88,coarse.g*.58+scores.g*.42);
        diffuseColor.rgb *= max(.24, .99 + (coarse.r-.5)*.81 + (grit.g-.5)*.94 + (grit.b-.5)*.37);
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.54,.50,.42),wear*.62);`)
      .replace("#include <opaque_fragment>", `
        // Specular glints on abraded plate edges, with a much softer rim
        // over fabric. Keep the existing spectral conversion and fog.
        vec3 eye = normalize(vViewPosition);
        vec3 bumped = normalize(normal + vec3(grit.gb-.5,coarse.b-.5)*.25);
        float rim = pow(1.-clamp(dot(eye, bumped),0.,1.),2.2);
        float glint = pow(max(dot(bumped, normalize(eye + vec3(-.48,.78,.28))),0.),14.);
        vec3 bounce = reflectedLight.indirectDiffuse + reflectedLight.directDiffuse;
        float level = clamp(max(max(bounce.r,bounce.g),bounce.b)*4.,0.,1.);
        outgoingLight += vec3(.96,.93,.84) * level * (.07+vCostume.w*.36) * (rim + glint*.63);
        #include <opaque_fragment>`);
  };
  return material;
}
