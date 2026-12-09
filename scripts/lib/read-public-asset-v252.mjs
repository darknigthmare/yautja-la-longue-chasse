/** Read exact public bytes in a sparse checkout; no extraction or resident cache. */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { relative, resolve, sep } from "node:path";

export function readPublicAssetV252(root, pathname) {
  const publicRoot = resolve(root, "public");
  let path;
  try { path = resolve(publicRoot, "." + decodeURIComponent(pathname)); } catch { return null; }
  if (!path.startsWith(publicRoot + sep)) return null;
  if (existsSync(path)) return readFileSync(path);
  try {
    return execFileSync("git", ["show", `HEAD:${relative(root, path).split(sep).join("/")}`],
      { cwd: root, maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
  } catch { return null; }
}
