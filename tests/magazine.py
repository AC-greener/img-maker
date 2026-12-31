"""uv run --with playwright --with pillow python tests/magazine.py [url]"""

import base64, json, subprocess, sys, tempfile, time, urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173/"
shots = Path("test-results")
shots.mkdir(exist_ok=True)
photo = sorted(Path("prototype/photos").glob("*.jpg"))[6]
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    browser = pw.chromium.launch(channel="chrome", headless=True)
    p = browser.new_page(viewport={"width": 1440, "height": 955})
    errors = []
    requests = []
    p.on("pageerror", lambda e: (errors.append(e), print(e.stack)))
    p.on(
        "request",
        lambda r: (
            requests.append((r.method, r.url)) if r.url.startswith("http") else None
        ),
    )
    p.set_default_timeout(30000)
    # Simulate a slow first visit: resizing must not access the panel before it loads.
    def delay_panel(route):
        time.sleep(0.25)
        route.continue_()

    p.route("**/issue-panel.js", delay_panel, times=1)
    p.goto(url, wait_until="networkidle")
    p.wait_for_selector("#grid")

    def check(expr):
        assert p.evaluate(expr), expr

    def bytext(label):
        p.get_by_text(label, exact=True).first.click()

    def wait_for_save():
        p.wait_for_function("() => !dirty && !saving && !saveFailure")

    def card(i):
        p.click(f'[data-issue="{i}"]')

    p.set_input_files("#upload", str(photo))
    p.wait_for_selector("#pictures img")
    wait_for_save()
    workspace = p.evaluate("snapshot()")
    (root / "workspace.json").write_text(json.dumps(workspace))
    bytext("日杂排版")
    p.wait_for_function(
        '() => [...document.querySelectorAll("[data-issue]")].filter(c=>c.height===400).length===20'
    )
    card(0)
    check("members().length===5 && !s.paper && s.texts.every(t=>t.group)")
    p.get_by_title("复古红").click()
    check('members().every(t=>!t.autoInk&&t.color==="#bc3f36")')
    bytext("自动适配明暗")
    check("members().every(t=>t.autoInk)")
    p.get_by_label("组合缩放").fill("88")
    p.get_by_label("组合旋转").fill("4")
    check("members()[0].angle===4 && members()[0].size<59")
    p.click("#undo")
    p.click("#undo")
    check("members()[0].size===59")
    target = p.locator(".text-box").first
    rect = target.bounding_box()
    x = rect["x"] + rect["width"] / 2
    y = rect["y"] + rect["height"] / 2
    p.mouse.move(x, y)
    p.mouse.down()
    p.mouse.move(x + 18, y - 14, steps=5)
    p.mouse.up()
    check("members()[0].x>10 && members()[2].x>82 && members()[2].y<16")
    # At the canvas edge all members must move by the same amount.
    before = p.evaluate("members().map(t=>[t.x,t.y])")
    rect = target.bounding_box()
    p.mouse.move(rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2)
    p.mouse.down()
    p.mouse.move(1380, 900, steps=5)
    p.mouse.up()
    after = p.evaluate("members().map(t=>[t.x,t.y])")
    for axis in (0, 1):
        offsets = [b[axis] - a[axis] for a, b in zip(before, after)]
        assert min(offsets) > 0 and max(offsets) - min(offsets) < 0.001, offsets
    p.click("#undo")
    target.dblclick()
    check("currentText().vertical && !activeGroup()")
    anchor = p.evaluate("currentText().x")
    p.get_by_title("底端对齐").click()
    assert p.evaluate("currentText().x") == anchor
    check("currentText().align===2")
    p.fill("#copy", "東京の朝、海まで歩く。")
    p.get_by_label("每列字数").fill("5")
    p.get_by_label("每列字数").blur()
    check("currentText().perColumn===5")
    p.get_by_label("换列方向").select_option("ltr")
    p.get_by_label("列间距").fill("30")
    check("currentText().columnGap===30 && currentText().leftToRight")
    bytext("文案")
    p.get_by_label("日杂分类").select_option(label="森林")
    p.locator(".poem").first.click()
    bytext("换一条")
    check(
        "currentText().text!==poems[0][1]&&currentText().perColumn===5&&s.texts.length===5"
    )
    bytext("返回组合 · 森林来信")
    bytext("解除组合")
    bytext("图层")
    p.locator("[data-join]").nth(0).check()
    p.locator("[data-join]").nth(1).check()
    bytext("组合勾选的图层")
    check("members().length===2")
    bytext("日杂排版")
    bytext("装饰")
    p.click('[data-ornament="12"]')
    check("currentText().shape===13 && s.texts.length===6")
    p.click("#props .remove")
    check("s.texts.length===5")
    print("PASS: selection, drag, transforms, double click, poetry, group, ornaments")
    p.evaluate("openDesign({...blank(),photo:s.photo})")
    bytext("整版模板")
    card(11)
    p.wait_for_function(
        '()=>document.fonts.status==="loaded" && !document.querySelector("output").textContent'
    )
    check("s.paper[0]===20 && members().length===11")
    p.screenshot(path=str(shots / "magazine-editor.jpg"))
    p.click("header .line")
    p.fill("#tplName", "日杂")
    p.click("dialog .primary")
    wait_for_save()
    p.reload(wait_until="networkidle")
    p.wait_for_selector("#pictures img")
    check(
        "s.paper[0]===20 && s.texts[0].group===s.texts[1].group&&samples[0].doc.texts.length===11"
    )
    bytext("模板")
    p.click(".template")
    p.fill("dialog textarea", "風の中で。")
    p.click("dialog .primary")
    check('s.texts[0].text==="風の中で。"&&s.paper[0]===20')
    subprocess.run(
        [
            "node",
            "scripts/cover.mjs",
            "render",
            "--dir",
            tmp,
            "--magazine",
            "生活月刊",
            "--text",
            "風の中で。",
            "--photo",
            str(photo),
            "--output",
            "days",
        ],
        check=True,
    )
    png = (root / "exports/days.png").read_bytes()
    img64 = p.evaluate(
        """async()=>{const data=await Maker.render(s,photos);return await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(data)})}"""
    )
    assert png == base64.b64decode(img64)
    (shots / "days.png").write_bytes(png)
    # Probe contrast adaptation on the very same crop, both light and dark.
    for color, expected in [("white", "#1a1a1a"), ("black", "#ffffff")]:
        file = root / (color + ".png")
        Image.new("RGB", (320, 400), color).save(file)
        p.set_input_files("#upload", str(file))
        p.wait_for_function("c=>names[order[0]]===c", arg=file.name)
        p.locator("#grid .tile").first.click()
        bytext("日杂排版")
        card(3)
        p.wait_for_function(
            "c=>[...lettering.children].at(-1).dataset.ink===c", arg=expected
        )
    wait_for_save()
    assert not errors, errors
    assert all(
        method == "GET"
        and urllib.parse.urlsplit(u).netloc == urllib.parse.urlsplit(url).netloc
        for method, u in requests
    )
    print(
        "PASS: paper, local persistence, templates, photo contrast, identical CLI and browser PNG, no upload"
    )
    browser.close()
