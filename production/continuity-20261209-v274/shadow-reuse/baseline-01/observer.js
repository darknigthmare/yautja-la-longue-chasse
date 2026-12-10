
export * from "/workspace/scratch/da24e726fdf1/yautja-v273/node_modules/three/build/three.module.js";
import {CanvasTexture as ActualCanvasTexture, WebGLRenderer as ActualRenderer} from "/workspace/scratch/da24e726fdf1/yautja-v273/node_modules/three/build/three.module.js";
const observation = globalThis[Symbol.for("isles-shadow-reuse-v274")] = {
  textures: [], uniforms: new WeakMap(), passes: [], afterPass: null
};
const compiled = new WeakSet(), shadowLights = new WeakSet();
export class CanvasTexture extends ActualCanvasTexture {
  constructor(...args) {
    super(...args);
    const record = {texture: this, updates: 0, disposed: 0}; observation.textures.push(record);
    const previous = this.onUpdate;
    this.onUpdate = function(...values) {record.updates++; if (previous) return Reflect.apply(previous, this, values);};
    this.addEventListener("dispose", () => {record.disposed++;});
  }
}
export class WebGLRenderer extends ActualRenderer {
  constructor(...args) {
    super(...args); observation.renderer = this;
    let active = null, inShadow = 0;
    const actualShadow = this.shadowMap.render, actualDirect = this.renderBufferDirect, actualRender = this.render;
    this.shadowMap.render = (...values) => {
      if (active) active.shadowCalls++; inShadow++;
      try {return Reflect.apply(actualShadow, this.shadowMap, values);} finally {inShadow--;}
    };
    this.renderBufferDirect = (...values) => {
      if (active && inShadow) {
        active.shadowDraws++;
        const object = values[4], name = object.name || object.type;
        active.shadowObjects[name] = (active.shadowObjects[name] || 0) + 1;
      }
      return Reflect.apply(actualDirect, this, values);
    };
    this.render = (...values) => {
      const [scene, camera] = values, target = this.getRenderTarget();
      Object.assign(observation, {renderer: this, scene, camera});
      if (target) observation.backgroundTarget = target;
      scene.traverse(node => {
        if (node.isLight && node.castShadow && node.shadow && !shadowLights.has(node.shadow)) {
          shadowLights.add(node.shadow);
          const previous = node.shadow.updateMatrices;
          node.shadow.updateMatrices = function(...args) {
            if (active && inShadow) active.shadowUpdates++;
            return Reflect.apply(previous, this, args);
          };
        }
        if (node.name !== "native-modular-hunter" || !node.isMesh) return;
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          if (compiled.has(material)) continue; compiled.add(material);
          const previous = material.onBeforeCompile;
          material.onBeforeCompile = function(shader, renderer) {
            Reflect.apply(previous, this, [shader, renderer]); observation.uniforms.set(material, shader.uniforms);
          };
        }
      });
      const parent = active;
      const pass = active = {target: target ? "background" : "main", shadowCalls: 0, shadowUpdates: 0, shadowDraws: 0,
        shadowObjects: {}, calls: 0, triangles: 0, autoBefore: this.shadowMap.autoUpdate, needsBefore: this.shadowMap.needsUpdate};
      let completed = false;
      try {const result = Reflect.apply(actualRender, this, values); completed = true; return result;}
      catch (error) {pass.error = String(error.message || error); throw error;}
      finally {
        if (completed) {pass.calls = this.info.render.calls; pass.triangles = this.info.render.triangles;}
        pass.autoAfter = this.shadowMap.autoUpdate; pass.needsAfter = this.shadowMap.needsUpdate;
        observation.passes.push(pass); active = parent;
        if (completed && observation.afterPass) observation.afterPass(pass);
      }
    };
  }
}