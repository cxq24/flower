"""Separate downloadable browser demo. Not a platform upload package."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
root=Path('dist');out=Path('artifacts');out.mkdir(exist_ok=True)
html=(root/'index.html').read_text().replace('<script defer src="./app.js"></script>','<script src="./demo-bridge.js"></script><script defer src="./app.js"></script>')
with ZipFile(out/'flower-browser-demo.zip','w',ZIP_DEFLATED) as z:
 for p in sorted(root.rglob('*')):
  if p.is_file() and p.name!='index.html':z.write(p,p.relative_to(root))
 z.writestr('demo.html',html)
 z.write('dev/bridge.js','demo-bridge.js')
 z.writestr('请先阅读.txt','浏览器体验包：解压后使用Chrome或Edge打开demo.html。\n此包使用独立的演示存储，数据只保存在当前浏览器中，不是小红书真机存档验证。\n不要把此演示包上传小红书；正式产物不含demo-bridge.js。\n')
print('Created artifacts/flower-browser-demo.zip; extract and open demo.html (not for platform upload).')
