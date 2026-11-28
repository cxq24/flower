"""V1.3: page boundaries, atlas scroll, warehouse use and native UI geometry.

The native SDK below is a test double, not evidence of production authorization.
"""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright, expect

OUT = Path('artifacts')
checks = []
def check(value, name):
    assert value, name
    checks.append(name)
def settled(q):
    q.wait_for_function("document.querySelector('#app').dataset.saveState==='saved'")
def click(q, action):
    q.locator(f'[data-action={action}]').first.click()
    settled(q)
def section(q, name):
    q.locator(f'[data-action=section][data-section={name}]').click()
    settled(q)
def saved(q):
    return q.evaluate("""() => Object.keys(localStorage).filter(k=>k.startsWith('florist.demo.')).map(k=>JSON.parse(localStorage.getItem(k))).sort((a,b)=>b.revision-a.revision).map(x=>JSON.parse(x.payload))[0]""")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    c = b.new_context(viewport={'width':390,'height':844}, reduced_motion='reduce')
    q = c.new_page()
    errors = []
    q.on('pageerror', lambda e: errors.append(str(e)))
    q.goto('http://127.0.0.1:3000/demo'); settled(q)
    check(q.locator('.store-view').count() == 1, 'home opens the editable physical store')
    check(q.locator('.bottom-tabs button').all_inner_texts() == ['首页','订单','花市','我的'], 'four distinct top-level tabs')
    check('进度已保存' not in q.locator('body').inner_text(), 'no persistent saved label in header')
    for tab, screen in [('orders','.orders-hub'),('market','.market'),('mine','.mine')]:
        section(q, tab)
        check(q.locator(screen).count() == 1, tab+' opens its own page')
        check(q.locator('.bottom-tabs [aria-current=page]').inner_text() == {'orders':'订单','market':'花市','mine':'我的'}[tab], tab+' highlights current tab')
    check(q.locator('[data-action=view-ranking]').count() == 0, 'missing native ranking capability hides entry')
    q.screenshot(path=str(OUT/'v13-mine.png'))
    click(q,'view-achievements')
    check(q.locator('.achievement-page').count() == 1 and not q.locator('.records').count(), 'achievements have a dedicated page')
    click(q,'back-view');click(q,'view-records')
    check(not q.locator('.achievements').count(), 'records do not duplicate achievements')
    click(q,'back-view');click(q,'view-atlas')
    check(q.locator('.atlas-grid button').count()==60 and not q.locator('.atlas-detail').count(), 'atlas contains sixty flowers without a detached top detail')
    last=q.locator('[data-action=atlas-flower][data-id=F44]')
    last.scroll_into_view_if_needed(); q.wait_for_timeout(60)
    scroll=q.evaluate('scrollY'); storage=q.evaluate('JSON.stringify(localStorage)')
    q.evaluate('window.__atlas=document.querySelector(".atlas")')
    last.click(); expect(q.locator('.flower-info-dialog')).to_be_visible()
    check(q.locator('#flower-info-title').inner_text()=='紫苑', 'lower atlas flower opens its own nearby popup')
    check(q.evaluate('scrollY')==scroll and scroll>500, 'reading flower facts never jumps to page top')
    text=q.locator('.flower-reference').inner_text()
    check('资料' not in text and '来源' not in text and '游戏表达' not in text, 'popup removes research commentary')
    box=q.locator('.flower-info-dialog').bounding_box()
    check(box['y']>=0 and box['y']+box['height']<=844, 'flower facts fit inside viewport')
    q.screenshot(path=str(OUT/'v13-atlas-popup.png'))
    click(q,'close-info')
    check(q.evaluate('document.querySelector(".atlas")===window.__atlas') and q.evaluate('scrollY')==scroll, 'closing atlas popup retains original page and position')
    check(q.evaluate('JSON.stringify(localStorage)')==storage, 'atlas popup performs no save write')
    for fid, meaning in [('F01','恒久的爱'),('F02','配饰'),('F08','无')]:
        q.locator(f'[data-action=atlas-flower][data-id={fid}]').click()
        check(q.locator('.atlas-meaning').inner_text()==meaning, fid+' has concise meaning or clear fallback')
        check('Baby' not in q.locator('.flower-reference').inner_text(), 'no English source explanation '+fid)
        click(q,'close-info')
    section(q,'orders');click(q,'open')
    for w,h in [(320,568),(390,844)]:
        q.set_viewport_size({'width':w,'height':h})
        q.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
        button=q.locator('[data-action=arrange]').bounding_box()
        check(button['y']+button['height']<=q.locator('.bottom-tabs').bounding_box()['y'], 'reception action is clear of bottom tabs '+str((w,h)))
    click(q,'arrange')
    for fid in ['F04','F05','F02','F03','F03']:
        q.locator(f'[data-action=add][data-id={fid}]').click();settled(q)
    before=saved(q)
    for tab in ['home','market','mine','orders']:
        section(q,tab)
    after=saved(q)
    check(after['phase']=='arrange' and after['bouquet']==before['bouquet'] and after['layout']==before['layout'] and after['coins']==before['coins'], 'tab changes preserve an unfinished bouquet, position and money')
    section(q,'market')
    q.locator('[data-action=buy-decor][data-id=D02]').click();settled(q)
    q.locator('[data-action=use-decor][data-id=D02]').click();settled(q)
    check(q.locator('.store-view [data-decor=D02]').count()==1, 'owned market item places visibly into the actual store')
    check(saved(q)['coins']==2, 'placing never charges again')
    click(q,'decor-right'); placed=next(x for x in saved(q)['store']['placements'] if x['id']=='D02')
    q.locator('[data-action=use-decor][data-id=D02]').click();settled(q)
    check(next(x for x in saved(q)['store']['placements'] if x['id']=='D02')==placed, 'adjust-position preserves existing placement')
    click(q,'store-away')
    check(q.locator('.store-view [data-decor=D02]').count()==0, 'return to warehouse visibly removes the item')
    q.locator('[data-action=use-decor][data-id=D02]').click();settled(q)
    check(q.locator('.store-view [data-decor=D02]').count()==1, 'warehouse place button restores the item in one tap')
    q.reload();settled(q)
    check(q.locator('.store-view [data-decor=D02]').count()==1 and saved(q)['coins']==2, 'placement and balance survive reopening')
    q.screenshot(path=str(OUT/'v13-store.png'))
    check(not errors,'navigation flow has no unhandled errors')
    c.close()

    # Simulate production native geometry and ranking eligibility, without demo strip.
    for denied in [False,True]:
        c=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
        def bridge(route):
            source=Path('dev/bridge.js').read_text().replace('window.__FLORIST_DEMO__ = true','window.__FLORIST_DEMO__ = false')
            source+='''
window.__scores=[];
window.xhs.miniTool.getWindowInfo=async()=>({windowWidth:390,windowHeight:844,safeArea:{top:24,bottom:810},menuButtons:{capsule:{left:282,top:25,right:378,bottom:61,width:96,height:36}}});
window.xhs.miniTool.submitScore=async o=>{window.__scores.push(o);DENIAL return {score:o.score};};
window.xhs.miniTool.getRankList=async()=>({data:[{rank:1,score:2.3123,nickname:'测试花店'}]});
window.xhs.miniTool.getMyRank=async()=>({status:'EXACT',rank:1,score:2.3123});
'''.replace('DENIAL',"throw {errCode:1005};" if denied else '')
            route.fulfill(status=200,content_type='application/javascript',body=source)
        c.route('**/dev/bridge.js',bridge)
        q=c.new_page();q.goto('http://127.0.0.1:3000/demo');settled(q)
        q.wait_for_function('window.__scores.length===1')
        q.wait_for_function("document.querySelector('#app').style.getPropertyValue('--header-top')==='25px'")
        brand=q.locator('.brand').bounding_box();wallet=q.locator('.wallet-row').bounding_box()
        check(abs(brand['y']+brand['height']/2-43)<1, 'title aligns with native capsule center '+str(denied))
        check(brand['y']>=24 and brand['x']+brand['width']<282, 'title avoids native clock and capsule '+str(denied))
        check(wallet['y']>=brand['y']+brand['height'], 'wallet is below the title '+str(denied))
        check(q.locator('.bottom-tabs').bounding_box()['height']==94, 'bottom tabs reserve native home indicator '+str(denied))
        section(q,'mine')
        if denied:
            expect(q.locator('[data-action=view-ranking]')).to_have_count(0)
            check(saved(q)['coins']==20,'denied ranking does not affect game saving')
        else:
            click(q,'view-ranking')
            expect(q.locator('.rank-section li')).to_have_count(1)
            check('测试花店' in q.locator('.rank-section').inner_text() and '第 1 名' in q.locator('.my-rank').inner_text(), 'authorized SDK displays platform scores and own rank')
            check(q.evaluate('window.__scores')==[{'board':1,'score':0}], 'eligible player score reports automatically once without collecting profile fields')
            q.screenshot(path=str(OUT/'v13-ranking-mock.png'))
        c.close()
    b.close()
result={'passed':len(checks),'checks':checks}
(OUT/'browser-results-navigation-v13.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
print(json.dumps(result,ensure_ascii=False,indent=2))
