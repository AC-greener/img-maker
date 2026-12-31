"""Integration using a disposable local Wrangler D1/R2 only. No login fixture in the app."""

from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import uuid, subprocess, hashlib, tempfile, os

url = "http://127.0.0.1:5173/"
photos = sorted(Path("prototype/photos").glob("*.jpg"))


def sql(query):
    subprocess.run(
        [
            "wrangler",
            "d1",
            "execute",
            "img-maker-workspace",
            "--local",
            "--command",
            query,
        ],
        check=True,
        stdout=subprocess.DEVNULL,
    )


def enter(p, copy=False):
    sql("INSERT OR REPLACE INTO config VALUES ('login','http://127.0.0.1:5173')")
    state = p.evaluate(
        'async()=>new URL((await api("login",{})).url).searchParams.get("state")'
    )
    code = str(uuid.uuid4()) + str(uuid.uuid4())
    digest = hashlib.sha256(code.encode()).hexdigest()
    sql(f"INSERT INTO identity VALUES ('{digest}','ticket',unixepoch()+120,'{state}')")
    if copy:
        p.evaluate("sessionStorage.setItem(transferKey,currentProject.id)")
    p.goto(url + "?callback#ticket=" + code)
    p.wait_for_function(
        '()=>typeof cloud!=="undefined"&&cloud&&!document.body.inert&&!!baseState'
    )


def wait(p):
    p.wait_for_function(
        "()=>!dirty&&!saving&&!pendingSync&&!syncing&&!importing&&!!baseState"
    )


with sync_playwright() as pw, tempfile.TemporaryDirectory() as out:
    browser = pw.chromium.launch(channel="chrome", headless=True)
    errors = []

    def page():
        p = browser.new_page()
        p.set_default_timeout(13000)
        p.on("pageerror", lambda e: (errors.append(e), print(e.stack)))
        p.on("dialog", lambda d: (print(d.message), d.accept()))
        p.on(
            "response",
            lambda r: (
                print(r.status, r.request.method, r.url.split("/api/")[-1][:8])
                if "/api/" in r.url
                else None
            ),
        )
        p.goto(url, wait_until="networkidle")
        return p

    p = page()
    assert p.request.get(url + "api/state").status == 401
    p.set_input_files("#upload", [str(f) for f in photos[:2]])
    p.wait_for_function("()=>order.length===2&&!dirty&&!saving")
    unused = p.evaluate(
        """async()=>{const asset=await Maker.getCached(order[1]);return Maker.fingerprint(await Maker.cloudPhoto(asset.file))}"""
    )
    enter(p, True)
    wait(p)
    assert p.evaluate("order.length>=1&&!!photos[s.photo[0].id]")
    assert p.request.get(url + "api/file/" + unused).status == 404
    assert p.evaluate(
        """async()=>{const stale=await remoteState();await api('state',stale);try{await api('state',stale)}catch(e){return e.status===409}return false}"""
    )
    p.evaluate("addProject(blank(),'云端测试')")
    p.set_input_files("#upload", str(photos[3]))
    p.wait_for_function("()=>!!s.photo[0].id")
    wait(p)
    assert p.evaluate(
        'async()=> (await Maker.getCached(s.photo[0].id)).file.type==="image/webp"'
    )
    p.evaluate('addText({text:"云端标题"})')
    wait(p)
    p.reload(wait_until="networkidle")
    wait(p)
    assert p.evaluate('s.texts[0].text==="云端标题"')
    p.context.set_offline(True)
    p.evaluate("change({gap:37})")
    p.wait_for_function("()=>pendingSync&&!saving&&!dirty")
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function("()=>!document.body.inert&&pendingSync")
    assert p.evaluate("s.gap===37")
    p.context.set_offline(False)
    wait(p)
    second = page()
    enter(second)
    wait(second)
    assert second.evaluate('s.gap===37&&s.texts[0].text==="云端标题"')
    # A newer change on the same project wins; independent creations survive stale devices.
    p.evaluate("addProject(blank(),'另一张封面')")
    wait(p)
    second.evaluate("change({gap:28})")
    wait(second)
    p.evaluate("syncCloud()")
    wait(p)
    assert p.evaluate('s.gap===28&&projects.some(p=>p.name==="另一张封面")')
    # A photo remains available until its last project reference disappears.
    photo = Path(out) / "temporary.png"
    Image.frombytes("RGB", (32, 32), os.urandom(32 * 32 * 3)).save(photo)
    p.evaluate("addProject(blank(),'清理测试')")
    p.set_input_files("#upload", str(photo))
    p.wait_for_function("()=>!!s.photo[0].id")
    wait(p)
    asset = p.evaluate("s.photo[0].id")
    p.evaluate("removeAsset(s.photo[0].id)")
    wait(p)
    assert p.request.get(url + "api/file/" + asset).status == 200
    p.evaluate("deleteProject(currentProject)")
    wait(p)
    assert p.request.get(url + "api/file/" + asset).status == 404
    token = p.evaluate('async()=> (await api("token",{})).token')
    if os.environ.get("CHECK_CLI"):
        env = {**os.environ, "IMG_MAKER_TOKEN": token, "IMG_MAKER_LOCAL": "1"}
        subprocess.run(
            [
                "node",
                "scripts/cover.mjs",
                "render",
                "--cloud",
                "--dir",
                out,
                "--photo",
                str(photos[4]),
                "--text",
                "Agent",
                "--save",
                "Agent 项目",
            ],
            env=env,
            check=True,
        )
        p.evaluate("syncCloud()")
        wait(p)
        assert p.evaluate('s.texts[0].text==="Agent"')
    p.evaluate('api("token",{revoke:true})')
    assert (
        p.request.get(
            url + "api/state", headers={"Authorization": "Bearer " + token}
        ).status
        == 401
    )
    p.click("#account")
    p.get_by_text("退出登录", exact=True).click()
    p.wait_for_function(
        '()=>typeof cloud!=="undefined"&&!cloud&&!document.body.inert&&order.length===2'
    )
    assert p.evaluate("order.length===2&&projects.length===1")
    assert p.evaluate(
        """async()=>{const db=await new Promise(r=>{const req=indexedDB.open("img-maker-cloud");req.onsuccess=()=>r(req.result)});return await Promise.all(["data","sync","originals"].map(k=>new Promise(r=>{const req=db.transaction(k).objectStore(k).count();req.onsuccess=()=>r(req.result)})))}"""
    ) == [0, 0, 0]
    second.evaluate('localStorage.setItem(cloudKey,"1")')
    second.reload(wait_until="networkidle")
    second.wait_for_selector("body.locked dialog[open]")
    second.keyboard.press("Escape")
    assert (
        second.locator("dialog").is_visible()
        and not second.locator("#workspace").is_visible()
    )
    second.get_by_text("退出并清除缓存", exact=True).click()
    second.wait_for_function(
        '()=>typeof cloud!=="undefined"&&!cloud&&!document.body.inert'
    )
    assert not errors
    print(
        "PASS: selective copy, private gallery, offline reload, second device, token revocation and logout"
    )
    browser.close()
