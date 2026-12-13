from pathlib import Path
from base64 import b64encode
p=Path('src')
def read(f): return (p/f).read_text()
css=read('ui.css')
for w,weight in [(400,'400Regular'),(700,'700Bold')]:
 data=b64encode((p/(weight+'.woff')).read_bytes()).decode()
 css='@font-face{font-family:Inter;src:url(data:font/woff;base64,'+data+') format("woff");font-weight:'+str(w)+';font-display:swap}\n'+css
out='''<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>TAKI App Intelligence</title><meta name="theme-color" content="#184be0"><link rel="icon" href="data:image/svg+xml,%3Csvg viewBox='0 0 32 32' xmlns='http://www.w3.org/2000/svg'%3E%3Crect width='32' height='32' fill='%232652ed' rx='8'/%3E%3Cpath fill='white' d='M4 7h25l-3 5H4Zm9 7h6v12h-6Z'/%3E%3C/svg%3E"><style id="takiStyle">'''+css+'''</style></head><body><div id="app"></div><div id="float"></div><div id="tt"></div><div id="toast" role="status"></div><script type="text/plain" id="licenses">'''+read('Inter.txt')+read('Lucide.txt')+'''</script><script id="logic">const icons='''+read('icons.json')+';\n'+'\n'.join(read(f+'.js') for f in ['data','components','market','pages','dialogs','events'])+'''</script></body></html>'''
Path('dist/index.html').write_text(out)
