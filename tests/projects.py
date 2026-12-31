"""Headless regression for the public workspace. Never signs in."""

from playwright.sync_api import sync_playwright
from pathlib import Path
import sys

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173/"
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome", headless=True)
    p = b.new_page(viewport={"width": 1366, "height": 850})
    p.set_default_timeout(8000)
    errors = []
    writes = []
    p.on("pageerror", lambda e: (errors.append(e), print(e.stack)))
    p.on("request", lambda r: writes.append(r.method) if "/api/" in r.url else None)
    p.on("dialog", lambda d: d.accept())

    def click(name):
        p.get_by_text(name, exact=True).first.click()

    def saved():
        p.wait_for_function("() => !saving&&!dirty&&!saveFailure")

    p.goto(url, wait_until="networkidle")
    click("新建画布")
    p.fill("#newName", "海边月刊")
    p.locator(".ratio-list button").nth(7).click()
    click("创建画布")
    p.set_input_files("#upload", str(sorted(Path("prototype/photos").glob("*.jpg"))[0]))
    p.wait_for_selector(".tile")
    saved()
    click("我的项目")
    p.get_by_title("复制项目").click()
    saved()
    assert p.evaluate(
        'projects.length===2&&s.ratio===7&&currentProject.name.endsWith("副本")'
    )
    p.click(".manage")
    click("移出图库")
    saved()
    p.reload(wait_until="networkidle")
    assert p.evaluate(
        "order.length===0 && projects.length===2 && !!photos[s.photo[0].id]"
    )
    click("存为模板")
    p.fill("#tplName", "我的封面")
    click("保存模板")
    saved()
    click("新建画布")
    click("我的模板")
    p.click(".project-open")
    saved()
    click("新建画布")
    click("日杂模板")
    p.wait_for_function(
        '() => document.querySelectorAll(".project-thumb")[2].naturalWidth>0'
    )
    p.screenshot(path="test-results/new-canvas.png")
    p.locator(".project-open").nth(2).click()
    saved()
    assert p.evaluate("s.texts.length>0&&projects.length===4")
    click("我的项目")
    p.wait_for_function(
        '() => Array.from(document.querySelectorAll(".project-thumb")).every(el=>el.naturalWidth>0)'
    )
    p.screenshot(path="test-results/projects.png")
    p.get_by_title("永久删除").first.click()
    saved()
    assert p.evaluate("projects.length===3 && !!photos[s.photo[0].id]")
    for width in [970, 1024, 1200, 1280, 1440]:
        p.set_viewport_size({"width": width, "height": 800})
        assert p.evaluate(
            'document.querySelector("#account").getBoundingClientRect().right<=innerWidth'
        ), width
    assert not errors and not writes, (errors, writes)
    print(
        "PASS: create, copy, hide shared asset, template, magazine, delete, guest isolation"
    )
    b.close()
