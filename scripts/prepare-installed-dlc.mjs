/** Prepare the selected releases for the local web game and the desktop build. */
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
export function installedDlcPreparationSteps(root = projectRoot, hosted = process.env.VERCEL === "1") {
  // The hosted build keeps the existing local/PC-only campaign policy. Runtime
  // descriptors must not advertise players whose source packages are omitted.
  const steps = [
    ["prey", "dlc/prey-2022/tools/prepare-runtime.mjs"],
    ["film-archives", "scripts/prepare-archive-dlc-runtime.mjs"],
    ["pit-packs", "scripts/prepare-pit-dlc-packs.mjs"],
  ];
  return steps.filter(([id]) => !hosted || id === "pit-packs")
    .map(([id, path]) => ({ id, command: process.execPath, args: [resolve(root, path)] }));
}

export function prepareInstalledDlc({ root = projectRoot, hosted = process.env.VERCEL === "1", spawn = spawnSync, log = console.log } = {}) {
  const steps = installedDlcPreparationSteps(root, hosted);
  if (hosted) log("[DLC] Hosted build: PIT packs prepared; local campaign players remain excluded.");
  for (const step of steps) {
    log("[DLC] " + step.id);
    const result = spawn(step.command, step.args, { cwd: root, stdio: "inherit", shell: false });
    if (result.error || result.signal || result.status !== 0) {
      return { ok: false, step: step.id, exitCode: Number.isInteger(result.status) && result.status > 0 ? result.status : 1 };
    }
  }
  return { ok: true, step: null, exitCode: 0 };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = prepareInstalledDlc().exitCode;
}
