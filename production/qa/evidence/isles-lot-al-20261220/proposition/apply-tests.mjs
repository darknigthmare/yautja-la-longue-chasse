// Lot AL · adapte le test figé du lot AJ aux chiffres de l’audit après le lot. Usage : node apply-tests.mjs <racine>
import {readFileSync, writeFileSync} from 'node:fs';
const file = process.argv[2] + '/tests/isles-lot-aj-perchoirs-lisibilite.test.mjs'; let text = readFileSync(file, 'utf8');
for (const [from, to] of [
  ["60 tenables selon la règle en jeu du lot AE, un seul ne l’est pas", "61 tenables selon la règle en jeu du lot AE (60 avant le lot AL)"],
  ["{total: 112, proceduraux: 51, mesures: 61, tenables: 60});", "{total: 112, proceduraux: 51, mesures: 61, tenables: 61});"],
  ["  // Le guet du ponton des trafiquants : aucun lieu de la zone 10.4 n’est bâti dans le monde généré (limite écrite au document).\n  assert.deepEqual(resume.perchoirs.nonTenables, ['10.4-guet']);", "  // Le guet du ponton des trafiquants n’était pas bâti (limite du lot AJ) ; le lot AL l’a corrigé (tests/isles-lot-al-acces-perchoirs.test.mjs).\n  assert.deepEqual(resume.perchoirs.nonTenables, []);"],
  ["acces: {'aucun': 19, 'escalade': 25, 'saut': 5, 'à pied': 11},", "acces: {'aucun': 5, 'escalade': 39, 'saut': 6, 'à pied': 11},"],
  ["'relie': {'à pied': 11, 'escalade': 11, 'aucun': 1, 'saut': 1, 'nage': 3}},", "'relie': {'à pied': 12, 'escalade': 11, 'saut': 1, 'nage': 3}},"],
  ["extraction: {'total': 38, 'acces': {'à pied': 35, 'saut': 1, 'aucun': 2}, 'sansSol': ['4.3-arena', '5.3-camions']},", "extraction: {'total': 38, 'acces': {'à pied': 37, 'saut': 1}, 'sansSol': []},"],
]) { if (text.includes(to)) continue; if (!text.includes(from)) throw new Error('introuvable : ' + from.slice(0, 60)); text = text.replace(from, () => to); }
writeFileSync(file, text); console.log('test du lot AJ adapté');
