import json,re,base64,zipfile
from pathlib import Path as P
s=P(__file__).resolve().parent
def b64(path):return base64.b64encode((s/path).read_bytes()).decode()
licenses="Tempo is free software under the GNU General Public License version 3.\nThe included Stockfish.js 19 Lite single-threaded build v19.0.2 is unmodified.\nEngine sources and build instructions: https://github.com/nmrugg/stockfish.js/tree/v19.0.2\n"+'\n'.join(p.name+'\n'+p.read_text(encoding='utf-8') for p in sorted(s.rglob('*.txt')))
(s/'engine-data.js').write_text('const SF_JS="'+b64('lib/stockfish-19-lite-single.js')+'";\nconst SF_WASM="'+b64('lib/stockfish-19-lite-single.wasm')+'";\nconst THIRD_PARTY='+json.dumps(licenses)+';\n',encoding='utf-8')
h=(s/'index.html').read_text(encoding='utf-8')
css=(s/'style.css').read_text(encoding='utf-8')
for path,mime in [('fonts/manrope.woff2','font/woff2'),('fonts/outfit.woff2','font/woff2')]:
 assert path in css,path
 css=css.replace(path,'data:'+mime+';base64,'+b64(path))
h=h.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
def script(m):
 js=(s/m[1]).read_text(encoding='utf-8')
 return '<script>\n'+js.replace('</script','<\\/script')+'\n</script>'
h=re.sub(r'<script src="(.*?)"></script>',script,h)
assert '<script src' not in h
out=s.parent/'Tempo.html'
out.write_text(h,encoding='utf-8')
print(out)
