/* public/member.js
 * 「멤버」 인식 모듈 — 카카오톡 채널 친구를 그 브라우저에서 알아본다.
 * (2026-12-31 · 사이트 역할 전환 1단계: AI가 써 주는 것은 멤버에게 무료)
 *
 * ── 왜 이렇게 하나 ───────────────────────────────────────
 *   가입·로그인을 받지 않는 사이트라 "이 사람이 채널 친구인지"를 서버가 확인할 길이 없다.
 *   그래서 ① 채널 추가 화면을 다녀왔거나 ② 채널 메시지의 버튼으로 들어온 브라우저를 멤버로 본다(신뢰 방식).
 *   AI 비용이 드는 곳은 서버가 기기당·하루 한도로 따로 막는다(lib/newyear/member-offer.ts).
 *   규모가 커져 정식 확인(카카오 「채널 간편 추가」)으로 바꿀 때도 이 파일의 mark() 만 부르면 된다.
 *
 * ── 멤버가 되는 길 (src) ─────────────────────────────────
 *   chadd  사이트 어디서든 「채널 추가」 링크·버튼을 누르고 돌아왔을 때 (또는 「추가했어요」를 눌렀을 때)
 *   link   채널 메시지·채널 홈의 버튼으로 들어왔을 때 — 주소에 utm=kakao 또는 m=ch 가 붙어 있다
 *
 * ── 쓰는 법 ──────────────────────────────────────────────
 *   AJMember.is()             멤버인가
 *   AJMember.info()           { ok, src, from, at } 또는 null
 *   AJMember.begin(from)      채널 추가 화면을 새 창으로 열고 기다린다 → 돌아오면 멤버가 된다
 *   AJMember.wait(from)       창은 부른 쪽이 직접 열 때 — 기다리기만 한다
 *   AJMember.confirm(from)    「추가했어요」를 직접 누른 경우 — 바로 멤버로
 *   AJMember.on(fn)           멤버가 되는 순간 fn(info) 가 불린다. 돌려받은 함수를 부르면 그만 듣는다
 *   AJMember.setTracker(fn)   기록 함수 연결 — fn(name, props). 연결 전에 생긴 기록은 모아 두었다가 넘긴다
 *
 * 넣는 곳: app/layout.tsx(사이트 전체) · public/ohaeng/index.html(오행 앱). 빌드 도구 없이 한 줄로 붙는다.
 *
 * 덧붙임(2단계): 「회원」(이름·연락처 가입)의 방문 도장도 이 파일이 하루 한 번 알린다 — 맨 아래 ④.
 * 덧붙임(2027-01-01 등급 표시): 화면에서는 이 「멤버」를 「친구(카톡 채널 친구)」라고 부른다 — 「회원」과 같은 말이라 헷갈렸다.
 *   코드 안의 이름(AJMember · aisaju_member · member_join)은 그대로 둔다(저장된 표시와 기록이 이어지도록).
 *   등급 칩·인사 한마디는 public/level.js 가 그린다. 그쪽이 쓰도록 아래 세 가지를 더 내준다.
 *   AJMember.hub()            /api/hub 가 준 마지막 회원 상태(등급·도장) 또는 null — 이 브라우저에 기억해 둔 것
 *   AJMember.setHub(state)    회원 상태를 새로 받았을 때 알려 준다(lib/hub/client.ts · 아래 ④)
 *   AJMember.toast(o)         화면 위 알림 한 장 — { id, title, sub, go, href, close, ms, lang }
 *   AJMember.track(name, p)   기록 한 줄
 */
(function (w, d) {
  if (w.AJMember) return;

  var KEY = "aisaju_member";            // localStorage  — 멤버 표시
  var WAIT = "aisaju_member_wait";      // sessionStorage — 채널 추가 화면에 다녀오는 중
  var CHANNEL_ADD = "https://pf.kakao.com/_cERaX/friend";
  /* 채널 메시지·채널 홈 버튼에 붙는 꼬리표. 조이려면 "kakao" 를 빼고 채널 버튼 주소에 m=ch 만 쓰면 된다 */
  var LINK_UTMS = ["kakao"];
  var MIN_AWAY = 2500;                  // 이보다 빨리 돌아오면 채널 화면을 본 것으로 치지 않는다
  var MAX_AWAY = 30 * 60 * 1000;        // 30분이 지난 기다림은 버린다

  var listeners = [];
  var tracker = null, backlog = [];

  function track(name, props) {
    if (tracker) { try { tracker(name, props || {}); } catch (e) { /* 기록 실패가 화면을 막지 않게 */ } }
    else if (backlog.length < 20) backlog.push([name, props || {}]);
  }
  function setTracker(fn) {
    tracker = typeof fn === "function" ? fn : null;
    if (!tracker) return;
    var q = backlog; backlog = [];
    for (var i = 0; i < q.length; i++) track(q[i][0], q[i][1]);
  }

  function read() {
    try { var v = JSON.parse(w.localStorage.getItem(KEY) || "null"); return v && v.ok ? v : null; } catch (e) { return null; }
  }
  var memo = null;                      // 저장소가 막힌 브라우저에서도 이 화면 안에서는 유지한다
  function info() { return read() || memo; }
  function is() { return !!info(); }

  function mark(src, from) {
    var cur = info();
    if (cur) return cur;                // 이미 멤버 — 처음 들어온 길을 남겨 둔다
    var v = { ok: true, src: String(src || "chadd"), from: String(from || "").slice(0, 40), at: new Date().toISOString() };
    memo = v;
    try { w.localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 진행 */ }
    track("member_join", { src: v.src, from: v.from });
    for (var i = 0; i < listeners.length; i++) { try { listeners[i](v); } catch (e) { /* 한 곳이 틀려도 나머지는 부른다 */ } }
    try { w.dispatchEvent(new CustomEvent("aisaju:member", { detail: v })); } catch (e) { /* 옛 브라우저 */ }
    return v;
  }

  function wait(from) {
    if (is()) return;
    try { w.sessionStorage.setItem(WAIT, JSON.stringify({ from: String(from || "").slice(0, 40), t: Date.now() })); } catch (e) { /* 무시 */ }
  }
  function waiting() {
    try { return JSON.parse(w.sessionStorage.getItem(WAIT) || "null"); } catch (e) { return null; }
  }
  /** 채널 추가 화면에서 돌아왔는지 본다 — 돌아왔으면 멤버로 */
  function settle() {
    if (is()) return true;
    var p = waiting();
    if (!p || !p.t) return false;
    var away = Date.now() - Number(p.t);
    if (away > MAX_AWAY) { try { w.sessionStorage.removeItem(WAIT); } catch (e) {} return false; }
    if (away < MIN_AWAY) return false;
    try { w.sessionStorage.removeItem(WAIT); } catch (e) {}
    mark("chadd", p.from);
    return true;
  }

  function begin(from) {
    track("channel_add_click", { from: String(from || "") });
    wait(from);
    try { w.open(CHANNEL_ADD, "_blank", "noopener"); } catch (e) { w.location.href = CHANNEL_ADD; }
  }
  function confirm(from) {
    try { w.sessionStorage.removeItem(WAIT); } catch (e) {}
    return mark("chadd", from);
  }
  function on(fn) {
    listeners.push(fn);
    return function () { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
  }

  /* ① 채널 메시지·채널 홈의 버튼으로 들어온 경우 */
  try {
    var q = new URLSearchParams(w.location.search);
    var utm = (q.get("utm") || "").toLowerCase();
    if (q.get("m") === "ch" || LINK_UTMS.indexOf(utm) >= 0) mark("link", utm ? "utm_" + utm : "m_ch");
  } catch (e) { /* 주소를 못 읽어도 진행 */ }

  /* ② 사이트 어디서든 「채널 추가」 링크를 누르면 기다리기 시작한다 — 링크마다 코드를 붙이지 않아도 된다.
        (누른 횟수 기록 channel_add_click 은 각 화면이 이미 남기고 있어 여기서는 남기지 않는다) */
  d.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (href.indexOf(CHANNEL_ADD) === 0) wait(a.getAttribute("data-from") || w.location.pathname);
  }, true);

  /* ③ 돌아왔을 때 */
  d.addEventListener("visibilitychange", function () { if (d.visibilityState === "visible") settle(); });
  w.addEventListener("focus", settle);
  w.addEventListener("pageshow", settle);
  settle();

  /* ④ 회원(이름·연락처로 가입한 브라우저)의 방문 도장 — 2026-12-31 2단계
        가입한 브라우저에는 aisaju_hub=1 표시가 있다(권한은 서버만 읽는 쿠키에 있고, 이 표시는 "물어볼지 말지"만 정한다).
        하루에 한 번 /api/hub 를 불러 오늘 온 것을 알린다 → 서로 다른 날 2번이면 소장 감수 요청권이 열린다(lib/hub/).
        열어 둔 채 날이 바뀐 화면도 다시 볼 때 한 번 알린다. 요청권이 처음 열린 날에는 화면 위에 한 번 알려 준다.
        초대 주소(?inv=코드)로 들어온 경우에는 코드를 기억해 두었다가 가입할 때 함께 보낸다. */
  var HUB = "aisaju_hub", HUB_DAY = "aisaju_hub_day", HUB_OPEN = "aisaju_hub_open";
  var stamping = false;
  /* 알림 문구 — 사이트에서 고른 언어(aisaju_lang)를 따른다. 문구를 고치려면 여기만 고친다 */
  var TOAST = {
    ko: ["회원이 되셨습니다", "방문 도장 {n}/{n} · 감수 요청권 열림", "내 현황", "닫기"],
    en: ["You're a member now", "Stamps {n}/{n} · review requests are open", "My status", "Close"],
    ja: ["会員になりました", "スタンプ {n}/{n} · 監修依頼が開きました", "マイ状況", "閉じる"],
    zh: ["您已成为会员", "印章 {n}/{n} · 审核申请已开启", "我的状态", "关闭"],
    fr: ["Vous êtes membre", "Tampons {n}/{n} · relecture ouverte", "Mon statut", "Fermer"]
  };
  function toastLang() { var l = "ko"; try { l = w.localStorage.getItem("aisaju_lang") || "ko"; } catch (e) { /* 저장소가 막혀 있으면 한국어 */ } return TOAST[l] ? l : "ko"; }
  /** 화면 위 알림 한 장 — 제목 · 한 줄 · 가는 곳 · 닫기. 같은 id 가 이미 떠 있으면 다시 띄우지 않는다 */
  function toastBox(o) {
    if (!d.body || d.getElementById(o.id)) return;
    var el = d.createElement("div");
    el.id = o.id;
    el.setAttribute("role", "status");
    el.style.cssText = "position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top,0px));z-index:2147483000;max-width:440px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:12px 12px 12px 16px;border-radius:16px;background:#12224A;color:#fff;box-shadow:0 12px 32px rgba(9,20,48,.35);font-family:Pretendard,system-ui,-apple-system,sans-serif;line-height:1.45;word-break:keep-all";
    if (o.lang) el.lang = o.lang;
    if (o.lang === "ja" || o.lang === "zh") el.style.wordBreak = "normal";   /* 띄어쓰기 없는 언어는 글자 단위로 넘긴다 */
    var txt = d.createElement("div"); txt.style.cssText = "flex:1;min-width:0";
    var b1 = d.createElement("b"); b1.style.cssText = "display:block;font-size:14px;font-weight:800;color:#FFE066"; b1.textContent = o.title;
    var b2 = d.createElement("span"); b2.style.cssText = "display:block;font-size:12px;font-weight:500;color:#C9D6F5"; b2.textContent = o.sub || "";
    txt.appendChild(b1); txt.appendChild(b2);
    el.appendChild(txt);
    if (o.go && o.href) {
      var go = d.createElement("a"); go.href = o.href; go.textContent = o.go;
      go.style.cssText = "flex:none;padding:9px 13px;border-radius:999px;background:#FFE066;color:#12224A;font-size:13px;font-weight:800;text-decoration:none;white-space:nowrap";
      el.appendChild(go);
    }
    var x = d.createElement("button"); x.type = "button"; x.setAttribute("aria-label", o.close || "닫기"); x.textContent = "×";
    x.style.cssText = "flex:none;border:0;background:none;color:#9DB8F5;font-size:20px;line-height:1;padding:4px 6px;cursor:pointer";
    x.addEventListener("click", function () { if (el.parentNode) el.parentNode.removeChild(el); });
    el.appendChild(x);
    d.body.appendChild(el);
    w.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, o.ms || 20000);
  }
  /** 「회원이 되셨습니다」 — 한 번만. 요청 화면·내 현황에서는 화면이 이미 알려 주므로 띄우지 않는다 */
  function hubToast(need) {
    if (/^\/(me|bokchae|consult|admin)(\/|$)/.test(w.location.pathname) || /^\/2027\/(tojeong-detail|saju-premium)/.test(w.location.pathname)) return;
    var TL = toastLang(), T = TOAST[TL];
    toastBox({ id: "aj-hub-toast", title: T[0], sub: T[1].replace(/\{n\}/g, String(need)), go: T[2], href: "/me?utm=toast", close: T[3], lang: TL });
  }

  /* 회원 상태 기억 — /api/hub 가 준 마지막 상태(등급·이름 첫 글자·도장)를 이 브라우저에 둔다.
     등급 칩(public/level.js)이 화면이 뜨자마자 그릴 수 있게 하려는 것이다. 권한은 여전히 서버 쿠키에만 있다 */
  var HUB_STATE = "aisaju_hub_state", hubMemo = null;
  function readState() {
    try { var v = JSON.parse(w.localStorage.getItem(HUB_STATE) || "null"); return v && v.joined ? v : null; } catch (e) { return hubMemo; }
  }
  function readHub() {
    try { if (w.localStorage.getItem(HUB) !== "1") return null; } catch (e) { /* 저장소가 막혀 있으면 이 화면에서 받은 것만 쓴다 */ }
    return readState();
  }
  function setHub(s) {
    var v = s && s.joined ? {
      joined: true, tier: String(s.tier || "member"), name: String(s.nameMasked || "").slice(0, 8),
      days: Number(s.visitDays) || 0, need: Number(s.need) || 2, ok: !!s.visitOk,
      used: Number(s.monthUsed) || 0, quota: Number(s.monthQuota) || 0, at: Date.now()
    } : null;
    var before = readState();
    hubMemo = v;
    try {
      if (v) { w.localStorage.setItem(HUB, "1"); w.localStorage.setItem(HUB_STATE, JSON.stringify(v)); }
      else w.localStorage.removeItem(HUB_STATE);
    } catch (e) { /* 저장 못 해도 진행 */ }
    var same = (!before && !v) || (before && v && before.tier === v.tier && before.name === v.name && before.days === v.days && before.ok === v.ok);
    if (!same) { try { w.dispatchEvent(new CustomEvent("aisaju:hub", { detail: v })); } catch (e) { /* 옛 브라우저 */ } }
  }
  function stamp() {
    try {
      if (stamping || !w.fetch || w.localStorage.getItem(HUB) !== "1") return;
      var today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
      if (w.localStorage.getItem(HUB_DAY) === today && readHub()) return;   /* 오늘 도장은 찍었어도 기억해 둔 상태가 없으면 한 번 받아 온다 */
      stamping = true;
      w.fetch("/api/hub" + (is() ? "?ch=1" : ""), { credentials: "same-origin", cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          stamping = false;
          if (!j || !j.ok || !j.state) return;
          var s = j.state;
          if (!s.joined) { setHub(null); w.localStorage.removeItem(HUB); return; }
          w.localStorage.setItem(HUB_DAY, today);
          setHub(s);
          if (s.tier === "member" && s.visitOk && w.localStorage.getItem(HUB_OPEN) !== "1") {
            w.localStorage.setItem(HUB_OPEN, "1");
            track("hub_open", { days: s.visitDays || 0 });
            if (d.body) hubToast(s.need || 2); else d.addEventListener("DOMContentLoaded", function () { hubToast(s.need || 2); });
          }
        })
        .catch(function () { stamping = false; /* 다음 방문에 다시 */ });
    } catch (e) { stamping = false; /* 저장소가 막혀 있으면 넘어간다 */ }
  }
  try {
    var inv = new URLSearchParams(w.location.search).get("inv");
    if (inv && /^[0-9a-z]{6,24}$/i.test(inv)) w.localStorage.setItem("aisaju_inv", inv);
  } catch (e) { /* 주소·저장소를 못 읽어도 진행 */ }
  stamp();
  d.addEventListener("visibilitychange", function () { if (d.visibilityState === "visible") stamp(); });

  w.AJMember = { is: is, info: info, mark: mark, begin: begin, wait: wait, confirm: confirm, settle: settle, on: on, setTracker: setTracker, CHANNEL_ADD: CHANNEL_ADD,
    hub: readHub, setHub: setHub, toast: toastBox, track: track };
})(window, document);
