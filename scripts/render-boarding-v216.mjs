import { writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
const C = homeworldSceneSsrV78().load("app/game/SpaceBoardingV216.tsx");
const html = renderToStaticMarkup(createElement(C.default, { kind: "interception", onDone() {} }));
writeFileSync(process.argv[2] ?? "/tmp/arena.html", "<html><body style='background:#0d1114;color:#dfe8ea;font:14px sans-serif;padding:16px'>" + html + "</body></html>");
