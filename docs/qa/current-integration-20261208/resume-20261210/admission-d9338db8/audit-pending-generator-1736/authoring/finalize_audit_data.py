import argparse, datetime, json, pathlib
from zoneinfo import ZoneInfo

p=argparse.ArgumentParser();p.add_argument('--root-review',required=True);p.add_argument('--secondary-review',required=True);a=p.parse_args()
base=pathlib.Path('/workspace/scratch/fc986ffe88ca/reprise4-evidence')
d=json.loads((base/'workbook-data-current-draft.json').read_text())
r=json.loads(pathlib.Path(a.root_review).read_text());s=json.loads(pathlib.Path(a.secondary_review).read_text())
head='d9338db893c5ac937aed83f5053fc651f95e2572';tree='528186b7be06cf7076cc1c0b577510f015916e4c'
assert r['sourceCommit']==s['sourceCommit']==head and r['sourceTree']==s['sourceTree']==tree
assert r['status']=='ROOT_OFFICIAL_CANDIDATE_REVIEW_COMPLETE_NO_ADMISSION_WRITTEN'
assert 'PASS' in s['status'] and s.get('admissionDecisionWritten') is False
assert r['candidate']['sha256']==s['candidate']['sha256'] and r['candidate']['files']==s['candidate']['files']
repo='https://github.com/darknigthmare/yautja-la-longue-chasse'
run=repo+'/actions/runs/'+str(r['officialRun']);commit=repo+'/commit/'+head
now=datetime.datetime.now(ZoneInfo('Europe/Paris'))
d.update(finalized=True,evidenceApproved=True,sourceCommit=head,sourceTree=tree,pendingPublication=False,officialGenerationPending=False,auditBoundary='OFFICIAL_CANDIDATE_REVIEWED_TWICE')
d['observationLabel']=f"10 décembre 2026, {now:%H h %M} Paris. Source d9338db8 ; candidat officiel relu deux fois. La qualification globale de la PR, sa fusion et le déploiement ont leur suivi séparé."
d['summaryRows'][0].update(value='Source corrigée d9338db8',detail='Huit PR composées, puis trois lots de corrections. Le dernier lot comporte six fichiers et 106 cas locaux verts sur les mêmes octets.',status='Source publiée ; PR 321 en consolidation',url=commit)
d['summaryRows'][2].update(label='Candidat officiel',value=f"{r['candidate']['files']:,} fichiers officiels".replace(',',' '),detail='16 tests du générateur et 96 de consolidation. Artefact officiel, reproduction et source concordent dans deux revues distinctes.',status='Candidat final techniquement revu',url=run)
d['summaryRows'][4].update(value='Qualification globale requise',detail='Le candidat et les preuves locales sont établis. La fusion main et le déploiement ne sont pas déclarés confirmés dans cette observation.',status='Suivi distinct de l’admission runtime',url=repo+'/pull/321')
d['priorities'][0].update(state=f"Le candidat officiel de d933 contient {r['candidate']['files']:,} fichiers, 691 pins runtime et 21 assets matérialisés. Deux revues concordent ; 34 contrôles du catalogue passent sur l’arbre 20bd. Aucun statut artistique n’est promu.".replace(',',' '),next='Terminer la qualification globale de la PR. Revoir les biomasks sans équipement. Lors de la composition de la suite #318, raccorder la 408e entrée City au CSV avec sa provenance actuelle.',status='Candidat final revu ; art à poursuivre',sourceLabel='Génération officielle',sourceUrl=run)
d['priorities'][2].update(state='Bras, propriétaires et coût atomique vérifiés. Jambes et yeux restent sans projection clinique ; les six suites de PR relues ne l’ajoutent pas. Six sources de jambe ref12 existent dans Git, sans preuve de raccord au joueur.',sourceUrl=repo+'/blob/'+head+'/app/game/playerProstheticsVisualV1.ts')
d['priorities'][7].update(state='La clôture legacy ne crée aucun masque. Elle reconnaît uniquement le règlement attendu après panne et vérifie les vrais reçus avant nettoyage. Les contrats actuels conservent leur reprise et leur dernier état biomask confirmé.',next='Suivre la qualification navigateur complète puis jouer usure, perte réelle, retour, réparation et nouvelle sortie avec le même objet.',status='65 cas de reprise, 33 hôte et 8 navire verts',sourceLabel='Correctif de clôture',sourceUrl=commit)
for row in d['evidenceRows']:
    if row['area']=='Publication':
        row.update(source=head,result='Trois lots de corrections après AAEE ; chaque arbre API a été comparé à l’arbre local. Six fichiers dans le dernier lot, 106 cas locaux verts.',limit='La publication de source ne vaut pas fusion main ni déploiement. Des PR sources ont continué à avancer en parallèle.',url=commit)
    elif row['area']=='Candidat runtime':
        row.update(source=f"d9338db8 ; {r['candidate']['files']} fichiers ; {r['candidate']['runtimeBytes']} octets",result=f"Run {r['officialRun']}, artefact {r['officialArtifact']} : ZIP, fichiers, reproduction et empreinte complète de {r['sourceFingerprint']['files']} sources concordent dans deux revues.",limit='Le reçu producteur brut reste NOT_ADMITTED. La décision ultérieure est distincte ; le run candidate-only ne qualifie pas le jeu entier.',url=run)
    elif row['area']=='TypeScript et CI':
        row.update(source='CI AAEE achevée ; source corrigée d933',result='Les 83 anciens checks sont terminés : 36 succès, 45 échecs, 1 annulé, 1 ignoré. Les diagnostics ont conduit aux corrections de typage, refs, harnais, oracle, catalogue et inventaire.',limit='Les succès locaux et de génération ne sont pas réattribués au TypeScript global ni au build. Leur qualification sur la nouvelle tête est distincte.',url=repo+'/pull/321')
    elif row['area']=='Oracle dépeçage':
        row.update(source='d933 ; mêmes octets que le probe relu',result='Le JSON original est décodé dans le contexte VM du validateur. Neuf contrôles ciblés confirment identité et refus des corruptions.',url=repo+'/blob/'+head+'/scripts/qa-skinning-canopy-durable-browser-20261109.mjs')
d['evidenceRows'].append({'area':'Reprise après panne','source':'Six fichiers figés, local e239 = API d933','result':'65/65 harnais complets, 33/33 hôte et 8/8 cas navire sélectionnés ; zéro skip. Anciennes assertions conservées, pertes réglées une seule fois.', 'limit':'Les essais 51/54, 57/59 et 62/65 restent archivés comme échecs. Les 8 cas navire ne valent pas une nouvelle validation des 64 cas du fichier entier.','url':commit})
d['officialReviewReferences']={'root':str(pathlib.Path(a.root_review)),'secondary':str(pathlib.Path(a.secondary_review)), 'sourceTree':tree,'run':r['officialRun'],'artifact':r['officialArtifact'],'candidateSha256':r['candidate']['sha256']}
out=base/'workbook-data.json';out.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'status':'AUDIT_DATA_FINALIZED_FROM_TWO_REVIEWS','source':head,'priorities':len(d['priorities']),'evidenceRows':len(d['evidenceRows']),'observationParis':now.isoformat()}))
