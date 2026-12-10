
export * from "/workspace/scratch/da24e726fdf1/yautja-v273/node_modules/three/build/three.module.js";
import {CanvasTexture as ActualCanvasTexture, WebGLRenderer as ActualRenderer} from "/workspace/scratch/da24e726fdf1/yautja-v273/node_modules/three/build/three.module.js";
const key = Symbol.for("isles-optics-upload-v273");
const observation = globalThis[key] = {textures: [], uniforms: new WeakMap(), renderCalls: 0};
const wrapped = new WeakSet();
export class CanvasTexture extends ActualCanvasTexture {
  constructor(...args) {
    super(...args);
    const record = {texture: this, initialVersion: this.version, updates: 0, disposed: 0, updatedVersions: []};
    observation.textures.push(record);
    const previous = this.onUpdate;
    this.onUpdate = function(...values) {
      record.updates++; record.updatedVersions.push(this.version);
      if (previous) return Reflect.apply(previous, this, values);
    };
    this.addEventListener("dispose", () => {record.disposed++;});
  }
}
export class WebGLRenderer extends ActualRenderer {
  constructor(...args) {
    super(...args);
    const actualRender = this.render;
    this.render = (...values) => {
      const [scene, camera] = values;
      scene.traverse(node => {
        if (node.name !== "native-modular-hunter" || !node.isMesh) return;
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          if (wrapped.has(material)) continue;
          wrapped.add(material);
          const previous = material.onBeforeCompile;
          material.onBeforeCompile = function(shader, renderer) {
            Reflect.apply(previous, this, [shader, renderer]);
            observation.uniforms.set(material, shader.uniforms);
          };
        }
      });
      const result = Reflect.apply(actualRender, this, values);
      observation.renderCalls++; Object.assign(observation, {renderer: this, scene, camera});
      return result;
    };
  }
}