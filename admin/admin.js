// Портфолио админ панелі — резюме редакторы
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
let DATA = null, TAB = "kk", DIRTY = false;

function toast(msg, bad) {
  const t = $("#toast"); t.textContent = msg; t.className = "toast show" + (bad ? " bad" : "");
  clearTimeout(t._h); t._h = setTimeout(() => t.className = "toast", 2600);
}
function setDirty(v) { DIRTY = v; $("#dirty").classList.toggle("on", v); }
async function api(path, body, isForm) {
  const opt = { method: body ? "POST" : "GET", headers: { "X-PF": "1" }, credentials: "same-origin" };
  if (body) {
    if (isForm) opt.body = body;
    else { opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
  }
  const r = await fetch(path, opt);
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (r.status === 401 && path.indexOf("/admin/api/login") < 0 && path.indexOf("/admin/api/verify") < 0) { showAuth("login"); }
  return { ok: r.ok, status: r.status, data: j };
}

/* ================= КІРУ ================= */
const ERR = {
  bad: "Логин немесе пароль қате", locked: "Тым көп қате әрекет. 1 сағаттан кейін қайталаңыз.",
  tg: "Код Telegram-ға да, WhatsApp-қа да жіберілмеді. Баптауды тексеріңіз.", expired: "Кодтың уақыты өтті. Қайта кіріңіз."
};
function showAuth(step) {
  $("#app").hidden = true; $("#auth").hidden = false;
  $("#loginForm").hidden = step !== "login"; $("#codeForm").hidden = step !== "code";
  (step === "code" ? $("#code") : $("#u")).focus();
}
$("#loginForm").onsubmit = async e => {
  e.preventDefault(); $("#loginErr").textContent = "";
  const r = await api("/admin/api/login", { u: $("#u").value, p: $("#p").value });
  if (r.ok) { $("#p").value = ""; $("#codeVia").textContent = "Код жіберілді: " + (r.data.via || []).join(" + "); showAuth("code"); }
  else $("#loginErr").textContent = ERR[r.data.error] || "Қате";
};
$("#codeForm").onsubmit = async e => {
  e.preventDefault(); $("#codeErr").textContent = "";
  const r = await api("/admin/api/verify", { code: $("#code").value });
  if (r.ok) { $("#code").value = ""; start(); }
  else if (r.data.error === "expired") { showAuth("login"); $("#loginErr").textContent = ERR.expired; }
  else $("#codeErr").textContent = r.data.error === "locked" ? ERR.locked : "Код қате";
};
$("#backLogin").onclick = async () => { await api("/admin/api/logout", {}); showAuth("login"); };
$("#logoutBtn").onclick = async () => {
  if (DIRTY && !await confirmBtn($("#logoutBtn"), "Сақталмаған өзгеріс бар! Шығу үшін тағы бас")) return;
  await api("/admin/api/logout", {}); location.reload();
};

/* Екі рет басу арқылы растау (confirm() орнына) */
function confirmBtn(btn, text) {
  return new Promise(res => {
    if (btn.dataset.armed) { delete btn.dataset.armed; btn.classList.remove("armed"); btn.textContent = btn.dataset.orig; res(true); return; }
    btn.dataset.orig = btn.textContent; btn.dataset.armed = 1; btn.classList.add("armed"); btn.textContent = text;
    setTimeout(() => { if (btn.dataset.armed) { delete btn.dataset.armed; btn.classList.remove("armed"); btn.textContent = btn.dataset.orig; } }, 4000);
    res(false);
  });
}

/* ================= БАСТАУ ================= */
async function start() {
  const r = await api("/admin/api/resume");
  if (!r.ok) return;
  DATA = r.data; syncProjects(); setDirty(false);
  $("#auth").hidden = true; $("#app").hidden = false;
  showTab(TAB);
}
(async () => {
  const r = await api("/admin/api/me");
  if (r.data.admin) start(); else showAuth(r.data.step || "login");
})();

$$("#tabs button").forEach(b => b.onclick = () => showTab(b.dataset.tab));
$("#saveBtn").onclick = save;
document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key === "s" && DATA) { e.preventDefault(); save(); } });
window.addEventListener("beforeunload", e => { if (DIRTY) { e.preventDefault(); e.returnValue = ""; } });

async function save() {
  syncProjects();
  const r = await api("/admin/api/save", DATA);
  if (r.ok) { setDirty(false); toast("✅ Сақталды. Сайт жаңарды."); }
  else toast("Қате: " + (r.data.error || r.status), true);
}

/* ================= ӨРІСТЕР КОНСТРУКТОРЫ ================= */
const LBL = {
  name: "Аты-жөні (жол ауыстыру: <br>)", role: "Лауазым / бағыт", about: "Мен туралы",
  company: "Компания", companyPlace: "Қала / бренд", roles: "Лауазымдар", t: "Лауазым атауы", d: "Мерзімі", dept: "Бөлім (бос қалдыруға болады)", items: "Міндеттер",
  skills: "Дағдылар", langs: "Тілдер", qual: "Жеке қасиеттер", edu: "Білім", uni: "Оқу орны", lines: "Жолдар", ach: "Жетістіктер",
  projects: "Жобалар", st: "Мәртебе жазулары", done: "аяқталды", progress: "жасалуда", active: "белсенді", paused: "тоқтатылған",
  h: "Бөлім тақырыптары", c: "Байланыс жазулары", nav: "Телефон навигациясы", ui: "Батырма жазулары", pdfName: "PDF файлының аты", pdfHint: "PDF ескертуі",
  contacts: "Байланыс", exp: "Тәжірибе", proj: "Жобалар", tech: "Технологиялар", links: "Сілтемелер", profile: "Профиль",
  phone: "Телефон", email: "Email", city: "Қала (тақырып)", cityV: "Қала", mil: "Әскери есеп (тақырып)", milV: "Әскери есеп",
  k: "Тақырып", v: "Көрінетін мәтін", url: "Сілтеме (https://...)", id: "ID (латынша, бос орынсыз)", stack: "Технологиялар жолы", link: "Сілтеме мәтіні", photo: "Фото жолы",
  video: "YouTube видео сілтемесі (бос қалдыруға болады)", gallery: "Галерея (суреттер)",
  problem: "Мәселе / Задача", solution: "Шешім / Решение", process: "Процесс (қадамдар)", result: "Нәтиже / Результат",
  more: "«Толығырақ»", soon: "«Келесі қадам» хабары", copied: "«Көшірілді»", hint: "Технология кеңесі", tap: "Лауазым кеңесі"
};
const TUPLE = {               // жиым ішіндегі жиым: әр ұяшықтың аты
  skills: ["Топ атауы", "Мазмұны"], langs: ["Тіл", "Деңгейі", "Пайыз (0–100)"], ach: ["Тақырыбы", "Сипаттамасы", "Алтын бет id (/a/…)"], proj_tr: ["Жоба атауы", "Сипаттамасы"]
};
const TEMPLATE = {
  roles: () => ({ t: "", d: "", dept: "", items: [""] }),
  links: () => ({ k: "", v: "", url: "https://" }),
  common_projects: () => ({ id: "project" + Date.now().toString().slice(-4), st: "progress", stack: "", link: "", url: "", tech: [], video: "", gallery: [] }),
  skills: () => ["", ""], langs: () => ["", "", 50], ach: () => ["", ""]
};
const ST_OPTS = { done: "аяқталды", progress: "жасалуда", active: "белсенді", paused: "тоқтатылған" };

function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

function input(obj, key, label, opts = {}) {
  const f = el("div", "f");
  f.appendChild(el("div", "lbl")).textContent = label;
  let v = obj[key], inp;
  if (opts.select) {
    inp = el("select");
    Object.entries(opts.select).forEach(([k, t]) => { const o = el("option"); o.value = k; o.textContent = t; inp.appendChild(o); });
    inp.value = v;
  } else if (typeof v === "number" || opts.number) {
    inp = el("input"); inp.type = "number"; inp.value = v;
  } else if (String(v).length > 70 || opts.area) {
    inp = el("textarea"); inp.value = v; inp.rows = Math.min(8, Math.ceil(String(v).length / 80) + 1);
  } else { inp = el("input"); inp.value = v == null ? "" : v; }
  inp.oninput = () => { obj[key] = (typeof v === "number" || opts.number) ? Number(inp.value) : inp.value; setDirty(true); if (opts.onchange) opts.onchange(); };
  f.appendChild(inp);
  return f;
}

function tools(arr, i, rerender) {
  const t = el("div", "tools");
  const mk = (txt, title, fn) => { const b = el("button", "btn sm"); b.type = "button"; b.textContent = txt; b.title = title; b.onclick = fn; t.appendChild(b); return b; };
  mk("↑", "Жоғары", () => { if (i > 0) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; setDirty(true); rerender(); } });
  mk("↓", "Төмен", () => { if (i < arr.length - 1) { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; setDirty(true); rerender(); } });
  const del = mk("✕", "Өшіру", async () => { if (await confirmBtn(del, "Өшіру?")) { arr.splice(i, 1); setDirty(true); rerender(); } });
  del.classList.add("danger");
  return t;
}

// Кез келген мәнді өріс ретінде салу
function field(parent, obj, key, ctx = "") {
  const v = obj[key], label = LBL[key] || key;
  if (Array.isArray(v)) return listField(parent, obj, key, ctx);
  if (v && typeof v === "object") {
    const g = el("div", "grp"); g.appendChild(el("div", "gl")).textContent = label;
    Object.keys(v).forEach(k => field(g, v, k, ctx + "." + key));
    parent.appendChild(g); return;
  }
  parent.appendChild(input(obj, key, label));
}

function listField(parent, obj, key, ctx) {
  const arr = obj[key];
  const g = el("div", "grp"); g.appendChild(el("div", "gl")).textContent = LBL[key] || key;
  const compact = key !== "process" && arr.every(x => typeof x === "string" && x.length < 40);
  const list = el("div", "list" + (compact ? " compact" : "")); g.appendChild(list);
  const tplKey = (ctx === "common" && key === "projects") ? "common_projects" : key;
  const draw = () => {
    list.innerHTML = "";
    arr.forEach((it, i) => {
      const item = el("div", "item"), c = el("div", "content");
      if (Array.isArray(it) && TUPLE[key]) {                 // [атауы, мазмұны] сияқты
        const row = el("div", "row");
        it.forEach((_, j) => row.appendChild(input(it, j, TUPLE[key][j] || "#" + (j + 1), { number: typeof it[j] === "number" })));
        c.appendChild(row);
      } else if (it && typeof it === "object") {
        Object.keys(it).forEach(k => {
          if (k === "st" && tplKey === "common_projects") c.appendChild(input(it, k, "Мәртебе", { select: ST_OPTS }));
          else if (k === "gallery" && tplKey === "common_projects") galleryField(c, it);
          else if (Array.isArray(it[k])) listField(c, it, k, ctx);
          else c.appendChild(input(it, k, LBL[k] || k, { onchange: k === "id" ? () => {} : null }));
        });
        if (tplKey === "common_projects" && !("link" in it)) { it.link = ""; it.url = ""; }
      } else {
        c.appendChild(input(arr, i, "#" + (i + 1)));
      }
      item.appendChild(c); item.appendChild(tools(arr, i, draw)); list.appendChild(item);
    });
  };
  draw();
  const add = el("button", "btn sm add"); add.type = "button"; add.textContent = "+ Қосу";
  add.onclick = () => { arr.push(TEMPLATE[tplKey] ? TEMPLATE[tplKey]() : ""); setDirty(true); draw(); };
  g.appendChild(add);
  parent.appendChild(g);
}

function section(title, open, build) {
  const d = el("details", "sec"); if (open) d.open = true;
  d.appendChild(el("summary")).textContent = title;
  const b = el("div", "body"); d.appendChild(b); build(b);
  $("#editor").appendChild(d);
}

// Ортақ жобалар тізімі өзгерсе, әр тілде аудармасы болсын
function syncProjects() {
  DATA.COMMON.projects.forEach(p => {
    if (p.video == null) p.video = "";
    if (!Array.isArray(p.gallery)) p.gallery = [];
  });
  const ids = DATA.COMMON.projects.map(p => p.id);
  ["ru", "kk", "en"].forEach(l => {
    const P = DATA.I18N[l].projects || (DATA.I18N[l].projects = {});
    const Dt = DATA.I18N[l].details || (DATA.I18N[l].details = {});
    ids.forEach(id => {
      if (!P[id]) P[id] = [id, ""];
      if (!Dt[id]) Dt[id] = { problem: "", solution: "", process: [], result: "" };
    });
    Object.keys(P).forEach(id => { if (!ids.includes(id)) delete P[id]; });
    Object.keys(Dt).forEach(id => { if (!ids.includes(id)) delete Dt[id]; });
  });
}

// Жоба галереясы: суреттер, сипаттамалар (3 тіл), түрі, реті; zip пакетін импорттау
const KIND = { shot: "Скриншот", mock: "Құрылғы макеті", award: "Марапат / сертификат", arch: "Архитектура", schema: "Қосылу схемасы", photo: "Фото" };
function gItem(g) { return typeof g === "string" ? { src: g, kind: "photo", cap: {} } : g; }
function galleryField(parent, proj) {
  proj.gallery = (proj.gallery || []).map(gItem);
  const g = el("div", "grp"); g.appendChild(el("div", "gl")).textContent = LBL.gallery;
  const grid = el("div", "gal"); g.appendChild(grid);
  const draw = () => {
    grid.innerHTML = "";
    proj.gallery.forEach((it, i) => {
      const c = el("div", "gal-i");
      const img = el("img"); img.src = it.src; img.loading = "lazy"; c.appendChild(img);
      const cap = el("div", "gal-cap"); cap.textContent = ((it.cap || {}).kk || {}).t || "(сипаттамасыз)"; c.appendChild(cap);
      const t = el("div", "gal-t");
      const mk = (txt, fn, cls) => { const b = el("button", "btn sm " + (cls || "")); b.type = "button"; b.textContent = txt; b.onclick = fn; t.appendChild(b); return b; };
      mk("←", () => { if (i > 0) { [proj.gallery[i - 1], proj.gallery[i]] = [proj.gallery[i], proj.gallery[i - 1]]; setDirty(true); draw(); } });
      mk("→", () => { if (i < proj.gallery.length - 1) { [proj.gallery[i + 1], proj.gallery[i]] = [proj.gallery[i], proj.gallery[i + 1]]; setDirty(true); draw(); } });
      mk("✎", () => { box.hidden = !box.hidden; });
      const del = mk("✕", async () => { if (await confirmBtn(del, "Өшіру?")) { proj.gallery.splice(i, 1); setDirty(true); draw(); } }, "danger");
      c.appendChild(t);
      const box = el("div", "gal-edit"); box.hidden = true;
      it.cap = it.cap || {};
      box.appendChild(input(it, "kind", "Түрі", { select: KIND, onchange: () => {} }));
      [["kk", "🇰🇿"], ["ru", "🇷🇺"], ["en", "🇬🇧"]].forEach(([l, f]) => {
        it.cap[l] = it.cap[l] || { t: "", d: "" };
        box.appendChild(input(it.cap[l], "t", f + " Тақырыбы", { onchange: () => { if (l === "kk") cap.textContent = it.cap.kk.t || "(сипаттамасыз)"; } }));
        box.appendChild(input(it.cap[l], "d", f + " Сипаттамасы", { area: true }));
      });
      c.appendChild(box);
      grid.appendChild(c);
    });
  };
  draw();
  const row = el("div", "row");
  const up = el("label", "btn sm add"); up.textContent = "📷 Сурет жүктеу";
  const inp = el("input"); inp.type = "file"; inp.accept = "image/*"; inp.multiple = true; inp.hidden = true; up.appendChild(inp);
  inp.onchange = async () => {
    for (const f of inp.files) {
      const fd = new FormData(); fd.append("img", f);
      const r = await api("/admin/api/pmedia/" + encodeURIComponent(proj.id), fd, true);
      if (r.ok) { proj.gallery.push({ src: r.data.url, kind: "shot", cap: {} }); setDirty(true); draw(); }
      else toast("Қате: " + (r.data.error || r.status), true);
    }
    inp.value = "";
    toast("✅ Жүктелді. Енді «Сақтау» батырмасын бас.");
  };
  const imp = el("label", "btn sm add primary"); imp.textContent = "📦 Пакетті импорттау (.zip)";
  const zin = el("input"); zin.type = "file"; zin.accept = ".zip,application/zip"; zin.hidden = true; imp.appendChild(zin);
  zin.onchange = async () => {
    const f = zin.files[0]; zin.value = ""; if (!f) return;
    if (DIRTY) { toast("Алдымен өзгерістерді сақта (💾 Сақтау), сосын импортта.", true); return; }
    toast("⏳ Импорттау…");
    const fd = new FormData(); fd.append("pkg", f);
    const r = await api("/admin/api/pimport/" + encodeURIComponent(proj.id), fd, true);
    if (r.ok) { toast("✅ Импортталды: " + r.data.images + " сурет + мәтін. Сайт жаңарды."); await start(); }
    else toast("Қате: " + (r.data.error || r.status), true);
  };
  row.appendChild(up); row.appendChild(imp);
  g.appendChild(row);
  g.appendChild(el("div", "hint", "✎ — сипаттаманы үш тілде өзгерту. Пакет импорты MindRelay сияқты дайын пакеттерге арналған: суреттер мен мәтін бірден қойылады (бұрынғысы «Тарих»-та сақталады)."));
  parent.appendChild(g);
}

/* ================= БЕТБЕЛГІЛЕР ================= */
function showTab(t) {
  TAB = t;
  $$("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  const E = $("#editor"); E.innerHTML = "";
  if (t === "common") return commonTab();
  if (t === "photo") return photoTab();
  if (t === "history") return historyTab();
  if (t === "visits") return visitsTab();
  langTab(t);
}

function langTab(l) {
  syncProjects();
  const T = DATA.I18N[l];
  section("👤 Басты бөлім", true, b => ["name", "role", "about"].forEach(k => field(b, T, k)));
  section("💼 Жұмыс тәжірибесі", false, b => ["company", "companyPlace", "roles"].forEach(k => field(b, T, k)));
  section("🚀 Жобалардың мәтіні", false, b => {
    b.appendChild(el("div", "hint", "Жобаны қосу/өшіру, мәртебесі мен сілтемесі — «Ортақ» бетбелгісінде."));
    DATA.COMMON.projects.forEach(p => {
      const g = el("div", "grp"); g.appendChild(el("div", "gl")).textContent = "ID: " + p.id;
      const row = el("div", "row"); const tr = T.projects[p.id];
      row.appendChild(input(tr, 0, "Атауы")); g.appendChild(row);
      g.appendChild(input(tr, 1, "Қысқа сипаттамасы (резюмеде көрінеді)", { area: true }));
      const dt = T.details[p.id];
      const sub = el("div", "grp"); sub.appendChild(el("div", "gl")).textContent = "Жобаның жеке беті";
      sub.appendChild(input(dt, "problem", LBL.problem, { area: true }));
      sub.appendChild(input(dt, "solution", LBL.solution, { area: true }));
      listField(sub, dt, "process", "detail");
      sub.appendChild(input(dt, "result", LBL.result, { area: true }));
      g.appendChild(sub);
      b.appendChild(g);
    });
    field(b, T, "st");
  });
  section("🛠 Дағдылар", false, b => field(b, T, "skills"));
  section("🌐 Тілдер және қасиеттер", false, b => { field(b, T, "langs"); field(b, T, "qual"); });
  section("🎓 Білім және жетістіктер", false, b => { field(b, T, "edu"); field(b, T, "ach"); });
  section("📇 Байланыс жазулары", false, b => field(b, T, "c"));
  section("🔤 Интерфейс жазулары (тақырыптар, батырмалар)", false, b => ["h", "nav", "ui", "pdfName", "pdfHint"].forEach(k => T[k] != null && field(b, T, k)));
}

function commonTab() {
  const C = DATA.COMMON;
  section("📇 Байланыс", true, b => ["phone", "email"].forEach(k => field(b, C, k)));
  section("🚀 Жобалар (тізім, мәртебе, сілтеме)", true, b => {
    b.appendChild(el("div", "hint", "«tech» — сол жақтағы технология батырмасын басқанда қай жобалар белгіленетіні. Жаңа жоба қосқан соң, әр тіл бетбелгісінде оның атауы мен сипаттамасын жазыңыз."));
    listField(b, C, "projects", "common");
  });
  if ((C.awards || []).length) section("🏆 Марапаттар (алтын беттер /a/…)", false, b => {
    b.appendChild(el("div", "hint", "Әр марапаттың суреттері мен видеосы. Мәтіні — тілдер бетбелгісінде емес, пакетпен келеді. Сілтеме: /a/&lt;id&gt;."));
    C.awards.forEach(a => {
      const g = el("div", "grp"); g.appendChild(el("div", "gl")).textContent = a.id + "  →  /a/" + a.id;
      g.appendChild(input(a, "amount", "Сомасы (₸)", { number: true }));
      galleryField(g, a);
      b.appendChild(g);
    });
  });
  section("🏷 Технологиялар (сол жақтағы батырмалар)", false, b => field(b, C, "tech"));
  section("🔗 Сілтемелер", false, b => field(b, C, "links"));
}

function photoTab() {
  const box = el("div", "photo-box");
  box.innerHTML = `<img id="ph" src="${(DATA.COMMON.photo || "/media/photo.jpg")}?v=${Date.now()}">
    <div><p><b>Резюмедегі фото</b></p><p class="hint">JPG/PNG, 8 МБ-қа дейін. Ескі фото автоматты сақталады.</p><br>
    <input type="file" id="phFile" accept="image/*"></div>`;
  $("#editor").appendChild(box);
  $("#phFile").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const fd = new FormData(); fd.append("photo", f);
    const r = await api("/admin/api/photo", fd, true);
    if (r.ok) { $("#ph").src = r.data.url; toast("✅ Фото жаңартылды"); } else toast("Қате: " + (r.data.error || r.status), true);
  };
}

async function historyTab() {
  const E = $("#editor");
  E.appendChild(el("p", "hint", "Әр сақтаған сайын алдыңғы нұсқа осында сақталады (соңғы 100). Кез келгенін қайтаруға болады — қазіргі нұсқа да тарихқа түседі.<br><br>"));
  const r = await api("/admin/api/history");
  const box = el("div", "hist");
  if (!r.data.length) box.appendChild(el("div", "h", "<span class='hint'>Әзірге тарих жоқ</span>"));
  r.data.forEach(n => {
    const m = n.match(/resume_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})_(\w+)/);
    const when = m ? `${m[3]}.${m[2]}.${m[1]} ${m[4]}:${m[5]}:${m[6]}` : n;
    const row = el("div", "h", `<span>🕓 ${when} <span class="hint">(${m && m[7] === "restore" ? "қайтарудан бұрын" : "сақтаудан бұрын"})</span></span>`);
    const b = el("button", "btn sm"); b.textContent = "Қайтару";
    b.onclick = async () => {
      if (!await confirmBtn(b, "Растау үшін тағы бас")) return;
      const x = await api("/admin/api/restore", { name: n });
      if (x.ok) { toast("✅ Қайтарылды"); start(); TAB = "history"; } else toast("Қате", true);
    };
    row.appendChild(b); box.appendChild(row);
  });
  E.appendChild(box);
}


/* ================= КЕЛУШІЛЕР ================= */
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
let VDAYS = 30, VFILTER = "";
let QRP = null;
function loadQR() {
  if (window.qrcode) return Promise.resolve();
  if (QRP) return QRP;
  QRP = new Promise((ok, no) => { const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js";
    sc.onload = ok; sc.onerror = () => { QRP = null; no(); }; document.head.appendChild(sc); });
  return QRP;
}
function qrCanvas(text, title) {
  const q = qrcode(0, "M"); q.addData(text); q.make();
  const n = q.getModuleCount(), cell = 10, pad = 4 * cell, foot = title ? 46 : 0;
  const c = document.createElement("canvas"); c.width = n * cell + pad * 2; c.height = n * cell + pad * 2 + foot;
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#111c2e";
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(pad + k * cell, pad + r * cell, cell, cell);
  if (title) { g.font = "600 20px Inter, sans-serif"; g.textAlign = "center"; g.fillText(title, c.width / 2, n * cell + pad + 26); }
  return c;
}
const fmtT = ts => { const d = new Date(ts * 1000), p = x => String(x).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const fmtD = s => s < 60 ? `${s} сек` : s < 3600 ? `${Math.floor(s / 60)} мин ${s % 60 ? (s % 60) + " сек" : ""}` : `${Math.floor(s / 3600)} сағ ${Math.floor(s % 3600 / 60)} мин`;
function pageName(p) {
  const T = DATA.I18N.kk; let m;
  if (p === "/" || p === "/index.html") return "Резюме";
  if ((m = p.match(/^\/p\/([\w-]+)/))) return "Жоба: " + (((T.projects || {})[m[1]] || [])[0] || m[1]);
  if ((m = p.match(/^\/a\/([\w-]+)/))) return "Марапат: " + ((((T.award || {})[m[1]]) || {}).title || m[1]);
  if (p.indexOf("/media/sim/") === 0) return "Симуляция";
  return p;
}
async function visitsTab() {
  const E = $("#editor");
  const r = await api("/admin/api/visits?days=" + VDAYS);
  if (!r.ok) { E.appendChild(el("p", "hint", "Деректер жүктелмеді")); return; }
  const L = r.data.links, S = r.data.sess, byCode = Object.fromEntries(L.map(l => [l.code, l]));
  const base = location.origin + "/?r=";

  const head = el("div", "vhead");
  head.appendChild(el("p", "hint", "Сайтқа кім кіргені тіркеусіз есептеледі. Әр жұмыс берушіге <b>жеке сілтеме</b> не <b>QR</b> берсең, ол ашқан кезде атымен көрінеді. Өз кіргендерің есептелмейді."));
  const sel = el("select", "vsel"); [7, 30, 90, 180].forEach(d => { const o = el("option", "", `Соңғы ${d} күн`); o.value = d; if (d === VDAYS) o.selected = true; sel.appendChild(o); });
  sel.onchange = () => { VDAYS = +sel.value; showTab("visits"); };
  head.appendChild(sel); E.appendChild(head);

  const vis = new Set(S.map(x => x.v)).size, pdf = S.filter(x => x.evs.includes("pdf")).length, wl = S.filter(x => x.link).length;
  const cards = el("div", "vcards");
  [["Кіру", S.length], ["Адам", vis], ["Жеке сілтемемен", wl], ["PDF жүктеді", pdf]].forEach(([a, b]) => cards.appendChild(el("div", "vcard", `<b>${b}</b><span>${a}</span>`)));
  E.appendChild(cards);

  // Жаңа сілтеме
  const mk = el("div", "grp");
  mk.appendChild(el("div", "gl")).textContent = "🔗 Жеке сілтеме / QR жасау";
  const row = el("div", "vrow");
  const nm = el("input", "vin"); nm.placeholder = "Кімге: мысалы, Транстелеком немесе Kaspi HR";
  const add = el("button", "btn primary", "+ Жасау");
  add.onclick = async () => {
    if (!nm.value.trim()) return toast("Атын жаз", true);
    const x = await api("/admin/api/links", { name: nm.value.trim() });
    if (x.ok) { toast("✅ Сілтеме дайын"); showTab("visits"); } else toast("Қате", true);
  };
  nm.onkeydown = e => { if (e.key === "Enter") add.click(); };
  row.appendChild(nm); row.appendChild(add); mk.appendChild(row);
  mk.appendChild(el("div", "hint", "Сілтемені хатқа, HeadHunter-ге не резюмеге қос; QR-ды басылған резюмеге қоюға болады."));
  E.appendChild(mk);

  // Сілтемелер тізімі
  const lw = el("div", "vlinks");
  L.forEach(l => {
    const ss = S.filter(x => x.link === l.code), ppl = new Set(ss.map(x => x.v)).size;
    const last = ss.length ? fmtT(Math.max(...ss.map(x => x.last))) : "әлі ашылмады";
    const tdur = ss.reduce((a, x) => a + x.dur, 0), gotPdf = ss.some(x => x.evs.includes("pdf"));
    const c = el("div", "vlink" + (ss.length ? " seen" : "") + (VFILTER === l.code ? " on" : ""));
    c.innerHTML = `<div class="vl-top"><b>${esc(l.name)}</b><span class="vbadge">${ss.length ? "✅ ашты" : "⏳ күтуде"}</span></div>
      <div class="vurl">${esc(base + l.code)}</div>
      <div class="hint">${ss.length} рет · ${ppl} адам · барлығы ${fmtD(tdur)} · соңғы: ${last}${gotPdf ? " · 📄 PDF жүктеді" : ""}</div>`;
    const bt = el("div", "vrow");
    const cp = el("button", "btn sm", "📋 Көшіру"); cp.onclick = () => { navigator.clipboard.writeText(base + l.code).then(() => toast("Көшірілді")); };
    const qr = el("button", "btn sm", "▦ QR");
    const box = el("div", "vqr");
    qr.onclick = async () => {
      if (box.firstChild) { box.innerHTML = ""; return; }
      try { await loadQR(); } catch (e) { return toast("QR кітапханасы жүктелмеді", true); }
      const cv = qrCanvas(base + l.code, l.name); box.appendChild(cv);
      const dl = el("a", "btn sm primary", "⬇ PNG жүктеу"); dl.href = cv.toDataURL("image/png"); dl.download = "QR_" + l.code + ".png";
      box.appendChild(dl);
    };
    const fl = el("button", "btn sm", VFILTER === l.code ? "✕ Сүзгіні алу" : "👁 Келулері");
    fl.onclick = () => { VFILTER = VFILTER === l.code ? "" : l.code; showTab("visits"); };
    const dl = el("button", "btn sm danger", "Өшіру");
    dl.onclick = async () => {
      if (!dl.classList.contains("armed")) { dl.classList.add("armed"); dl.textContent = "Расымен бе?"; setTimeout(() => { dl.classList.remove("armed"); dl.textContent = "Өшіру"; }, 3000); return; }
      const x = await api("/admin/api/links", { del: l.code }); if (x.ok) { toast("Өшірілді"); showTab("visits"); }
    };
    [cp, qr, fl, dl].forEach(b => bt.appendChild(b));
    c.appendChild(bt); c.appendChild(box); lw.appendChild(c);
  });
  if (!L.length) lw.appendChild(el("div", "hint", "Әзірге жеке сілтеме жоқ."));
  E.appendChild(lw);

  // Келулер
  const list = S.filter(x => !VFILTER || x.link === VFILTER);
  E.appendChild(el("h3", "vh", VFILTER ? `Келулер: ${esc((byCode[VFILTER] || {}).name || VFILTER)}` : "Барлық келулер"));
  const tb = el("div", "vtable");
  tb.appendChild(el("div", "vtr vth", "<span>Уақыты</span><span>Кім</span><span>Қайдан · құрылғы</span><span>Ұзақтығы</span><span>Не қарады</span>"));
  list.slice(0, 300).forEach(x => {
    const who = x.link ? `<b>${esc((byCode[x.link] || {}).name || x.link)}</b>` : `<span class="hint">белгісіз</span>`;
    const pages = x.pages.map(pageName).map(esc).join(" → ");
    const rep = S.filter(y => y.v === x.v).length > 1 ? ' <span class="vbadge">қайта келді</span>' : "";
    tb.appendChild(el("div", "vtr", `<span>${fmtT(x.first)}</span><span>${who}${rep}</span><span>${esc(x.src)}<br><span class="hint">${esc(x.dev)} · ${esc(x.br)}</span></span><span>${fmtD(x.dur)}</span><span>${pages}${x.evs.includes("pdf") ? ' <span class="vbadge pdf">📄 PDF</span>' : ""}</span>`));
  });
  if (!list.length) tb.appendChild(el("div", "vtr", "<span class='hint'>Бұл кезеңде келу жоқ</span>"));
  E.appendChild(tb);
}
