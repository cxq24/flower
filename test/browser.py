"""Functional mobile checks against npm run dev; browser adapter is never in production."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright, expect
ROOT='http://127.0.0.1:3000'
OUT=Path('artifacts');OUT.mkdir(exist_ok=True)
checks=[]
def check(condition,label):
 assert condition,label
 checks.append(label)
def saved(page):
 return page.evaluate('''() => Object.keys(localStorage).filter(k=>k.startsWith('florist.demo.')).map(k=>JSON.parse(localStorage.getItem(k))).sort((a,b)=>b.revision-a.revision).map(x=>JSON.parse(x.payload))[0]''')
def settled(page):
 expect(page.locator('.save-status')).to_have_text('进度已保存')
def action(page,a):
 page.locator(f'[data-action="{a}"]').click();settled(page)
def add(page,id):
 page.locator(f'[data-action="add"][data-id="{id}"]').click();settled(page)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 context=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,reduced_motion='reduce')
 page=context.new_page();errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
 page.goto(ROOT+'/');expect(page.locator('.error-screen')).to_be_visible()
 check('小红书' in page.locator('[role="alert"]').inner_text(),'production refuses to fake storage when SDK missing')
 check(page.evaluate('localStorage.length')==0,'production does not create browser-storage fallback')
 page.goto(ROOT+'/demo');expect(page.locator('[data-action="open"]')).to_be_visible();settled(page)
 page.screenshot(path=str(OUT/'01-home.png'))
 action(page,'open');page.screenshot(path=str(OUT/'02-reception.png'));action(page,'arrange')
 expect(page.locator('[data-action="deliver"]')).to_be_disabled()
 for id in ['F06','F06','F06']:add(page,id)
 expect(page.locator('[data-action="deliver"]')).to_be_disabled();check('超预算 5' in page.locator('.arrange-message').inner_text(),'overbudget cannot deliver')
 action(page,'clear')
 for id in ['F04','F02','F02']:add(page,id)
 check(saved(page)['bouquet']==['F04','F02','F02'],'full bouquet is persisted before delivery')
 page.screenshot(path=str(OUT/'03-arrange.png'))
 page.reload();settled(page)
 check(page.locator('.picked-flower').count()==3,'mid-bouquet reload restores selected stems')
 check('13' in page.locator('.budget strong').inner_text(),'mid-bouquet reload restores total')
 # A failed write keeps the active state, blocks delivery, and can be retried.
 page.evaluate("window.__SAVE_FAIL__='write'");page.locator('[data-action="remove"]').first.click()
 expect(page.locator('.save-banner')).to_be_visible();expect(page.locator('[data-action="deliver"]')).to_be_disabled()
 check(page.locator('.picked-flower').count()==2,'unsaved input remains in the page')
 page.evaluate('window.__SAVE_FAIL__=null');action(page,'retry-save');add(page,'F04')
 action(page,'deliver');check(saved(page)['coins']==43,'first order awards expected income once')
 check(len(saved(page)['results'])==1,'first delivery stored as one completed operation')
 page.screenshot(path=str(OUT/'04-feedback.png'))
 page.reload();settled(page);check(saved(page)['coins']==43,'reload during delivery does not award twice')
 action(page,'advance');action(page,'arrange')
 for id in ['F03','F02','F02']:add(page,id)
 action(page,'deliver');action(page,'advance');action(page,'arrange')
 for id in ['F05','F02','F02']:add(page,id)
 action(page,'deliver');action(page,'advance')
 check(saved(page)['phase']=='result','three orders complete the day')
 check(saved(page)['lastSummary']['income']==saved(page)['coins']-20,'day revenue matches delivered income')
 page.screenshot(path=str(OUT/'05-result.png'))
 result_rect=page.locator('.result-actions').bounding_box();check(result_rect['y']+result_rect['height']<=844,'result and both exits fit mobile viewport')
 for size in [(360,640),(320,568),(430,932)]:
  page.set_viewport_size({'width':size[0],'height':size[1]});check(page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'result no horizontal overflow '+str(size))
 page.set_viewport_size({'width':390,'height':844})
 action(page,'shop');before=saved(page)['coins'];page.locator('[data-action="buy"][data-id="F11"]').click();settled(page)
 check(saved(page)['coins']==before-18,'purchase deducts correct price');expect(page.locator('[data-action="buy"][data-id="F11"]')).to_be_disabled()
 page.reload();settled(page);check('F11' in saved(page)['unlocked'],'purchased unlock survives reload');check(saved(page)['coins']==before-18,'purchase does not charge twice after reload')
 page.screenshot(path=str(OUT/'06-shop.png'))
 action(page,'next-day');check(saved(page)['day']==2,'next day increments exactly once')
 page.reload();settled(page);check(saved(page)['day']==2,'day advance persists across reload')
 action(page,'open');action(page,'arrange');expect(page.locator('[data-action="add"][data-id="F11"]')).to_be_visible()
 for size in [(390,844),(360,640),(320,568),(430,932)]:
  page.set_viewport_size({'width':size[0],'height':size[1]});page.wait_for_timeout(70)
  footer=page.locator('.arrange-footer').bounding_box()
  check(page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'arrange no horizontal overflow '+str(size))
  check(footer['y']+footer['height']<=size[1]+1,'delivery action remains visible '+str(size))
  check(page.locator('.shelf-content').bounding_box()['height']>=65,'shelf remains usable '+str(size))
  page.screenshot(path=str(OUT/f'viewport-{size[0]}x{size[1]}.png'))
 page.set_viewport_size({'width':390,'height':844})
 # Five long labels and actual container controls must still leave actions visible.
 for _ in range(5):add(page,'F05')
 for size in [(390,844),(320,568)]:
  page.set_viewport_size({'width':size[0],'height':size[1]});page.wait_for_timeout(50)
  rect=page.locator('.arrange-footer').bounding_box()
  check(rect['y']+rect['height']<=size[1]+1,'five selected stems keep footer visible '+str(size))
 page.set_viewport_size({'width':390,'height':844})
 page.evaluate('''() => {window.xhs.miniTool.getWindowInfo=async()=>({windowHeight:844,safeArea:{top:24,bottom:810},menuButtons:{capsule:{left:270,top:25,right:370,bottom:61,width:100,height:36}}});window.dispatchEvent(new Event('resize'));}''')
 page.wait_for_timeout(100)
 check(page.evaluate('getComputedStyle(document.querySelector("#app")).getPropertyValue("--safe-top").trim()')=='69px','native capsule gets measured top clearance')
 check(page.locator('.arrange-footer').bounding_box()['y']+page.locator('.arrange-footer').bounding_box()['height']<=845,'native safe areas preserve footer position')
 # The newest corrupted slot recovers the previous valid record.
 page.evaluate('''() => {const records=Object.keys(localStorage).filter(k=>k.startsWith('florist.demo.')).map(k=>({k,r:JSON.parse(localStorage.getItem(k)).revision})).sort((a,b)=>b.r-a.r);localStorage.setItem(records[0].k,'broken');}''')
 page.reload();expect(page.locator('.recovery-banner')).to_be_visible();check('恢复' in page.locator('.recovery-banner').inner_text(),'corrupt newest save recovers previous valid snapshot')
 # Both corrupt never silently reset.
 page.evaluate('''() => Object.keys(localStorage).filter(k=>k.startsWith('florist.demo.')).forEach(k=>localStorage.setItem(k,'broken'))''')
 page.reload();expect(page.locator('.error-screen')).to_be_visible();check(page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('florist.demo.')).every(k=>localStorage.getItem(k)==='broken')"),'corrupt saves remain intact for recovery')
 check(not errors,'no uncaught browser errors')
 context.close()
 # Read failure during boot must not overwrite a previously valid save.
 c=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce');q=c.new_page();q.goto(ROOT+'/demo');settled(q)
 original=q.evaluate('JSON.stringify(localStorage)');q.add_init_script("window.__SAVE_FAIL__='read'");q.reload();expect(q.locator('.error-screen')).to_be_visible()
 check(q.evaluate('JSON.stringify(localStorage)')==original,'failed boot read does not replace a previous save')
 q.evaluate('window.__SAVE_FAIL__=null');q.locator('[data-action="boot"]').click();settled(q)
 check(q.locator('[data-action="open"]').count()==1,'boot read can recover after retry')
 c.close();browser.close()
print(json.dumps({'passed':len(checks),'checks':checks},ensure_ascii=False,indent=2))
(OUT/'browser-results.json').write_text(json.dumps({'passed':len(checks),'checks':checks},ensure_ascii=False,indent=2))
