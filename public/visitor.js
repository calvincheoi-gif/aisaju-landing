(function () {
  if (location.hostname.indexOf("popup.") === 0) return; // 팝업스토어는 자체 처리
  var SUPA = "https://urazdkvkanjnquqhnrvo.supabase.co";
  var ANON = "sb_publishable_fSG-HqZrC9GVTT5FOprPnA_sDiFoiD2";

  function getCookie(n) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + n + "=([^;]*)"));
    return m ? m[1] : null;
  }
  function setCookie(n, v) {
    document.cookie = n + "=" + v + ";domain=.aisajulab.com;path=/;max-age=31536000;SameSite=Lax";
  }
  function deviceCode() {
    var c = getCookie("sp_device");
    if (!c) {
      try { c = localStorage.getItem("sp_device"); } catch (e) {}
      if (!c) c = (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : String(Math.random()).slice(2) + Date.now()).slice(0, 32);
      setCookie("sp_device", c);
    }
    try { localStorage.setItem("sp_device", c); } catch (e) {}
    return c;
  }
  var HI = "#FFE566";   // 인사 띠의 강조 글자색(이름·등급·숫자)
  function toast(msg) {
    var t = document.createElement("div");
    t.innerHTML = msg;
    /* 모양(2027-01-02 소장님: 밝은 반투명 청색 · 흰 테두리 · 깔끔하게) — 전에는 남색 바탕 + 주황 테두리.
       뒤가 살짝 비치는 유리 느낌: 바탕 87% + 뒤 흐림(backdrop-filter, 안 되는 브라우저에서는 바탕색만으로도 글씨가 읽힌다).
       강조 글자색(HI)은 밝은 노랑 — /level.js 의 등급 인사도 같은 값을 쓴다. 바꿀 때는 두 곳을 같이 */
    t.style.cssText = "position:fixed;top:18px;left:50%;transform:translateX(-50%) translateY(-8px);"
      + "background:linear-gradient(180deg,rgba(66,138,248,.87),rgba(34,108,232,.87));color:#fff;border:1px solid rgba(255,255,255,.82);border-radius:30px;padding:11px 22px;"
      + "-webkit-backdrop-filter:blur(12px) saturate(1.2);backdrop-filter:blur(12px) saturate(1.2);text-shadow:0 1px 1px rgba(15,50,140,.28);"
      + "font-size:13.5px;font-weight:700;z-index:99991;box-shadow:0 8px 22px rgba(29,78,216,.24),inset 0 1px 0 rgba(255,255,255,.35);opacity:0;transition:.4s;font-family:inherit;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;";
    document.body.appendChild(t);
    setTimeout(function () { t.style.opacity = "1"; t.style.transform = "translateX(-50%)"; }, 60);
    setTimeout(function () { t.style.opacity = "0"; }, 3800);
    setTimeout(function () { t.remove(); }, 4400);
    return t;
  }
  /* 등급 인사 + 오늘 방문자 수(2027-01-02) — 한 줄에 들어가는 가장 긴 말을 고른다.
       ① 인사 · 오늘 N명이 함께했어요  ② 인사 · 오늘 N명 방문  ③ 두 줄(인사 / 오늘 N명이 함께했어요)
     tails = AJLevel.today(n) 이 준 [긴 말, 짧은 말]. 비어 있으면 인사만 나간다.
     글꼴이 늦게 실리면 글자 폭이 달라지므로, 글꼴이 다 실린 뒤 한 번 더 고른다 */
  function toastFit(head, tails) {
    var t = toast(head);
    if (!tails || !tails.length) return;
    var fits = function () { return t.scrollWidth <= t.clientWidth + 1; };
    var pick = function () {
      t.style.textAlign = ""; t.style.lineHeight = ""; t.style.borderRadius = "30px"; t.style.padding = "11px 22px"; t.style.top = "18px";
      for (var i = 0; i < tails.length; i++) {
        t.innerHTML = head + " · " + tails[i];
        if (fits()) return;
      }
      t.innerHTML = head + '<br><span style="display:inline-block;font-size:12px;font-weight:600;opacity:.92;white-space:nowrap;text-wrap:nowrap">' + tails[0] + "</span>";
      t.style.textAlign = "center";
      t.style.lineHeight = "1.4";
      t.style.borderRadius = "22px";
      t.style.padding = "7px 22px";
      t.style.top = "9px";               /* 두 줄이어도 아래 끝은 한 줄일 때와 같은 자리 — 로고 아래 등급 칩을 덮지 않게 */
    };
    pick();
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (t.parentNode) pick(); }); } catch (e) {}
  }
  function esc(s) {
    var d = document.createElement("div");
    d.textContent = s == null ? "" : s;
    return d.innerHTML;
  }

  async function run() {
    if (sessionStorage.getItem("sv_done")) return;
    var dc = deviceCode();

    // 채널(utm) 읽기 — URL 파라미터 우선, 없으면 저장된 값
    var _q = new URLSearchParams(location.search);
    var _u = _q.get("utm") || _q.get("utm_source");
    if (_u) { try { localStorage.setItem("sp_utm", _u); } catch (e) {} }
    if (!_u) { try { _u = localStorage.getItem("sp_utm"); } catch (e) {} }

    // 메인 홈페이지 자체 방문 로그 (main_events) — 통합 KPI용, 실패해도 무시
    try {
      var _src = _u || (document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : null);
      fetch(SUPA + "/rest/v1/main_events", {
        method: "POST",
        headers: { apikey: ANON, Authorization: "Bearer " + ANON, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({
          kind: "visit",
          device_code: dc,
          source: _src ? String(_src).slice(0, 60) : null,
          path: location.pathname.slice(0, 200)
        }),
        keepalive: true
      }).catch(function () {});
    } catch (e) {}

    try {
      var r = await fetch(SUPA + "/rest/v1/rpc/popup_visit", {
        method: "POST",
        headers: { apikey: ANON, Authorization: "Bearer " + ANON, "Content-Type": "application/json" },
        body: JSON.stringify({ p_device_code: dc, p_nickname: null, p_source: _u || "main" }),
      });
      if (!r.ok) return;
      var v = await r.json();
      sessionStorage.setItem("sv_done", "1");
      // 방문 활동 기록 (사이트 구분)
      fetch(SUPA + "/rest/v1/popup_activities", {
        method: "POST",
        headers: { apikey: ANON, Authorization: "Bearer " + ANON, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ visitor_id: v.id, type: "visit", meta: { site: "main" } }),
      }).catch(function () {});
      // 오늘 방문자 수
      var todayTxt = "", todayN = 0;
      try {
        var s = await fetch(SUPA + "/rest/v1/rpc/popup_public_stats", {
          method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + ANON, "Content-Type": "application/json" }, body: "{}",
        }).then(function (x) { return x.json(); });
        if (s && s.today_visits) { todayN = s.today_visits; todayTxt = ' · 오늘 <b style="color:' + HI + '">' + s.today_visits + "명</b>이 함께했어요"; }
      } catch (e) {}
      /* 등급 한마디(2027-01-01) — 채널 친구·회원·지인·단골이면 그 인사를 먼저 쓴다. 손님은 예전 인사 그대로.
         문구는 lib/hub/levels.ts, 만드는 일은 /level.js(AJLevel.greet)
         2027-01-02: 등급 인사 뒤에도 「오늘 N명」을 붙인다(AJLevel.today) — 등급 인사로 바뀌면서 빠졌던 것 */
      var lvLine = "", lvToday = [];
      try { lvLine = window.AJLevel && window.AJLevel.greet ? window.AJLevel.greet() : ""; } catch (e) {}
      try { lvToday = lvLine && todayN && window.AJLevel.today ? window.AJLevel.today(todayN) : []; } catch (e) {}
      if (lvLine) {
        toastFit("🔮 " + lvLine, lvToday);
      } else if (v.nickname) {
        toast("🔮 <b style=\"color:" + HI + "\">" + esc(v.nickname) + "</b>님, " + (v.visit_count <= 1 ? "첫 방문을 환영해요!" : "<b style=\"color:" + HI + "\">" + v.visit_count + "번째</b> 방문 환영해요!") + todayTxt);
      } else if (todayTxt) {
        toast("🔮 어서 오세요!" + todayTxt);
      }
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
