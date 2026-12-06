import { writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
const C = homeworldSceneSsrV78().load("app/game/BlackGodEpilogueV222.tsx");
const S = homeworldSceneSsrV78().load("app/game/systems/originProloguesV219.ts");
const initialRun = ["right", "right", "act"].reduce(S.prologueActV219, S.prologueStartV219("R2-M060-transmettre", "A"));
const html = renderToStaticMarkup(createElement(C.default, { gesture: "transmettre", initialRun }));
writeFileSync(process.argv[2] ?? "/tmp/arena.html", "<html><body style='background:#0d1114;color:#dfe8ea;font:14px sans-serif;padding:16px;max-width:860px'>" + html + "</body></html>");
