"""V1.3 targeted checks: in-place flower facts, direct drag, occluded-layer selection and back navigation."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright,expect
OUT=Path('artifacts');OUT.mkdir(exist_ok=True);checks=[]
def check(ok,name):
 assert ok,name
 checks.append(name)
def saved(q):return q.evaluate('''() => Object.keys(localStorage).filter(k=>k.startsWith('florist.demo.')).map(k=>JSON.parse(localStorage.getItem(k))).sort((a,b)=>b.revision-a.revision).map(x=>JSON.parse(x.payload))[0]''')
def settled(q):q.wait_for_function("document.querySelector('#app').dataset.saveState==='saved'")
def action(q,a):q.locator(f'[data-action="{a}"]').first.click();settled(q)
def section(q,name):q.locator(f'[data-action=section][data-section={name}]').click();settled(q)
def add(q,id):q.locator(f'[data-action="add"][data-id="{id}"]').click();settled(q)
def select(q,i):q.locator(f'[data-action="select-stem"][data-index="{i}"]').click()
def shot(q,name):q.screenshot(path=str(OUT/f'v13-{name}.png'),full_page=True)
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,reduced_motion='reduce');q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)))
 q.goto('http://127.0.0.1:3000/demo');settled(q);check(len([x for x in saved(q)['unlocked'] if x.startswith('F')])==12,'twelve flower choices available at startup')
 section(q,'orders');action(q,'open');action(q,'navigate-back');check(saved(q)['phase']=='reception' and saved(q)['ui']['view']=='store','reception can return without abandoning the customer');q.reload();settled(q);check(q.locator('[data-action="open-orders"]').count()==1,'paused customer survives reopening');action(q,'open-orders');action(q,'arrange')
 for id in ['F04','F05','F02','F03','F03']:add(q,id)
 before=saved(q);select(q,0);check(saved(q)==before,'selecting a hidden flower never removes or charges it')
 action(q,'front');top=saved(q);check(top['bouquet'][-1]==before['bouquet'][0],'first-added flower can become topmost');check(top['layout'][-1]==before['layout'][0],'bring-to-front preserves exact flower position')
 check(q.locator('.arrange-stage .bouquet-stem').last.locator('image').get_attribute('href').endswith('F04.svg'),'actual SVG paint order matches topmost selection')
 select(q,0);front_id=saved(q)['bouquet'][0];action(q,'front');check(saved(q)['bouquet'][-1]==front_id,'another formerly covered flower can also be brought forward');action(q,'back');check(saved(q)['bouquet'][0]==front_id,'send-to-back reverses layer order')
 # Direct drag occurs on the arrangement screen, without a full-preview navigation.
 stem=q.locator('.arrange-stage .bouquet-stem').last.locator('.stem-handle');stem.scroll_into_view_if_needed();box=stem.bounding_box();pre=saved(q)['layout'][-1].copy();x=box['x']+box['width']/2;y=box['y']+box['height']/2
 q.mouse.move(x,y);q.mouse.down();q.mouse.move(x+15,y+8,steps=6);q.mouse.up();settled(q)
 check(saved(q)['phase']=='arrange','dragging does not require leaving the working screen');check(saved(q)['layout'][-1]!=pre,'main-screen drag saves actual coordinate changes');shot(q,'main-editor')
 ids=saved(q)['bouquet'];positions=saved(q)['layout'];q.reload();settled(q);check(saved(q)['bouquet']==ids and saved(q)['layout']==positions,'layer order and manual placement survive reload')
 # Popup must not re-create the bouquet or rewrite saved data.
 info=q.locator('[data-action="info"][data-id="F02"]');info.scroll_into_view_if_needed();q.evaluate('window.__sameWorkingScreen=document.querySelector(".arrange")');scroll=q.locator('.shelf-content').evaluate('(e)=>e.scrollTop');raw=q.evaluate('JSON.stringify(localStorage)');info.click()
 expect(q.locator('.flower-info-dialog')).to_be_visible();check(q.locator('.arrange').count()==1 and q.locator('.atlas').count()==0,'flower facts open in a small overlay, not an atlas route');check('配饰' in q.locator('.flower-info-dialog').inner_text(),'popup includes the selected eucalyptus game reference');check('气质' in q.locator('.flower-info-dialog').inner_text() and '价格' in q.locator('.flower-info-dialog').inner_text(),'popup includes mood/color/attributes/price');check(q.evaluate('JSON.stringify(localStorage)')==raw,'opening facts does not rewrite gameplay progress');shot(q,'flower-popup')
 q.keyboard.press('Tab');check(q.locator('.flower-info-dialog').evaluate('(e)=>e.contains(document.activeElement)'),'keyboard focus stays inside popup');q.keyboard.press('Escape');expect(q.locator('.flower-info-overlay')).to_have_count(0)
 check(q.evaluate('document.querySelector(".arrange")===window.__sameWorkingScreen'),'closing popup preserves the original working-screen DOM');check(q.locator('.shelf-content').evaluate('(e)=>e.scrollTop')==scroll,'closing popup preserves shelf scroll position');check(q.evaluate('document.body.style.overflow')!='hidden','closing restores normal scrolling')
 # Header back restores the guest, then the lobby; all selections remain saved.
 action(q,'navigate-back');check(saved(q)['phase']=='reception','arrangement has a back-to-customer action');check(saved(q)['bouquet']==ids,'going back retains the bouquet');action(q,'navigate-back');action(q,'open-orders');action(q,'arrange');check(saved(q)['layout']==positions,'returning through lobby preserves exact placement')
 action(q,'clear')
 for _ in range(18):add(q,'F02')
 check(len(saved(q)['bouquet'])==18,'single bouquet now supports eighteen stems');expect(q.locator('[data-action="add"][data-id="F02"]')).to_be_disabled();check(q.locator('.arrange-stage .bouquet-stem').count()==18,'all eighteen flowers actually render');shot(q,'eighteen-stems')
 for w,h in [(390,844),(360,640),(320,568),(430,932)]:
  q.set_viewport_size({'width':w,'height':h});q.wait_for_timeout(60);rect=q.locator('.arrange-footer').bounding_box();check(rect['y']+rect['height']<=q.locator('.bottom-tabs').bounding_box()['y']+1,'eighteen-stem footer stays visible '+str((w,h)));check(q.evaluate('document.documentElement.scrollWidth<=innerWidth'),'no sideways overflow '+str((w,h)))
 q.set_viewport_size({'width':390,'height':844});action(q,'preview');select(q,0);action(q,'front');check(q.locator('.full-bouquet .bouquet-stem').last.locator('image').get_attribute('href').endswith('F02.svg'),'full preview retains explicit layer control');shot(q,'preview')
 action(q,'back-arrange');action(q,'view-atlas');check(q.locator('.atlas-grid button').count()==60,'full catalogue contains sixty flowers');q.locator('[data-action="atlas-flower"][data-id="F03"]').click();check('逆境中的耐心与坚韧' in q.locator('.flower-reference').inner_text(),'chamomile shows researched symbolism');action(q,'close-info');q.locator('[data-action="atlas-flower"][data-id="F21"]').click();check('Stock' not in q.locator('.flower-reference').inner_text(),'atlas removes English research notes')
 check(not errors,'no unhandled browser errors');c.close()
 # Upgrade from the user's V1.1 save format, preserving money, decorations, XP and order budget.
 c=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce');q=c.new_page();q.goto('http://127.0.0.1:3000/demo');settled(q);raw=Path('test/fixtures/v2-live-save.json').read_text();old=json.loads(json.loads(raw)['payload']);q.evaluate("raw=>{localStorage.clear();localStorage.setItem('florist.demo.florist.save.a',raw)}",raw);q.reload();settled(q);current=saved(q)
 check(current['schema']==4,'schema-2 saves migrate to schema 4');check(current['coins']==old['coins'] and current['growth']==old['growth'],'upgrade preserves wallet and growth');check(current['store']==old['store'],'upgrade preserves purchased decor and placement');check(current['layout']==old['layout'] and current['bouquet']==old['bouquet'],'upgrade preserves customized bouquet');check(current['orders'][0]['budget']==42 and current['orders'][0]['maxBranches']==18,'existing order keeps its price contract but allows more stems');check('F11' in current['unlocked'],'old collected flower IDs survive corrected display names');c.close()
 # Native touch events, not mouse emulation, exercise dragging in the mobile layout.
 c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');q=c.new_page();q.goto('http://127.0.0.1:3000/demo');settled(q);section(q,'orders');action(q,'open');action(q,'arrange')
 for id in ['F04','F05','F02','F03','F03']:add(q,id)
 target=q.locator('.arrange-stage .bouquet-stem').last.locator('.stem-handle');target.scroll_into_view_if_needed();box=target.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2;before=saved(q)['layout'][-1].copy();session=c.new_cdp_session(q)
 session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
 session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+12,'y':y+7,'id':1}]})
 session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});settled(q);check(saved(q)['layout'][-1]!=before,'native touch gesture moves the flower on main screen')
 q.locator('[data-action="select-stem"][data-index="0"]').tap();q.locator('[data-action="front"]').tap();settled(q);check(saved(q)['bouquet'][-1]=='F04','touch can select a hidden flower and make it topmost');q.reload();settled(q);check(saved(q)['bouquet'][-1]=='F04','touch-edited order survives reopening');c.close();b.close()
result={'passed':len(checks),'checks':checks};print(json.dumps(result,ensure_ascii=False,indent=2));(OUT/'browser-results-editor-v13.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
