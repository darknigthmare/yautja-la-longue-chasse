/** Focused check of the actual campaign host. This does not claim the full
 * Next/React compiler lint, whose analysis exceeds the available heap on this
 * 700 KB component. The repository ESLint configuration remains unchanged. */
import { ESLint } from "eslint";
import tsParser from "@typescript-eslint/parser";
import reactHooks from "eslint-plugin-react-hooks";
import nextPlugin from "@next/eslint-plugin-next";

const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: [{
  files: ["app/game/GameClient.tsx"],
  languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 2022, sourceType: "module", ecmaFeatures: { jsx: true } } },
  // Preserve the host's unrelated file-level image-rule directive without
  // treating this focused run as an audit of those image elements.
  plugins: { "react-hooks": reactHooks, "@next/next": nextPlugin },
  linterOptions: { reportUnusedDisableDirectives: "off" },
  rules: { "react-hooks/rules-of-hooks": "error", "react-hooks/exhaustive-deps": "error" },
}] });
const results = await eslint.lintFiles(["app/game/GameClient.tsx"]);
const formatter = await eslint.loadFormatter("stylish");
const errors = results.reduce((sum, item) => sum + item.errorCount, 0);
const warnings = results.reduce((sum, item) => sum + item.warningCount, 0);
const formatted = formatter.format(results);
if (formatted) process.stdout.write(formatted);
process.stdout.write(JSON.stringify({ scope: "GameClient hooks order and dependencies only", files: results.length, errors, warnings }) + "\n");
process.exitCode = errors || warnings ? 1 : 0;
