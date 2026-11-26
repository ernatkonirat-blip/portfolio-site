// Жобаның жеке беті: /p/<id>
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const safeUrl = u => /^https?:\/\//i.test(String(u || "")) ? esc(u) : "#";
const safeMedia = u => /^\/media\/[\w\-./]+$/.test(String(u || "")) && !String(u).includes("..") ? esc(u) : "";

const L = {
  ru: { back: "← Резюме", problem: "Задача", solution: "Решение", process: "Путь проекта", result: "Результат",
        arch: "Архитектура", schema: "Схема подключения", photos: "Вживую", awards: "Награды и сертификаты", shots: "Интерфейс", gallery: "Фото", video: "Видео", prev: "Предыдущий проект", next: "Следующий проект",
        zoom: "Нажмите, чтобы увеличить", empty: "Подробное описание скоро появится.", notfound: "Проект не найден" },
  kk: { back: "← Түйіндеме", problem: "Мәселе", solution: "Шешім", process: "Жобаның жолы", result: "Нәтиже",
        arch: "Архитектура", schema: "Қосылу схемасы", photos: "Тірідей", awards: "Марапаттар мен сертификаттар", shots: "Интерфейс", gallery: "Фото", video: "Видео", prev: "Алдыңғы жоба", next: "Келесі жоба",
        zoom: "Үлкейту үшін басыңыз", empty: "Толық сипаттама жақында қосылады.", notfound: "Жоба табылмады" },
  en: { back: "← Resume", problem: "Problem", solution: "Solution", process: "Project journey", result: "Result",
        arch: "Architecture", schema: "Wiring diagram", photos: "In real life", awards: "Awards and certificates", shots: "Interface", gallery: "Photos", video: "Video", prev: "Previous project", next: "Next project",
        zoom: "Click to enlarge", empty: "A detailed description is coming soon.", notfound: "Project not found" }
};

const ID = decodeURIComponent(location.pathname.split("/").filter(Boolean).pop() || "");
let DATA = null, LANG = "ru", VB = null, OBS = null;
try { LANG = localStorage.getItem("cv-lang") || "ru"; } catch (e) {}
const REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

const ZOOM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/><path d="M9 21H3v-6"/></svg>';
const mp4 = u => /^(\/media\/[\w\-./]+|https:\/\/[\w\-./]+)\.mp4$/i.test(String(u || "")) && !String(u).includes("..") ? esc(u) : "";

function ytEmbed(u) {
  const m = String(u || "").match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? "https://www.youtube-nocookie.com/embed/" + m[1] + "?rel=0" : "";
}

// Галерея элементі: ескі түрі — жай сілтеме, жаңа түрі — {src, kind, cap:{kk:{t,d}}}
function item(g) {
  if (typeof g === "string") return { src: safeMedia(g), kind: "photo", t: "", d: "" };
  const c = ((g.cap || {})[LANG]) || ((g.cap || {}).ru) || {};
  return { src: safeMedia(g.src), kind: g.kind || "shot", t: c.t || "", d: c.d || "" };
}

// Мәтіндегі «• » жолдарын тізімге айналдыру
function autolink(h) {
  return h.replace(/https?:\/\/[^\s<"']+[^\s<"'.,;:!?)»]/g, u => `<a class="ilink" href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗</a>`);
}

function rich(t) {
  const lines = String(t || "").split("\n");
  let html = "", list = [];
  const flush = () => { if (list.length) { html += `<ul class="feat">${list.map(x => `<li>${x}</li>`).join("")}</ul>`; list = []; } };
  lines.forEach(l => {
    const s = l.trim();
    if (!s) return;
    if (/^[•\-–]\s*/.test(s)) {
      const body = esc(s.replace(/^[•\-–]\s*/, ""));
      list.push(autolink(body.replace(/^([^:\/]{2,40}):/, "<b>$1:</b>")));
    } else { flush(); html += `<p>${autolink(esc(s))}</p>`; }
  });
  flush();
  return html;
}

function render() {
  const U = L[LANG] || L.ru, T = DATA.I18N[LANG] || DATA.I18N.ru;
  const list = DATA.COMMON.projects, i = list.findIndex(p => p.id === ID);
  document.documentElement.lang = LANG;
  $$(".langbar button").forEach(b => b.classList.toggle("on", b.dataset.l === LANG));
  $("#back").textContent = U.back;
  $("#back").href = "/#sec-proj";
  if (i < 0) { $("#page").innerHTML = `<div class="body"><h1>${esc(U.notfound)}</h1></div>`; return; }

  const p = list[i];
  const [title, short] = (T.projects || {})[p.id] || [p.id, ""];
  const d = (T.details || {})[p.id] || {};
  const process = (d.process || []).filter(x => String(x).trim());
  const items = (p.gallery || []).map(item).filter(x => x.src);
  const arch = items.filter(x => x.kind === "arch");
  const shots = items.filter(x => x.kind === "shot" || x.kind === "mock");
  const photos = items.filter(x => x.kind === "photo");
  const awards = items.filter(x => x.kind === "award");
  const schema = items.filter(x => x.kind === "schema");
  const yt = ytEmbed(p.video), mv = mp4(p.video), poster = safeMedia(p.poster);
  const prev = list[(i - 1 + list.length) % list.length], next = list[(i + 1) % list.length];
  const tt = id => ((T.projects || {})[id] || [id])[0];
  document.title = title + " — " + (T.name || "").replace(/<br>/g, " ");

  const sec = (h, inner, cls = "") => inner ? `<section class="sec reveal ${cls}"><h2>${esc(h)}</h2>${inner}</section>` : "";
  const hasText = d.problem || d.solution || process.length || d.result || mv;
  let n = 0;
  const vb = (x, cls = "") => `<a class="vbox ${cls}" data-gall="p" href="${x.src}" title="${esc(x.t ? x.t + " — " + x.d : title)}">`;

  $("#page").innerHTML = `
    <header class="hero">
      <div class="orb o1"></div><div class="orb o2"></div>
      <div class="kick">${esc((T.h && T.h.proj) || "")}</div>
      ${p.award && (DATA.COMMON.awards || []).some(a => a.id === p.award) ? `<a class="aw-rib" href="/a/${encodeURIComponent(p.award)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg><span>${esc(((T.award || {})[p.award] || {}).rib || (T.ui || {}).awardRib || (T.ui || {}).award || "")}</span><i>→</i></a>` : ""}
      <h1>${esc(title)}<span class="st ${esc(p.st)}">${esc((T.st || {})[p.st] || "")}</span></h1>
      <p>${esc(short)}</p>
      <div class="chips">${(p.tech && p.tech.length ? p.tech : String(p.stack || "").split("·")).map(s => String(s).trim()).filter(Boolean).map((s, k) => `<span class="chip" style="--k:${k}">${esc(s)}</span>`).join("")}</div>
      ${(() => { const L = [p.url ? { link: p.link, url: p.url } : null].concat(Array.isArray(p.links) ? p.links : []).filter(x => x && x.url);
        return L.length ? `<div class="links">${L.map(x => `<a href="${safeUrl(x.url)}" target="_blank" rel="noopener">${esc(x.link || x.url)} ↗</a>`).join("")}</div>` : ""; })()}
    </header>
    <div class="body">
      ${mv ? `<div class="video reveal"><video src="${mv}" controls playsinline preload="metadata"${poster ? ` poster="${poster}"` : ""}></video></div>` : ""}
      ${yt ? `<div class="video reveal"><iframe src="${yt}" title="${esc(U.video)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>` : ""}
      ${(d.problem || d.solution) ? `<div class="two">${sec(U.problem, rich(d.problem), "card")}${sec(U.solution, rich(d.solution), "card")}</div>` : ""}
      ${arch.length ? sec(U.arch, arch.map(x => `<figure class="arch">${vb(x)}<img src="${x.src}" alt="${esc(x.t)}" loading="lazy"><span class="zoom">${ZOOM}${esc(U.zoom)}</span></a>${x.d ? `<figcaption>${esc(x.d)}</figcaption>` : ""}</figure>`).join("")) : ""}
      ${schema.length ? sec(U.schema, schema.map(x => `<figure class="arch light">${vb(x)}<img src="${x.src}" alt="${esc(x.t)}" loading="lazy"><span class="zoom">${ZOOM}${esc(U.zoom)}</span></a>${x.d ? `<figcaption>${esc(x.d)}</figcaption>` : ""}</figure>`).join("")) : ""}
      ${photos.length ? sec(photos.some(x => x.t) ? U.photos : U.gallery, `<div class="gallery${photos.some(x => x.t) ? " cap" : ""}">${photos.map((x, k) => `${vb(x)}<img src="${x.src}" alt="${esc(x.t || title + " " + (k + 1))}" loading="lazy">${x.t ? `<span class="gcap"><b>${esc(x.t)}</b>${x.d ? `<i>${esc(x.d)}</i>` : ""}</span>` : ""}</a>`).join("")}</div>`) : ""}
      ${shots.length ? `<section class="sec"><h2 class="reveal">${esc(U.shots)}</h2><div class="shots">${shots.map(x => `
        <article class="shot reveal ${(n++) % 2 ? "rev" : ""}">
          ${x.kind === "mock" ? vb(x, "frame mock") : `${vb(x, "frame")}<span class="dots"><i></i><i></i><i></i></span>`}<img src="${x.src}" alt="${esc(x.t)}" loading="lazy"></a>
          <div class="txt"><span class="num">${String(n).padStart(2, "0")}</span><h3>${esc(x.t)}</h3><p>${esc(x.d)}</p></div>
        </article>`).join("")}</div></section>` : ""}
      ${sec(U.process, process.length ? `<div class="tlx"><span class="tl-track"></span><span class="tl-fill"></span><ol>${process.map((s, k) => {
        const m = String(s).match(/^\s*(.{2,20}?)\s+—\s+(.*)$/);
        const last = k === process.length - 1 ? " last" : "";
        return `<li class="tl-i${last}" style="--k:${k}"><span class="tl-dot"><i></i></span><div class="tl-card">${m ? `<span class="tl-when">${esc(m[1])}</span><p>${esc(m[2])}</p>` : `<p>${esc(s)}</p>`}</div></li>`;
      }).join("")}</ol></div>` : "")}
      ${sec(U.result, rich(d.result), "result")}
      ${awards.length ? sec(U.awards, `<div class="gallery cap awards">${awards.map(x => `${vb(x)}<img src="${x.src}" alt="${esc(x.t)}" loading="lazy">${x.t ? `<span class="gcap"><b>${esc(x.t)}</b>${x.d ? `<i>${esc(x.d)}</i>` : ""}</span>` : ""}</a>`).join("")}</div>`) : ""}
      ${(!hasText && !yt && !items.length) ? `<p class="empty">${esc(U.empty)}</p>` : ""}
    </div>
    <nav class="pnav">
      <a href="/p/${encodeURIComponent(prev.id)}"><span class="lbl">← ${esc(U.prev)}</span>${esc(tt(prev.id))}</a>
      <a class="next" href="/p/${encodeURIComponent(next.id)}"><span class="lbl">${esc(U.next)} →</span>${esc(tt(next.id))}</a>
    </nav>`;

  // Айналдырғанда пайда болу анимациясы
  if (OBS) OBS.disconnect();
  if (REDUCED || !("IntersectionObserver" in window)) $$(".reveal").forEach(e => e.classList.add("in"));
  else {
    OBS = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); OBS.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(e => OBS.observe(e));
  }
  // Скриншоттың тінтуірге қарай аздап еңкеюі
  if (!REDUCED && matchMedia("(hover: hover)").matches) $$(".frame").forEach(f => {
    f.onmousemove = e => { const r = f.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      f.style.transform = `perspective(1100px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-4px)`; };
    f.onmouseleave = () => f.style.transform = "";
  });
  initTimeline();
  if (window.VenoBox && items.length) {
    VB = new VenoBox({ selector: ".vbox", numeration: true, infinigall: true, spinner: "flow", titleattr: "title", titlePosition: "bottom", maxWidth: "1400px" });
  }
}

/* ===== Уақыт сызығы: сызық нүктелердің ортасынан өтеді, айналдырғанда сызылады ===== */
let TL_RAF = 0;
function layoutTimeline() {
  const w = $(".tlx"); if (!w) return;
  const dots = w.querySelectorAll(".tl-dot");
  if (!dots.length) return;
  const wr = w.getBoundingClientRect();
  const c = el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2 - wr.top; };
  const top = c(dots[0]), bottom = c(dots[dots.length - 1]);
  w.style.setProperty("--t0", top + "px");
  w.style.setProperty("--th", Math.max(0, bottom - top) + "px");
  w._dots = [...dots].map(d => [d.closest(".tl-i"), c(d)]);
  w._top = top; w._h = Math.max(0, bottom - top);
  progressTimeline();
}
function progressTimeline() {
  const w = $(".tlx"); if (!w || !w._dots) return;
  const wr = w.getBoundingClientRect();
  const line = innerHeight * 0.62 - wr.top;                  // экранның 62% биіктігіне дейін сызылады
  const h = REDUCED ? w._h : Math.min(w._h, Math.max(0, line - w._top));
  w.style.setProperty("--fh", h + "px");
  w._dots.forEach(([li, y]) => li.classList.toggle("on", REDUCED || y <= w._top + h + 2));
}
function initTimeline() {
  const w = $(".tlx"); if (!w) return;
  const items = w.querySelectorAll(".tl-i");
  if (REDUCED || !("IntersectionObserver" in window)) items.forEach(i => i.classList.add("in"));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.2 });
    items.forEach(i => io.observe(i));
  }
  requestAnimationFrame(layoutTimeline);
  setTimeout(layoutTimeline, 400);
}
addEventListener("scroll", () => { if (!TL_RAF) TL_RAF = requestAnimationFrame(() => { TL_RAF = 0; progressTimeline(); }); }, { passive: true });
addEventListener("resize", () => layoutTimeline());

function setLang(l) {
  if (l === LANG) return;
  $("#page").classList.add("switching");
  setTimeout(() => {
    LANG = l;
    try { localStorage.setItem("cv-lang", l); } catch (e) {}
    render(); $("#page").classList.remove("switching");
  }, 200);
}
$$(".langbar button").forEach(b => b.onclick = () => setLang(b.dataset.l));

fetch("/api/resume", { cache: "no-store" })
  .then(r => r.json())
  .then(d => { DATA = d; if (!DATA.I18N[LANG]) LANG = "ru"; render(); $("#page").classList.add("fade-in"); })
  .catch(() => { $("#page").innerHTML = "<div class='body'><p>Error</p></div>"; });
