# Checkpoints locaux conservés

Ce bundle Git standard préserve les commits locaux exacts utilisés par les preuves, jusqu’à `f537a932d57297d2440754a78726389d5820c0e0`. La publication par API a son identité propre ; aucune preuve antérieure ne lui est réattribuée. Le bundle a passé `git bundle verify` avant découpage.

Les parties sont des tranches consécutives du même fichier, dans l’ordre du manifeste. Pour restaurer le bundle après avoir cloné le dépôt publié, depuis ce répertoire :

```python
import hashlib, json
from pathlib import Path
m = json.loads(Path("manifest.json").read_text())
chunks = []
for row in m["parts"]:
    data = Path(row["path"]).read_bytes()
    assert len(data) == row["bytes"]
    assert hashlib.sha256(data).hexdigest() == row["sha256"]
    chunks.append(data)
bundle = b"".join(chunks)
assert len(bundle) == m["bundleBytes"]
assert hashlib.sha256(bundle).hexdigest() == m["bundleSha256"]
Path("/tmp/yautja-checkpoints.bundle").write_bytes(bundle)
```

Depuis le dépôt cloné :

```bash
git bundle verify /tmp/yautja-checkpoints.bundle
git fetch /tmp/yautja-checkpoints.bundle HEAD:refs/heads/recovery/resume-20261210
```

Les prérequis sont les commits des branches source et de leur base, conservés dans l’ascendance de la publication. Le fichier du bundle est exclu de l’inventaire runtime ; il n’accorde aucune admission ni validation artistique.
