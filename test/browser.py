"""V1.3 mobile flow, decoration, migration and failure checks (browser platform double)."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright,expect
ROOT='http://127.0.0.1:3000';OUT=Path('artifacts');OUT.mkdir(exist_ok=True);checks=[]
def check(ok,name):
 assert ok,name
 checks.append(name)
def saved(q):
 return q.evaluate('''() => Object.keys(localStorage).filter(k=>k.startsWith('florist.demo.')).map(k=>JSON.parse(localStorage.getItem(k))).sort((a,b)=>b.revision-a.revision).map(x=>JSON.parse(x.payload))[0]''')
def settled(q):q.wait_for_function("document.querySelector('#app').dataset.saveState==='saved'")
def action(q,a):q.locator(f'[data-action="{a}"]').first.click();settled(q)
def section(q,name):q.locator(f'[data-action=section][data-section={name}]').click();settled(q)
def add(q,id):q.locator(f'[data-action="add"][data-id="{id}"]').click();settled(q)
def snap(q,name):q.screenshot(path=str(OUT/f'v13-{name}.png'),full_page=True)
def drag(q,el,dx,dy):
 el.scroll_into_view_if_needed();q.wait_for_timeout(50)
 box=el.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
 q.mouse.move(x,y);q.mouse.down();q.mouse.move(x+dx,y+dy,steps=6);q.mouse.up();settled(q)
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,reduced_motion='reduce');q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 q.goto(ROOT+'/');expect(q.locator('.error-screen')).to_be_visible();check(q.evaluate('localStorage.length')==0,'production never fakes browser saves')
 q.goto(ROOT+'/demo');settled(q);snap(q,'home');check(q.locator('.store-art').count()==1,'home shows the actual shop')
 check(q.locator('.owned-decor').is_visible(),'store has a decoration inventory');snap(q,'store')
 action(q,'view-market');check(q.locator('.market-item').count()==12,'market offers 12 decorations')
 q.locator('[data-action="buy-decor"][data-id="D02"]').click();settled(q);check(saved(q)['coins']==2,'decor costs actual earned coins');check('D02' in saved(q)['store']['owned'],'decor ownership saved')
 q.reload();settled(q);expect(q.locator('[data-action="use-decor"][data-id="D02"]')).to_be_enabled();check(saved(q)['coins']==2,'reload never charges for decor twice')
 q.locator('[data-action="use-decor"][data-id="D02"]').click();settled(q);before=next(x for x in saved(q)['store']['placements'] if x['id']=='D02')
 # Select the explicit transparent hit rectangle to avoid grabbing another prop.
 drag(q,q.locator('[data-decor="D02"] .decor-hit'),30,18);after=next(x for x in saved(q)['store']['placements'] if x['id']=='D02')
 check(after!=before,'decoration drag changes saved coordinates');q.reload();settled(q);check(next(x for x in saved(q)['store']['placements'] if x['id']=='D02')==after,'decoration position survives reload');snap(q,'decorated-store')
 q.locator('[data-action="select-decor"][data-id="D02"]').click();action(q,'store-away');check(not any(x['id']=='D02' for x in saved(q)['store']['placements']),'taking decor down keeps it owned');check('D02' in saved(q)['store']['owned'],'stored decor stays in inventory');action(q,'place-decor')
 section(q,'orders');action(q,'open');action(q,'arrange')
 for _ in range(2):add(q,'F04')
 q.locator('[data-action="subtract"][data-id="F04"]').click();settled(q);check(saved(q)['bouquet']==['F04'],'minus button removes exactly one matching flower')
 add(q,'F04')
 for id in ['F03','F03','F05','F02']:add(q,id)
 check(len(saved(q)['bouquet'])==6,'new budget supports six full stems');check(saved(q)['orders'][0]['budget']==83,'first customer budget increased')
 q.reload();settled(q);check(len(saved(q)['bouquet'])==6,'six stems survive reload');snap(q,'arrange')
 q.locator('[data-action="info"][data-id="F03"]').click();expect(q.locator('.flower-info-dialog')).to_be_visible();action(q,'close-info');action(q,'view-atlas');check(q.locator('.atlas-grid button').count()==60,'atlas contains all 60 flowers');q.locator('[data-action=atlas-flower][data-id=F03]').click();check('坚韧' in q.locator('.flower-reference').inner_text(),'atlas teaches flower meanings');snap(q,'atlas');action(q,'close-info');section(q,'orders')
 action(q,'preview');check(q.locator('.editable-bouquet').count()==1,'delivery has separate editable full-size preview')
 start=saved(q)['layout'][-1].copy();action(q,'stem-left');check(saved(q)['layout'][-1]['x']==start['x']-5,'flower can be positioned precisely')
 q.locator('[data-action="shape"][data-shape="圆形花束"]').click();settled(q);check(saved(q)['shape']=='圆形花束','bouquet preset changes persisted shape')
 # Grab the final rendered flower so another overlapping flower cannot intercept it.
 stem=q.locator('.editable-bouquet [data-stem]').last.locator('.stem-handle');pre=saved(q)['layout'][-1].copy();drag(q,stem,13,-10);post=saved(q)['layout'][-1]
 check(post!=pre,'flower dragging changes arrangement');q.reload();settled(q);check(saved(q)['layout'][-1]==post,'custom bouquet survives reload');snap(q,'preview')
 action(q,'deliver');first=saved(q);check(first['growth']['totalOrders']==1,'completed order grows actual served count');check(first['growth']['lifetimeIncome']==first['results'][0]['income'],'lifetime income tracks sales not wallet balance');q.reload();settled(q);check(saved(q)['coins']==first['coins'],'feedback reload does not double award');action(q,'advance')
 for order in range(2):
  action(q,'arrange')
  for id in ['F04','F04','F03','F03','F05','F02']:add(q,id)
  action(q,'preview');action(q,'deliver')
  if q.locator('[role="dialog"]').count():
   check('接待上限' in q.locator('[role="dialog"]').inner_text(),'level dialog explains capacity changes');snap(q,'level-up');old=saved(q)['growth']['level'];q.reload();settled(q);expect(q.locator('[role="dialog"]')).to_be_visible();check(saved(q)['growth']['level']==old,'pending level notice restores without repeating XP');action(q,'ack-level')
  action(q,'advance')
 check(saved(q)['phase']=='result','complete three orders without losing the day');check(saved(q)['growth']['level']>=2,'quality service levels up the shop');snap(q,'result')
 action(q,'view-records');check('累计营业收入' in q.locator('.records').inner_text(),'records explain accumulated progress');action(q,'back-view');check(q.locator('[data-action=view-ranking]').count()==0,'unsupported leaderboard is hidden without blocking records');section(q,'orders');action(q,'next-day')
 check(saved(q)['day']==2,'next day saved');check(len(saved(q)['orders'])>3,'level growth brings more next-day customers');section(q,'home');q.locator('.facilities summary').click();check('遮阳棚' in q.locator('.facilities').inner_text(),'level grants real visible facilities');snap(q,'upgraded-store');section(q,'orders');action(q,'open');action(q,'arrange')
 for id in ['F05']*9:add(q,id)
 for w,h in [(390,844),(360,640),(320,568),(430,932)]:
  q.set_viewport_size({'width':w,'height':h});q.wait_for_timeout(80);rect=q.locator('.arrange-footer').bounding_box();check(q.evaluate('document.documentElement.scrollWidth<=innerWidth'),'no horizontal overflow '+str((w,h)));check(rect['y']+rect['height']<=q.locator('.bottom-tabs').bounding_box()['y']+1,'nine stems keep footer visible '+str((w,h)));check(q.locator('.shelf-content').bounding_box()['height']>=65,'flower shelf remains usable '+str((w,h)));snap(q,f'{w}x{h}')
 q.set_viewport_size({'width':390,'height':844})
 q.evaluate("window.__SAVE_FAIL__='write'");q.locator('[data-action="subtract"][data-id="F05"]').click();expect(q.locator('.save-banner')).to_be_visible();check(len(saved(q)['bouquet'])==9,'failed write keeps last confirmed snapshot');check(q.locator('.picked-flower').count()==8,'failed write preserves active input');q.evaluate('window.__SAVE_FAIL__=null');action(q,'retry-save');check(len(saved(q)['bouquet'])==8,'retry commits current unsaved input')
 q.evaluate('''() => {const a=Object.keys(localStorage).filter(k=>k.startsWith('florist.demo.')).map(k=>({k,r:JSON.parse(localStorage.getItem(k)).revision})).sort((a,b)=>b.r-a.r);localStorage.setItem(a[0].k,'broken');}''');q.reload();expect(q.locator('.recovery-banner')).to_be_visible();check(True,'one corrupt snapshot recovers backup')
 q.evaluate('''() => Object.keys(localStorage).filter(k=>k.startsWith('florist.demo.')).forEach(k=>localStorage.setItem(k,'broken'))''');q.reload();expect(q.locator('.error-screen')).to_be_visible();check(q.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('florist.demo.')).every(k=>localStorage.getItem(k)==='broken')"),'corrupt snapshots are never silently reset');check(not errors,'no uncaught browser errors');c.close()
 # Real schema-1 snapshot, using the same production keys. No separate migration shortcut.
 c=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce');q=c.new_page();q.goto(ROOT+'/demo');settled(q)
 raw=Path('test/fixtures/v1-live-save.json').read_text();q.evaluate("raw=>{localStorage.clear();localStorage.setItem('florist.demo.florist.save.a',raw)}",raw);q.reload();settled(q);check(saved(q)['schema']==4,'legacy snapshot upgrades to schema 4');check(saved(q)['coins']==138,'legacy coins retained');check('F11' in saved(q)['unlocked'],'legacy flower unlock retained');check(saved(q)['bouquet']==['F04','F02','F02'],'legacy in-progress bouquet retained');check(saved(q)['orders'][0]['maxBranches']==5,'legacy active order keeps original legal limits');action(q,'preview');action(q,'deliver');check(saved(q)['coins']==161,'legacy order can complete at original budget');c.close()
 # A V1 player who exited inside the old upgrade shop can shop and return to results.
 c=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce');q=c.new_page();q.goto(ROOT+'/demo');settled(q)
 raw=Path('test/fixtures/v1-shop-save.json').read_text();old_coins=json.loads(json.loads(raw)['payload'])['coins'];q.evaluate("raw=>{localStorage.clear();localStorage.setItem('florist.demo.florist.save.a',raw)}",raw);q.reload();settled(q)
 check(q.locator('.market').count()==1,'legacy upgrade screen becomes usable new market');check(saved(q)['coins']==old_coins,'legacy completed-day income is not awarded twice');section(q,'orders');check(q.locator('.result').count()==1,'legacy shop can return to its original completed day');c.close()
 b.close()
result={'passed':len(checks),'checks':checks};print(json.dumps(result,ensure_ascii=False,indent=2));(OUT/'browser-results-flow-v13.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
