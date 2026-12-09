import gzip, hashlib, io, json, os, urllib.error, urllib.request, zipfile
from pathlib import Path
ROOT = Path("/tmp/reserve-recovery")
ROOT.mkdir(parents=True, exist_ok=True)
spec = json.loads((ROOT / "spec.json").read_text())
TOKEN = os.environ["GH_TOKEN"]
BASE = "https://api.github.com/repos/darknigthmare/yautja-la-longue-chasse/"
SOURCE = spec["sourceCommit"]
def api(path):
    req = urllib.request.Request(BASE + path, headers={"Authorization": "Bearer " + TOKEN, "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"})
    with urllib.request.urlopen(req, timeout=60) as response:
        return json.load(response)
run = api("actions/runs/" + str(spec["officialRunId"]))
art = api("actions/artifacts/" + str(spec["artifactId"]))
jobs = api("actions/runs/" + str(spec["officialRunId"]) + "/jobs?per_page=100")
assert run["head_sha"] == art["workflow_run"]["head_sha"] == SOURCE
assert run["conclusion"] == "success" and run["status"] == "completed"
assert art["digest"] == "sha256:" + spec["zipSha256"]
assert not art["expired"] and art["size_in_bytes"] == spec["zipBytes"]
assert next(j for j in jobs["jobs"] if j["id"] == spec["officialJobId"])["conclusion"] == "success"
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None
def temporary_download(path, limit):
    req = urllib.request.Request(BASE + path, headers={"Authorization": "Bearer " + TOKEN, "Accept": "application/vnd.github+json"})
    try:
        response = urllib.request.build_opener(NoRedirect).open(req, timeout=60)
    except urllib.error.HTTPError as exc:
        assert exc.code in (301, 302, 303, 307, 308), exc.code
        target = exc.headers["Location"]
        assert target.startswith("https://")
        # The authorization header remains on api.github.com. The signed file URL is fetched without it.
        response = urllib.request.urlopen(target, timeout=60)
    with response:
        data = response.read(limit + 1)
        assert len(data) <= limit
        return data
raw = temporary_download("actions/artifacts/" + str(spec["artifactId"]) + "/zip", 2000000)
assert len(raw) == art["size_in_bytes"]
assert "sha256:" + hashlib.sha256(raw).hexdigest() == art["digest"]
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    assert z.testzip() is None
(ROOT / "candidate.zip").write_bytes(raw)
(ROOT / "remote-evidence.json").write_text(json.dumps({"run": run, "artifact": art}, indent=2) + "\n")
(ROOT / "official-jobs.json").write_text(json.dumps(jobs, indent=2) + "\n")
log = temporary_download("actions/jobs/" + str(spec["officialJobId"]) + "/logs", 2000000)
packed = gzip.compress(log, mtime=0)
assert gzip.decompress(packed) == log
(ROOT / "official-job.log.gz").write_bytes(packed)
(ROOT / "official-job.receipt.json").write_text(json.dumps({"bytes": len(log), "sha256": hashlib.sha256(log).hexdigest(), "gzipBytes": len(packed)}, indent=2) + "\n")
print(json.dumps({"status": "OFFICIAL_ARTIFACT_VERIFIED", "run": run["id"], "artifact": art["id"], "source": SOURCE, "zipBytes": len(raw), "digest": art["digest"]}))
