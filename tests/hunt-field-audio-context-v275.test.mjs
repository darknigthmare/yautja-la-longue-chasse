import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { build } from "esbuild";
import ts from "typescript";
import { chromium } from "playwright-core";

const browserPath = process.env.CHROMIUM_PATH ?? (existsSync("/tmp/chromium") ? "/tmp/chromium" : chromium.executablePath());
test("the mounted field provider shares factories, stabilizes captures and isolates campaign owners",
  { skip: !existsSync(browserPath) && "Browser recipe requires Chromium; set CHROMIUM_PATH to run it." }, async () => {
  const fixture = `
import React,{act,memo} from 'react';
import {createRoot} from 'react-dom/client';
import {HuntFieldAudioProviderV275 as Provider,useHuntFieldAudioV275} from './app/game/HuntFieldAudioContextV275';
window.IS_REACT_ACT_ENVIRONMENT=true;
window.run=async()=>{
  let bus='campaign-a';const calls=[],renders={},values={};
  const make=kind=>()=>{calls.push({kind,bus});return {kind,bus};};
  const scene=make('scene'),vocal=make('vocal');
  const Probe=memo(function Probe({name}){const value=useHuntFieldAudioV275();renders[name]=(renders[name]??0)+1;values[name]=value;
    return <output data-host={name}>{value?.mimicryCompletedV275.join(',')??'outside'}</output>;});
  const root=createRoot(document.querySelector('main'));
  const tree=(completed,sceneFactory=scene)=><Provider createSceneAudio={sceneFactory} createYautjaVocalAudio={vocal} mimicryCompletedV275={completed}>
    <section><Probe name="first"/><div><Probe name="nested"/></div></section></Provider>;
  await act(async()=>root.render(tree(['radios-b','radios-a','radios-b','unrelated'])));
  const initial=values.first;
  const first={captures:[...initial.mimicryCompletedV275],sameAcrossDescendants:initial===values.nested,
    sameFactories:initial.createSceneAudio===scene&&initial.createYautjaVocalAudio===vocal,callsBeforeEvents:calls.length};
  await act(async()=>root.render(tree(['radios-a','radios-b'])));
  const stable={sameValue:initial===values.first,renders:{...renders}};
  await act(async()=>root.render(tree(['radios-b'])));
  const changed={newValue:initial!==values.first,captures:[...values.first.mimicryCompletedV275],renders:{...renders}};
  values.first.createSceneAudio();values.nested.createYautjaVocalAudio();
  bus='campaign-b';values.first.createSceneAudio();
  const replacement=()=>({kind:'replacement',bus:'campaign-c'});
  await act(async()=>root.render(tree(['radios-b'],replacement)));
  const refreshed={sameFactory:values.first.createSceneAudio===replacement,channel:values.first.createSceneAudio(),renders:{...renders}};
  await act(async()=>root.render(<Probe name="outside"/>));
  const outside=values.outside===null;
  await act(async()=>root.render(<><Provider createSceneAudio={scene} createYautjaVocalAudio={vocal} mimicryCompletedV275={['radios-a']}>
    <Probe name="outer"/><Provider createSceneAudio={replacement} createYautjaVocalAudio={vocal} mimicryCompletedV275={[]}><Probe name="inner"/></Provider>
    </Provider></>));
  const isolation={outer:[...values.outer.mimicryCompletedV275],inner:[...values.inner.mimicryCompletedV275],
    innerFactory:values.inner.createSceneAudio===replacement,outerFactory:values.outer.createSceneAudio===scene};
  await act(async()=>root.unmount());
  return {first,stable,changed,calls,refreshed,outside,isolation};
};`;
  const bundled = await build({ stdin: { contents: fixture, resolveDir: process.cwd(), loader: "tsx" }, bundle: true,
    write: false, format: "iife", platform: "browser", define: { "process.env.NODE_ENV": '"development"' }, logLevel: "silent" });
  const server = createServer((req, res) => {
    if (req.url === "/bundle.js") { res.setHeader("content-type", "text/javascript"); res.end(bundled.outputFiles[0].contents); }
    else { res.setHeader("content-type", "text/html"); res.end('<!doctype html><main></main><script src="/bundle.js"></script>'); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  let browser;
  try {
    browser = await chromium.launch({ executablePath: browserPath, headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const page = await browser.newPage(), errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const result = await page.evaluate(() => window.run());
    assert.deepEqual(errors, []);
    assert.deepEqual(result.first, { captures: ["radios-a", "radios-b"], sameAcrossDescendants: true, sameFactories: true, callsBeforeEvents: 0 });
    assert.deepEqual(result.stable, { sameValue: true, renders: { first: 1, nested: 1 } });
    assert.deepEqual(result.changed, { newValue: true, captures: ["radios-b"], renders: { first: 2, nested: 2 } });
    assert.deepEqual(result.calls, [{ kind: "scene", bus: "campaign-a" }, { kind: "vocal", bus: "campaign-a" }, { kind: "scene", bus: "campaign-b" }]);
    assert.deepEqual(result.refreshed, { sameFactory: true, channel: { kind: "replacement", bus: "campaign-c" }, renders: { first: 3, nested: 3 } });
    assert.equal(result.outside, true);
    assert.deepEqual(result.isolation, { outer: ["radios-a"], inner: [], innerFactory: true, outerFactory: true });
  } finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
});

test("the actual GameClient main tree places nested hunt hosts under the shared provider", async () => {
  const code = await readFile("app/game/GameClient.tsx", "utf8");
  const ast = ts.createSourceFile("GameClient.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  assert.deepEqual(ast.parseDiagnostics, []);
  const component = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === "GameSession");
  const mainReturn = component.body.statements.filter(ts.isReturnStatement).find(statement => statement.getText(ast).includes("<HuntFieldAudioProviderV275"));
  assert.ok(mainReturn, "the campaign owner wraps its complete main tree");
  const tags = [];
  const visit = node => { if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) tags.push(node.tagName.getText(ast)); ts.forEachChild(node, visit); };
  visit(mainReturn);
  assert.equal(tags[0], "HuntFieldAudioProviderV275");
  for (const host of ["HuntCanvas", "BadlandsNativeHuntV1", "GameReserveV66", "ReserveHuntFieldV1", "ReserveHuntFieldV2", "SpaceTravelBoardingHandoffV1", "ClanWarPanelV85"]) assert.ok(tags.includes(host), host);
  assert.match(mainReturn.getText(ast), /mimicryCompletedV275=\{mimicryCapturedGoalsV275\(earthViewV171\.field\)\}/);
  const context = await readFile("app/game/HuntFieldAudioContextV275.tsx", "utf8");
  assert.doesNotMatch(context, /new\s+(AudioContext|GameAudio)/);
});
