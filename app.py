# Portfolio / Резюме сайты — Ернат Маратұлы
# Ашық бөлім: /            Админ: /admin
# Flask + waitress, 127.0.0.1:PORT (nginx арқылы portfolio.mindrelay.tech)

import json, os, re, time, secrets, hmac, shutil, io, urllib.request, urllib.parse
from datetime import timedelta, datetime
from functools import wraps
from flask import Flask, request, jsonify, session, send_from_directory, abort
from werkzeug.security import check_password_hash
from werkzeug.middleware.proxy_fix import ProxyFix

BASE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(BASE, "data")
MEDIA = os.path.join(DATA, "media")
HIST = os.path.join(DATA, "history")
RESUME = os.path.join(DATA, "resume.json")
CFG_PATH = os.path.join(BASE, "config.json")

with open(CFG_PATH, encoding="utf-8") as f:
    CFG = json.load(f)

app = Flask(__name__, static_folder=None)
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)
app.secret_key = CFG["secret_key"]
app.json.sort_keys = False          # өрістер реті сақталсын
app.json.ensure_ascii = False
app.config.update(
    SESSION_COOKIE_NAME="pf_admin",
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SECURE=CFG.get("cookie_secure", True),
    SESSION_COOKIE_SAMESITE="Strict",
    PERMANENT_SESSION_LIFETIME=timedelta(hours=2),
    MAX_CONTENT_LENGTH=8 * 1024 * 1024,
)

# ---------- қауіпсіздік: қате парольдер және код ----------
FAILS = {}            # ip -> [count, locked_until]
MAX_FAILS, LOCK_SEC = 5, 3600
CODE_TTL, CODE_TRIES = 300, 5
PENDING = {}          # token -> {"code","exp","tries"}  (тек сервер жадында)


def ip():
    return request.remote_addr or "?"


def locked():
    f = FAILS.get(ip())
    return bool(f and f[1] > time.time())


def add_fail():
    f = FAILS.setdefault(ip(), [0, 0])
    f[0] += 1
    if f[0] >= MAX_FAILS:
        f[1] = time.time() + LOCK_SEC
        f[0] = 0
        tg(f"⛔ Портфолио админ: {ip()} адресі 5 рет қате енгізді, 1 сағатқа бұғатталды.")


def tg_creds():
    """Telegram баптауы MindRelay-дің config.yml файлынан оқылады."""
    p = CFG.get("tg_from")
    if p and os.path.exists(p):
        import yaml
        with open(p, encoding="utf-8") as f:
            t = (yaml.safe_load(f) or {}).get("telegram", {}) or {}
        return str(t.get("bot_token", "")), str(t.get("owner_id", ""))
    return str(CFG.get("tg_token", "")), str(CFG.get("tg_chat_id", ""))


def tg(text):
    try:
        token, chat = tg_creds()
        if not token or not chat:
            return False
        data = urllib.parse.urlencode({"chat_id": chat, "text": text}).encode()
        urllib.request.urlopen(f"https://api.telegram.org/bot{token}/sendMessage", data=data, timeout=10)
        return True
    except Exception as e:
        app.logger.error("telegram error: %s", e)
        return False


def wa(text):
    """N.I.R.A.-ның WhatsApp қызметі (localhost:5001/send): алдымен Бизнес, сосын Тест аккаунты."""
    phone = str(CFG.get("wa_phone", "")).strip()
    if not phone:
        return False
    op = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    for acc in ("business", "test", None):
        body = {"phone": phone, "message": text}
        if acc:
            body["account"] = acc
        req = urllib.request.Request(CFG.get("wa_url", "http://127.0.0.1:5001/send"), method="POST",
                                     data=json.dumps(body).encode("utf-8"),
                                     headers={"Content-Type": "application/json"})
        try:
            with op.open(req, timeout=15) as r:
                j = json.loads(r.read().decode("utf-8", "ignore") or "{}")
            if isinstance(j, dict) and j.get("success"):
                return True
        except Exception as e:
            app.logger.error("whatsapp error (%s): %s", acc, e)
    return False


def admin_required(fn):
    @wraps(fn)
    def w(*a, **k):
        if not session.get("admin"):
            return jsonify(error="auth"), 401
        if request.method == "POST" and request.headers.get("X-PF") != "1":
            return jsonify(error="csrf"), 403
        session.modified = True          # белсенді болса, 2 сағат қайта басталады
        return fn(*a, **k)
    return w


# ---------- деректер ----------
def load_resume():
    with open(RESUME, encoding="utf-8") as f:
        return json.load(f)


def save_resume(obj, reason):
    os.makedirs(HIST, exist_ok=True)
    if os.path.exists(RESUME):          # ескі нұсқаның көшірмесі
        stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        shutil.copy2(RESUME, os.path.join(HIST, f"resume_{stamp}_{reason}.json"))
    tmp = RESUME + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(tmp, RESUME)
    hs = sorted(os.listdir(HIST))       # соңғы 100 нұсқа сақталады
    for old in hs[:-100]:
        os.remove(os.path.join(HIST, old))


def valid_resume(o):
    if not isinstance(o, dict) or "COMMON" not in o or "I18N" not in o:
        return "COMMON және I18N болуы керек"
    for l in ("ru", "kk", "en"):
        if l not in o["I18N"]:
            return f"{l} тілі жоқ"
    return None


# ---------- ашық бөлім ----------
@app.get("/")
def index():
    return send_from_directory(os.path.join(BASE, "static"), "index.html")


@app.get("/p/<pid>")
def project_page(pid):
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,60}", pid):
        abort(404)
    return send_from_directory(os.path.join(BASE, "static"), "project.html")


@app.get("/a/<aid>")
def award_page(aid):
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,60}", aid):
        abort(404)
    return send_from_directory(os.path.join(BASE, "static"), "award.html")


@app.get("/css/<path:p>")
def css(p):
    return send_from_directory(os.path.join(BASE, "static", "css"), p)


@app.get("/js/<path:p>")
def js(p):
    return send_from_directory(os.path.join(BASE, "static", "js"), p)


@app.get("/media/<path:p>")
def media(p):
    return send_from_directory(MEDIA, p, max_age=300)


@app.get("/api/resume")
def api_resume():
    r = jsonify(load_resume())
    r.headers["Cache-Control"] = "no-cache"
    return r


# ---------- админ ----------
@app.get("/admin")
@app.get("/admin/")
def admin_page():
    return send_from_directory(os.path.join(BASE, "admin"), "admin.html")


@app.get("/admin/static/<path:p>")
def admin_static(p):
    return send_from_directory(os.path.join(BASE, "admin"), p)


@app.get("/admin/api/me")
def me():
    t = session.get("pending")
    return jsonify(admin=bool(session.get("admin")), step="code" if t and t in PENDING else "login")


@app.post("/admin/api/login")
def login():
    if locked():
        return jsonify(error="locked"), 429
    d = request.get_json(silent=True) or {}
    u, p = str(d.get("u", "")), str(d.get("p", ""))
    if not (hmac.compare_digest(u, CFG["admin_user"]) and check_password_hash(CFG["admin_hash"], p)):
        add_fail()
        return jsonify(error="bad"), 401
    code = f"{secrets.randbelow(1000000):06d}"
    session.clear()
    for t in [t for t, v in PENDING.items() if v["exp"] < time.time()]:
        PENDING.pop(t, None)
    token = secrets.token_urlsafe(24)
    PENDING[token] = {"code": code, "exp": time.time() + CODE_TTL, "tries": 0}
    session["pending"] = token
    msg = f"🔐 Портфолио админге кіру коды: {code}\nIP: {ip()}\n5 минут жарамды. Сен болмасаң — ештеңе істеме, ешкімге берме."
    via = [n for n, ok in (("Telegram", tg(msg)), ("WhatsApp", wa(msg))) if ok]
    if not via:
        PENDING.pop(token, None)
        session.clear()
        return jsonify(error="tg"), 502
    return jsonify(step="code", via=via)


@app.post("/admin/api/verify")
def verify():
    if locked():
        return jsonify(error="locked"), 429
    token = session.get("pending")
    pend = PENDING.get(token) if token else None
    if not pend or pend["exp"] < time.time():
        PENDING.pop(token, None)
        session.clear()
        return jsonify(error="expired"), 401
    code = str((request.get_json(silent=True) or {}).get("code", "")).strip()
    if not hmac.compare_digest(code, pend["code"]):
        pend["tries"] += 1
        add_fail()
        if pend["tries"] >= CODE_TRIES:
            PENDING.pop(token, None)
            session.clear()
            return jsonify(error="expired"), 401
        return jsonify(error="bad"), 401
    PENDING.pop(token, None)
    session.clear()
    session.permanent = True
    session["admin"] = True
    FAILS.pop(ip(), None)
    tg(f"✅ Портфолио админге кірілді. IP: {ip()}")
    return jsonify(ok=True)


@app.post("/admin/api/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


@app.get("/admin/api/resume")
@admin_required
def a_resume():
    return jsonify(load_resume())


@app.post("/admin/api/save")
@admin_required
def a_save():
    o = request.get_json(silent=True)
    err = valid_resume(o)
    if err:
        return jsonify(error=err), 400
    save_resume(o, "save")
    return jsonify(ok=True)


@app.get("/admin/api/history")
@admin_required
def a_history():
    hs = sorted(os.listdir(HIST), reverse=True) if os.path.isdir(HIST) else []
    return jsonify([h for h in hs if h.endswith(".json")])


@app.post("/admin/api/restore")
@admin_required
def a_restore():
    name = os.path.basename(str((request.get_json(silent=True) or {}).get("name", "")))
    path = os.path.join(HIST, name)
    if not name.endswith(".json") or not os.path.isfile(path):
        return jsonify(error="not found"), 404
    with open(path, encoding="utf-8") as f:
        o = json.load(f)
    if valid_resume(o):
        return jsonify(error="bad file"), 400
    save_resume(o, "restore")
    return jsonify(ok=True)


@app.post("/admin/api/photo")
@admin_required
def a_photo():
    from PIL import Image, ImageOps
    f = request.files.get("photo")
    if not f:
        return jsonify(error="no file"), 400
    try:
        im = ImageOps.exif_transpose(Image.open(f.stream)).convert("RGB")
    except Exception:
        return jsonify(error="not image"), 400
    im.thumbnail((720, 960))
    os.makedirs(MEDIA, exist_ok=True)
    dst = os.path.join(MEDIA, "photo.jpg")
    if os.path.exists(dst):              # ескі фотоның көшірмесі
        shutil.copy2(dst, os.path.join(MEDIA, f"photo_{datetime.now():%Y%m%d_%H%M%S}.jpg"))
    im.save(dst, "JPEG", quality=85)
    return jsonify(ok=True, url=f"/media/photo.jpg?v={int(time.time())}")


@app.post("/admin/api/pmedia/<pid>")
@admin_required
def a_pmedia(pid):
    """Жоба галереясына сурет жүктеу: data/media/projects/<pid>/<уақыт>.jpg"""
    from PIL import Image, ImageOps
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,60}", pid):
        return jsonify(error="bad id"), 400
    f = request.files.get("img")
    if not f:
        return jsonify(error="no file"), 400
    try:
        im = ImageOps.exif_transpose(Image.open(f.stream)).convert("RGB")
    except Exception:
        return jsonify(error="not image"), 400
    im.thumbnail((1600, 1600))
    folder = os.path.join(MEDIA, "projects", pid)
    os.makedirs(folder, exist_ok=True)
    name = f"{datetime.now():%Y%m%d_%H%M%S}_{secrets.token_hex(3)}.jpg"
    im.save(os.path.join(folder, name), "JPEG", quality=85)
    return jsonify(ok=True, url=f"/media/projects/{pid}/{name}")


IMPORT_DIRS = ["/var/www/robot"]   # пакет тек осы папкалардағы файлдарды көшіре алады


def server_file(path):
    """Пакет сілтеген сервер файлын тек рұқсат етілген папкадан береді."""
    rp = os.path.realpath(str(path))
    for d in CFG.get("import_dirs", IMPORT_DIRS):
        d = os.path.realpath(d)
        if rp.startswith(d + os.sep) and os.path.isfile(rp):
            return rp
    return None


@app.post("/admin/api/pimport/<pid>")
@admin_required
def a_pimport(pid):
    """Жоба пакетін импорттау: zip ішінде manifest.json + суреттер.
    manifest: {"project": id, "mode": "replace"|"append", "items": [{"file", "kind", "cap": {"kk": {"t","d"}, ...}}],
               "details": {"kk": {"problem","solution","process":[],"result"}, ...}}"""
    import zipfile
    from PIL import Image, ImageOps
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,60}", pid):
        return jsonify(error="bad id"), 400
    f = request.files.get("pkg")
    if not f:
        return jsonify(error="no file"), 400
    try:
        z = zipfile.ZipFile(io.BytesIO(f.read()))
        names = set(z.namelist())
        if sum(i.file_size for i in z.infolist()) > 60 * 1024 * 1024:
            return jsonify(error="too big"), 400
        man = json.loads(z.read("manifest.json").decode("utf-8"))
    except Exception:
        return jsonify(error="bad zip / manifest"), 400
    if man.get("project") not in (None, pid):
        return jsonify(error=f"пакет басқа жобаға арналған: {man.get('project')}"), 400
    res = load_resume()
    proj = next((p for p in res["COMMON"]["projects"] if p.get("id") == pid), None)
    if not proj:                                    # марапат беті де (/a/<id>)
        proj = next((a for a in res["COMMON"].get("awards") or [] if a.get("id") == pid), None)
    if not proj:
        return jsonify(error="project not found"), 404
    folder = os.path.join(MEDIA, "projects", pid)
    os.makedirs(folder, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    gallery = []
    for k, it in enumerate((man.get("items") or [])[:60]):
        fn = str(it.get("file", ""))
        try:
            if it.get("copy_from"):
                src = server_file(it["copy_from"])
                if not src:
                    continue
                im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
            elif fn in names and "/" not in fn and "\\" not in fn and not fn.startswith("."):
                im = ImageOps.exif_transpose(Image.open(io.BytesIO(z.read(fn)))).convert("RGB")
            else:
                continue
        except Exception:
            continue
        im.thumbnail((2000, 2000))
        name = f"{stamp}_{k:02d}.jpg"
        im.save(os.path.join(folder, name), "JPEG", quality=88)
        cap = {}
        for l in ("ru", "kk", "en"):
            c = (it.get("cap") or {}).get(l) or {}
            cap[l] = {"t": str(c.get("t", ""))[:200], "d": str(c.get("d", ""))[:1000]}
        kind = it.get("kind") if it.get("kind") in ("arch", "schema", "shot", "mock", "photo", "award") else "shot"
        gallery.append({"src": f"/media/projects/{pid}/{name}", "kind": kind, "cap": cap})
    if man.get("mode") == "append":
        proj["gallery"] = list(proj.get("gallery") or []) + gallery
    else:
        proj["gallery"] = gallery
    if isinstance(man.get("video"), str) and man["video"]:
        proj["video"] = man["video"][:300]
    vf = str(man.get("video_file") or "")           # пакеттің ішіндегі mp4 видео
    if vf in names and vf.lower().endswith(".mp4") and "/" not in vf and "\\" not in vf and not vf.startswith("."):
        data = z.read(vf)
        if data[4:8] == b"ftyp":
            vname = f"{stamp}_video.mp4"
            with open(os.path.join(folder, vname), "wb") as fh:
                fh.write(data)
            proj["video"] = f"/media/projects/{pid}/{vname}"
    pf = str(man.get("poster_file") or "")          # пакеттің ішіндегі постер сурет
    if pf in names and "/" not in pf and "\\" not in pf and not pf.startswith("."):
        try:
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(z.read(pf)))).convert("RGB")
            im.thumbnail((1600, 1600))
            pname = f"{stamp}_poster.jpg"
            im.save(os.path.join(folder, pname), "JPEG", quality=86)
            proj["poster"] = f"/media/projects/{pid}/{pname}"
        except Exception:
            pass
    vids = []                                       # бірнеше видео: [{"file","poster","cap"}]
    for k, v in enumerate((man.get("videos") or [])[:6]):
        vf = str((v or {}).get("file") or "")
        if not (vf in names and vf.lower().endswith(".mp4") and "/" not in vf and "\\" not in vf and not vf.startswith(".")):
            continue
        data = z.read(vf)
        if data[4:8] != b"ftyp":
            continue
        vname = f"{stamp}_v{k}.mp4"
        with open(os.path.join(folder, vname), "wb") as fh:
            fh.write(data)
        item = {"src": f"/media/projects/{pid}/{vname}", "poster": "", "cap": {}}
        pf2 = str(v.get("poster") or "")
        if pf2 in names and "/" not in pf2 and "\\" not in pf2 and not pf2.startswith("."):
            try:
                im = ImageOps.exif_transpose(Image.open(io.BytesIO(z.read(pf2)))).convert("RGB")
                im.thumbnail((1600, 1600))
                im.save(os.path.join(folder, f"{stamp}_v{k}.jpg"), "JPEG", quality=86)
                item["poster"] = f"/media/projects/{pid}/{stamp}_v{k}.jpg"
            except Exception:
                pass
        for l in ("ru", "kk", "en"):
            c = (v.get("cap") or {}).get(l) or {}
            item["cap"][l] = {"t": str(c.get("t", ""))[:200], "d": str(c.get("d", ""))[:1000]}
        vids.append(item)
    if vids:
        proj["videos"] = (list(proj.get("videos") or []) if man.get("mode") == "append" else []) + vids
    if man.get("video_from"):                       # серверде жатқан mp4 видеоны көшіру
        src = server_file(man["video_from"])
        if src and src.lower().endswith(".mp4"):
            vname = f"{stamp}_video.mp4"
            shutil.copy2(src, os.path.join(folder, vname))
            proj["video"] = f"/media/projects/{pid}/{vname}"
            pidx = man.get("poster_index")
            if isinstance(pidx, int) and 0 <= pidx < len(gallery):
                proj["poster"] = gallery[pidx]["src"]
    for l, dt in (man.get("details") or {}).items():
        if l in res["I18N"] and isinstance(dt, dict):
            res["I18N"][l].setdefault("details", {})[pid] = {
                "problem": str(dt.get("problem", "")), "solution": str(dt.get("solution", "")),
                "process": [str(x) for x in (dt.get("process") or [])][:40], "result": str(dt.get("result", ""))}
    save_resume(res, "import")
    return jsonify(ok=True, images=len(gallery))


# ---------- келушілер: жеке сілтемелер (?r=код) және қаралымдар ----------
import sqlite3, hashlib, threading
VDB = os.path.join(DATA, "visits.db")
_vlock = threading.Lock()
_vrate = {}
BOT_RE = re.compile(r"bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegrambot|headless|python|curl|wget|lighthouse", re.I)
CODE_RE = re.compile(r"^[a-z0-9-]{2,40}$")
TR = dict(zip("аәбвгғдеёжзийкқлмнңоөпрстуұүфхһцчшщъыіьэюя",
              ["a","a","b","v","g","g","d","e","e","zh","z","i","i","k","q","l","m","n","n","o","o","p","r","s","t","u","u","u","f","h","h","ts","ch","sh","sh","","y","i","","e","yu","ya"]))


def vdb():
    c = sqlite3.connect(VDB, timeout=5)
    c.execute("CREATE TABLE IF NOT EXISTS links(code TEXT PRIMARY KEY, name TEXT, created INTEGER)")
    c.execute("""CREATE TABLE IF NOT EXISTS sess(s TEXT PRIMARY KEY, v TEXT, link TEXT, first INTEGER, last INTEGER,
                 dur INTEGER DEFAULT 0, dev TEXT, br TEXT, src TEXT, pages TEXT, evs TEXT, ih TEXT)""")
    return c


def ua_info(ua):
    dev = "Телефон" if re.search(r"Mobile|Android|iPhone", ua) else ("Планшет" if re.search(r"iPad|Tablet", ua) else "Компьютер")
    br = next((n for k, n in (("Edg/", "Edge"), ("OPR/", "Opera"), ("YaBrowser", "Яндекс"), ("Firefox/", "Firefox"),
                              ("Chrome/", "Chrome"), ("Safari/", "Safari")) if k in ua), "Басқа")
    os_ = next((n for k, n in (("Windows", "Windows"), ("Android", "Android"), ("iPhone", "iOS"), ("iPad", "iOS"),
                               ("Mac OS", "macOS"), ("Linux", "Linux")) if k in ua), "")
    return dev, (br + (" · " + os_ if os_ else ""))


def src_name(host):
    h = (host or "").lower()
    if not h or "mindrelay.tech" in h:
        return "Тікелей"
    for k, n in (("hh.", "HeadHunter"), ("headhunter", "HeadHunter"), ("linkedin", "LinkedIn"), ("t.me", "Telegram"),
                 ("telegram", "Telegram"), ("whatsapp", "WhatsApp"), ("wa.me", "WhatsApp"), ("instagram", "Instagram"),
                 ("google", "Google"), ("yandex", "Яндекс"), ("mail.", "Пошта"), ("outlook", "Пошта"), ("github", "GitHub")):
        if k in h:
            return n
    return h[:60]


@app.post("/api/v")
def api_visit():
    if session.get("admin") or request.cookies.get("pf_me"):
        return ("", 204)                                   # иесінің өз кіруі есептелмейді
    ua = request.headers.get("User-Agent", "")[:300]
    if not ua or BOT_RE.search(ua):
        return ("", 204)
    ip = request.remote_addr or ""
    now = int(time.time())
    b = _vrate.setdefault(ip, [now, 0])
    if now - b[0] > 60:
        b[0], b[1] = now, 0
    b[1] += 1
    if b[1] > 120 or len(_vrate) > 5000:
        if len(_vrate) > 5000:
            _vrate.clear()
        return ("", 204)
    try:
        d = json.loads(request.get_data(cache=False, as_text=True)[:3000] or "{}")
    except Exception:
        return ("", 204)
    sid, vid = str(d.get("s", ""))[:24], str(d.get("v", ""))[:24]
    if not re.fullmatch(r"[A-Za-z0-9]{8,24}", sid) or not re.fullmatch(r"[A-Za-z0-9]{8,24}", vid):
        return ("", 204)
    t = d.get("t")
    with _vlock:
        c = vdb()
        try:
            row = c.execute("SELECT pages, evs, dur FROM sess WHERE s=?", (sid,)).fetchone()
            if t == "view":
                path = str(d.get("p", "/"))[:120]
                if not re.fullmatch(r"/[A-Za-z0-9_\-/.]*", path):
                    path = "/"
                code = str(d.get("r", "")).lower()[:40]
                link = code if CODE_RE.match(code) and c.execute("SELECT 1 FROM links WHERE code=?", (code,)).fetchone() else None
                if row:
                    pages = json.loads(row[0] or "[]")
                    if not pages or pages[-1] != path:
                        pages = (pages + [path])[-60:]
                    c.execute("UPDATE sess SET last=?, pages=?, link=COALESCE(link, ?) WHERE s=?", (now, json.dumps(pages), link, sid))
                else:
                    dev, br = ua_info(ua)
                    ih = hashlib.sha256((app.secret_key + ip).encode()).hexdigest()[:12]
                    ref = urllib.parse.urlparse(str(d.get("ref", ""))[:300]).hostname or ""
                    c.execute("INSERT INTO sess VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                              (sid, vid, link, now, now, 0, dev, br, src_name(ref), json.dumps([path]), "[]", ih))
            elif row and t == "end":
                dd = max(0, min(int(d.get("d", 0) or 0), 1800))
                c.execute("UPDATE sess SET dur=?, last=? WHERE s=?", (min(row[2] + dd, 6 * 3600), now, sid))
            elif row and t == "ev":
                e = str(d.get("e", ""))[:40]
                if re.fullmatch(r"[a-z0-9_:\-]+", e):
                    evs = json.loads(row[1] or "[]")
                    if e not in evs:
                        evs.append(e)
                    c.execute("UPDATE sess SET evs=?, last=? WHERE s=?", (json.dumps(evs[-30:]), now, sid))
            c.commit()
        finally:
            c.close()
    return ("", 204)


def slug(name):
    s = "".join(TR.get(ch, ch) for ch in name.lower())
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:30]
    return s if len(s) >= 2 else ""


@app.get("/admin/api/visits")
@admin_required
def a_visits():
    days = max(1, min(int(request.args.get("days", 90) or 90), 365))
    since = int(time.time()) - days * 86400
    with _vlock:
        c = vdb()
        try:
            c.execute("DELETE FROM sess WHERE last < ?", (int(time.time()) - 180 * 86400,))
            c.commit()
            links = [dict(code=a, name=b, created=cr) for a, b, cr in c.execute("SELECT code,name,created FROM links ORDER BY created DESC")]
            rows = c.execute("SELECT s,v,link,first,last,dur,dev,br,src,pages,evs FROM sess WHERE last>=? ORDER BY first DESC LIMIT 1000", (since,)).fetchall()
        finally:
            c.close()
    sess = [dict(s=r[0], v=r[1], link=r[2], first=r[3], last=r[4], dur=r[5], dev=r[6], br=r[7], src=r[8],
                 pages=json.loads(r[9] or "[]"), evs=json.loads(r[10] or "[]")) for r in rows]
    return jsonify(links=links, sess=sess, days=days)


@app.post("/admin/api/links")
@admin_required
def a_links():
    d = request.get_json(silent=True) or {}
    name = str(d.get("name", "")).strip()[:80]
    if d.get("del"):
        code = str(d.get("del")).lower()
        with _vlock:
            c = vdb()
            try:
                c.execute("DELETE FROM links WHERE code=?", (code,)); c.commit()
            finally:
                c.close()
        return jsonify(ok=True)
    if not name:
        return jsonify(error="name"), 400
    base = slug(str(d.get("code") or "")) or slug(name) or secrets.token_hex(3)
    with _vlock:
        c = vdb()
        try:
            code, i = base, 2
            while c.execute("SELECT 1 FROM links WHERE code=?", (code,)).fetchone():
                code = f"{base}-{i}"; i += 1
            c.execute("INSERT INTO links VALUES(?,?,?)", (code, name, int(time.time()))); c.commit()
        finally:
            c.close()
    return jsonify(ok=True, code=code)


@app.after_request
def headers(r):
    r.headers["X-Content-Type-Options"] = "nosniff"
    r.headers["X-Frame-Options"] = "DENY"
    r.headers["Referrer-Policy"] = "same-origin"
    if request.path.startswith("/admin"):
        r.headers["Cache-Control"] = "no-store"
    if session.get("admin") and not request.cookies.get("pf_me"):   # бұл браузер — иесінікі, келушілерге қосылмайды
        r.set_cookie("pf_me", "1", max_age=400 * 86400, httponly=True, secure=CFG.get("cookie_secure", True), samesite="Lax")
    return r


if __name__ == "__main__":
    from waitress import serve
    serve(app, host="127.0.0.1", port=int(CFG.get("port", 8096)), threads=4)
