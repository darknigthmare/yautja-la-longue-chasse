"""Build the reviewed audit and record real tool exits; visual review remains explicit."""
import datetime
import hashlib
import json
import os
import pathlib
import subprocess
import sys

base = pathlib.Path('/workspace/scratch/fc986ffe88ca')
authoring = pathlib.Path(__file__).parent
out = base / 'outputs/audit_reprise4_20261210'
data_path = base / 'reprise4-evidence/workbook-data.json'
data = json.loads(data_path.read_bytes())
assert data['finalized'] and data['evidenceApproved']
assert data['sourceCommit'] == 'd9338db893c5ac937aed83f5053fc651f95e2572'
assert data['sourceTree'] == '528186b7be06cf7076cc1c0b577510f015916e4c'
if data.get('officialReviewReferences'):
    assert data['officialReviewReferences']['sourceTree'] == data['sourceTree']
else:
    # A complete observation report may explicitly document an external queue.
    # This never admits the runtime: prepare-admission requires both final reviews.
    assert data['officialGenerationPending'] is True
    assert data['auditBoundary'] == 'PUBLISHED_SOURCE_WITH_OFFICIAL_GENERATION_PENDING'
node = os.environ.get('CODEX_PRIMARY_RUNTIME_NODE', '/opt/codex/runtimes/codex-primary-runtime/dependencies/node/bin/node')
python = sys.executable
helpers = pathlib.Path('/home/agent/.codex/skills/builtins/spreadsheets/container_tools')
addon = out / 'reprise-sheet.xlsx'
final = out / 'AUDIT_PRIORITES_YAUTJA_REPRISE4_20261210.xlsx'
sheet = 'Reprise 4 10-12'
steps = [
    ('build', [node, str(authoring / 'build.mjs'), 'final', str(data_path)]),
    ('new-sheet-format', [python, str(helpers / 'set_default_font.py'), str(addon), '--font', 'Helvetica Neue', '--middle', '--print-one-wide', sheet]),
    ('new-sheet-style', [python, str(helpers / 'check_style.py'), str(addon), '--font', 'Helvetica Neue', '--middle', '--body-size', '10', '--title', sheet+'!B2:G2', '--neutral-header', sheet+'!B12:G12', '--neutral-header', sheet+'!C26:G26']),
    ('new-sheet-formulas', [python, str(helpers / 'check_formulas.py'), str(addon), '--scope', sheet+'!B1:G60']),
    ('append-preserving-history', [python, str(authoring / 'append_artifact_sheet.py')]),
    ('saved-worksheet-order', [python, str(helpers / 'check_worksheet_order.py'), str(final)]),
    ('extract-saved-model', [python, str(authoring / 'extract_saved_visual_model.py'), str(final), str(out)]),
    ('render-saved-model', [node, str(authoring / 'render_saved_model.mjs')]),
]
records = []
receipt = out / 'workbook-pipeline-receipt.json'
def sha(b): return hashlib.sha256(b).hexdigest()
for name, argv in steps:
    started = datetime.datetime.now(datetime.timezone.utc).isoformat()
    print(json.dumps({'starting':name}), flush=True)
    log = out / ('pipeline-'+name+'.log')
    with log.open('wb') as stream:
        run = subprocess.run(argv, cwd=authoring, stdout=stream, stderr=subprocess.STDOUT)
    record = {'name':name, 'argv':argv, 'startedAtUtc':started, 'finishedAtUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(), 'exitCode':run.returncode, 'log':log.name, 'logBytes':log.stat().st_size, 'logSha256':sha(log.read_bytes())}
    records.append(record)
    receipt.write_text(json.dumps({'sourceCommit':data['sourceCommit'], 'sourceDataSha256':sha(data_path.read_bytes()), 'steps':records, 'complete':len(records)==len(steps) and run.returncode==0, 'visualReviewPerformed':False}, ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'finished':name, 'exitCode':run.returncode}), flush=True)
    if run.returncode:
        print(log.read_text(errors='replace')[-10000:], flush=True)
        raise SystemExit(run.returncode)
raw = final.read_bytes()
render = json.loads((out/'saved-model-render-receipt.json').read_bytes())
assert render['sourceSha256']==sha(raw)
assert render['computedPriorityCount']==10
print(json.dumps({'status':'WORKBOOK_BUILT_CHECKED_AND_RENDERED_AWAITING_VISUAL_REVIEW', 'bytes':len(raw), 'sha256':sha(raw), 'output':str(final)}),flush=True)
