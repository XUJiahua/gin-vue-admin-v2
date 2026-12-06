"""Validate frozen snapshot bytes; output only strictly validated shell assignments."""
import hashlib,json,re,sys
from pathlib import Path
m=json.loads(Path(sys.argv[1]).read_text())
assert m['format']=='starter-source/v1'
assert re.fullmatch('[0-9a-f]{40}',m['commit']) and re.fullmatch('[0-9a-f]{64}',m['sourceHash'])
assert isinstance(m['sourceDateEpoch'],int) and 0 < m['sourceDateEpoch'] < 9999999999
# Node's compact JSON representation matches this ASCII path inventory.
raw=json.dumps(m['files'],ensure_ascii=False,separators=(',',':')).encode()
assert hashlib.sha256(raw).hexdigest()==m['sourceHash']
for f in m['files']:
 p=Path(f['path'])
 assert not p.is_absolute() and '..' not in p.parts and not p.is_symlink()
 assert hashlib.sha256(p.read_bytes()).hexdigest()==f['sha256']
 assert p.stat().st_mode & 0o777 == f['mode']
print(f"revision={m['commit']}\nexport SOURCE_DATE_EPOCH={m['sourceDateEpoch']}\nexport STARTER_SOURCE_HASH={m['sourceHash']}")
