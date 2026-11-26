// Келушілер есебі: тіркеусіз, тек сайт ішіндегі әрекеттер (жеке сілтеме ?r=код арқылы кім ашқаны белгілі болады)
(function () {
  try {
    if (navigator.webdriver) return;
    var rnd = function () { var a = new Uint8Array(9); crypto.getRandomValues(a); return Array.from(a, function (x) { return (x % 36).toString(36); }).join("") + Date.now().toString(36).slice(-5); };
    var ls = {}, ss = {};
    try { ls = localStorage; ss = sessionStorage; } catch (e) {}
    var get = function (st, k) { try { return st.getItem(k); } catch (e) { return null; } };
    var set = function (st, k, v) { try { st.setItem(k, v); } catch (e) {} };
    var q = new URLSearchParams(location.search), r = (q.get("r") || "").toLowerCase();
    if (/^[a-z0-9-]{2,40}$/.test(r)) {
      set(ls, "cv-r", r);
      q.delete("r");
      var u = location.pathname + (q.toString() ? "?" + q : "") + location.hash;
      try { history.replaceState(history.state, "", u); } catch (e) {}
    } else r = get(ls, "cv-r") || "";
    var v = get(ls, "cv-v"); if (!v) { v = rnd(); set(ls, "cv-v", v); }
    var s = get(ss, "cv-s"); if (!s) { s = rnd(); set(ss, "cv-s", s); }
    var send = function (o) {
      o.s = s; o.v = v;
      var b = JSON.stringify(o);
      if (navigator.sendBeacon && navigator.sendBeacon("/api/v", new Blob([b], { type: "text/plain" }))) return;
      try { fetch("/api/v", { method: "POST", body: b, keepalive: true, headers: { "Content-Type": "text/plain" } }); } catch (e) {}
    };
    var ref = document.referrer && document.referrer.indexOf(location.origin) !== 0 ? document.referrer : "";
    send({ t: "view", p: location.pathname, r: r, ref: ref });
    var shown = document.visibilityState === "visible" ? Date.now() : 0;
    var flush = function () { if (shown) { var d = Math.round((Date.now() - shown) / 1000); shown = 0; if (d > 0) send({ t: "end", d: d }); } };
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flush(); else shown = Date.now(); });
    addEventListener("pagehide", flush);
    setInterval(function () { if (shown && document.visibilityState === "visible") { flush(); shown = Date.now(); } }, 15000);   // беттен шығу сигналы жоғалса да уақыт есептеледі
    window.cvTrack = function (e) { send({ t: "ev", e: String(e).toLowerCase() }); };
  } catch (e) {}
})();
