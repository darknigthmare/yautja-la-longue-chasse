import vinext from "vinext";
import { defineConfig } from "vite";
import hostingConfig from "./.openai/hosting.json";
import { sites } from "./build/sites-vite-plugin";
import { gameBuildIdentity } from "./scripts/game-build-identity";

const SITE_CREATOR_PLACEHOLDER_DATABASE_ID =
  "00000000-0000-4000-8000-000000000000";

const { d1, r2 } = hostingConfig;

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";

const localBindingConfig = {
  main: "./worker/index.ts",
  compatibility_flags: ["nodejs_compat"],
  d1_databases: d1
    ? [
        {
          binding: d1,
          database_name: "site-creator-d1",
          database_id: SITE_CREATOR_PLACEHOLDER_DATABASE_ID,
        },
      ]
    : [],
  r2_buckets: r2
    ? [
        {
          binding: r2,
          bucket_name: "site-creator-r2",
        },
      ]
    : [],
};

export default defineConfig(async () => {
  // Keep Wrangler and Miniflare state project-local. These are non-secret tool
  // settings; application environment belongs in ignored `.env*` files.
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  // Wrangler snapshots its log path while the Cloudflare plugin is imported.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    define: {
      "process.env.NEXT_PUBLIC_YAUTJA_BUILD_ID": JSON.stringify(gameBuildIdentity()),
      "process.env.NEXT_PUBLIC_YAUTJA_SPEE": JSON.stringify(process.env.NEXT_PUBLIC_YAUTJA_SPEE === "1" ? "1" : "0"),
    },
    build: {
      // Preserve a pre-cleaned local output junction only when explicitly requested.
      emptyOutDir: process.env.YAUTJA_KEEP_BUILD_ROOT === "1" ? false : undefined,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: "environment-content",
                test: /app[\\/]game[\\/]environmentProp(?:RuntimeData|AvailabilityData|Catalogue|Registry)\.ts$/,
                priority: 30,
                entriesAware: true,
              },
              {
                name: "hunter-catalogue",
                test: /app[\\/]game[\\/](?:catalogueRoster|catalogueAppearance|hunterLore)\.ts$/,
                priority: 20,
                entriesAware: true,
              },
              {
                name: "game-content",
                test: /app[\\/]game[\\/](?:data|ecologyV8|enemyRosterV7|save)\.ts$/,
                priority: 10,
                entriesAware: true,
              },
            ],
          },
        },
      },
    },
    server: isCodexSeatbeltSandbox
      ? { watch: { useFsEvents: false, usePolling: true } }
      : undefined,
    plugins: [
      vinext(),
      sites(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        config: localBindingConfig,
      }),
    ],
  };
});
