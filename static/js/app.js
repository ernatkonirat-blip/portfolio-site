const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const safeUrl = u => /^https?:\/\//i.test(String(u || "")) ? esc(u) : "#";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let COMMON = {}, I18N = {};
let LANG = "ru";
try { LANG = localStorage.getItem("cv-lang") || "ru"; } catch (e) {}

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2300);
}
async function copy(text) {
  const T = I18N[LANG];
  try { await navigator.clipboard.writeText(text); toast(T.ui.copied + ": " + text); }
  catch (e) { toast(text); }
}

function render() {
  const T = I18N[LANG];
  document.documentElement.lang = LANG === "kk" ? "kk" : LANG;
  $$(".langbar button").forEach(b => b.classList.toggle("on", b.dataset.l === LANG));

  $("#photoImg").src = COMMON.photo || "/media/photo.jpg";
  document.title = (T.name || "").replace(/<br>/g, " ") + " — CV";

  // Тақырыптар
  $$("[data-h]").forEach(el => el.textContent = T.h[el.dataset.h]);
  $$("[data-n]").forEach(el => el.textContent = T.nav[el.dataset.n]);

  // Басы
  $("#name").innerHTML = esc(T.name).replace(/&lt;br&gt;/g, "<br>");
  $("#role").textContent = T.role;
  $("#about").textContent = T.about;

  // Байланыс
  $("#contacts").innerHTML = `
    <div class="k">${esc(T.c.phone)}</div><button class="v" id="cPhone">${esc(COMMON.phone)}</button>
    <div class="k">${esc(T.c.email)}</div><button class="v" id="cMail">${esc(COMMON.email)}</button>
    <div class="k">${esc(T.c.city)}</div><div class="v">${esc(T.c.cityV)}</div>
    <div class="k">${esc(T.c.mil)}</div><div class="v">${esc(T.c.milV)}</div>`;
  $("#cPhone").onclick = () => copy(COMMON.phone);
  $("#cMail").onclick = () => copy(COMMON.email);

  // Дағдылар
  $("#skills").innerHTML = T.skills.map(s => `<div class="sk"><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div>`).join("");

  // Тілдер (жолақтар анимациямен)
  $("#langs").innerHTML = T.langs.map(l => `
    <div class="lg"><div class="lg-r"><b>${esc(l[0])}</b><span>${esc(l[1])}</span></div>
    <div class="bar"><div data-w="${Number(l[2]) || 0}"></div></div></div>`).join("");
  setTimeout(() => $$(".bar div").forEach(b => b.style.width = b.dataset.w + "%"), 150);

  $("#qual").innerHTML = T.qual.map(q => `<span class="pill">${esc(q)}</span>`).join("");

  $("#edu").innerHTML = `<div class="edu"><b>${esc(T.edu.uni)}</b>${T.edu.lines.map(l => `<span>${esc(l)}</span>`).join("")}</div>`;
  const TROPHY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>';
  const AW = (COMMON.awards || []).map(a => a.id);
  $("#ach").innerHTML = T.ach.map(a => `<div><b>${esc(a[0])}</b><span>${esc(a[1])}</span>${(a[2] && AW.includes(a[2])) ? `<a class="ach-more" href="/a/${encodeURIComponent(a[2])}">${esc((T.ui || {}).awardMore || "→")}</a>` : ""}</div>`).join("");

  // Технологиялар → жобаларды белгілеу
  $("#tech").innerHTML = COMMON.tech.map(t => `<button class="pill" data-t="${esc(t)}">${esc(t)}</button>`).join("");
  $("#techHint").textContent = T.ui.hint;
  $$("#tech .pill").forEach(b => b.onclick = () => highlight(b));

  $("#links").innerHTML = COMMON.links.map(l =>
    `<div class="k">${esc(l.k)}</div><a class="v" href="${safeUrl(l.url)}" target="_blank" rel="noopener">${esc(l.v)}</a>`).join("");

  // Жұмыс тәжірибесі
  $("#company").textContent = T.company;
  $("#companyPlace").textContent = T.companyPlace;
  $("#roles").innerHTML = T.roles.map((r, i) => `
    <div class="r" style="--i:${i}" title="${esc(T.ui.tap)}">
      <div class="r-h"><b>${esc(r.t)}<span class="ar">▾</span></b><span class="d">${esc(r.d)}</span></div>
      ${r.dept ? `<div class="dept">${esc(r.dept)}</div>` : ""}
      <ul>${r.items.map(i => `<li>${esc(i)}</li>`).join("")}</ul>
    </div>`).join("");
  $$(".r").forEach(r => r.onclick = () => r.classList.toggle("closed"));

  // Жобалар
  $("#projects").innerHTML = COMMON.projects.map(p => {
    const [title, text] = T.projects[p.id] || [p.id, ""];
    return `<div class="p" data-id="${p.id}">
      <div class="p-h"><b>${esc(title)}</b><span class="p-tags"><span class="st ${p.st}">${esc(T.st[p.st])}</span></span></div>
      <p>${esc(text)}</p>
      <div class="p-f"><span>${esc(p.stack)}</span>
        <span>${p.link ? `<a href="${safeUrl(p.url)}" target="_blank" rel="noopener">${esc(p.link)}</a> · ` : ""}<a class="more" href="/p/${encodeURIComponent(p.id)}">${esc(T.ui.more)} →</a></span></div>
    </div>`;
  }).join("");
  $$(".p").forEach(p => p.onclick = e => { if (!e.target.closest("a")) location.href = "/p/" + encodeURIComponent(p.dataset.id); });
}

function highlight(btn) {
  const was = btn.classList.contains("on");
  $$("#tech .pill").forEach(b => b.classList.remove("on"));
  $$(".p").forEach(p => p.classList.remove("dim", "glow"));
  if (was) return;
  btn.classList.add("on");
  const t = btn.dataset.t;
  const ids = COMMON.projects.filter(p => p.tech.includes(t)).map(p => p.id);
  $$(".p").forEach(p => p.classList.add(ids.includes(p.dataset.id) ? "glow" : "dim"));
  const first = document.querySelector(".p.glow");
  if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
}

function setLang(l) {
  if (l === LANG) return;
  const sheet = $("#sheet");
  sheet.classList.add("switching");
  setTimeout(() => {
    LANG = l;
    try { localStorage.setItem("cv-lang", l); } catch (e) {}
    render();
    sheet.classList.remove("switching");
  }, 220);
}
$$(".langbar button").forEach(b => b.onclick = () => setLang(b.dataset.l));

/* ===== PDF: батырма басылғанда A4 файл бірден жүктеледі (басып шығару терезесінсіз) ===== */
const PDF_MSG = {
  kk: ["PDF дайындалып жатыр…", "PDF жүктелді", "PDF жасалмады — басып шығару терезесі ашылады"],
  ru: ["Готовим PDF…", "PDF скачан", "Не удалось создать PDF — откроется окно печати"],
  en: ["Preparing PDF…", "PDF downloaded", "Couldn't build the PDF — opening the print dialog"]
};
const LIBS = ["https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js",
              "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"];
let LIBP = null;
function loadLibs() {
  if (window.html2canvas && window.jspdf) return Promise.resolve();
  if (LIBP) return LIBP;
  LIBP = Promise.all(LIBS.map(src => new Promise((ok, no) => {
    const sc = document.createElement("script"); sc.src = src;
    sc.onload = ok; sc.onerror = () => no(new Error("load " + src));
    document.head.appendChild(sc);
  }))).catch(e => { LIBP = null; throw e; });
  return LIBP;
}
function printCss() {                       // @media print ережелерін экранға уақытша қолдану
  let css = "";
  for (const sh of document.styleSheets) {
    let rules; try { rules = sh.cssRules; } catch (e) { continue; }
    for (const r of rules) if (r.media && /print/.test(r.media.mediaText)) for (const x of r.cssRules) css += x.cssText + "\n";
  }
  return css + `
    .sheet *{animation:none!important;transition:none!important}
    .print-bg{display:none!important}
    .side{background:var(--navy)!important}
    body.pdfmode{width:210mm}
    .sheet{margin:0!important}
    #sec-proj{page-break-before:always;break-before:page}`;
}
let pdfBusy = false;
$("#pdfBtn").onclick = async () => {
  if (pdfBusy) return;
  const T = I18N[LANG], M = PDF_MSG[LANG] || PDF_MSG.ru;
  $$(".r").forEach(r => r.classList.remove("closed"));      // барлық міндеттер ашық тұрсын
  $$(".p").forEach(p => p.classList.remove("dim", "glow"));
  $$("#tech .pill").forEach(b => b.classList.remove("on"));
  pdfBusy = true; const btn = $("#pdfBtn"); btn.disabled = true; btn.style.opacity = .6;
  const ov = document.createElement("div");
  ov.style.cssText = "position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#0f1b2dcc;color:#fff;font:600 15px Inter,sans-serif;backdrop-filter:blur(4px)";
  ov.innerHTML = '<div style="display:flex;gap:12px;align-items:center"><span style="width:20px;height:20px;border:3px solid #fff4;border-top-color:#fff;border-radius:50%;animation:pdfspin .8s linear infinite"></span>' + M[0] + '</div><style>@keyframes pdfspin{to{transform:rotate(360deg)}}</style>';
  ov.setAttribute("data-html2canvas-ignore", "true");
  document.body.appendChild(ov);
  const st = document.createElement("style");
  const y = window.scrollY;
  try {
    await loadLibs();
    st.textContent = printCss(); document.head.appendChild(st);
    document.body.classList.add("pdfmode");
    window.scrollTo(0, 0);
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await new Promise(r => setTimeout(r, 150));
    const sheet = $(".sheet"), R0 = sheet.getBoundingClientRect();
    const W = R0.width, H = R0.height, PH = W * 297 / 210, TOP = W * 10 / 210;   // бет биіктігі, 2-беттен бастап 10 мм жоғарғы шегініс
    const sideW = $(".side-top").getBoundingClientRect().width;
    const SC = 2;
    const cv = await html2canvas(sheet, { scale: SC, useCORS: true, backgroundColor: "#ffffff", scrollX: 0, scrollY: -window.scrollY, windowWidth: document.documentElement.clientWidth });
    // Екі баған бөлек беттеледі: әр бағанда кесу сызығы блоктың ортасынан өтпейді
    const rel = e => { const r = e.getBoundingClientRect(); return [r.top - R0.top, r.bottom - R0.top]; };
    const withHead = e => {                                                      // алдындағы h3 тақырыбы блокпен бірге
      let x = e; while (x && !x.previousElementSibling && x.parentElement && !x.parentElement.classList.contains("side-rest")) x = x.parentElement;
      const pv = x && x.previousElementSibling, r = rel(e);
      if (pv && pv.tagName === "H3") r[0] = rel(pv)[0];
      return [r[0] - 4, r[1] + 2];
    };
    const sideEnd = Math.max(...[...sheet.querySelectorAll(".side-rest > *")].map(e => rel(e)[1])) + 12;
    const cols = [
      { x: 0, w: sideW, end: Math.min(sideEnd, H), y: 0, forced: -1,
        blocks: [...sheet.querySelectorAll(".side-top, .side-rest .edu, .side-rest .sk, .side-rest .lg, #ach > div, .side-rest .pills, .side-rest .kv > *, .side-rest h3")].map(withHead) },
      { x: sideW, w: W - sideW, end: H, y: 0, forced: $("#sec-proj") ? rel($("#sec-proj"))[0] : -1,
        blocks: [...sheet.querySelectorAll(".main .r li, .main .r-h, .main .dept, .main .p, .main .mh, .main .company")].map(withHead) }
    ];
    const cutFor = (c, room) => {
      if (c.forced > c.y + 40 && c.forced <= c.y + room) return c.forced;
      if (c.y + room >= c.end) return c.end;
      let cut = c.y + room;
      for (let k = 0; k < 30; k++) {
        const hit = c.blocks.find(b => b[0] < cut - 1 && b[1] > cut + 1 && b[0] > c.y + 60);
        if (!hit) break; cut = hit[0];
      }
      return cut;
    };
    const navy = getComputedStyle(document.documentElement).getPropertyValue("--navy").trim() || "#111c2e";
    const pdf = new jspdf.jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    // Әрқашан тек 2 бет: 1-бет — профиль мен тәжірибе, 2-бет — жобалар. Сыймаса, сол бет сәл кішірейтіледі.
    const [side, main] = cols;
    const mainCut = main.forced > 0 ? main.forced : Math.min(H, PH);
    const sideCut = cutFor(side, PH);
    const pages = [
      { off: 0, parts: [[side, 0, sideCut], [main, 0, mainCut]] },
      { off: TOP, parts: [[side, sideCut, side.end], [main, mainCut, main.end]] }
    ];
    pages.forEach((pg, i) => {
      const room = PH - pg.off - (i ? TOP * 0.6 : 0);                             // 2-беттің астында да аздап бос орын
      const tallest = Math.max(1, ...pg.parts.map(([, a, b]) => b - a));
      const k = Math.min(1, room / tallest);
      const pc = document.createElement("canvas");
      pc.width = Math.round(W * SC); pc.height = Math.round(PH * SC);
      const g = pc.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, pc.width, pc.height);
      g.fillStyle = navy; g.fillRect(0, 0, Math.round(sideW * SC), pc.height);
      for (const [c, a, b] of pg.parts) {
        if (b - a < 2) continue;
        const sx = c.x * SC, sw = c.w * SC, sy = a * SC, sh = (b - a) * SC;
        const dw = sw * k, dh = sh * k;
        const dx = c === side ? (sw - dw) / 2 : sx + (sw - dw) / 2;               // кішірейсе, баған ортасында тұрады
        g.drawImage(cv, sx, sy, sw, sh, dx, pg.off * SC, dw, dh);
      }
      if (i) pdf.addPage();
      pdf.addImage(pc.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297);
    });
    pdf.save((T.pdfName || "CV") + ".pdf");
    if (window.cvTrack) cvTrack("pdf");
    toast(M[1]);
  } catch (e) {
    console.error(e); toast(M[2]);
    st.remove(); document.body.classList.remove("pdfmode");
    const old = document.title; document.title = T.pdfName;
    setTimeout(() => { window.print(); document.title = old; }, 400);
  } finally {
    st.remove(); document.body.classList.remove("pdfmode"); ov.remove();
    window.scrollTo(0, y);
    pdfBusy = false; btn.disabled = false; btn.style.opacity = "";
  }
};

/* ===== Телефондағы төменгі навигация: қай бөлімде тұрғанын белгілеу ===== */
const navLinks = $$("#bnav a");
const obs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle("on", a.dataset.s === e.target.id));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
["sec-profile", "sec-exp", "sec-proj", "sec-skills"].forEach(id => { const el = document.getElementById(id); if (el) obs.observe(el); });
navLinks.forEach(a => a.onclick = e => {
  e.preventDefault();
  document.getElementById(a.dataset.s).scrollIntoView({ behavior: "smooth", block: "start" });
});

window.addEventListener("scroll", () => document.body.classList.toggle("scrolled", window.scrollY > 260), { passive: true });

/* ===== Мәліметті серверден алу ===== */
fetch("/api/resume", { cache: "no-store" })
  .then(r => r.json())
  .then(d => {
    COMMON = d.COMMON; I18N = d.I18N;
    if (!I18N[LANG]) LANG = "ru";
    render();
    $("#sheet").classList.add("fade-in");
  })
  .catch(() => { document.body.innerHTML = "<p style='padding:40px;font-family:Inter'>Қате: мәлімет жүктелмеді.</p>"; });
