import { writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
const P = homeworldSceneSsrV78().load("app/game/OriginCompanionsPanelO6M27.tsx");
const origin = { version: 1, originId: "O6", source: "creation", transitions: {}, relations: {}, consumed: ["O6-M27:step:yena"] };
const html = renderToStaticMarkup(createElement(P.default, { origin, eliteReached: true, disabled: false, onAction: () => ({ ok: true, message: "" }) }));
writeFileSync(process.argv[2] ?? "/tmp/arena.html", "<html><body style='background:#0d1114;color:#dfe8ea;font:14px sans-serif;padding:16px'>" + html + "</body></html>");
