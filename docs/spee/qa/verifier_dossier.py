#!/usr/bin/env python3
"""Vérification hors ligne du dossier SPEE V11. Python 3.9 ou ultérieur.

Depuis le dossier extrait, exécuter python3 qa/verifier_dossier.py
ou python3 qa/verifier_dossier.py --empreintes pour exiger SHA256SUMS.
Les fichiers sont lus directement. Aucun accès réseau, import du jeu ou écriture.
"""
import argparse
from collections import Counter
import csv
import hashlib
from pathlib import Path, PurePosixPath
import re
import sys

RACINE = Path(__file__).resolve().parents[1]
# Taille attendue, en-tête exact, colonnes éventuellement vides.
TABLES = {
    "assets": (322, "chemin sha octets format dimensions usage droits", "dimensions"),
    "preuves_assets": (322, "chemin sha256 controle canal_alpha maillages skins clips triangles images_integrees_ou_referencees",
                       "canal_alpha maillages skins clips triangles images_integrees_ou_referencees"),
    "fichiers_3d": (97, "chemin sha octets format occurrences_sha inspection", ""),
    "base": (236, "id categorie statut source usage limite", ""),
    "branches": (9, "pr cible branche revision fichiers_modifies sujet lien", ""),
    "modeles": (56, "id priorite ticket objet livrable controle dependances", "dependances"),
    "registre_r7": (246, "ligne id domaine priorite etat exigence rapprochements", "rapprochements"),
    "scenarios": (65, "id titre preparation action attendu preuve criteres", ""),
    "systemes": (73, "module chemin ligne symbole constat ecart", ""),
    "tickets": (25, "id jalon priorite objet prealables etat scenarios sortie verification repli chemins origine", "prealables"),
    "tracabilite": (150, "id module domaine critere ticket priorite scenarios r7 ligne_excel chemin ligne symbole bible annexe etat preuve",
                    "preuve"),
}
PREFIXES = "VIS CLO COM ARM TRO COMP PRO TRP HON INT".split()
ORDRE = "A01 A02 H01 H02 J01 B01 C01 I01 D01 E01 D02 F01 F02 J02 G01".split()
ORDRE += [f"X{i:02}" for i in range(1, 11)]


def exiger(valide, message):
    if not valide:
        raise ValueError(message)


def texte(nom):
    return (RACINE / nom).read_text(encoding="utf-8-sig")


def relatif(nom):
    chemin = PurePosixPath(nom)
    return (nom not in {"", "."} and not chemin.is_absolute() and ".." not in chemin.parts
            and chemin.as_posix() == nom and "\\" not in nom and ":" not in nom)


def serie(prefixe, total, taille=2):
    return [f"{prefixe}-{i:0{taille}}" for i in range(1, total + 1)]


def lire(nom):
    taille, entete, optionnels = TABLES[nom]
    champs = entete.split()
    obligatoires = set(champs) - set(optionnels.split())
    index = {}
    with (RACINE / (nom + ".csv")).open(encoding="utf-8-sig", newline="") as flux:
        lignes = csv.reader(flux, strict=True)
        exiger(next(lignes, []) == champs, f"{nom}.csv — en-tête inattendu")
        for valeurs in lignes:
            point = f"{nom}.csv ligne {lignes.line_num}"
            exiger(len(valeurs) == len(champs), f"{point} — nombre de champs incorrect")
            r = dict(zip(champs, valeurs))
            for k in obligatoires:
                exiger(r[k].strip(), f"{point} — champ {k} vide")
            cle = r.get("id", valeurs[0])
            if nom == "systemes":
                cle = (r["chemin"], r["ligne"], r["symbole"])
            exiger(cle not in index, f"{point} — doublon {cle}")
            if "priorite" in r:
                exiger(r["priorite"] in {"P0", "P1", "P2", "P3"}, f"{point} — priorité invalide")
            if "chemin" in r:
                exiger(relatif(r["chemin"]), f"{point} — chemin non relatif")
            for k in ("ligne", "ligne_excel", "octets", "fichiers_modifies"):
                if k in r:
                    exiger(re.fullmatch(r"[1-9]\d*", r[k]), f"{point} — entier invalide dans {k}")
            for k, longueur in (("revision", 40), ("sha", 40), ("sha256", 64)):
                if k in r:
                    exiger(re.fullmatch("[a-f0-9]{%d}" % longueur, r[k]), f"{point} — {k} invalide")
            index[cle] = r
    exiger(len(index) == taille, f"{nom}.csv — {len(index)} lignes au lieu de {taille}")
    return index


def refs(valeur, cibles, point):
    liste = valeur.split()
    exiger(len(liste) == len(set(liste)), f"{point} — référence en double")
    absents = set(liste).difference(cibles)
    exiger(not absents, f"{point} — références inconnues ou prématurées {sorted(absents)}")
    return set(liste)


def travaux(t):
    tickets, modeles = t["tickets"], t["modeles"]
    exiger(list(tickets) == ORDRE, "Ordre des 25 tickets différent de la séquence V11")
    exiger(list(modeles) == serie("M3D", 56), "Numérotation des travaux 3D")
    v89 = {}
    for ligne in texte("SPEE_Tickets_Codex_V89.md").splitlines():
        if re.match(r"\| [A-Z]\d\d \|", ligne):
            key, _, pre, _, _ = map(str.strip, ligne.strip("|").split("|"))
            v89[key] = set() if pre == "—" else set(pre.replace(",", " ").split())
    exiger(set(v89) == set(ORDRE[:15]), "Tickets d’origine V89 incohérents")
    v89["G01"].add("J02")  # Condition supplémentaire du dossier V11.
    vus, couverts = set(), set()
    jalons = "M0 M1 M1 M1 M1 M2 M3 M3 M4 M5 M6 M6 M7 M8 M9".split() + ["M9+"] * 10
    for (key, r), jalon in zip(tickets.items(), jalons):
        deps = refs(r["prealables"], vus, key)
        exiger(bool(deps) == (key != "A01"), f"{key} — préalables manquants ou inattendus")
        exiger(r["jalon"] == jalon, f"{key} — jalon incorrect")
        exiger(r["origine"] == ("V89" if key in v89 else "V11"), f"{key} — origine incorrecte")
        if key in v89:
            exiger(deps == v89[key], f"{key} — écart aux préalables V89 et au passage par J02")
        etat = {"A01": "Partiel", "H01": "Bloqué"}.get(key, "Proposé" if key.startswith("X") else "Ouvert")
        exiger(r["etat"] == etat, f"{key} — état inattendu pour cette édition")
        couverts.update(refs(r["scenarios"], t["scenarios"], key))
        vus.add(key)
    exiger(couverts == set(t["scenarios"]), "Scénario sans ticket")
    vus.clear()
    for key, r in modeles.items():
        exiger(r["ticket"] in tickets, f"{key} — ticket inconnu")
        deps = refs(r["dependances"], vus, key)
        exiger(bool(deps) == (key != "M3D-01"), f"{key} — dépendances manquantes ou inattendues")
        vus.add(key)


def criteres(t):
    trace, registre, qa = t["tracabilite"], t["registre_r7"], t["scenarios"]
    exiger(list(qa) == serie("QA", 65, 3), "Numérotation des scénarios")
    exiger([r["ligne"] for r in registre.values()] == list(map(str, range(5, 251))), "Lignes R7 attendues de 5 à 250")
    for n, prefixe in enumerate(PREFIXES, 91):
        fichiers = list(RACINE.glob(f"*_V{n}.md"))
        exiger(len(fichiers) == 1, f"V{n} — annexe manquante ou ambiguë")
        nom = fichiers[0].name
        lignes = re.findall(r"^- (?:\[ \] )?([A-Z]+\d+-\d\d) (?:—|:) (.+)$", texte(nom), re.M)
        exiger([k for k, _ in lignes] == serie(f"{prefixe}{n}", 15), f"{nom} — série des 15 critères")
        for key, libelle in lignes:
            libelle = re.sub(r"( : ouvert\.?| — ouvert\.?|\.)$", "", libelle)
            r = trace.get(key)
            exiger(r and (r["module"], r["annexe"], r["critere"]) == (f"V{n}", nom, libelle),
                   f"{key} — origine ou texte différent de {nom}")
    liens, r7 = set(), set()
    for key, r in trace.items():
        exiger(r["etat"] == "Ouvert" and not r["preuve"], f"{key} — validation non prévue dans cette édition")
        exiger(r["ticket"] in t["tickets"] and r["priorite"] == t["tickets"][r["ticket"]]["priorite"],
               f"{key} — ticket ou priorité non concordants")
        exiger(set(r["scenarios"].split()) <= set(t["tickets"][r["ticket"]]["scenarios"].split()),
               f"{key} — scénario non repris par le ticket {r['ticket']}")
        exiger((r["chemin"], r["ligne"], r["symbole"]) in t["systemes"], f"{key} — repère de code absent")
        exiger(r["r7"] in registre and registre[r["r7"]]["ligne"] == r["ligne_excel"], f"{key} — renvoi R7")
        exiger(all(re.fullmatch(r"L[1-9]\d*", x) and int(x[1:]) <= 3715 for x in r["bible"].split()),
               f"{key} — repère hors de la Bible de référence")
        liens.update((key, s) for s in refs(r["scenarios"], qa, key))
        r7.add((key, r["r7"]))
    inverse = {(k, s) for s, r in qa.items() for k in refs(r["criteres"], trace, s)}
    exiger(liens == inverse and len(liens) == 239, "Les 239 liens entre critères et scénarios ne concordent pas")
    inverse = {(k, j) for j, r in registre.items() for k in refs(r["rapprochements"], trace, j)}
    exiger(r7 == inverse and len({j for _, j in r7}) == 71, "Les rapprochements avec les 71 lignes R7 ne concordent pas")
    md = texte("SPEE_Validation_Ingame_V108.md")
    for key, r in qa.items():
        bloc = f"#### {key} — {r['titre']}\n\n"
        champs = zip(["Préparation", "Action", "Résultat attendu", "Preuve à joindre"],
                     ["preparation", "action", "attendu", "preuve"])
        bloc += "".join(f"- **{nom}** — {r[k]}\n" for nom, k in champs)
        bloc += "- **Critères** — " + ", ".join(r["criteres"].split())
        exiger(md.count(bloc + "\n") == 1, f"{key} — écart entre le scénario et V108")
    anciens = re.findall(r"^\| ((?:QA87|DEV88|LAUNCH90)-\d\d) \| (.*?) \|$", md, re.M)
    attendus = [k for p in ("QA87", "DEV88", "LAUNCH90") for k in serie(p, 15)]
    exiger([k for k, _ in anciens] == attendus, "Les 45 renvois complémentaires de V108 sont incomplets")
    for key, liste in anciens:
        exiger(refs(liste.replace(",", " "), qa, key), f"{key} — scénario manquant")


def inventaire(t):
    a, p, f = t["assets"], t["preuves_assets"], t["fichiers_3d"]
    exiger(a.keys() == p.keys(), "Les 322 chemins des preuves et des ressources diffèrent")
    exiger(sum(int(r["octets"]) for r in a.values()) == 319340313, "Volume de ressources différent de V103")
    exiger(Counter(r["controle"] for r in p.values()) == {"Git": 131, "Git + SHA-256 natif": 191},
           "Répartition des contrôles différente de V103")
    exiger(Counter(r["format"] for r in f.values()) == {"glb": 80, "blend": 17}, "Formats 3D inattendus")
    exiger({k for k in a if a[k]["format"] == "GLB"} == {k for k in f if f[k]["format"] == "glb"},
           "Les GLB de V103 et les fichiers 3D ne concordent pas")
    nombres = Counter(r["sha"] for r in f.values())
    for k, r in f.items():
        exiger(k.lower().endswith("." + r["format"]) and str(nombres[r["sha"]]) == r["occurrences_sha"],
               f"{k} — format ou occurrence du blob")
        exiger(r["inspection"] == ("V103" if k in a else "V103 complément Blender"), f"{k} — type de contrôle")
        if k in a:
            exiger(all(r[c] == a[k][c] for c in ("sha", "octets")), f"{k} — divergence avec assets.csv")
    for k, r in p.items():
        image = a[k]["format"] in {"PNG", "WEBP", "JPEG"}
        exiger(r["canal_alpha"] in ({"oui", "non"} if image else {""}), f"{k} — canal alpha")
        for c in TABLES["preuves_assets"][2].split()[1:]:
            exiger(r[c].isdigit() if a[k]["format"] == "GLB" else not r[c], f"{k} — compteur {c}")
    directs = set()
    for k, r in t["base"].items():
        exiger(re.fullmatch(r"[^\s]+#L[1-9]\d*", r["source"]), f"{k} — renvoi de Base")
        if r["categorie"] == "Lien direct":
            directs.add(r["usage"].split(" → ")[0])
    stats = Counter(r["categorie"] for r in t["base"].values())
    exiger((stats["Lien direct"], len(directs), stats["Sans lien"]) == (36, 35, 18), "Correspondances de Base")
    g00 = texte("SPEE_G00.md")
    for k, r in t["branches"].items():
        lien = "https://github.com/darknigthmare/yautja-la-longue-chasse/pull/" + k
        extrait = f"| [{k}]({lien}) | `{r['revision'][:8]}` | `{r['cible']}` |"
        exiger(r["lien"] == lien and extrait in g00, f"PR {k} — lien, tête ou cible en désaccord avec G00")


def empreintes(fichier):
    attendus = {}
    for i, ligne in enumerate(texte(fichier.name).splitlines(), 1):
        m = re.fullmatch(r"([0-9a-fA-F]{64}) [ *](.+)", ligne)
        exiger(m, f"SHA256SUMS ligne {i} — format sha256sum attendu")
        valeur, nom = m.groups()
        nom = nom.removeprefix("./")
        exiger(relatif(nom) and nom != fichier.name and nom not in attendus,
               f"SHA256SUMS ligne {i} — chemin interdit ou répété")
        attendus[nom] = valeur.lower()
    reels = {p.relative_to(RACINE).as_posix() for p in RACINE.rglob("*") if p.is_file() and p != fichier}
    exiger(reels == set(attendus), f"Écart de couverture SHA256SUMS — {sorted(reels ^ set(attendus))}")
    for nom, valeur in attendus.items():
        h = hashlib.sha256()
        with (RACINE / nom).open("rb") as flux:
            for bloc in iter(lambda: flux.read(1024 * 1024), b""):
                h.update(bloc)
        exiger(h.hexdigest() == valeur, f"{nom} — SHA-256 différent")
    print(f"SHA256SUMS conforme pour les {len(reels)} fichiers du dossier hors manifeste.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--empreintes", action="store_true", help="Exiger la présence du manifeste SHA256SUMS.")
    args = parser.parse_args()
    for p in RACINE.rglob("*"):
        exiger(not p.is_symlink(), f"Lien symbolique interdit — {p.relative_to(RACINE)}")
    fichier = RACINE / "SHA256SUMS"
    if fichier.exists():
        empreintes(fichier)
    else:
        exiger(not args.empreintes, "Manifeste SHA256SUMS requis et absent")
        print("SHA256SUMS absent. Contrôle de cohérence seul.")
    csv_reels = {p.relative_to(RACINE).as_posix() for p in RACINE.rglob("*.csv")}
    ecarts = csv_reels ^ {k + ".csv" for k in TABLES}
    exiger(not ecarts, f"Liste de CSV différente de la version prévue — {sorted(ecarts)}")
    t = {nom: lire(nom) for nom in TABLES}
    travaux(t)
    criteres(t)
    inventaire(t)
    print(f"{len(t)} CSV cohérents. 150 critères issus de 10 annexes, 239 liens avec 65 scénarios.")
    print("71 lignes R7 rapprochées sur 246, 25 tickets ordonnés et 56 travaux 3D.")
    print("322 ressources, 97 fichiers 3D, 236 entrées Base, 73 repères natifs et 9 PR.")
    print("Contrôle documentaire local. Aucun test de jeu ni contrôle des dépôts distants.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, csv.Error) as erreur:
        print(f"ÉCHEC — {erreur}", file=sys.stderr)
        sys.exit(1)
