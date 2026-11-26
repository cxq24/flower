from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from hashlib import sha256
root=Path('dist');out=Path('artifacts');out.mkdir(exist_ok=True)
files=sorted(p for p in root.rglob('*') if p.is_file())
with ZipFile(out/'florist-odd-orders-preview.zip','w',ZIP_DEFLATED) as z:
 for p in files:z.write(p,p.relative_to(root))
p=out/'florist-odd-orders-preview.zip'
print(f'Preview ZIP: {p} ({p.stat().st_size} bytes) sha256={sha256(p.read_bytes()).hexdigest()}')
print('Not yet certified by the current official upload-page Skill; verify on real devices before submission.')
