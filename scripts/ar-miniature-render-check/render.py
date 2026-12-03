# Renders each world's source layers and its AR miniature with the same camera in headless Chrome
# (SwiftShader WebGL) and diffs the pixels. Usage: python3 scripts/ar-miniature-render-check/render.py . /tmp/out
# Needs Python Playwright; set CHROME_PATH to use an installed Chrome instead of Playwright's Chromium.
import json,sys,asyncio,http.server,threading,functools,os
from playwright.async_api import async_playwright
repo,out=sys.argv[1],sys.argv[2];os.makedirs(out,exist_ok=True)
tools=os.path.dirname(os.path.abspath(__file__))
class H(http.server.SimpleHTTPRequestHandler):
  def translate_path(self,path):
    path=path.split('?')[0]
    return os.path.join(tools,'glb-view.html') if path=='/view' else os.path.join(repo,'public',path.lstrip('/'))
  def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{srv.server_port}'
man=json.load(open(os.path.join(repo,'public/worlds/ar-miniatures/manifest.json')))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':560,'height':420});await pg.goto(base+'/view');rows=[]
    for w in man['worlds']:
      src=await pg.evaluate('([u,s])=>show(u,s)',[['/'+l.removeprefix('public/') for l in w['layers']],w['scale']]);a=await pg.evaluate('Array.from(window.lastPx)')
      await pg.screenshot(path=f"{out}/{w['id']}-source.png")
      mini=await pg.evaluate('([u])=>show(u,0)',[[f"/worlds/ar-miniatures/{w['id']}.glb"]]);bpx=await pg.evaluate('Array.from(window.lastPx)')
      await pg.screenshot(path=f"{out}/{w['id']}-miniature.png")
      d=await pg.evaluate('([a,b])=>diff(a,b)',[a,bpx]);size=[round(mini['bounds']['mx'][k]-mini['bounds']['mn'][k],3) for k in range(3)]
      rows.append({'id':w['id'],'sourceTris':src['tris'],'miniatureTris':mini['tris'],'miniatureSizeMeters':size,**d});print(rows[-1])
    await b.close();json.dump(rows,open(f'{out}/render-comparison.json','w'),indent=1)
asyncio.run(main())
