"""Run with Python 3 from the project folder to build the single-file version."""
from pathlib import Path
import re,base64,html,json
def data(file,mime):
    return 'data:'+mime+';base64,'+base64.b64encode(Path(file).read_bytes()).decode()
def inline(m):
    if m[1] not in ("js/app.js","js/tools.js"):
        return '<script src="'+data(m[1],"text/javascript")+'"></script>'
    code=Path(m[1]).read_text()
    if m[1]=='js/app.js':
        assets={f.stem:base64.b64encode(f.read_bytes()).decode() for f in Path('fonts').glob('*.ttf')}
        code='window.EDIT_FONT_ASSETS='+json.dumps(assets)+';\n'+code
        code=code.replace('fonts/Carlito-Regular.ttf',data('fonts/Carlito-Regular.ttf','font/ttf'))
    return '<script>\n'+re.sub('</script',r'<\\/script',code,flags=re.I)+'\n</script>'
h=Path('index.html').read_text()
h=h.replace('<link rel="stylesheet" href="css/styles.css" />','<style>'+Path('css/styles.css').read_text()+'</style>')
h=re.sub('<script src="([^"]+)"></script>',inline,h)
worker=data('js/pdf.worker.min.js','text/javascript').split(',')[1]
h=h.replace('"js/pdf.worker.min.js"', 'URL.createObjectURL(new Blob([Uint8Array.from(atob("'+worker+'"),c=>c.charCodeAt(0))],{type:"text/javascript"}))')
licenses='\n'.join(f.name+'\n'+f.read_text() for f in [*sorted(Path('licenses').glob('*.txt')),Path('fonts/LICENSE-Carlito.txt')])
h=h.rsplit('</body>',1)[0]+'<template id="licenses">'+html.escape(licenses)+'</template></body></html>'
Path('../Edit-My-PDF-v3.5.html').write_text(h)
