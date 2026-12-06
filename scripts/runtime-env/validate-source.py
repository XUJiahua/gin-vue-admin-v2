"""Validate frozen bytes and return data fields; never executable shell assignments."""
import hashlib,json,re,sys
from pathlib import Path

def require(value,message):
    if not value:raise ValueError(message)

m=json.loads(Path(sys.argv[1]).read_text())
require(m.get('format')=='starter-source/v1','source format')
require(re.fullmatch('[0-9a-f]{40}',m.get('commit','')) and re.fullmatch('[0-9a-f]{64}',m.get('sourceHash','')),'source identity')
require(type(m.get('sourceDateEpoch')) is int and 0<m['sourceDateEpoch']<9999999999,'source epoch')
raw=json.dumps(m['files'],ensure_ascii=False,separators=(',',':')).encode()
require(hashlib.sha256(raw).hexdigest()==m['sourceHash'],'source inventory hash')
root=Path.cwd().resolve()
for entry in m['files']:
    p=Path(entry['path'])
    require(not p.is_absolute() and '..' not in p.parts and bool(p.parts),'source path')
    require(all(not parent.is_symlink() for parent in [p,*p.parents]),'source symlink')
    require(p.is_file() and p.resolve().is_relative_to(root),'source type/root')
    require(hashlib.sha256(p.read_bytes()).hexdigest()==entry['sha256'],'source bytes')
    require(p.stat().st_mode&0o777==entry['mode'],'source mode')
print(m['commit'],m['sourceDateEpoch'],m['sourceHash'],sep='\t')
