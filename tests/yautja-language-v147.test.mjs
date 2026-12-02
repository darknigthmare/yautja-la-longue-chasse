import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = relative => readFileSync(root + relative, "utf8");

// Historical snapshot from claude/bible-de-campagne at commit 723c97b.
const FIXTURE = "tests/fixtures/bible-langue-yautja-723c97b.md";
const extract = read(FIXTURE);

const bundle = build({
  stdin: { contents: 'export * from "./app/game/yautjaLanguageV147.ts";', resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false, logLevel: "silent",
}).then(result => import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64")));

const legacyTitle = "**Extrait du vocabulaire canon à utiliser :**";
const legacyHeader = "| Mot | Sens | Usage dans le jeu |";
const archiveTitle = "#### Repères historiques du registre V147";
const archiveHeader = "| Forme recensée | Sens attribué | Contexte prévu |";

function linesAfterTitle(lines, title, nextHeading) {
  const index = lines.indexOf(title);
  assert.notEqual(index, -1, `section manquante : ${title}`);
  const following = lines.slice(index + 1);
  const end = following.findIndex(line => nextHeading.test(line));
  return end === -1 ? following : following.slice(0, end);
}

function tableRows(lines, expectedHeader) {
  const index = lines.findIndex(line => line.startsWith("|"));
  assert.equal(lines[index], expectedHeader, "en-tête du tableau V147");
  assert.equal(lines[index + 1], "| --- | --- | --- |", "séparateur du tableau V147");
  const rows = [];
  for (const line of lines.slice(index + 2)) {
    if (!line.startsWith("|")) break;
    assert.ok(line.endsWith("|"), "ligne du tableau V147 incomplète");
    const cells = line.slice(1, -1).split("|").map(cell => cell.trim());
    assert.equal(cells.length, 3, "trois cellules par ligne V147");
    rows.push(cells);
  }
  return rows;
}

function bibleTableRows(markdown) {
  const lines = markdown.split(/\r?\n/);
  return tableRows(linesAfterTitle(lines, legacyTitle, /^(?:#|\*\*)/), legacyHeader);
}

test("V147 the extract still matches the bible when the bible is available", t => {
  const override = process.env.YAUTJA_BIBLE_PATH;
  const bible = override || root + "docs/campagne/BIBLE_DE_CAMPAGNE.md";
  if (!override && !existsSync(bible)) {
    t.skip("bible absente de cette extraction : définir YAUTJA_BIBLE_PATH");
    return;
  }

  const lines = readFileSync(bible, "utf8").split(/\r?\n/);
  const language = linesAfterTitle(lines, "### Langue yautja", /^#{1,3}\s/);
  const expected = bibleTableRows(extract);
  assert.equal(expected.length, 14);

  if (override && !language.includes(archiveTitle) && language.includes(legacyTitle)) {
    const legacy = linesAfterTitle(language, legacyTitle, /^(?:#|\*\*)/);
    assert.deepEqual(tableRows(legacy, legacyHeader), expected);
    return;
  }

  const history = linesAfterTitle(language, archiveTitle, /^#{1,4}\s/);
  const introduction = language.slice(0, language.indexOf(archiveTitle)).join("\n");
  assert.match(introduction, /\[[^\]\n]+\]\(LANGUE_YAUTJA\.md\)/, "renvoi au registre de langue courant");
  assert.deepEqual(tableRows(history, archiveHeader), expected);
});

test("V147 every table row is in the module word for word, in order, nothing added", async () => {
  const m = await bundle;
  const rows = bibleTableRows(extract);
  assert.equal(rows.length, 14);
  const fromTable = m.YAUTJA_WORDS_V147.filter(entry => entry.origin === "Extrait du vocabulaire canon à utiliser");
  assert.deepEqual(fromTable.map(entry => [entry.word, entry.meaning, entry.usage]), rows);
  const others = m.YAUTJA_WORDS_V147.filter(entry => !fromTable.includes(entry));
  assert.deepEqual(others.map(entry => entry.word), ["Kaail"]);
  assert.ok(extract.includes("porte un mot canon (*Kaail*, « rage »)"));
  assert.equal(others[0].meaning, "rage");
  assert.equal(others[0].usage, null);
});

test("V147 status and source are those the bible gives", async () => {
  const m = await bundle;
  assert.ok(extract.includes("Source : [dictionnaire yautja, AvP Central](https://www.avpcentral.com/yautja-dictionary-vocabulary-of-predators)."));
  for (const entry of m.YAUTJA_WORDS_V147) {
    assert.equal(entry.status, "canon", entry.word); // the bible lists no « proposé » word yet
    assert.equal(entry.source.label, "dictionnaire yautja, AvP Central");
    assert.equal(entry.source.url, "https://www.avpcentral.com/yautja-dictionary-vocabulary-of-predators");
    const work = entry.meaning.match(/\(\*([^*]+)\*\)$/)?.[1] ?? null;
    assert.equal(entry.source.work, work, entry.word);
    for (const note of entry.bibleNotes) assert.ok(extract.includes(note.quote), note.quote);
  }
  assert.equal(new Set(m.YAUTJA_WORDS_V147.map(entry => entry.id)).size, m.YAUTJA_WORDS_V147.length);
});

test("V147 decision and rules are quoted verbatim", async () => {
  const m = await bundle;
  assert.ok(extract.includes(`**Décision :** ${m.YAUTJA_LANGUAGE_DECISION_V147}`));
  for (const rule of m.YAUTJA_LANGUAGE_RULES_V147) assert.ok(extract.includes(`- ${rule}`), rule);
  assert.equal(m.YAUTJA_LANGUAGE_RULES_V147.length, 3);
});

test("V147 glossary helpers: all visible, search, canon collision guard", async () => {
  const m = await bundle;
  assert.equal(m.visibleYautjaWordsV147().length, m.YAUTJA_WORDS_V147.length);
  assert.deepEqual(m.searchYautjaWordsV147("sœur").map(e => e.id), ["mei-hswei-mei-jahdi"]);
  assert.deepEqual(m.searchYautjaWordsV147("entrainement").map(e => e.id), ["kehrite"]);
  assert.deepEqual(m.searchYautjaWordsV147("badlands").map(e => e.id), ["yauhwaq-yi-ai", "ngu-djei-chish"]);
  assert.equal(m.searchYautjaWordsV147("  ").length, m.YAUTJA_WORDS_V147.length);
  assert.equal(m.inventedWordConflictV147("ooman")?.id, "pyode-amedha-ooman");
  assert.equal(m.inventedWordConflictV147("Thar'n-dha s'yin'tekai")?.id, "yin-tekai");
  assert.equal(m.inventedWordConflictV147("Varek"), null);
  assert.equal(m.plainBibleTextV147("tueur de tueurs (*Badlands*)"), "tueur de tueurs (Badlands)");
});

test("V147 glossary is lazily mounted in the codex screen and touches no save field", () => {
  const client = read("app/game/GameClient.tsx");
  assert.match(client, /const YautjaGlossaryV147 = React\.lazy\(\(\) => import\("\.\/YautjaGlossaryV147"\)\)/);
  const codex = client.slice(client.indexOf('{screen === "codex" && ('), client.indexOf("{CODEX_ENTRIES.map("));
  assert.match(codex, /<Suspense[\s\S]*<YautjaGlossaryV147 \/>/);
  const component = read("app/game/YautjaGlossaryV147.tsx");
  assert.match(component, /visibleYautjaWordsV147\(\)/);
  assert.doesNotMatch(component + read("app/game/yautjaLanguageV147.ts"), /localStorage|normalizeSave|\bsave\.[a-zA-Z]/);
});
