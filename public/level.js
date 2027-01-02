/* public/level.js
 * 등급 표시 모듈 — 「지금 내 등급」을 화면에 보여 준다.
 * (2027-01-01 소장님 결정 · 1안: 손님 → 친구 → 회원 → 단골 · 지인은 표식)
 *
 * ── 판단 재료 (이 파일은 새로 묻지 않는다 — 이미 아는 것만 쓴다) ──────────
 *   채널 친구인가     AJMember.is()     public/member.js 가 이 브라우저에 남긴 표시
 *   회원 상태         AJMember.hub()    /api/hub 가 준 마지막 상태(등급 · 이름 첫 글자 · 도장)
 *   이름 · 문구       window.AJ_LEVELS  lib/hub/levels.ts 를 app/layout.tsx 가 실어 준다 — 이름을 바꾸려면 levels.ts 만 고친다
 *
 * ── 하는 일 ──────────────────────────────────────────────
 *   ① [data-aj-level] 자리에 등급 칩을 그린다 — 누르면 내 현황(/me)
 *        칩을 다른 화면에 더 놓으려면 그 자리에 <a data-aj-level data-pending style="visibility:hidden"></a> 한 줄만 두면 된다
 *   ② 인사 띠(public/visitor.js)에 넣을 한마디를 만들어 준다
 *   ③ 채널 친구가 된 순간 화면 위에 한 번 알린다(회원이 된 순간의 알림은 member.js 가 띄운다)
 *
 * ── 쓰는 법 ──────────────────────────────────────────────
 *   AJLevel.get()         { key, ladder, name, masked, got, need }   key: guest · friend · pre · member · acq · regular
 *   AJLevel.scan(lang?)   칩 자리를 다시 그린다 — 언어가 바뀌었을 때, 새 화면이 붙었을 때
 *   AJLevel.greet()       인사 한마디(HTML) — 손님이면 ""(예전 인사 그대로)
 *   AJLevel.today(n)      인사 뒤에 붙일 「오늘 방문자 수」(HTML) — [긴 말, 짧은 말]. 숫자가 없으면 []
 *
 * 등급을 정하는 규칙은 lib/hub/levels.ts 의 levelOf() 와 같다. 고칠 때는 두 곳을 같이 고친다.
 */
(function (w, d) {
  if (w.AJLevel) return;

  var LANGS = ["ko", "en", "ja", "zh", "fr"];
  var forced = null;                     // scan(lang) 으로 화면이 알려 준 언어

  function saved() {
    try {
      var a = w.localStorage.getItem("aisaju_lang");
      if (a && LANGS.indexOf(a) >= 0) return a;
      var raw = w.localStorage.getItem("ohaeng_lang");
      if (raw) { var v = JSON.parse(raw); if (LANGS.indexOf(v) >= 0) return v; }
    } catch (e) { /* 저장소가 막혀 있으면 한국어 */ }
    return null;
  }
  function lang() { return forced || saved() || "ko"; }
  function text(l) { var all = w.AJ_LEVELS || {}; return all[l || lang()] || all.ko || null; }
  function fill(s, o) { return String(s || "").replace(/\{(\w+)\}/g, function (m, k) { return o[k] === undefined ? m : o[k]; }); }
  function esc(s) { var x = d.createElement("div"); x.textContent = s == null ? "" : String(s); return x.innerHTML; }

  /** 지금 등급 — lib/hub/levels.ts 의 levelOf() 와 같은 규칙 */
  function get() {
    var m = w.AJMember, hub = null, channel = false;
    try { hub = m && m.hub ? m.hub() : null; channel = !!(m && m.is()); } catch (e) { /* member.js 가 아직이면 손님 */ }
    var key = hub ? (hub.tier === "regular" ? "regular" : hub.tier === "acq" ? "acq" : hub.ok ? "member" : "pre") : channel ? "friend" : "guest";
    var ladder = key === "pre" || key === "acq" ? "member" : key;
    var T = text();
    var need = hub ? hub.need || 2 : 2;
    return { key: key, ladder: ladder, name: T ? T.name[key] : "", masked: hub ? hub.name || "" : "", got: hub ? Math.min(need, hub.days || 0) : 0, need: need, channel: channel };
  }

  /* ── ① 칩 ── */
  var CSS = ".aj-lv{position:relative;display:inline-flex;align-items:center;gap:4px;height:20px;max-width:100%;box-sizing:border-box;padding:0 7px 0 9px;border:1px solid transparent;border-radius:999px;"
    + "font-family:Pretendard,system-ui,-apple-system,sans-serif;font-size:11.5px;font-weight:700;line-height:1;letter-spacing:-.02em;text-decoration:none;white-space:nowrap;-webkit-tap-highlight-color:transparent}"
    + ".aj-lv,.aj-lv *{white-space:nowrap;text-wrap:nowrap}"                                       /* 사이트 공통 규칙(body * 의 text-wrap)이 자식의 줄바꿈을 되살리므로 자식까지 한 줄로 고정 */
    + ".aj-lv::after{content:'';position:absolute;left:-6px;right:-6px;top:-5px;bottom:-9px}"       /* 손가락으로 누르기 쉽게 — 보이는 크기는 그대로 */
    + ".aj-lv b,.aj-lv i,.aj-lv .lv-d{flex:none}.aj-lv b{font-weight:900}.aj-lv .lv-s{min-width:0;overflow:hidden;text-overflow:ellipsis;opacity:.95}.aj-lv .lv-d{opacity:.6}.aj-lv i{font-style:normal;font-size:12px;opacity:.8}"
    /* 색(2027-01-01 소장님: 진한 바탕에 흰색·노란 글씨로 또렷하게) — 내 현황의 등급 카드(components/hub/LevelCard.tsx)와 같은 값을 쓴다
         손님 파랑+흰색 · 친구 카카오 갈색+노랑 · 회원 준비 남청+흰색 · 회원·지인 남색+금색 · 단골 와인+금색 */
    + ".aj-lv[data-lv=guest]{background:#2563EB;border-color:#2563EB;color:#fff}"
    + ".aj-lv[data-lv=friend]{background:#3C1E1E;border-color:#3C1E1E;color:#FEE500}"
    + ".aj-lv[data-lv=pre]{background:#1E3A8A;border-color:#1E3A8A;color:#fff}"
    + ".aj-lv[data-lv=member],.aj-lv[data-lv=acq]{background:#12224A;border-color:#12224A;color:#FFE066}"
    + ".aj-lv[data-lv=regular]{background:#8A1538;border-color:#8A1538;color:#FFE28A}"
    + "@media(max-width:339px){.aj-lv .lv-s,.aj-lv .lv-d{display:none}}";                            /* 아주 좁은 폰에서는 등급 이름만 */
  function style() {
    if (d.getElementById("aj-lv-css")) return;
    var st = d.createElement("style"); st.id = "aj-lv-css"; st.textContent = CSS;
    (d.head || d.documentElement).appendChild(st);
  }
  function part(tag, cls, s) { var e = d.createElement(tag); if (cls) e.className = cls; e.textContent = s; return e; }

  function draw(el) {
    var T = text(); if (!T) return;
    var lv = get();
    var sub = lv.key === "guest" ? T.chip.guest : lv.key === "friend" ? T.chip.friend
      : lv.key === "pre" ? fill(T.chip.pre, lv) : lv.masked ? fill(T.chip.named, { name: lv.masked }) : "";
    if (el.tagName === "A" && !el.getAttribute("data-href-set")) { el.setAttribute("href", "/me?utm=lvchip"); el.setAttribute("data-href-set", "1"); }
    if (!/(^|\s)aj-lv(\s|$)/.test(el.className)) el.className = (el.className ? el.className + " " : "") + "aj-lv";
    el.setAttribute("data-lv", lv.key);
    el.setAttribute("lang", lang());
    el.setAttribute("aria-label", fill(T.chip.aria, { lv: lv.name }));
    while (el.firstChild) el.removeChild(el.firstChild);
    el.appendChild(part("b", "", lv.name));
    if (sub) { el.appendChild(part("span", "lv-d", "·")); el.appendChild(part("span", "lv-s", sub)); }
    var arrow = part("i", "", "›"); arrow.setAttribute("aria-hidden", "true"); el.appendChild(arrow);
    el.removeAttribute("data-pending");
    el.style.visibility = "";
    if (!el.__ajlv) {
      el.__ajlv = 1;
      el.addEventListener("click", function () {
        try { if (w.AJMember && w.AJMember.track) w.AJMember.track("level_chip_click", { level: el.getAttribute("data-lv") || "", from: w.location.pathname }); } catch (e) { /* 기록 실패가 이동을 막지 않게 */ }
      });
    }
  }
  function scan(l) {
    if (l && LANGS.indexOf(l) >= 0) forced = l;
    var list = d.querySelectorAll("[data-aj-level]");
    if (!list.length) return;
    style();
    for (var i = 0; i < list.length; i++) draw(list[i]);
  }

  /* ── ② 인사 한마디 — 손님은 ""(visitor.js 의 예전 인사가 그대로 나간다) ── */
  var HI = "#FFE566";   // 인사 띠의 강조 글자색 — 밝은 청색 바탕(public/visitor.js 의 toast)에 맞춘 밝은 노랑. 바꿀 때는 두 곳을 같이
  function greet() {
    var T = text(); if (!T) return "";
    var lv = get();
    var tpl = T.greet[lv.key];
    if (!tpl) return "";
    if (lv.key !== "friend" && !lv.masked) return "";
    var gold = function (s) { return '<b style="color:' + HI + ';white-space:nowrap;text-wrap:nowrap">' + esc(s) + "</b>"; };   /* 한 줄 고정 — 위 칩과 같은 이유 */
    return fill(esc(tpl), { name: gold(lv.masked), lv: gold(lv.name), got: String(lv.got), need: String(lv.need) });
  }

  /* ── ②-2 오늘 방문자 수(2027-01-02) — 등급 인사 뒤에 붙는 말. 자리가 되면 긴 말, 좁으면 짧은 말(고르는 일은 visitor.js) ── */
  function today(n) {
    var T = text(); n = parseInt(n, 10);
    if (!T || !T.greet || !T.greet.today || !(n > 0)) return [];
    var num = '<b style="color:' + HI + ';white-space:nowrap;text-wrap:nowrap">' + n + "</b>";
    var out = [];
    if (T.greet.todayLong) out.push(fill(esc(T.greet.todayLong), { n: num }));
    out.push(fill(esc(T.greet.today), { n: num }));
    return out;
  }

  /* ── ③ 채널 친구가 된 순간 — 「채널 추가」를 누르고 돌아온 경우에만(채널 메시지로 들어온 경우는 인사 띠가 알려 준다) ── */
  function friendToast(info) {
    try {
      if (!info || info.src !== "chadd") return;
      if (/^\/(me|admin)(\/|$)/.test(w.location.pathname)) return;        // 내 현황은 화면이 바로 바뀐다
      if (get().key !== "friend") return;                                   // 이미 회원·지인·단골이면 등급은 그대로다
      var T = text(); if (!T || !w.AJMember || !w.AJMember.toast) return;
      w.AJMember.toast({ id: "aj-lv-toast", title: T.toast.friendTitle, sub: T.toast.friendSub, go: T.toast.go, href: "/me?utm=toast_friend", close: T.toast.close, ms: 7000, lang: lang() });
    } catch (e) { /* 알림이 안 떠도 화면은 그대로 */ }
  }

  w.addEventListener("aisaju:member", function (e) { scan(); friendToast(e && e.detail); });
  w.addEventListener("aisaju:hub", function () { scan(); });
  /* 다른 창에서 가입·탈퇴했거나 채널을 추가했을 때 */
  w.addEventListener("storage", function (e) { if (e && e.key && /^aisaju_(member|hub|hub_state)$/.test(e.key)) scan(); });

  w.AJLevel = { get: get, scan: scan, greet: greet, today: today, lang: lang };

  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", function () { scan(); });
  else scan();
})(window, document);
