import {Cache, type Material, type Object3D, type Texture} from "three";

type ResourceKind = "geometry" | "material" | "texture" | "skeleton" | "object" | "shadow" | "target" | "image" | "other";
type Disposable = {dispose(): void};
type Entry = {count: number; kind: ResourceKind; release(): void};

export interface IslesResourceScopeV270 {
  readonly closed: boolean;
  own<T extends Disposable>(resource: T, kind?: ResourceKind): T;
  texture<T extends Texture>(texture: T): T;
  material<T extends Material>(material: T): T;
  /** References of a model clone are retained too: its template and other clones
   * remain valid until their own scopes release the same geometry or texture. */
  tree<T extends Object3D>(root: T): T;
  dispose(): void;
}

/** Scene-local reference ownership. Scope closure releases only the resources
 * for which it held a reference; common templates and streamed shapes keep theirs. */
export function createIslesRenderResourcesV270() {
  const entries = new Map<object, Entry>(), released = new WeakSet<object>();
  const scopes = new Set<IslesResourceScopeV270>();
  const disposedByKind: Partial<Record<ResourceKind, number>> = {};
  let closed = false;
  const disposeEntry = (resource: object, entry: Entry) => {
    if (released.has(resource)) return;
    released.add(resource);
    disposedByKind[entry.kind] = (disposedByKind[entry.kind] ?? 0) + 1;
    entry.release();
  };
  const makeScope = (): IslesResourceScopeV270 => {
    const owned = new Set<object>();
    let retired = closed;
    const retain = (resource: object, kind: ResourceKind, release: () => void) => {
      if (owned.has(resource)) return;
      if (closed || retired) {
        // A late decoder may still resolve after its scene has gone. Do not retain
        // it, or release a resource still owned by another live scope.
        if (!entries.has(resource)) disposeEntry(resource, {count: 0, kind, release});
        return;
      }
      if (released.has(resource)) throw new Error("An Isles resource was reused after its final release");
      owned.add(resource);
      const current = entries.get(resource);
      if (current) current.count++;
      else entries.set(resource, {count: 1, kind, release});
    };
    const image = (value: unknown) => {
      if (Array.isArray(value)) { value.forEach(image); return; }
      // The project's loader uses a private, scene-local GLTF cache. A global
      // Three image cache, if enabled elsewhere, owns its bitmaps independently.
      if (!Cache.enabled && typeof ImageBitmap !== "undefined" && value instanceof ImageBitmap) {
        retain(value, "image", () => value.close());
      }
    };
    const scope: IslesResourceScopeV270 = {
      get closed() { return retired || closed; },
      own(resource, kind = "other") { retain(resource, kind, () => resource.dispose()); return resource; },
      texture(texture) { scope.own(texture, "texture"); image(texture.image); return texture; },
      material(material) {
        scope.own(material, "material");
        const textureValue = (value: unknown) => {
          if (Array.isArray(value)) value.forEach(textureValue);
          else if (value && typeof value === "object" && (value as Texture).isTexture) scope.texture(value as Texture);
        };
        Object.values(material).forEach(textureValue);
        const uniforms = (material as Material & {uniforms?: Record<string, {value: unknown}>}).uniforms;
        if (uniforms) for (const uniform of Object.values(uniforms)) textureValue(uniform.value);
        return material;
      },
      tree(root) {
        root.traverse(node => {
          const object = node as Object3D & {geometry?: Disposable; material?: Material | Material[]; skeleton?: Disposable};
          // Object3D.dispose releases per-instance attributes in the installed
          // Three version; light subclasses also own their shadow render targets.
          // Shared geometry/material/texture remain separate references below.
          scope.own(object, "object");
          if (object.geometry) scope.own(object.geometry, "geometry");
          if (object.material) for (const material of Array.isArray(object.material) ? object.material : [object.material]) scope.material(material);
          if (object.skeleton) scope.own(object.skeleton, "skeleton");
        });
        return root;
      },
      dispose() {
        if (retired) return;
        retired = true; scopes.delete(scope);
        for (const resource of owned) {
          const entry = entries.get(resource);
          if (entry && --entry.count === 0) { entries.delete(resource); disposeEntry(resource, entry); }
        }
        owned.clear();
      },
    };
    if (!closed) scopes.add(scope);
    return scope;
  };
  return {
    scope: makeScope,
    stats() {
      const liveByKind: Partial<Record<ResourceKind, number>> = {};
      for (const entry of entries.values()) liveByKind[entry.kind] = (liveByKind[entry.kind] ?? 0) + 1;
      return {closed, scopes: scopes.size, resources: entries.size, liveByKind, disposedByKind: {...disposedByKind}};
    },
    dispose() {
      if (closed) return;
      closed = true;
      for (const scope of [...scopes]) scope.dispose();
    },
  };
}

type ModelAsset = {scene: Object3D; scenes?: Object3D[]};

/** True for the `AbortError` a fetch (or three's FileLoader) rejects with when its signal aborts.
 * @example isIslesAbortErrorV270(new DOMException("aborted", "AbortError")) // true */
export function isIslesAbortErrorV270(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as {name?: unknown}).name === "AbortError";
}

/** Read bundled GLBs into a complete, scene-owned buffer before decoding.
 * Three's shared streaming loader remains available for external references.
 * Cache ownership and the single abort retry stay with createIslesModelCacheV270. */
export async function loadIslesModelV270<T>(url: string, loader: {
  loadAsync(url: string): Promise<T>;
  parseAsync(data: ArrayBuffer, path: string): Promise<T>;
}, request: typeof fetch = fetch): Promise<T> {
  const directory = "/game/isles/models/";
  if (!url.startsWith(directory) || !url.endsWith(".glb")) return loader.loadAsync(url);
  const response = await request(url);
  if (!response.ok) throw new Error("GLB " + response.status + " " + url);
  const bytes = await response.arrayBuffer();
  const header = new DataView(bytes);
  if (bytes.byteLength < 12 || header.getUint32(0, true) !== 0x46546c67 ||
      header.getUint32(4, true) !== 2 || header.getUint32(8, true) !== bytes.byteLength)
    throw new Error("Invalid GLB header or length for " + url);
  return loader.parseAsync(bytes, url.slice(0, url.lastIndexOf("/") + 1));
}

/** Loaded templates own shared GPU resources until the cache closes. A bind is
 * admitted only while the entity scope is live, before any model clone is made. */
export function createIslesModelCacheV270<T extends ModelAsset>(load: (url: string) => Promise<T>, resources: ReturnType<typeof createIslesRenderResourcesV270>) {
  const templates = resources.scope(), pending = new Map<string, Promise<T | null>>();
  let closed = false;
  const get = (url: string): Promise<T | null> => {
    if (closed || templates.closed) return Promise.resolve(null);
    let result = pending.get(url);
    if (!result) {
      // three's FileLoader merges same-URL requests across every loader and ties the
      // fetch to the manager that started it, so another scene's teardown can abort
      // a download this live cache is waiting on. Retry such an abort once.
      const attempt = () => closed || templates.closed ? null : load(url);
      result = Promise.resolve().then(attempt).catch((error: unknown) => {
        if (isIslesAbortErrorV270(error) && !closed && !templates.closed) return attempt();
        throw error;
      }).then(asset => {
        if (!asset) return null;
        for (const root of new Set([asset.scene, ...(asset.scenes ?? [])])) templates.tree(root);
        return closed || templates.closed ? null : asset;
      }, () => null);
      pending.set(url, result);
    }
    return result;
  };
  return {
    load: get,
    async bind(url: string, runUrl: string | undefined, entity: IslesResourceScopeV270, attach: (asset: T, run: T | null) => void): Promise<boolean> {
      if (closed || entity.closed) return false;
      const [asset, run] = await Promise.all([get(url), runUrl ? get(runUrl) : Promise.resolve(null)]);
      if (!asset || closed || templates.closed || entity.closed) return false;
      attach(asset, run);
      return true;
    },
    dispose() { if (closed) return; closed = true; pending.clear(); templates.dispose(); },
  };
}
