#!/usr/bin/env python3
"""Compare les classeurs de référence et les 246 lignes R7 sans lancer Excel."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import re
from xml.etree import ElementTree as ET
from zipfile import ZipFile

DOSSIER = Path(__file__).resolve().parents[1]
FICHIERS = [
    "production/progression-20261214/PROGRESSION.xlsx",
    "docs/YAUTJA_V99_SUIVI.xlsx",
    "docs/YAUTJA_TERRE_ISLES_SUIVI_20261122.xlsx",
    "docs/YAUTJA_V112_MECANIQUES_CHASSE.xlsx",
    "docs/YAUTJA_V112_SUIVI.xlsx",
    "production/ship-interior-25d-20261105/yautja-interieur-25d-v1.6.0.xlsx",
    "production/clan-ship-20261104/shiphub-reprise-20261104.xlsx",
    "production/clan-ship-20261104/clan-ship-operations-20261105.xlsx",
    "production/biomasks-primary-20261113/suivi/Yautja_Masques_Sources_Primaires_20261113.xlsx"
]

def feuilles(fichier):
    with ZipFile(fichier) as z:
        if z.testzip():
            raise ValueError(f"{fichier.name} illisible")
        def lire(n):
            return ET.fromstring(z.read(n))
        chaines = [''.join(t.itertext()) for t in lire('xl/sharedStrings.xml')] if 'xl/sharedStrings.xml' in z.namelist() else []
        rels = {e.get('Id'):e.get('Target') for e in lire('xl/_rels/workbook.xml.rels')}
        for s in lire('xl/workbook.xml').findall('.//{*}sheet'):
            ref = rels[next(v for a,v in s.items() if a.endswith('}id'))]
            xml = lire(ref.lstrip('/') if ref.startswith('/') else 'xl/'+ref)
            lignes = {}
            for row in xml.findall('.//{*}row'):
                resultat = {}
                for c in row.findall('{*}c'):
                    t, v = c.get('t'), c.findtext('{*}v')
                    if t == 'inlineStr' and c.find('{*}is') is not None:
                        v = ''.join(c.find('{*}is').itertext())
                    if t == 's':
                        v = chaines[int(v)]
                    if not v and c.find('{*}f') is not None:
                        v = '='+str(c.findtext('{*}f'))
                    if v:
                        resultat[re.sub(r'\d','',c.get('r'))] = v
                if resultat:
                    lignes[row.get('r')] = resultat
            yield s.get('name'), lignes

def relever(racine):
    trace = {}
    with (DOSSIER/'registre_r7.csv').open(encoding='utf-8',newline='') as h:
        r7 = list(csv.DictReader(h))
    for nom in FICHIERS:
        chemin = racine/nom
        data = chemin.read_bytes()
        blob = hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
        onglets = {}
        for feuille, lignes in feuilles(chemin):
            if nom == FICHIERS[0] and feuille == 'Exigences R7':
                for i, enregistrement in enumerate(r7,5):
                    a = [enregistrement[k] for k in ('id','domaine','priorite','etat','exigence')]
                    b = [lignes[str(i)][k] for k in 'ABCDF']
                    if a != b or str(i) != enregistrement['ligne']:
                        raise ValueError(f"Exigences R7, écart ligne {i}")
                if len(r7) != 246:
                    raise ValueError("Nombre de rapprochements R7 incorrect")
            valeurs = json.dumps(lignes,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
            onglets[feuille] = dict(lignes=len(lignes),plage=[min(map(int,lignes)),max(map(int,lignes))],
                lignes_spee=[i for i,r in lignes.items() if re.search(r'\bSPEE\b',' '.join(r.values()),re.I)],
                sha256_valeurs=hashlib.sha256(valeurs).hexdigest())
        trace[nom] = dict(blob=blob,feuilles=onglets)
    return trace

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('depot',type=Path,help='Racine du jeu au commit de référence')
    args = p.parse_args()
    attendu = json.loads((DOSSIER/'provenance_excel.json').read_text(encoding='utf8'))
    lu = relever(args.depot)
    ecarts = [f for f in FICHIERS if lu[f] != attendu['classeurs'].get(f)]
    if ecarts:
        raise SystemExit('Écart avec la référence '+attendu['revision']+' dans '+', '.join(ecarts))
    print('Neuf classeurs conformes et 246 lignes R7 identiques sur les cinq champs de référence.')
