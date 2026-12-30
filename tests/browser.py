"""uv run --with playwright --with pillow python tests/browser.py [url]"""

from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import json, subprocess, sys, tempfile, urllib.parse

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173/"
files = sorted(Path("prototype/photos").glob("*.jpg"))[:4]
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    browser = pw.chromium.launch(channel="chrome", headless=True)
    p = browser.new_page(viewport={"width": 1440, "height": 960}, accept_downloads=True)
    errors = []
    network = []
    p.on("pageerror", lambda e: (print("error", e), errors.append(str(e))))
    p.on(
        "request",
        lambda r: (
            network.append((r.method, r.url)) if r.url.startswith("http") else None
        ),
    )
    p.on(
        "console",
        lambda e: print("console", e.text[:150]) if e.type == "error" else None,
    )
    # Exercise real FileSystemDirectoryHandle reads/writes, substituting only the OS picker.
    p.add_init_script(
        "window.showDirectoryPicker=async()=>navigator.storage.getDirectory()"
    )
    p.set_default_timeout(90000)
    p.goto(url, wait_until="networkidle")
    p.wait_for_selector("#grid")
    click = p.click

    def nav(s):
        p.locator("nav").get_by_text(s, exact=True).click()

    def saved():
        p.wait_for_function("() => !dirty && !saving && !saveFailure")

    def check(expr):
        assert p.evaluate(expr), expr

    def export(fmt, scale):
        click("header .primary")
        p.select_option("#fmt", fmt)
        p.select_option("#resolution", str(scale))
        with p.expect_download() as download:
            click("#download")
        path = root / download.value.suggested_filename
        download.value.save_as(path)
        with Image.open(path) as image:
            assert (
                image.size == (1080 * scale, 1440 * scale)
                and image.format == fmt.upper()
            )
            image.load()
            if fmt == "png":
                assert image.getpixel((5, 720 * scale))[:3] == (255, 255, 255)
        return path.read_bytes()

    p.set_input_files("#upload", [str(i) for i in files[:3] + files[:1]])
    p.wait_for_selector("#grid .tile")
    check("order.length===3")
    nav("布局")
    click("[title=上大下二]")
    check("s.gap===0 && s.photo.every(f=>f.id)")
    p.fill("#gapNumber", "18")
    p.locator("#gapNumber").blur()
    check("s.gap===18")
    click('#pictures [data-slot="0"]')
    p.locator("#photoZoom").fill("175")
    check("s.photo[0].scale===1.75")
    cell = p.locator('[data-slot="0"]').bounding_box()
    x = cell["x"] + cell["width"] / 2
    y = cell["y"] + cell["height"] / 2

    def drag(tx, ty):
        p.mouse.move(x, y)
        p.mouse.down()
        p.mouse.move(tx, ty, steps=5)
        p.mouse.up()

    drag(x + 35, y + 25)
    check("s.photo[0].x<.5 && s.photo[0].y<.5")
    before = p.evaluate("s.photo[0]")
    drag(20, 20)
    assert before == p.evaluate("s.photo[0]")
    drag(x - 90, y + cell["height"])
    assert before == p.evaluate("s.photo[1]")
    click("#undo")
    assert before == p.evaluate("s.photo[0]")
    click("#redo")
    nav("文字")
    click("#library .primary")
    p.fill("#copy", "秋日的光影")
    check(
        "Array.from(document.querySelectorAll('.fontrow span')).every(e=>e.textContent==='秋日的光影')"
    )
    p.locator(".fontrow").nth(1).click()
    click("#props .add-text")
    p.fill("#copy", "VOL. 01")
    click("#props .remove")
    check("s.texts.length===1")
    p.wait_for_function('() => document.fonts.status==="loaded"')
    saved()
    nav("元素")
    click(".decorations button:nth-child(5)")
    check("s.texts[1].shape===4")
    nav("图层")
    click("button[title=下移一层]:enabled")
    check("s.texts[0].shape===4")
    click("#props .remove")
    nav("文字")
    p.mouse.move(30, 20)
    p.wait_for_timeout(2600)
    Path("test-results").mkdir(exist_ok=True)
    p.screenshot(path="test-results/editor.jpg")
    # New families stay local; a search must also load previews below the fold.
    check("typefaces.length===14 && currentText().font===1")
    search = p.get_by_placeholder("搜索字体名称")
    search.fill("像素")
    p.wait_for_function(
        "() => document.querySelector('[data-face=FusionPixel]').style.fontFamily==='FusionPixel'"
    )
    search.fill("")
    p.locator(".fontrow").last.scroll_into_view_if_needed()
    p.wait_for_function(
        "() => Array.from(document.querySelectorAll('[data-face]')).slice(8).every(el=>el.style.fontFamily===el.dataset.face && document.fonts.check('32px '+el.dataset.face))"
    )
    p.get_by_text("得意黑", exact=True).click()
    p.mouse.move(30, 20)
    check("currentText().font===8")

    # Continuous size changes are previews until release; undo them in one step.
    slider = p.locator("#sizeSlider").bounding_box()
    left, w = slider["x"], slider["width"]
    cy = slider["y"] + slider["height"] / 2
    initial = p.evaluate("historyIndex")
    box = p.locator(".text-box.selected")
    height = box.bounding_box()["height"]
    p.mouse.move(left + w * 0.27, cy)
    p.mouse.down()
    p.mouse.move(left + w * 0.44, cy, steps=7)
    check(
        "sizeNumber.value===sizeSlider.value && +sizeNumber.value>120 && currentText().size===88"
    )
    assert box.bounding_box()["height"] > height
    p.mouse.up()
    check("currentText().size===+sizeNumber.value")
    assert p.evaluate("historyIndex") == initial + 1
    click("#undo")
    check("currentText().size===88 && sizeSlider.value==='88'")
    p.fill("#sizeNumber", "116")
    check("sizeSlider.value==='116' && currentText().size===88")
    p.locator("#sizeNumber").blur()
    check("currentText().size===116")

    # Check independent guides and ensure cancellation does not change the design.
    canvas = p.locator("#cover").bounding_box()
    cx = canvas["x"] + canvas["width"] / 2
    cy = canvas["y"] + canvas["height"] / 2
    p.mouse.move(cx, cy)
    p.mouse.down()
    check("centerGuides.hidden")
    p.mouse.move(cx + 42, cy - 130, steps=4)
    check("!centerGuides.hidden && !centerGuides.className")
    p.mouse.move(cx + 42, cy + 3)
    check("centerGuides.className==='snap-y'")
    p.mouse.move(cx + 4, cy - 130)
    check("centerGuides.className==='snap-x'")
    p.screenshot(path="test-results/center-guides.png")
    p.mouse.up()
    check("centerGuides.hidden && currentText().x===50 && currentText().y<45")
    off_center = p.evaluate("currentText().y")
    p.mouse.down()
    p.mouse.move(cx + 2, cy + 3, steps=4)
    check("centerGuides.matches('.snap-x.snap-y')")
    box.dispatch_event("pointercancel")
    p.mouse.up()
    check("centerGuides.hidden")
    assert p.evaluate("currentText().y") == off_center
    p.mouse.move(cx, cy - 130)
    p.mouse.down()
    p.mouse.move(cx + 3, cy + 2, steps=4)
    p.mouse.up()
    check("centerGuides.hidden && currentText().x===50 && currentText().y===50")
    click("#undo")
    assert p.evaluate("currentText().y") == off_center
    click("#redo")
    check("currentText().y===50")
    print(
        "PASS: font previews, size slider, independent snapping, cancellation, undo/redo"
    )
    click("header .line")
    p.fill("#tplName", "旅途")
    click("dialog .primary")
    saved()
    p.reload(wait_until="networkidle")
    p.wait_for_function("() => !document.body.inert")
    check(
        "order.length===3 && samples.length===1 && s.gap===18 && s.texts[0].font===8 && s.texts[0].size===116"
    )
    nav("模板")
    click(".template")
    p.fill("dialog textarea", "沿途风光")
    p.locator("dialog select").first.select_option(index=2)
    click("dialog .primary")
    check("s.texts[0].text==='沿途风光' && samples[0].doc.texts[0].text==='秋日的光影'")
    saved()
    click("#crop")
    data = export("png", 2)
    click("#crop")
    assert data == export("png", 2)
    export("jpeg", 3)
    export("webp", 1)
    print("PASS: gallery, crop, swap, text, templates, reload, exports")
    click("#status")
    p.get_by_text("连接工作文件夹", exact=True).click()
    p.wait_for_function("() => !!directory && !saving && !dirty")
    state = p.evaluate("Maker.readFolder(directory)")
    assert state["current"] == p.evaluate("s")
    (root / "workspace.json").write_text(json.dumps(state))
    (root / "gallery").mkdir()
    import hashlib

    for file in files[:3]:
        raw = file.read_bytes()
        (root / "gallery" / hashlib.sha256(raw).hexdigest()).write_bytes(raw)
    subprocess.run(
        [
            "node",
            "scripts/cover.mjs",
            "render",
            "--dir",
            tmp,
            "--template",
            "旅途",
            "--text",
            "云海",
            "--photo",
            str(files[3]),
            "--output",
            "agent",
        ],
        check=True,
    )
    assert Image.open(root / "exports/agent.png").size == (1080, 1440)
    assert json.loads((root / "workspace.json").read_text()) == state
    # Reproduce the CLI copying an entirely new asset into the linked folder.
    # It has never been imported into the browser, so reopening must use the folder.
    import base64

    raw = files[3].read_bytes()
    p.evaluate(
        """async ([id,data])=>{
      const gallery=await directory.getDirectoryHandle('gallery');
      const handle=await gallery.getFileHandle(id,{create:true});
      const stream=await handle.createWritable();
      await stream.write(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
      await stream.close();
    }""",
        [hashlib.sha256(raw).hexdigest(), base64.b64encode(raw).decode()],
    )
    click("#status")
    p.set_input_files("#recipeFile", str(root / "exports/agent.cover.json"))
    p.wait_for_function('() => s.texts[0].text==="云海"')
    saved()
    assert (root / "exports/agent.png").read_bytes() == export("png", 1)
    check("order.length===4")
    p.reload(wait_until="networkidle")
    p.wait_for_function("() => !document.body.inert")
    check('order.length===4 && s.texts[0].text==="云海"')
    assert not errors, errors
    assert all(
        m == "GET"
        and urllib.parse.urlsplit(u).netloc == urllib.parse.urlsplit(url).netloc
        for m, u in network
    ), network
    print(
        "PASS: directory, CLI, design round-trip, identical CLI/browser PNG, no upload requests"
    )
    browser.close()
