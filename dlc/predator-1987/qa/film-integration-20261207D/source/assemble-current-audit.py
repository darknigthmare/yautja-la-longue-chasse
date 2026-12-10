"""Assemble D source coverage and only browser evidence matching that snapshot."""
import csv,hashlib,json,os
from collections import Counter,defaultdict
from pathlib import Path

OUT=Path(os.environ.get('PREDATOR_AUDIT_OUT',Path(__file__).parent)).resolve()
REPO=Path(os.environ.get('PREDATOR_REPO_ROOT',Path.cwd())).resolve()
SOURCE=json.loads((OUT/'current-source-audit.json').read_text())
META=json.loads((OUT/'source-snapshot.json').read_text())
default_baseline=OUT.parent/('audit' if (OUT.parent/'audit').exists() else 'baseline')/'active-183-integration-matrix.json'
baseline_path=Path(os.environ.get('PREDATOR_AUDIT_BASELINE_MATRIX',default_baseline)).resolve()
BASE=json.loads(baseline_path.read_text())
baseline_report_link=os.path.relpath(baseline_path.with_name('ACTIVE_SPRITE_INTEGRATION_AUDIT.md'),OUT)
base_by_id={a['id']:a for a in BASE['assets']+BASE['inactive']}
snapshot_hashes={r['path'].split('v0.4.0/',1)[1]:r['sha256'] for r in META['files']}

def dump(name,obj):(OUT/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
def snapshots(x,key='$'):
 if isinstance(x,dict):
  if isinstance(x.get('drawnAssets'),list):yield key,x
  for k,v in x.items():yield from snapshots(v,key+'.'+k)
 elif isinstance(x,list):
  for i,v in enumerate(x):yield from snapshots(v,f'{key}[{i}]')

evidence=defaultdict(list);procedural_evidence=defaultdict(list);reports=[];excluded_reports=[]
qa=REPO/'dlc/predator-1987/qa/film-integration-20261207D'
for p in qa.rglob('*report.json'):
 try:r=json.loads(p.read_text())
 except json.JSONDecodeError:
  excluded_reports.append({'path':str(p.relative_to(REPO)),'reason':'incomplete-or-invalid-json'});continue
 if r.get('passed') is not True:
  excluded_reports.append({'path':str(p.relative_to(REPO)),'reason':'not-passed'});continue
 hashes=r.get('sourceHashesBefore',{})
 matches=bool(hashes) and all(snapshot_hashes.get(k)==v for k,v in hashes.items())
 if r.get('htmlSha256')!=META['htmlSha256'] or not matches or r.get('sourceStable') is not True:
  excluded_reports.append({'path':str(p.relative_to(REPO)),'reason':'source-or-html-mismatch-or-unstable'});continue
 ids=set();procs=set()
 for key,s in snapshots(r):
  for i in s['drawnAssets']:
   ids.add(i);evidence[i].append({'path':str(p.relative_to(REPO)),'snapshot':key,'chapterId':s.get('chapterId'),'stepIndex':s.get('stepIndex'),'cinematic':s.get('cinematic')})
  for effect in s.get('drawnProcedurals',[]):
   procs.add(effect['id']);procedural_evidence[effect['id']].append({'path':str(p.relative_to(REPO)),'snapshot':key,'effect':effect})
 reports.append({'path':str(p.relative_to(REPO)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'scope':r.get('scope'),'matchesPinnedSources':True,'observedAssetIds':sorted(ids),'observedProceduralIds':sorted(procs)})

rows=[]
for a in SOURCE['assets']:
 r=dict(a);old=base_by_id.get(a['id']);r['newSinceCandidate9']=old is None
 r['priorNormalChannels']=old.get('normalChannels',[]) if old else []
 r['priorIntegrationClass']=old.get('integrationClass') if old else None
 normal=[t for t in SOURCE['routes'] if t['assetId']==a['id'] and t['scope'] in ['playable','cinematic']]
 if not a['enabled']:category='inactive-gallery'
 elif not normal:category='fallback-only' if a['fallbackSampleKeys'] else 'unrouted'
 elif a['detailOnly']:category='detail-only'
 elif a['normalChannels']==['effect']:category='event-effect'
 elif all(t['scope']=='cinematic' for t in normal):category='cinematic-only'
 else:category='world-or-actor'
 r['integrationClass']=category;r['browserCurrentEvidence']=evidence[a['id']];r['browserCurrentObserved']=bool(evidence[a['id']])
 r['changedRoutingSinceCandidate9']=old is None or old.get('normalChannels')!=a['normalChannels'] or old.get('normalStepKeys')!=a['normalStepKeys'] or old.get('integrationClass')!=category
 r['canonical1to1Validated']=False;r['humanValidated']=False
 rows.append(r)
active=[r for r in rows if r['enabled']]
summary={**SOURCE['summary'],'buildHtmlSha256':META['htmlSha256'],'integrationClasses':dict(Counter(r['integrationClass'] for r in active)),
 'newSinceCandidate9Ids':[r['id'] for r in rows if r['newSinceCandidate9']],
 'changedRoutingSinceCandidate9Ids':[r['id'] for r in rows if r['changedRoutingSinceCandidate9']],
 'detailOnlyBeforeNowWorldIds':[r['id'] for r in rows if r['priorIntegrationClass']=='detail-only' and r['integrationClass']=='world-or-actor'],
 'browserMatchingCurrentSnapshotCount':len(reports),'browserCurrentObservedActiveCount':sum(r['browserCurrentObserved'] for r in active),
 'browserCurrentObservedProceduralIds':sorted(procedural_evidence),'browserEvidenceIsFullFilmValidation':False}
dump('current-integration-matrix.json',{'summary':summary,'assets':active,'inactive':[r for r in rows if not r['enabled']],
 'sourceSnapshot':META,'browserReports':reports,'excludedBrowserReports':excluded_reports,'proceduralSourceRoutes':SOURCE.get('proceduralRoutes',[]),'proceduralBrowserEvidence':dict(procedural_evidence)})
fields=['id','enabled','integrationClass','newSinceCandidate9','priorIntegrationClass','normalChannels','normalChapterIds','normalStepKeys','cinematicIds','fallbackSampleKeys','browserCurrentObserved']
with (OUT/'current-integration-matrix.csv').open('w',newline='') as f:
 writer=csv.DictWriter(f,fieldnames=fields);writer.writeheader()
 for r in rows:writer.writerow({k:' | '.join(r[k]) if isinstance(r[k],list) else r[k] for k in fields})

labels={'world-or-actor':'Monde / acteur','detail-only':'Détail seulement','event-effect':'Effet déclenché','cinematic-only':'Cinématique seule','fallback-only':'Secours seulement','unrouted':'Aucune route trouvée','inactive-gallery':'Étude inactive'}
lines=['# Inventaire d’intégration courant — passe D','',
 f"Version `{META['version']}` ; SHA256 HTML `{META['htmlSha256']}` ; snapshot source `{META['snapshotSha256']}`.",'',
 f"**{summary['manifestCount']} PNG indexés : {summary['activeCount']} actifs, {summary['manifestCount']-summary['activeCount']} études inactives. {summary['normalSelectedActiveCount']} actifs disposent d’une route normale ; {len(summary['fallbackOnlyActive'])} autres sont des secours explicites.**",'',
 f"Sources inspectées dans {summary['normalSourceSampleCount']} états jouables/cinématiques. Les panoramas restent séparés. {summary['browserCurrentObservedActiveCount']} actifs sont enregistrés dans des rapports navigateur acceptés dont tous les SHA suivis correspondent à ce snapshot. Ce dernier nombre décrit la preuve collectée, pas un taux de complétude du film.",'',
 '## Écarts depuis les 183 actifs de candidate.9','',
 '- Nouveaux IDs : '+', '.join('`'+i+'`' for i in summary['newSinceCandidate9Ids'])+'.',
 '- Anciens détails désormais rendus dans le monde : '+(', '.join('`'+i+'`' for i in summary['detailOnlyBeforeNowWorldIds']) or 'aucun')+'.',
 '- Secours conservés : '+(', '.join('`'+i+'`' for i in summary['fallbackOnlyActive']) or 'aucun')+'.',
 '- Effets procéduraux exécutés : '+(', '.join('`'+i+'`' for i in summary.get('proceduralIds',[])) or 'aucun')+'.','',
 '## Tableau complet des fichiers','',
 '| ID | Classe | Chapitres / cinématiques | Nouveau D | Navigateur au même SHA |','|---|---|---|---|---|']
for r in rows:
 where=', '.join(r['normalChapterIds']) or '—'
 if r['cinematicIds']:where+=' ; '+', '.join(r['cinematicIds'])
 lines.append(f"| `{r['id']}` | {labels[r['integrationClass']]} | {where} | {'oui' if r['newSinceCandidate9'] else '—'} | {'oui' if r['browserCurrentObserved'] else '—'} |")
lines+=['','## Limites de la preuve','',
 'L’inspecteur exécute les fonctions de production avec une banque prête et un Canvas sans pixels. Il suit les choix d’images, leurs positions, leurs attaches et le rejet hors écran. Il ne prouve pas une absence d’occlusion ou une fidélité1:1 de l’art. Les rapports navigateur vérifient des parcours ciblés avec entrées réelles et capture après apparition du sprite ; les seuls noms chargés dans la banque ne sont pas comptés comme rendus.','',
 'Les 20 cellules des quatre séquences sont inspectées séparément. Les PNG restent natifs, sans retouche. Les effets procéduraux ne sont pas ajoutés au compte des fichiers. Les études et les refus documentés restent distincts des sprites actifs.','',
 f'Le point de départ immuable reste dans [l’audit candidate.9]({baseline_report_link}). La passe D n’écrase pas ce constat.','',
 '## Fichiers de preuve','',
 '- [Matrice JSON](current-integration-matrix.json).','- [Matrice CSV](current-integration-matrix.csv).','- [Exécution source et coordonnées](current-source-audit.json).','- [Snapshot et SHA](source-snapshot.json).','']
(OUT/'CURRENT_SPRITE_INTEGRATION_AUDIT.md').write_text('\n'.join(lines))
print(json.dumps(summary,ensure_ascii=False,indent=2))
