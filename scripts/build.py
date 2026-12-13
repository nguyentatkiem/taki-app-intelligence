"""Build existing TAKI demo and the Worker without third-party build dependencies."""
import base64
import json
import pathlib
import runpy
import io
import zipfile

root = pathlib.Path(__file__).resolve().parents[1]
(root/'dist').mkdir(exist_ok=True)
runpy.run_path(str(root/'src/build.py'))
demo = (root/'dist/index.html').read_text()
live = (root/'web/index.html').read_text()
css = (root/'src/ui.css').read_text() + (root/'web/live.css').read_text()
css += (root/'web/hunter.css').read_text()
css += (root/'web/niches.css').read_text()
css += (root/'web/rivals.css').read_text()
css += (root/'web/builder.css').read_text()
css += (root/'web/business.css').read_text()
css += (root/'web/scanner.css').read_text() + (root/'web/money.css').read_text()
css += (root/'web/factory.css').read_text()
for weight, name in [(400,'400Regular'), (700,'700Bold')]:
    font = base64.b64encode((root/'src'/(name+'.woff')).read_bytes()).decode()
    css += '@font-face{font-family:Inter;src:url(data:font/woff;base64,'+font+') format("woff");font-weight:'+str(weight)+';font-display:swap}'
catalog = (root/'backend/catalog.js').read_text().split('const COUNTRIES=')[0]
extension_files = ['aso-campaigns','studio','market-evidence','owned','visibility','coverage-health','review-audit','products','experiments','factory']
extensions = '\n'.join((root/'web'/(name+'.js')).read_text() for name in extension_files)
js = catalog + 'const ICONS = '+(root/'src/icons.json').read_text()+';\n'+(root/'web/live.js').read_text()+'\n'+(root/'web/analysis.js').read_text()+'\n'+(root/'web/expanded.js').read_text()+'\n'+(root/'web/hunter.js').read_text()+'\n'+(root/'web/niches.js').read_text()+'\n'+(root/'web/rivals.js').read_text()+'\n'+(root/'backend/pack-zip.js').read_text()+'\n'+(root/'web/builder.js').read_text()+'\n'+(root/'web/business.js').read_text()+'\n'+(root/'web/scanner.js').read_text()+'\n'+(root/'web/money.js').read_text()+'\n'+(root/'web/validation.js').read_text()+'\n'+extensions+'\n'+(root/'web/actions.js').read_text()
demo = demo.replace('</head>','<style>#app header:before{content:none}#liveLink{font:600 14px Inter,sans-serif;text-decoration:none;color:#2155df;white-space:nowrap;background:#eff3ff;padding:8px 12px;border-radius:8px}</style></head>').replace('<body>','<body><a id="liveLink" href="/">Mở dữ liệu thực</a>')
assets = {path:dict(type=media,body=body) for path,media,body in [
    ('/','text/html; charset=utf-8',live),('/demo','text/html; charset=utf-8',demo),
    ('/live.css','text/css; charset=utf-8',css),('/live.js','text/javascript; charset=utf-8',js)]}
archive = io.BytesIO()
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as package:
    sources = [root / name for name in ['package.json','README.md','.gitignore']]
    for directory in ['backend','web','src','scripts','drizzle','fixtures','upstream','tests']:
        sources.extend(sorted(path for path in (root/directory).rglob('*') if path.is_file() and '__pycache__' not in path.parts))
    for source in sources:
        package.write(source,'taki-app-intelligence/'+source.relative_to(root).as_posix())
package_bytes = archive.getvalue()
worker = 'const SOURCE_ZIP = '+json.dumps(base64.b64encode(package_bytes).decode())+';\n'
worker += 'const BASELINE = '+(root/'fixtures/baseline.json').read_text()+';\nconst assets = '+json.dumps(assets,ensure_ascii=False)+';\n'
for name in ['google-form','catalog','sources','storage','intelligence','coverage','imports','assistant','hunter','blueprints','niche-catalog','niches','listing','rivals','builder','design','contracts','storyboard','pack','pack-zip','business','economics','business-report','scanner','scanner-exports','money-catalog','money','money-export','validation','validation-refresh','validation-report','aso-pacing','forecast','radar','repo-catalog','repositories',*extension_files,'mcp','router']:
    worker += (root/'backend'/(name+'.js')).read_text()+'\n'
out = root/'dist/server'
out.mkdir(parents=True,exist_ok=True)
(out/'index.js').write_text(worker)
(root/'dist/index.html').unlink()

