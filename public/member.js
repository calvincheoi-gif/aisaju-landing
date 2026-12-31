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

  w.AJMember = { is: is, info: info, mark: mark, begin: begin, wait: wait, confirm: confirm, settle: settle, on: on, setTracker: setTracker, CHANNEL_ADD: CHANNEL_ADD };
})(window, document);
