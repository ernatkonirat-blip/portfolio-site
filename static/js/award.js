// Марапаттың «алтын» беті: /a/<id>
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const safeMedia = u => /^\/media\/[\w\-./]+$/.test(String(u || "")) && !String(u).includes("..") ? esc(u) : "";
const mp4 = u => /^\/media\/[\w\-./]+\.mp4$/i.test(String(u || "")) && !String(u).includes("..") ? esc(u) : "";

const L = {
  kk: { certs: "Сертификаттар", ig: "Instagram-дағы жарияланымдар", igOpen: "Instagram-да ашу", back: "← Түйіндеме", winner: "Жеңімпаз", cer: "Марапаттау рәсімі", proj: "Жеңген жоба", open: "Жоба беті", road: "Жол",
        pres: "Бейнепрезентация", plan: "Грант жоспары · 12 ай", kpi: "Мақсатты көрсеткіштер", kpiNote: "Өтінімде көрсетілген мақсаттар",
        budget: "Грант қаражаты", total: "Барлығы", nf: "Марапат табылмады", tenge: "теңге" },
  ru: { certs: "Сертификаты", ig: "Публикации в Instagram", igOpen: "Открыть в Instagram", back: "← Резюме", winner: "Победитель", cer: "Церемония награждения", proj: "Проект-победитель", open: "Страница проекта", road: "Путь",
        pres: "Видеопрезентация", plan: "План гранта · 12 месяцев", kpi: "Целевые показатели", kpiNote: "Цели, заявленные в заявке",
        budget: "Средства гранта", total: "Итого", nf: "Награда не найдена", tenge: "тенге" },
  en: { certs: "Certificates", ig: "On Instagram", igOpen: "Open in Instagram", back: "← Resume", winner: "Winner", cer: "Award ceremony", proj: "Winning project", open: "Project page", road: "Timeline",
        pres: "Video pitch", plan: "Grant plan · 12 months", kpi: "Target metrics", kpiNote: "Goals stated in the application",
        budget: "Grant budget", total: "Total", nf: "Award not found", tenge: "tenge" }
};
const IC = {
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 10 5-10 5L2 7l10-5Z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/></svg>'
};

const ID = decodeURIComponent(location.pathname.split("/").filter(Boolean).pop() || "");
let DATA = null, LANG = "ru", VB = null;
try { LANG = localStorage.getItem("cv-lang") || "ru"; } catch (e) {}
const REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const cap = (o) => ((o.cap || {})[LANG]) || ((o.cap || {}).ru) || {};

function render() {
  const U = L[LANG] || L.ru, T = DATA.I18N[LANG] || DATA.I18N.ru;
  const A = (DATA.COMMON.awards || []).find(a => a.id === ID);
  const X = A && ((T.award || {})[ID] || (DATA.I18N.ru.award || {})[ID]);
  document.documentElement.lang = LANG;
  $("#back").textContent = U.back;
  $$("#langbar button").forEach(b => b.classList.toggle("on", b.dataset.l === LANG));
  if (!A || !X) { $("#page").innerHTML = `<section class="hero"><h1 class="gold">${U.nf}</h1></section>`; return; }
  document.title = X.title + " — " + (T.name || "");

  const gal = (A.gallery || []).map(g => ({ src: safeMedia(g.src), kind: g.kind, ...cap(g) })).filter(g => g.src);
  const cert = gal.find(g => g.kind === "award") || gal[0];
  const photos = gal.filter(g => g !== cert);
  const vids = (A.videos || []).map(v => ({ src: mp4(v.src), poster: safeMedia(v.poster), ...cap(v) })).filter(v => v.src);
  const links = (X.links || []).filter(l => Array.isArray(l) && /^(https:\/\/|\/(?!\/))[^\s"<>]+$/.test(String(l[1] || ""))).map(l => [l[0], esc(l[1])]);
  const posts = (A.posts || []).map(String).filter(x => /^[A-Za-z0-9_-]{5,20}$/.test(x));
  const proj = DATA.COMMON.projects.find(p => p.id === A.project);
  const budget = (A.budget || []).map((n, i) => [X.budget[i] || "", Number(n) || 0]);
  const bmax = Math.max(1, ...budget.map(b => b[1]));
  const btotal = budget.reduce((s, b) => s + b[1], 0);

  const vidHtml = v => `<figure class="vid">
      <div class="vframe"><video src="${v.src}" ${v.poster ? `poster="${v.poster}"` : ""} controls playsinline preload="none"></video></div>
      ${v.t ? `<figcaption><b>${esc(v.t)}</b>${v.d ? `<span>${esc(v.d)}</span>` : ""}</figcaption>` : ""}</figure>`;
  const ph = g => `<a class="vbox ph${g.kind === "shot" ? " wide" : ""}" href="${g.src}" data-gall="aw" title="${esc(g.t)}"><img src="${g.src}" alt="${esc(g.t)}" loading="lazy"><span>${esc(g.t)}</span></a>`;
  const cer = vids[0], pres = vids.slice(1);

  $("#page").innerHTML = `
  <section class="hero rv">
    <div class="h-txt">
      <div class="kicker">${IC.trophy}<span>${esc(X.kicker || U.winner)}</span></div>
      <h1><span class="gold sheen">${esc(X.title)}</span></h1>
      ${!Number(A.amount) && X.big ? `<div class="sum"><span class="num gold">${esc(X.big)}</span>${X.bigNote ? `<span class="cur">${esc(X.bigNote)}</span>` : ""}</div>` : ""}
      ${Number(A.amount) ? `<div class="sum">${A.pre ? `<span class="cur pre">${esc(A.pre)}</span>` : ""}<span class="num gold" id="sum" data-to="${Number(A.amount)}">${fmt(A.amount)}</span>${A.cur !== "" ? `<span class="cur">${esc(A.cur || "₸")}</span>` : ""}${X.sumNote ? `<span class="sn">${esc(X.sumNote)}</span>` : ""}</div>` : ""}
      <p class="lead">${esc(X.lead)}</p>
      <div class="meta">
        <span>${IC.layers}${esc(X.track)}</span>
        <span>${IC.pin}${esc(X.place)}</span>
      </div>
      <p class="org">${esc(X.org)}</p>
      ${links.length ? `<div class="hl">${links.map(l => `<a class="btn ghost" href="${l[1]}" target="_blank" rel="noopener">${esc(l[0])} ${IC.arrow}</a>`).join("")}</div>` : ""}
    </div>
    ${cert ? `<a class="vbox cert" href="${cert.src}" data-gall="aw" title="${esc(cert.t)}" id="cert">
      <div class="glow"></div><img src="${cert.src}" alt="${esc(cert.t)}"><i class="shine"></i></a>` : ""}
  </section>

  ${(cer || photos.length) ? `<section class="blk rv"><h2><em></em>${esc(X.photosT || (cer ? U.cer : U.certs))}</h2>
    <div class="cer${cer ? (photos.length >= 3 ? " stack" : "") : " nov"}">${cer ? vidHtml(cer) : ""}<div class="phs">${photos.map(ph).join("")}</div></div></section>` : ""}

  ${posts.length ? `<section class="blk rv"><h2><em></em>${U.ig}</h2>
    <div class="ig">${posts.map(id => `<div class="igc"><div class="igf"><iframe src="https://www.instagram.com/p/${id}/embed/captioned/" loading="lazy" scrolling="no" allowtransparency="true" title="Instagram"></iframe></div>
      <a class="iglink" href="https://www.instagram.com/p/${id}/" target="_blank" rel="noopener">${U.igOpen} ↗</a></div>`).join("")}</div></section>` : ""}

  ${X.projectT ? `  <section class="blk rv"><h2><em></em>${esc(X.projLabel || U.proj)}</h2>
    <div class="proj">
      <div>
        <h3>${esc(X.projectT)}</h3>
        <p>${esc(X.projectD)}</p>
        <ul class="facts">${(X.facts || []).map(f => `<li>${IC.check}${esc(f)}</li>`).join("")}</ul>
        ${proj ? `<a class="btn" href="/p/${encodeURIComponent(proj.id)}">${U.open} ${IC.arrow}</a>` : ""}
      </div>
      ${X.quote ? `<blockquote><span class="q gold">“</span><p>${esc(X.quote)}</p>${X.quoteNote ? `<small>${esc(X.quoteNote)}</small>` : ""}</blockquote>` : ""}
    </div></section>` : ""}

  ${(X.steps || []).length ? `  <section class="blk rv"><h2><em></em>${esc(X.roadT || U.road)}</h2>
    <ol class="road" style="--n:${Math.min((X.steps || []).length, 5)}">${(X.steps || []).map((s, i) => `<li style="--k:${i}" class="${i === (X.winStep ?? -1) ? "win" : ""}">
      <i class="dot"></i><span class="d">${esc(s.d)}</span><b>${esc(s.t)}</b><p>${esc(s.x)}</p></li>`).join("")}</ol></section>` : ""}

  ${pres.length ? `<section class="blk rv"><h2><em></em>${U.pres}</h2><div class="pres">${pres.map(vidHtml).join("")}</div></section>` : ""}

  ${(X.plan || []).length ? `<section class="blk rv"><h2><em></em>${U.plan}</h2>
    <div class="plan">${X.plan.map((p, i) => `<div class="q4" style="--k:${i}"><span class="qn gold">${esc(p.d)}</span><p>${esc(p.x)}</p></div>`).join("")}</div></section>` : ""}

  ${(X.kpi || []).length ? `<section class="blk rv"><h2><em></em>${esc(X.kpiT || U.kpi)}<small>${esc(X.kpiNote != null ? X.kpiNote : U.kpiNote)}</small></h2>
    <div class="kpi">${X.kpi.map(k => `<div><b class="gold">${esc(k[0])}</b><span>${esc(k[1])}</span></div>`).join("")}</div></section>` : ""}

  ${budget.length ? `<section class="blk rv"><h2><em></em>${U.budget}</h2>
    <div class="bud">${budget.map(b => `<div class="br"><span class="bl">${esc(b[0])}</span>
      <span class="bt"><i style="--w:${(b[1] / bmax * 100).toFixed(1)}%"></i></span><b>${fmt(b[1])} ₸</b></div>`).join("")}
      <div class="br tot"><span class="bl">${U.total}</span><span></span><b class="gold">${fmt(btotal)} ₸</b></div></div>
      ${X.budgetNote ? `<p class="note">${esc(X.budgetNote)}</p>` : ""}</section>` : ""}
  `;

  // Пайда болу анимациясы
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
  $$(".rv").forEach(s => io.observe(s));
  countUp();
  tilt();
  if (VB) { try { VB.close(); } catch (e) {} }
  if (window.VenoBox) VB = new VenoBox({ selector: ".vbox", numeration: true, infinigall: true, spinner: "flow", titleattr: "title", titlePosition: "bottom", maxWidth: "1400px" });
}

function countUp() {
  const el = $("#sum"); if (!el) return;
  const to = Number(el.dataset.to) || 0;
  if (REDUCED || !to) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 1800;
  const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); else el.classList.add("done"); };
  requestAnimationFrame(step);
}

function tilt() {
  const c = $("#cert"); if (!c || REDUCED || matchMedia("(hover: none)").matches) return;
  c.onmousemove = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`; c.style.setProperty("--mx", (x + .5) * 100 + "%"); };
  c.onmouseleave = () => { c.style.transform = ""; };
}

// Алтын тозаң (жеңіл canvas, тек жоғарғы бөлікте белсенді)
function dust() {
  const cv = $("#dust"); if (!cv || REDUCED) return;
  const ctx = cv.getContext("2d"); let W, H, P = [];
  const size = () => { W = cv.width = innerWidth * devicePixelRatio; H = cv.height = innerHeight * devicePixelRatio; };
  size(); addEventListener("resize", size);
  const n = Math.min(70, Math.round(innerWidth / 18));
  for (let i = 0; i < n; i++) P.push({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.8, v: .00015 + Math.random() * .0005, a: Math.random() * 6.28 });
  const loop = () => {
    ctx.clearRect(0, 0, W, H);
    P.forEach(p => {
      p.y -= p.v; p.a += .02; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
      const al = .25 + .35 * Math.sin(p.a);
      ctx.beginPath(); ctx.arc((p.x + Math.sin(p.a * .3) * .004) * W, p.y * H, p.r * devicePixelRatio, 0, 6.28);
      ctx.fillStyle = `rgba(242,205,120,${al})`; ctx.fill();
    });
    if (!document.hidden) requestAnimationFrame(loop); else setTimeout(() => requestAnimationFrame(loop), 500);
  };
  loop();
}

$$("#langbar button").forEach(b => b.onclick = () => {
  const l = b.dataset.l; if (l === LANG) return;
  LANG = l; try { localStorage.setItem("cv-lang", l); } catch (e) {}
  render();
});

fetch("/api/resume", { cache: "no-store" }).then(r => r.json())
  .then(d => { DATA = d; if (!DATA.I18N[LANG]) LANG = "ru"; render(); dust(); })
  .catch(() => { $("#page").innerHTML = '<section class="hero"><h1>Error</h1></section>'; });
