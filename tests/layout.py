"""Browser regression: theme cycling, reset, and hover must not resize content.

Run on a rendered Jekyll homepage (local or deployed), with Playwright installed:
  python tests/layout.py http://127.0.0.1:4000/
Optionally set CHROMIUM_EXECUTABLE to an installed compatible browser.
"""
import os
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4000/"
WIDTHS = (320, 375, 480, 481, 529, 530, 531, 600, 780, 781, 900, 1100)
SELECTORS = (".hero", ".hero-art", ".frame", "figcaption", ".scene-title",
             ".scene-time", "[data-local-clock]", "[data-mood-label]",
             "[data-mood-cycle]", "#writing", "#work", "#influences",
             "#visual-inspiration", ".footer")
def snapshot(page):
    return page.evaluate("""sels=>Object.fromEntries(sels.map(s=>{
      const r=document.querySelector(s).getBoundingClientRect();
      return [s,[r.x+scrollX,r.y+scrollY,r.width,r.height].map(n=>Math.round(n*100)/100)]
    }).concat([['document',[document.documentElement.clientWidth,
      document.documentElement.scrollWidth,document.documentElement.scrollHeight]]]))""", SELECTORS)

def assert_stable(a,b,context):
    changes={k:(a[k],b[k]) for k in a if any(abs(x-y)>.1 for x,y in zip(a[k],b[k]))}
    assert not changes, (context, changes)

with sync_playwright() as p:
    for touch in (False,True):
        opts={}
        if os.getenv("CHROMIUM_EXECUTABLE"):
            opts["executable_path"]=os.environ["CHROMIUM_EXECUTABLE"]
        if os.getenv("CHROMIUM_TEST_ARGS"):
            opts["args"]=os.environ["CHROMIUM_TEST_ARGS"].split()
        browser=p.chromium.launch(**opts)
        page=browser.new_page(viewport={"width":530,"height":900},has_touch=touch,
            reduced_motion="reduce",timezone_id="America/Los_Angeles")
        page.goto(URL,wait_until="domcontentloaded")
        page.evaluate("document.fonts.ready")
        agora=page.locator(".project-card").filter(has_text="Agora")
        assert agora.count()==1 and agora.locator(".project-locked").inner_text()=="Private"
        assert agora.locator("a").count()==0, "private project card links out"
        cycle=page.locator("[data-mood-cycle]")
        reset=page.locator("[data-mood-reset]")
        for width in WIDTHS:
            page.set_viewport_size({"width":width,"height":900})
            page.evaluate("window.scrollTo(0,0)")
            page.wait_for_timeout(50)
            base=snapshot(page)
            assert base["document"][0]==base["document"][1], (touch,width,"horizontal overflow",base)
            assert reset.is_hidden(), (touch,width,"reset visible initially")
            header=page.locator(".masthead")
            height=header.bounding_box()["height"]
            def assert_edge_header():
                h=header.bounding_box()
                assert abs(h["x"])<=.1 and abs(h["width"]-width)<=.1, (touch,width,"not full width",h)
                styles=header.evaluate("""h=>{const c=getComputedStyle(h),n=getComputedStyle(h.querySelector('nav'));return {radius:c.borderRadius,navRadius:n.borderRadius,navBg:n.backgroundColor,navBorder:n.borderTopWidth,pseudo:getComputedStyle(h,'::before').content}}""")
                assert styles=={"radius":"0px","navRadius":"0px","navBg":"rgba(0, 0, 0, 0)","navBorder":"0px","pseudo":"none"}, (touch,width,styles)
                links=page.get_by_role("navigation",name="Primary").get_by_role("link").all()
                bounds=[a.bounding_box() for a in links]
                assert all(b["x"]>=0 and b["x"]+b["width"]<=width for b in bounds)
                assert all(a["x"]+a["width"]<=b["x"]+.1 for a,b in zip(bounds,bounds[1:]))
            assert_edge_header()
            page.evaluate("scrollTo(0,700)")
            assert abs(header.bounding_box()["y"])<=1, (touch,width,"masthead not sticky")
            assert_edge_header()
            for name, selector in (("Writing","#writing"),("Projects","#work"),("Influences","#influences")):
                link=page.get_by_role("navigation",name="Primary").get_by_role("link",name=name)
                link.tap() if touch else link.click()
                heading=page.locator(selector+" h2").bounding_box()
                assert height-1<=heading["y"]<900, (touch,width,name,"anchor hidden by header",heading)
            page.evaluate("scrollTo(0,0)")
            assert_stable(base,snapshot(page),(touch,width,"sticky scroll"))
            for n in range(3):
                if touch:
                    cycle.tap()
                else:
                    page.locator(".frame").hover()
                    cycle.click()
                assert reset.is_visible()
                assert_stable(base,snapshot(page),(touch,width,n))
            reset.tap() if touch else reset.click()
            assert reset.is_hidden()
            assert_stable(base,snapshot(page),(touch,width,"reset"))
            if not touch:
                for row in page.locator(".influence-list a").all():
                    row.scroll_into_view_if_needed()
                    page.mouse.move(0,0)
                    page.wait_for_timeout(50)
                    before=snapshot(page); height=row.bounding_box()["height"]
                    row.hover()
                    page.wait_for_timeout(50)
                    assert abs(row.bounding_box()["height"]-height)<.1, (width,"hover row changes height")
                    assert_stable(before,snapshot(page),(width,"hover"))
            print(f"{width}px {'touch' if touch else 'pointer'}: stable",flush=True)
        # The art control can be outside a short viewport while Reset is
        # visible. Returning focus must not scroll the user hundreds of pixels.
        page.set_viewport_size({"width":530,"height":350})
        page.evaluate("window.scrollTo(0,0)")
        if touch:
            cycle.tap()
        else:
            page.locator(".frame").hover()
            cycle.click()
        reset.scroll_into_view_if_needed()
        page.evaluate("window.scrollBy(0,100)")
        before=page.evaluate("scrollY")
        assert reset.bounding_box()["y"]>=0 and reset.bounding_box()["y"]+44<=350
        assert cycle.bounding_box()["y"]<0
        reset.tap() if touch else reset.click()
        assert abs(page.evaluate("scrollY")-before)<=1, ("reset focus scrolled viewport",touch,before,page.evaluate("scrollY"))
        assert reset.is_hidden()
        print(f"530px short {'touch' if touch else 'pointer'} viewport: reset does not scroll",flush=True)
        browser.close()
