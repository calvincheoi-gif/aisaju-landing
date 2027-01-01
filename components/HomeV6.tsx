"use client";
import { useEffect } from "react";
import { OPEN_EVENT } from "@/lib/event/open";
import { wordsBlockHtml, WORDS_CSS, mountDailyWords, type DailyWord } from "@/lib/daily-words";
import { talkBlockHtml, TALK_CSS, mountTalk, type TalkItem } from "@/lib/talk";
import { quickBlockHtml, navSheetHtml, NAV_CSS, NAV_I18N, mountHomeNav } from "@/lib/home-nav";
import { ROLL_BODY, rollScriptTag, topicHref, TOPIC_WINDOW, TOPIC_LINE_PX, TOPIC_TICK_MS, TOPIC_GOAL, type HomeTopic } from "@/lib/home-topics";

/** 롤링 상자 아래 「고민 전체 List」 띠 높이(px) — v3.0 */
const TOPIC_ALL_PX = 18;

const KAKAO = "https://open.kakao.com/o/gj3iUKai";
const SB_URL = "https://urazdkvkanjnquqhnrvo.supabase.co";
const SB_KEY = "sb_publishable_fSG-HqZrC9GVTT5FOprPnA_sDiFoiD2";

const CSS = String.raw`
:root{
  --blue:#2563EB; --blue-d:#1D4ED8; --blue-l:#60A5FA; --blue-p:#E8F1FF;
  --navy:#12224A; --navy-2:#1E3A8A; --ink:#16233F; --gray:#64748B;
  --line:#DCE7F8; --bg:#F5F9FF; --crim:#A81C46; --crim-l:#FDF3F5; --gold:#F5B921;
  --mok:#22A06B; --hwa:#EF4444; --to:#8B5E3C; --geum:#94A3B8; --su:#2B7FEF;
  --pad:18px;
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;padding:0}
body{
  background:#E3EDFB;
  font-family:'Pretendard Variable',Pretendard,-apple-system,BlinkMacSystemFont,system-ui,sans-serif;
  color:var(--ink);display:flex;justify-content:center;-webkit-font-smoothing:antialiased;
}
/* 2026-10-04 폰 좌측 잘림 수정: body가 flex라 .v6 가 안쪽 '한 줄 고정 글(nowrap)'의 최소 폭만큼 커져
   화면보다 넓어지고(413px) 가운데 정렬되면서 왼쪽이 잘렸다. 최소 폭을 0으로 풀어 항상 화면 폭에 맞춘다. */
.v6{width:100%;max-width:430px;min-width:0}
.shell{width:100%;max-width:430px;min-width:0;background:var(--bg);position:relative;overflow:hidden;padding-bottom:100px}
@media(min-width:900px){
  body{padding:24px 0;background:#D7E5F8}
  .shell{border-radius:30px;box-shadow:0 26px 70px rgba(20,50,110,.22)}
}

/* ── 상단바 ── */
/* 새 단장 이벤트 띠(2026-12-31~ · lib/event/open.ts) — 홈 맨 위 한 줄. 은은하게 숨 쉬는 것은 오른쪽 「보기」 하나뿐 */
.oprib{display:flex;align-items:center;gap:7px;padding:7px var(--pad);text-decoration:none;white-space:nowrap;overflow:hidden;
  background:linear-gradient(90deg,#8A171C 0%,#B4262B 52%,#8A171C 100%);color:#FFF1D2;font-size:12.5px;font-weight:700;letter-spacing:-.03em;line-height:1.2}
.oprib img{width:22px;height:22px;flex:none;object-fit:contain;border-radius:50%;background:radial-gradient(circle,rgba(255,246,230,.95) 0%,rgba(255,236,210,.7) 52%,rgba(255,236,210,0) 72%)}
.oprib-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.oprib-tx b,.oprib-tx span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.oprib-tx b{color:#FFE28A;font-weight:900;font-size:12.5px}
.oprib-tx span{font-size:12px;font-weight:600;color:#FFF1D2}
.oprib-go{flex:none;padding:4px 10px;border-radius:99px;background:#FFE28A;color:#6E0F14;font-size:11px;font-weight:900;animation:opribPulse 2.6s ease-in-out infinite}
@keyframes opribPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,226,138,0);transform:scale(1)}50%{box-shadow:0 0 0 5px rgba(255,226,138,.26);transform:scale(1.04)}}
@media (prefers-reduced-motion:reduce){.oprib-go{animation:none}}
.topbar{position:sticky;top:0;z-index:40;display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:10px var(--pad);background:rgba(255,255,255,.93);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
/* 등급 표시(2027-01-01) — 그리는 일은 /level.js, 이름·문구는 lib/hub/levels.ts
   · 보통: 머리줄 오른쪽, 메뉴(≡) 바로 앞에 두 줄짜리 등급 버튼(.aj-lvb). 그 자리를 내려고 브랜드 부제(AI × 명리학)는 로고 아래 줄로 내렸다
   · 자리가 모자랄 때(.lvnarrow — 아주 좁은 폰, 글이 긴 언어): 버튼을 접고 로고 아래 한 줄 칩(.aj-lv)으로 바꾼다. 판단은 아래 fitLevel() */
.brandbox{display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0;flex:0 1 auto}
.topbar .util{flex:none}
.topbar .aj-lvb{display:inline-flex;flex:none;height:32px;min-width:40px}
.brandbox .aj-lv{display:none}
.topbar.lvnarrow{padding-top:7px;padding-bottom:7px}
.topbar.lvnarrow .aj-lvb{display:none}
.topbar.lvnarrow .brandbox .aj-lv{display:inline-flex;height:18px;min-width:18px}
.topbar.lvnarrow .brand small{display:none}
.brand{display:flex;flex-direction:column;align-items:flex-start;gap:2px;font-weight:800;font-size:17px;line-height:1.05;letter-spacing:-.04em;color:var(--navy)}
.brand span{color:var(--blue)}
.brand small{font-size:9.5px;font-weight:600;line-height:1;color:var(--gray)}
.util{display:flex;gap:6px;align-items:center}
.chip{font-size:11.5px;font-weight:600;color:var(--gray);border:1px solid var(--line);background:#fff;border-radius:999px;padding:5px 9px}
.burger{width:32px;height:32px;border:1px solid var(--line);background:#fff;border-radius:9px;display:grid;place-items:center;gap:3.5px}
.burger i{display:block;width:14px;height:1.7px;background:var(--navy);border-radius:2px}

/* ── 공유 ──
   지인에게 보낼 길이 없어 카톡 주소창에 직접 치는 일이 있었다.
   항상 보이는 상단바와, 끝까지 읽은 사람을 위한 채널 섹션 두 곳에 둔다. */
.shr{width:32px;height:32px;border:1px solid var(--line);background:#fff;border-radius:9px;
  display:grid;place-items:center;cursor:pointer;padding:0}
.shr:hover{background:var(--blue-p);border-color:var(--blue-l)}
.shr svg{width:16px;height:16px;stroke:var(--navy);fill:none;stroke-width:1.9;
  stroke-linecap:round;stroke-linejoin:round}
.sharebar{display:inline-flex;align-items:center;justify-content:center;gap:8px;margin-top:14px;
  padding:12px 20px;border:0;border-radius:99px;cursor:pointer;font-family:inherit;
  font-size:13.6px;font-weight:800;letter-spacing:-.035em;color:#fff;
  background:linear-gradient(135deg,#3B82F6,#1D4ED8);box-shadow:0 4px 12px rgba(29,78,216,.26)}
.sharebar:active{transform:translateY(1px);box-shadow:0 1px 5px rgba(29,78,216,.2)}
.sharebar svg{width:15px;height:15px;stroke:#fff;fill:none;stroke-width:2;
  stroke-linecap:round;stroke-linejoin:round}
/* 공유 시트가 없는 환경에서 「복사했습니다」를 알리는 자리 */
.toast{position:fixed;left:50%;bottom:76px;transform:translate(-50%,14px);z-index:95;
  max-width:86%;padding:11px 18px;border-radius:99px;background:rgba(17,33,61,.94);color:#fff;
  font-size:12.6px;font-weight:700;letter-spacing:-.03em;text-align:center;line-height:1.5;
  opacity:0;pointer-events:none;transition:opacity .2s,transform .2s}
.toast.on{opacity:1;transform:translate(-50%,0)}

/* ── 히어로 (1화면 안에 CTA까지) ── */
.hero{position:relative;padding:4px var(--pad) 6px;text-align:center;overflow:hidden;
  background:radial-gradient(120% 66% at 50% -14%,#fff 0%,#E9F1FF 44%,#F5F9FF 100%)}
.hero .blob{position:absolute;border-radius:50%;pointer-events:none}
.hero .b1{width:130px;height:130px;background:rgba(96,165,250,.15);top:-28px;left:-42px}
.hero .b2{width:96px;height:96px;background:rgba(37,99,235,.09);top:130px;right:-36px}

.badges{position:relative;display:flex;gap:6px;justify-content:center;margin-bottom:11px;flex-wrap:wrap}
.bdg{font-size:11.5px;font-weight:700;letter-spacing:-.02em;padding:5px 12px;border-radius:999px;color:#fff;line-height:1.3}
.bdg.free{background:linear-gradient(135deg,#3B82F6,#1D4ED8);box-shadow:0 5px 14px rgba(37,99,235,.26)}
.bdg.mbti{background:var(--navy)}
/* 2026-10 첫 화면: 테두리형(조건) + 주황 채움형(남은 자리) — 채움 파랑은 CTA 버튼 하나에만 남긴다 */
/* outline 은 Tailwind 유틸리티 이름과 겹쳐 3px 테두리가 생기므로 명시적으로 끈다 */
.bdg.outline{outline:0;background:#fff;color:#2B3A66;border:1px solid #E3EAF6;box-shadow:0 1px 2px rgba(18,34,74,.05),0 3px 10px rgba(18,34,74,.05)}
.bdg.seats{background:rgba(255,224,138,.55);color:#7A4F00;border:1px solid rgba(245,185,33,.35);box-shadow:none;backdrop-filter:blur(4px)}
.bdg.seats.full{background:#EEF2F7;color:#64748B;border-color:#E3EAF6}
.badges{margin:2px 0 3px}

h1.hook{position:relative;margin:0 0 3px;font-size:20.5px;line-height:1.22;letter-spacing:-.045em;font-weight:800;color:#1E2A55}
h1.hook b{color:var(--blue)}
h1.hook .mark{display:inline-block;background:linear-gradient(180deg,transparent 58%,rgba(255,224,138,.75) 58%);padding:0 3px}
.sub{position:relative;margin:0 0 10px;font-size:13.5px;line-height:1.5;color:#4C5570;font-weight:500}

/* ── 고민 주제 롤링: 4줄 창(v3, 2026-11-05 — 2줄→3줄→4줄), 한 줄씩 위로.
     줄 높이 31→28px, 위아래 여백을 줄여 4줄이 돼도 첫 화면에 오행 카드 버튼까지 남는다. 줄 수·높이는 lib/home-topics/types.ts ── */
.topics{position:relative;margin:0 0 4px;height:${TOPIC_WINDOW * TOPIC_LINE_PX + TOPIC_ALL_PX + 2}px;overflow:hidden;border-radius:14px;
  background:rgba(255,255,255,.78);border:1px solid rgba(37,99,235,.16);box-shadow:0 4px 14px rgba(18,34,74,.06);text-align:left}
.topics:after{content:"";position:absolute;left:12px;right:12px;top:${TOPIC_LINE_PX}px;height:1px;background:rgba(37,99,235,.12);pointer-events:none;
  box-shadow:0 ${TOPIC_LINE_PX}px 0 rgba(37,99,235,.12),0 ${TOPIC_LINE_PX * 2}px 0 rgba(37,99,235,.12)}
.topics ul{list-style:none;margin:0;padding:0;will-change:transform}
.topics ul.anim{transition:transform .42s cubic-bezier(.4,0,.2,1)}
.topics li{height:${TOPIC_LINE_PX}px}
.topics a{display:flex;align-items:center;gap:7px;height:${TOPIC_LINE_PX}px;padding:0 12px;text-decoration:none;color:var(--navy)}
.topics a:active{background:rgba(37,99,235,.06)}
.topics .tk{flex:none;font-size:12px;font-weight:900;color:var(--blue)}
.topics .tc{flex:none;font-size:11.5px;font-weight:800;color:#fff;background:var(--navy);padding:1.5px 7px;border-radius:999px;letter-spacing:-.02em;white-space:nowrap}
.topics .tt{flex:1;min-width:0;font-size:14px;font-weight:800;letter-spacing:-.04em;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.topics .ta{flex:none;font-size:14px;font-weight:900;color:var(--blue)}
.topics .tt[lang="fr"],.topics .tt[lang="en"]{font-size:13.5px;letter-spacing:-.02em}
.topics .tc[lang="fr"],.topics .tc[lang="en"]{font-size:11px}
/* 롤링 상자 아래 얇은 띠 — 지나간 고민·전체 목록(/q)으로 (v3.0, 2026-11-05). 높이 20px, 상자 안에 포함 */
.topics .tall{position:absolute;left:0;right:0;bottom:0;height:${TOPIC_ALL_PX}px;display:flex;align-items:center;justify-content:space-between;
  padding:0 12px;background:linear-gradient(180deg,#EEF4FF,#E6EFFF);border-top:1px solid rgba(37,99,235,.14);text-decoration:none}
.topics .tall .tn{font-size:11px;font-weight:700;color:#5B6480;letter-spacing:-.02em}
.topics .tall .tn .tgoal{font-style:normal;font-weight:600;color:#8A93A6;margin:0 1px 0 0}
.topics .tall .tg{display:flex;align-items:center;gap:4px;font-size:12px;font-weight:900;color:var(--blue);letter-spacing:-.02em}
.topics .tall .tg i{font-style:normal;font-size:11px}

/* ── 무료 1문 1답 CTA — 첫 화면의 유일한 채움 버튼. 밝고 살짝 투명한 청색 ── */
.askbtn{position:relative;display:block;width:100%;height:40px;border-radius:14px;cursor:pointer;font-family:inherit;
  border:1px solid rgba(255,255,255,.7);color:#fff;font-size:18px;font-weight:900;letter-spacing:-.03em;
  background:linear-gradient(180deg,rgba(104,150,255,.96) 0%,rgba(59,108,245,.96) 100%);
  box-shadow:0 10px 22px rgba(59,108,245,.30),inset 0 1px 0 rgba(255,255,255,.45)}
.askbtn:active{transform:translateY(1px)}
.askbtn.full{background:linear-gradient(180deg,#B7C4DE,#94A3B8);box-shadow:none}

/* ── 데일리 카드: 오늘의 기운 + 읽을거리 ── */
.daily{position:relative;margin:5px 0 0;background:#fff;border-radius:16px;text-align:left;
  box-shadow:0 4px 14px rgba(30,42,85,.06);overflow:hidden}
.daily .todaybar{margin:0;padding:4px 14px;min-height:36px}
.daily .lrow{display:flex;align-items:center;gap:10px;padding:4px 14px;min-height:38px;
  border-top:1px solid #EEF1F7;text-decoration:none;color:inherit}
.daily .lr-tx{flex:1;min-width:0;contain:inline-size}
.daily .lr-lab{display:block;font-size:11px;font-weight:700;color:#5B6480;letter-spacing:-.02em;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.daily .lr-h{display:block;font-size:14px;font-weight:800;color:var(--ink);letter-spacing:-.03em;line-height:1.3;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.daily .lr-go{flex:0 0 auto;font-size:12px;font-weight:800;color:var(--blue);white-space:nowrap}

/* ── 소장 한 줄 ── */
.owner{position:relative;display:flex;align-items:center;gap:12px;width:100%;margin:5px 0 0;padding:4px 14px;
  border:0;border-radius:16px;background:#fff;box-shadow:0 4px 14px rgba(30,42,85,.06);
  text-align:left;cursor:pointer;font-family:inherit;color:inherit}
.owner img{width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid var(--gold);flex:0 0 50px}
.owner .ow-tx{flex:1;min-width:0;contain:inline-size}
.owner .ow-n{display:block;font-size:14px;font-weight:800;color:var(--ink);letter-spacing:-.03em}
.owner .ow-l{display:block;margin-top:1px;font-size:11.5px;color:#4C5570;line-height:1.4;letter-spacing:-.02em;white-space:nowrap;text-wrap:nowrap;overflow:hidden;text-overflow:ellipsis}
.owner .ow-star{color:#E3A800;font-weight:800;font-size:10px;letter-spacing:-.06em}
/* body * {text-wrap:balance} 가 자식 <b>의 줄바꿈을 되살리므로 자식까지 한 줄로 고정 */
.owner .ow-l *, .ohttl *{white-space:nowrap;text-wrap:nowrap}

/* ── 무료 Q&A 한 줄 (2026-10-14) — 소장 박스 아래, 오행 위. 연한 행(첫 화면 채움 버튼은 askbtn 하나) ── */
.qna-line{position:relative;display:flex;align-items:center;gap:9px;width:100%;margin:6px 0 0;padding:8px 12px;min-height:40px;
  border:1px solid rgba(37,99,235,.30);border-radius:13px;background:linear-gradient(180deg,#F3F7FF,#E9F1FF);
  text-align:left;cursor:pointer;font-family:inherit;color:inherit;box-shadow:0 2px 8px rgba(18,34,74,.05)}
.qna-line .ql-ic{flex:none;font-size:16px;line-height:1}
.qna-line .ql-tx{flex:1;min-width:0;font-size:14px;font-weight:800;color:var(--blue-d);letter-spacing:-.035em;line-height:1.32;
  white-space:normal;text-wrap:balance;word-break:keep-all}
.qna-line .ql-go{flex:none;font-size:12px;font-weight:800;color:#fff;background:var(--blue);padding:4px 9px;border-radius:999px;white-space:nowrap}
.qna-line:active{transform:translateY(1px)}
@media(max-width:360px){.qna-line .ql-tx{font-size:13px}}

/* ── (자연) 오행 머리 + 버튼 ── */
.ohhead{position:relative;display:flex;align-items:flex-end;justify-content:space-between;gap:8px;margin:4px 0 4px;text-align:left}
.ohttl{margin:0;font-size:16px;font-weight:900;line-height:1.3;letter-spacing:-.04em;color:var(--navy);white-space:nowrap;text-wrap:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.ohttl b{color:var(--blue)}
.ohttl .mark{display:inline-block;background:linear-gradient(180deg,transparent 56%,#FFE08A 56%);padding:0 2px}
.ohmeta{flex:0 0 auto;font-size:11px;font-weight:700;color:#5B6480;white-space:nowrap;padding-bottom:2px}
.btn-oh{position:relative;display:block;width:100%;height:40px;margin-top:0;border-radius:14px;cursor:pointer;font-family:inherit;
  border:1px solid #fff;background:rgba(104,150,255,.16);color:var(--navy);font-size:15px;font-weight:800;letter-spacing:-.03em;
  box-shadow:0 2px 8px rgba(59,108,245,.10)}
.btn-oh:active{transform:translateY(1px)}
.trustline{position:relative;margin-top:3px;font-size:10.5px;font-weight:600;color:#5B6480;letter-spacing:-.02em}

/* 오행 순환 스트립 */
.ohwrap{position:relative;margin-bottom:3px}
.ohstrip{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.oh{
  background:#fff;border:1px solid #E3EAF6;border-radius:14px;padding:5px 3px 4px;
  display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;
  box-shadow:0 2px 8px rgba(20,50,110,.06);
  animation:cyc 6s linear infinite;
}
.oh .han{width:19px;height:19px;border-radius:50%;display:grid;place-items:center;
  font-size:10.5px;font-weight:800;color:#fff;letter-spacing:-.04em}
.oh .sym{font-size:22px;line-height:1.1;margin:0}
.oh .nm{font-size:11.5px;font-weight:800;color:var(--navy);letter-spacing:-.04em}
.oh .kw{font-size:9.5px;font-weight:600;color:var(--gray);letter-spacing:-.04em}
.oh:nth-child(1){animation-delay:0s}
.oh:nth-child(2){animation-delay:1.2s}
.oh:nth-child(3){animation-delay:2.4s}
.oh:nth-child(4){animation-delay:3.6s}
.oh:nth-child(5){animation-delay:4.8s}
@keyframes cyc{
  0%   {background:#fff;border-color:var(--line);transform:translateY(0);box-shadow:0 2px 8px rgba(20,50,110,.06)}
  5%   {background:var(--blue-p);border-color:#9FC5FF;transform:translateY(-5px);box-shadow:0 10px 20px rgba(37,99,235,.24)}
  17%  {background:var(--blue-p);border-color:#9FC5FF;transform:translateY(-5px);box-shadow:0 10px 20px rgba(37,99,235,.24)}
  24%  {background:#fff;border-color:var(--line);transform:translateY(0);box-shadow:0 2px 8px rgba(20,50,110,.06)}
  100% {background:#fff;border-color:var(--line);transform:translateY(0);box-shadow:0 2px 8px rgba(20,50,110,.06)}
}
.ohwrap.paused .oh{animation-play-state:paused}
.oh.on{background:var(--blue-p)!important;border-color:#9FC5FF!important;transform:translateY(-5px)!important;
  box-shadow:0 10px 20px rgba(37,99,235,.24)!important}
.cycnote{margin-top:2px;font-size:10.5px;font-weight:700;color:var(--blue-d);letter-spacing:-.02em;
  display:flex;align-items:center;justify-content:center;gap:5px;min-height:17px}
.cycnote .arrow{color:#9FC5FF}
.cycnote.hint{color:var(--crim)}

/* 오행 카드 상세 패널 — 카드를 누르면 열린다 */
.ohpanel{margin-top:9px;background:#fff;border:1px solid #C9DDFB;border-radius:16px;padding:13px 14px 12px;
  box-shadow:0 8px 22px rgba(20,50,110,.10);text-align:left;animation:ohpop .22s ease-out}
.ohpanel[hidden]{display:none}
@keyframes ohpop{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}
.ohp-head{display:flex;align-items:center;gap:7px;margin-bottom:7px}
.ohp-han{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;
  font-size:12px;font-weight:800;color:#fff;flex:0 0 22px}
.ohp-name{font-size:14.5px;font-weight:800;color:var(--navy);letter-spacing:-.04em}
.ohp-x{margin-left:auto;border:0;background:none;font-size:15px;color:var(--geum);cursor:pointer;padding:2px 4px;line-height:1}
.ohp-d{margin:0;font-size:12.5px;line-height:1.62;color:var(--ink);font-weight:600}
.ohp-who{margin:5px 0 0;font-size:12px;line-height:1.55;color:var(--gray);font-weight:600}
.ohp-today{margin-top:9px;background:var(--blue-p);border-radius:12px;padding:9px 11px;
  font-size:12px;line-height:1.6;color:var(--navy-2);font-weight:600}
.ohp-today b{color:var(--blue-d);font-weight:800}
.ohp-btns{display:flex;gap:7px;margin-top:11px}
.ohp-read{flex:1;text-align:center;text-decoration:none;border:1.5px solid var(--line);border-radius:12px;
  padding:10px 6px;font-size:12.5px;font-weight:800;color:var(--navy-2);background:#fff}
.ohp-read[hidden]{display:none}
.ohp-go{flex:1.25;border:0;border-radius:12px;padding:10px 6px;font-size:12.5px;font-weight:800;color:#fff;
  background:linear-gradient(135deg,#2F7FF0,#1D6DE3);cursor:pointer;font-family:inherit}

/* 시간 + 화살표 */
.timeline{position:relative;display:flex;align-items:center;justify-content:center;gap:9px;margin-bottom:12px}
.timeline .txt{text-align:center}
.timeline .q{font-size:11.5px;font-weight:700;color:var(--gray)}
.timeline .a{font-size:20px;font-weight:800;letter-spacing:-.05em;color:var(--navy);line-height:1.2}
.timeline .a em{font-style:normal;color:var(--blue)}
.timeline svg{flex:0 0 34px;margin-top:6px}
.timeline .hook-arrow{animation:nudge 1.9s ease-in-out infinite}
@keyframes nudge{0%,100%{transform:translateY(0)}50%{transform:translateY(4px)}}

/* 듀얼 CTA */
.cta-pair{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:8px}
.btn{border:0;border-radius:16px;padding:12px 10px;cursor:pointer;font-family:inherit;text-align:left;
  display:flex;align-items:center;gap:8px;min-height:66px}
.btn .ico{flex:0 0 30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:15px;background:rgba(255,255,255,.9)}
.btn .tx{flex:1;min-width:0;text-align:center}
/* 큰 글씨(t1)와 작은 글씨(t2)는 반드시 다른 줄에 둔다.
   원래 nowrap 이 두 span 을 갈라 주고 있었을 뿐이라, 줄바꿈을 허용한
   순간 한 줄로 붙어 버렸다. display:block 으로 구조 자체를 고친다. */
.btn .t1{display:block;font-size:14px;font-weight:800;letter-spacing:-.04em;line-height:1.26;
  white-space:normal;overflow-wrap:anywhere;word-break:keep-all}
.btn .t2{display:block;font-size:10px;font-weight:700;letter-spacing:-.02em;opacity:.88;
  margin-top:4px;line-height:1.32;
  white-space:normal;overflow-wrap:anywhere;word-break:keep-all}
/* 한국어 외 언어도 좌우 2단을 유지한다 — 대신 글자를 조금 줄여 2줄에 담는다 */
html:not([lang="ko"]) .btn{padding:12px 8px;gap:6px}
html:not([lang="ko"]) .btn .ico{flex:0 0 26px;height:26px;font-size:13px}
html:not([lang="ko"]) .btn .go{flex:0 0 18px;height:18px;font-size:10px}
html:not([lang="ko"]) .btn .t1{font-size:12.6px;letter-spacing:-.03em;line-height:1.24}
html:not([lang="ko"]) .btn .t2{font-size:9.2px;margin-top:3px;line-height:1.3}
/* 아주 좁은 화면에서만 세로로 쌓는다 */
@media(max-width:342px){ html:not([lang="ko"]) .cta-pair{grid-template-columns:1fr} }
/* 폰에서는 아이콘을 줄이고 화살표를 감춰 글자 자리를 넓힌다.
   큰 글씨가 두 줄로 접히면 버튼 전체가 3줄이 되어 높이가 커진다.
   화살표(›)는 버튼 자체가 이미 눌리는 요소라 없어도 뜻이 통한다. */
@media(max-width:470px){
  .cta-pair .btn{padding:12px 8px;gap:7px}
  .cta-pair .btn .ico{flex:0 0 24px;height:24px;font-size:13px}
  .cta-pair .btn .go{display:none}
}
/* 「무료」는 이 버튼에서 가장 강한 단어다.
   작은 줄로 내려간 대신 굵기와 밝기로 눈에 남게 한다. */
.btn-free .t2 b{font-weight:900;opacity:1;letter-spacing:0}
.btn-free .t2{opacity:.82}
@media(max-width:360px){
  .cta-pair .btn .t2{font-size:9.4px;letter-spacing:-.03em}
}
html:not([lang="ko"]) .sv .sn{white-space:normal;overflow-wrap:anywhere}
html:not([lang="ko"]) .trust .n,html:not([lang="ko"]) .trust .l{white-space:normal;overflow-wrap:anywhere}
html:not([lang="ko"]) .card-title{font-size:26px;line-height:1.2}
html:not([lang="ko"]) .card-pill,html:not([lang="ko"]) .card-foot{white-space:normal;overflow-wrap:anywhere;line-height:1.45}
html:not([lang="ko"]) .card-line{white-space:normal;overflow-wrap:anywhere}
html:not([lang="ko"]) .need span,html:not([lang="ko"]) .ch-btn{white-space:normal;overflow-wrap:anywhere}
html:not([lang="ko"]) .step h4,html:not([lang="ko"]) .step p{overflow-wrap:anywhere}
html:not([lang="ko"]) .oh .nm,html:not([lang="ko"]) .oh .kw{white-space:normal;line-height:1.22}
html:not([lang="ko"]) .cycnote{white-space:normal;line-height:1.5}
html:not([lang="ko"]) .biz{overflow-wrap:anywhere}
.btn .go{flex:0 0 20px;height:20px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:800}
.btn-free{background:linear-gradient(135deg,#3B82F6,#4F46E5);color:#fff;box-shadow:0 10px 22px rgba(37,99,235,.32)}
.btn-free .go{background:rgba(255,255,255,.95);color:var(--blue-d)}
.btn-pro{background:#fff;color:var(--navy);border:2px solid var(--navy);box-shadow:0 8px 18px rgba(18,34,74,.12)}
.btn-pro .ico{background:var(--blue-p)}
.btn-pro .t2{color:var(--crim)}
.btn-pro .go{background:var(--navy);color:#fff}
.btn:active{transform:translateY(1px)}

/* 오늘의 기운 스트립 — 홈에서 /ohaeng/#today 로 보내는 한 줄 버튼 */
/* 박스 없이 배경 위에 그대로 — 날짜·기운은 글씨로, 행동 안내만 버튼으로 */
.todaybar{display:flex;align-items:center;gap:10px;width:100%;
  margin:8px 0 6px;padding:0;border:0;background:none;color:var(--navy);
  text-align:left;cursor:pointer;transition:.15s}
.todaybar:hover .tb-go{filter:brightness(1.06)}
.todaybar .tb-tx{flex:1;min-width:0;contain:inline-size}
.todaybar .tb-lab{display:block;font-size:11px;font-weight:700;color:#5B6480;
  letter-spacing:-.02em;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.todaybar .tb-lab b{color:#E8542E;font-weight:800}
.todaybar .tb-han{display:block;font-size:14px;font-weight:800;color:var(--ink);
  letter-spacing:-.03em;line-height:1.3;margin-top:1px;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.todaybar .tb-go{flex:0 0 auto;padding:9px 15px;border-radius:999px;
  background:#F06A3F;color:#fff;font-size:12px;font-weight:800;padding:6px 12px;
  letter-spacing:-.03em;white-space:nowrap;box-shadow:0 3px 10px rgba(240,106,63,.22)}
@media(max-width:360px){.todaybar{gap:8px}
  .todaybar .tb-lab{font-size:10.8px}.todaybar .tb-han{font-size:13px}
  .todaybar .tb-go{padding:8px 12px;font-size:11px}}

/* 홈 화면 추가 안내 — 조건이 맞을 때만 나타나고, 닫으면 다시 안 나온다 */
.pwabar{display:none;align-items:center;gap:8px;width:100%;
  margin:4px 0 0;padding:7px 10px;border:1px dashed #C9DBF5;border-radius:11px;
  background:#FBFDFF}
.pwabar.on{display:flex}
.pwabar .pw-ic{flex:0 0 auto;font-size:13px;line-height:1}
.pwabar .pw-tx{flex:1;min-width:0;font-size:10.8px;font-weight:700;color:var(--gray);
  letter-spacing:-.03em;line-height:1.35}
.pwabar .pw-go{flex:0 0 auto;padding:4px 10px;border-radius:999px;border:1px solid var(--blue);
  background:#fff;color:var(--blue);font-size:10.8px;font-weight:800;
  letter-spacing:-.03em;white-space:nowrap;cursor:pointer}
.pwabar .pw-go:hover{background:var(--blue);color:#fff}
.pwabar .pw-x{flex:0 0 auto;width:20px;height:20px;padding:0;border:0;background:transparent;
  color:#9FB3CE;font-size:15px;line-height:1;cursor:pointer}
.pwabar .pw-x:hover{color:var(--gray)}

/* 처음 온 사람을 위한 안내 — 조용하지만 놓치지 않을 자리에 둔다 */
.guidelink{display:block;width:100%;margin:2px 0 0;padding:7px 0;text-align:center;
  font-size:11.8px;font-weight:800;color:var(--blue-d);letter-spacing:-.03em;
  text-decoration:none;border-bottom:1px dashed #CFE0F7}
.guidelink:hover{color:#0F3E86;border-bottom-color:#9CC3F5}

/* 이번 주 읽을거리 — 매일 들어올 이유를 하나 더 만든다.
   「오늘의 기운」이 나에 대한 것이라면 이쪽은 배우는 것이다. */
.lh{margin-top:14px;padding:14px 13px;border-radius:16px;
  background:linear-gradient(180deg,#FFFDF6,#FFF7E8);border:1px solid #F0E2C0}
.lh .lh-t{display:flex;align-items:center;gap:6px;font-size:13.5px;font-weight:900;
  color:#8A6A18;letter-spacing:-.04em}
.lh .lh-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:10px}
.lh .lh-cards img{width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:8px;
  border:1px solid #EADFC4;background:#fff;display:block;cursor:pointer}
.lh .lh-cat{display:inline-block;margin-top:11px;font-size:10.8px;font-weight:800;color:#B08428}
.lh .lh-h{margin-top:3px;font-size:15.5px;font-weight:900;color:var(--navy);
  letter-spacing:-.04em;line-height:1.35}
.lh .lh-p{margin-top:5px;font-size:11.8px;color:var(--gray);letter-spacing:-.03em;line-height:1.5}
.lh .lh-row{display:flex;align-items:center;gap:8px;margin-top:11px}
.lh .lh-go{flex:1;padding:10px 12px;border-radius:11px;text-align:center;
  background:linear-gradient(135deg,#C9A44C,#A8842E);color:#fff;font-size:12.5px;font-weight:900;
  letter-spacing:-.03em;text-decoration:none;box-shadow:0 4px 12px rgba(168,132,46,.28)}
.lh .lh-all{flex:0 0 auto;padding:10px 12px;border-radius:11px;border:1px solid #E3D3AC;
  background:#fff;color:#8A6A18;font-size:11.8px;font-weight:800;letter-spacing:-.03em;
  text-decoration:none;white-space:nowrap}

/* 궁합 리포트 — 개인 종합과 값이 크게 달라 같은 줄에 세우지 않는다.
   두 사람 몫이라 분량과 작업이 두 배라는 근거를 함께 보여야 가격이 납득된다. */
.gh{margin-top:12px;padding:14px 13px 13px;border-radius:16px;
  background:linear-gradient(180deg,#FFF7FA,#FFEEF4);border:1px solid #F3D3DF}
.gh .gh-t{display:flex;align-items:center;gap:6px;font-size:14.5px;font-weight:900;
  color:#8E2B4E;letter-spacing:-.04em}
.gh .gh-s{margin-top:3px;font-size:11.5px;font-weight:700;color:#A8748A;letter-spacing:-.03em}
.gh .gh-why{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.gh .gh-w{padding:9px 11px;border-radius:11px;background:#fff;border:1px solid #F0DCE4}
.gh .gh-w b{display:block;font-size:11.5px;font-weight:900;color:#8E2B4E;letter-spacing:-.03em}
.gh .gh-w span{display:block;margin-top:2px;font-size:10.8px;color:var(--gray);letter-spacing:-.03em;line-height:1.4}
.gh .gh-cta{display:flex;align-items:center;gap:10px;width:100%;margin-top:10px;
  padding:12px 14px;border:0;border-radius:13px;cursor:pointer;text-align:left;
  background:linear-gradient(135deg,#C0396B,#8E2B4E);box-shadow:0 6px 16px rgba(142,43,78,.28)}
.gh .gh-cta .g1{display:block;font-size:14px;font-weight:900;color:#fff;letter-spacing:-.04em}
.gh .gh-cta .g2{display:block;margin-top:2px;font-size:11px;font-weight:700;
  color:#FBD9E5;letter-spacing:-.03em}
.gh .gh-cta .g3{margin-left:auto;flex:0 0 auto;padding:5px 11px;border-radius:999px;
  background:rgba(255,255,255,.18);color:#fff;font-size:11px;font-weight:800;white-space:nowrap}
.gh .gh-note{margin-top:8px;font-size:10px;color:#A8748A;letter-spacing:-.03em;
  text-align:center;line-height:1.5}
.smpcard.smp-gh{border-color:#8E2B4E;background:#5A1B31}
.smpcard.smp-gh .sc-ph,.smpcard.smp-gh .sc-b{background:#5A1B31}
.smpcard.smp-gh .sc-w{color:#F3B6CB}
.smpcard.smp-gh .sc-n{background:#C0396B}
.smpcard.smp-gh .sc-pg{background:#F5B301;color:#3A2A00}

/* 신뢰 스트립 */
.trust{position:relative;display:flex;margin-top:4px;background:#fff;border:1px solid var(--line);
  border-radius:15px;overflow:hidden;box-shadow:0 4px 12px rgba(20,50,110,.05)}
.trust div.cell{flex:1;padding:10px 4px;text-align:center;border-right:1px solid #ECF2FB}
.trust div.cell:last-child{border-right:0}
.trust .ti{font-size:15px;line-height:1}
.trust .n{font-size:11.5px;font-weight:800;letter-spacing:-.04em;color:var(--navy);margin-top:3px}
.trust .l{font-size:9.5px;color:var(--gray);margin-top:1px;font-weight:600;letter-spacing:-.03em}
.disclosure{position:relative;margin-top:11px;font-size:11px;color:#8B9AB2;line-height:1.55;font-weight:500}

/* ── 섹션 공통 ── */
section{padding:30px var(--pad)}
body{padding-bottom:86px}
.step-drop{width:100%;margin-top:8px;padding:10px 12px;border:1.5px solid #BFD5F5;border-radius:10px;font-size:14px;font-weight:700;color:#1A4E9E;background:#EEF5FF;font-family:inherit;cursor:pointer}
.ch-btn{display:inline-block;padding:8px 14px;border:1.5px solid #D0DFF5;border-radius:99px;font-size:13px;font-weight:700;color:#2F7FF0;text-decoration:none;background:#F4F8FF}
/* 주력 채널 2곳은 색·테두리·그림자로 눌러보고 싶게 */
.ch-btn.hot{color:#fff;border:0;font-weight:800;font-size:13.4px;padding:10px 18px;
  box-shadow:0 3px 10px rgba(20,60,120,.22);transform:translateY(-1px)}
.ch-btn.hot::after{content:" →";font-weight:900}
.ch-btn.naver{background:linear-gradient(135deg,rgba(56,150,255,.92),rgba(29,110,225,.92));
  box-shadow:0 3px 11px rgba(29,124,242,.28)}
.ch-btn.kko{background:#FEE500;border:0;color:#3C1E1E;font-weight:800}
.ch-btn.insta{background:linear-gradient(135deg,rgba(96,196,255,.92),rgba(45,160,240,.92));
  box-shadow:0 3px 11px rgba(45,160,240,.26)}
.ch-btn.hot:active{transform:translateY(0);box-shadow:0 1px 4px rgba(20,60,120,.2)}
a.need{text-decoration:none;color:inherit;display:flex;align-items:center;justify-content:center;gap:10px;text-align:center}
a.need:hover{background:#EEF5FF}
.sec-label{font-size:11px;font-weight:800;letter-spacing:.13em;color:var(--blue);margin-bottom:7px}
h2{margin:0 0 6px;font-size:20px;line-height:1.38;letter-spacing:-.045em;font-weight:800;color:var(--navy)}
h2 b{color:var(--blue)}
.sec-sub{margin:0 0 16px;font-size:13px;color:var(--gray);line-height:1.6;font-weight:500}

/* 결과 카드 */
.preview{background:linear-gradient(180deg,#E9F1FF,#F5F9FF)}
.card-lux{border-radius:24px;padding:3px;background:linear-gradient(140deg,#93C5FD,#2563EB 55%,#1E40AF);box-shadow:0 16px 36px rgba(37,99,235,.24)}
.card-in{background:#FBFCFF;border-radius:21px;padding:19px 16px 16px;text-align:center}
.card-brand{display:inline-block;font-size:12.5px;font-weight:800;color:#fff;background:linear-gradient(135deg,#3B82F6,#1D4ED8);padding:6px 14px;border-radius:999px;margin-bottom:11px}
.card-emoji{font-size:40px;line-height:1;margin-bottom:5px}
.card-kicker{font-size:11.5px;font-weight:700;color:var(--gray)}
.card-title{margin:2px 0 1px;font-size:28px;font-weight:800;letter-spacing:-.055em;color:var(--navy)}
.card-en{font-size:12px;font-weight:700;color:#A3B2C9;margin-bottom:6px}
.card-line{font-size:15.5px;font-weight:800;color:var(--blue);letter-spacing:-.04em;margin-bottom:10px}
.card-pill{display:inline-block;font-size:12.5px;font-weight:800;color:var(--navy);border:1.5px solid var(--line);border-radius:999px;padding:6px 15px;margin-bottom:14px}
.caps{display:flex;align-items:flex-end;justify-content:center;gap:9px;margin-bottom:12px}
.cap{width:42px;display:flex;flex-direction:column;align-items:center}
.cap .tube{width:42px;background:#EDF2FA;border-radius:21px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:6px 0 5px;box-shadow:inset 0 1px 3px rgba(20,50,110,.07)}
.cap .num{font-size:15px;font-weight:800;line-height:1}
.cap .pel{width:24px;border-radius:12px}
.cap .pct{font-size:10.5px;font-weight:700;color:#9AA9BF;margin-top:5px}
.cap .han{font-size:21px;font-weight:800}
.card-foot{border-top:1px solid #E9EFF9;padding-top:11px;font-size:13px;font-weight:800;color:var(--navy)}
.card-foot b{color:var(--blue)}
.card-url{font-size:12.5px;font-weight:800;color:var(--blue);margin-top:4px}

/* 대조 섹션 */
.contrast{background:var(--crim-l);border-top:1px solid #F3DDE3;border-bottom:1px solid #F3DDE3}
.contrast .sec-label{color:var(--crim)}
.contrast h2{color:#5C0F26;font-size:24px;line-height:1.3}
.contrast h2 b{color:var(--crim)}
.contrast .sec-sub{color:#8A6572}
.vs{display:flex;align-items:stretch;gap:8px;margin-bottom:13px}
.vs .box{flex:1;background:#fff;border-radius:14px;padding:13px 11px;text-align:center;box-shadow:0 3px 11px rgba(168,28,70,.07)}
.vs .box .t{font-size:13px;font-weight:800;color:var(--navy);margin-bottom:4px}
.vs .box.r .t{color:var(--crim)}
.vs .box .d{font-size:11px;color:var(--gray);line-height:1.5;font-weight:500}
.vs .mid{display:grid;place-content:center;font-size:18px;font-weight:800;color:var(--crim)}
.calibnote{background:#fff;border-left:4px solid var(--crim);border-radius:10px;padding:11px 12px;font-size:11.5px;line-height:1.6;color:#6B4A55;font-weight:500}
.calibnote b{color:var(--crim);font-weight:800}

/* 지금 열려 있는 것 — NOW 카드 독립 구조
 * 각 .slide는 독립 이벤트/콘텐츠 단위
 * data-id 속성으로 향후 CMS 연동 가능 */
.slides{display:flex;gap:9px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 0 8px;scrollbar-width:none}
.slides::-webkit-scrollbar{display:none}
.slide{flex:0 0 79%;scroll-snap-align:center;text-align:center;border-radius:18px;padding:16px;position:relative;background:#fff;border:1px solid var(--line);box-shadow:0 6px 16px rgba(20,50,110,.07)}
.slide .tag{display:inline-block;font-size:10.5px;font-weight:800;padding:4px 10px;border-radius:999px;background:var(--blue-p);color:var(--blue-d);margin-bottom:8px}
.slide.warm .tag{background:#FFF3D6;color:#A97904}
.slide h3{margin:0 0 5px;font-size:16px;letter-spacing:-.04em;font-weight:800;color:var(--navy);line-height:1.35}
.slide p{margin:0 0 10px;font-size:12px;color:var(--gray);line-height:1.55;font-weight:500}
.slide a{display:inline-block;font-size:12px;font-weight:800;color:var(--blue);text-decoration:none;border-bottom:1.5px solid rgba(37,99,235,.35)}
.dday{position:absolute;top:13px;right:13px;z-index:1;font-size:10.5px;font-weight:800;color:var(--crim);background:#FDECF1;padding:4px 9px;border-radius:999px}

/* 고민 */
.needs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.need{background:#fff;border:1px solid var(--line);border-radius:14px;padding:13px 12px;font-size:13.5px;font-weight:700;letter-spacing:-.04em;color:var(--navy);display:flex;align-items:center;gap:8px;box-shadow:0 3px 9px rgba(20,50,110,.05)}
.need i{font-style:normal;font-size:17px}
.need.more{grid-column:1/-1;justify-content:center;color:var(--gray);font-weight:600;font-size:12.5px;background:transparent;border-style:dashed;box-shadow:none}

/* 3단계 */
.steps{position:relative;padding-left:26px}
.steps::before{content:"";position:absolute;left:7px;top:9px;bottom:16px;width:2px;background:linear-gradient(180deg,var(--blue),rgba(37,99,235,.12))}
.step{position:relative;margin-bottom:16px;text-align:center}
.step::before{content:"";position:absolute;left:-24px;top:4px;width:15px;height:15px;border-radius:50%;background:#fff;border:3px solid var(--blue)}
.step .t{font-size:10.5px;color:var(--blue);font-weight:800}
.step h4{margin:1px 0 3px;font-size:14.5px;font-weight:800;letter-spacing:-.04em;color:var(--navy)}
.step p{margin:0;font-size:12.5px;color:var(--gray);line-height:1.6;font-weight:500}

/* 후기 */
.review{background:#fff;text-align:center;border:1px solid var(--line);border-radius:16px;padding:15px;box-shadow:0 4px 12px rgba(20,50,110,.05)}
.review .stars{color:var(--gold);font-size:13px;letter-spacing:2px}
.review p{margin:8px 0 9px;font-size:13px;line-height:1.7;color:var(--ink);font-weight:500}
.review .who{font-size:11.5px;color:var(--gray);font-weight:600}
.review-cta{margin-top:10px;background:var(--blue-p);border:1px solid #C9DDFB;border-radius:13px;padding:11px 13px;font-size:12px;color:var(--navy-2);line-height:1.55;font-weight:600}
.review-cta b{color:var(--crim);font-weight:800}
.review + .review{margin-top:9px}
.review .when{font-size:10.5px;color:var(--geum);font-weight:600;margin-top:3px}

/* 후기 남기기 */
.rv-open{width:100%;margin-top:10px;background:#fff;border:1.5px solid var(--blue);color:var(--blue-d);
  border-radius:13px;padding:12px;font-size:13.5px;font-weight:800;cursor:pointer}
.rv-open:active{background:var(--blue-p)}
.rv-form{margin-top:10px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px;
  box-shadow:0 4px 12px rgba(20,50,110,.05);display:none}
.rv-form.on{display:block}
.rv-form label{display:block;font-size:11.5px;font-weight:700;color:var(--gray);margin:0 0 5px}
.rv-form input,.rv-form textarea{width:100%;border:1px solid var(--line);border-radius:11px;padding:10px 11px;
  font-size:13.5px;color:var(--ink);font-family:inherit;background:#FBFDFF;outline:none}
.rv-form input:focus,.rv-form textarea:focus{border-color:var(--blue);background:#fff}
.rv-form textarea{resize:vertical;min-height:82px;line-height:1.6}
.rv-row+.rv-row{margin-top:11px}
.rv-stars{display:flex;gap:4px}
.rv-star{background:none;border:none;padding:0;font-size:25px;line-height:1;color:#DDE6F3;cursor:pointer}
.rv-star.on{color:var(--gold)}
.rv-count{float:right;font-size:11px;color:var(--geum);font-weight:600}
.rv-send{width:100%;margin-top:12px;background:linear-gradient(135deg,#2F7FF0,#1D6DE3);color:#fff;border:none;
  border-radius:13px;padding:13px;font-size:14px;font-weight:800;cursor:pointer}
.rv-send:disabled{opacity:.55;cursor:default}
.rv-guide{margin-top:9px;font-size:11px;color:var(--gray);line-height:1.55;text-align:center}
.rv-msg{margin-top:10px;border-radius:12px;padding:11px 12px;font-size:12.5px;font-weight:700;line-height:1.55;display:none}
.rv-msg.on{display:block}
.rv-msg.ok{background:#EAF7EF;border:1px solid #BCE5CC;color:#1B7A45}
.rv-msg.no{background:var(--crim-l);border:1px solid #F3C9D5;color:var(--crim)}

/* 채널 */
.channels{display:flex;flex-wrap:wrap;gap:6px}
.channels span{font-size:12px;font-weight:600;color:var(--navy);background:#fff;border:1px solid var(--line);border-radius:999px;padding:8px 12px}

footer{padding:22px var(--pad) 28px;background:var(--navy);color:rgba(255,255,255,.72);font-size:11px;line-height:1.75;font-weight:500}
footer b{color:#fff;font-size:14px;font-weight:800;letter-spacing:-.04em}
.util .ver{font-size:10.6px;font-weight:800;color:#9AA7BD;letter-spacing:.02em;margin-right:2px}
/* ── 홈 화면 추가 버튼(상단바 상시) — 2026-10-04. 오행 앱의 「홈 추가」와 같은 역할.
   안드로이드 Chrome: 설치 창을 바로 띄운다 · iOS/앱 내 브라우저: 절차 안내 시트를 연다 · 이미 설치됨: 숨긴다 */
.inst{height:32px;padding:0 9px 0 7px;border:1px solid var(--blue-l,#BFD3F5);background:#F2F7FF;border-radius:9px;
  display:none;align-items:center;gap:4px;cursor:pointer;font-family:inherit;color:var(--navy);
  font-size:11.2px;font-weight:800;letter-spacing:-.03em;white-space:nowrap}
.inst.on{display:inline-flex}
.inst svg{width:14px;height:14px;stroke:var(--blue);fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.inst:hover{background:#E6F0FF}
.inst,.inst span{white-space:nowrap;text-wrap:nowrap}
/* 상단바는 어떤 화면이든 최대 430px — 홈 추가 버튼이 들어온 뒤로는 버전 표기를 접고 브랜드 부제는 한 줄로 고정 */
.util .ver{display:none}
.brand small{white-space:nowrap}
/* 좁은 폰(400px 미만): 버전 표기 숨김 + 홈 추가는 아이콘만(32px) + 브랜드 부제 숨김 — 한 줄에 맞춘다 */
@media(max-width:400px){.util .ver{display:none}.util{gap:5px}.inst{width:32px;padding:0;justify-content:center}.inst span{display:none}.brand small{display:none}
  /* 등급 버튼이 들어갈 자리(2027-01-01): 언어 단추의 ▾ 를 접는다 */
  .langbtn i{display:none}}
/* 접는 폰의 바깥 화면(344px 안팎)에서도 등급 버튼이 들어가도록 단추 사이를 조금 좁힌다 */
@media(max-width:359px){.topbar{gap:6px}.util{gap:3px}}
.instsheet{position:fixed;inset:0;z-index:95;background:rgba(8,20,40,.55);display:none;align-items:flex-end;justify-content:center}
.instsheet.on{display:flex}
.instsheet .is-in{width:100%;max-width:430px;background:#fff;border-radius:22px 22px 0 0;padding:18px 20px calc(20px + env(safe-area-inset-bottom));
  box-shadow:0 -10px 40px rgba(20,50,110,.25);animation:isUp .28s cubic-bezier(.3,1,.4,1) both}
@keyframes isUp{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
.instsheet .is-t{font-size:17px;font-weight:900;color:var(--navy);letter-spacing:-.04em;margin:0 0 4px;text-align:center}
.instsheet .is-s{font-size:12.5px;color:var(--gray);text-align:center;margin:0 0 14px;line-height:1.5}
.instsheet ol{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.instsheet li{display:flex;gap:10px;align-items:flex-start;background:#F5F9FF;border:1px solid #E3ECFA;border-radius:12px;padding:10px 12px;
  font-size:13.5px;line-height:1.5;color:var(--ink);font-weight:600;letter-spacing:-.02em}
.instsheet li b{flex:0 0 22px;height:22px;border-radius:50%;background:var(--navy);color:#fff;font-size:11.5px;font-weight:900;display:grid;place-items:center;margin-top:1px}
.instsheet li em{font-style:normal;color:var(--blue);font-weight:800}
.instsheet li.is-tip{background:#FFF8E8;border-color:#F5E2B0;font-weight:500;color:#5B5340;font-size:12.5px}
.instsheet li.is-tip b{background:#E8B04A}
.instsheet li.is-tip em{color:#B7791F}
.instsheet .is-x{margin-top:14px;width:100%;height:44px;border-radius:13px;border:0;background:var(--navy);color:#fff;font-size:15px;font-weight:800;font-family:inherit;cursor:pointer}
.util .chip{cursor:pointer}
.util .burger{cursor:pointer}
.voc{font-size:11px;line-height:1.5;color:#7A8AA3;text-align:center;padding:5px var(--pad);
  background:#F4F8FD;border-top:1px solid #E9F0F9;border-bottom:1px solid #E9F0F9}
.voc.bot{background:none;border:0;color:#8C9AAF;padding:16px var(--pad) 2px}
footer .biz{display:inline-block;color:rgba(255,255,255,.55);font-size:10.6px;line-height:1.85}
footer .lg{display:inline-block;margin:6px 12px 0 0;color:rgba(255,255,255,.85);
  font-size:11.6px;font-weight:800;text-decoration:underline;text-underline-offset:3px}

/* 하단 고정 */
.dock{position:fixed;bottom:0;left:0;right:0;z-index:50;max-width:430px;margin:0 auto;
  background:rgba(255,255,255,.95);backdrop-filter:blur(14px);border-top:1px solid var(--line);
  padding:9px var(--pad) calc(9px + env(safe-area-inset-bottom));
  display:grid;grid-template-columns:1fr 1fr;gap:8px;box-shadow:0 -6px 20px rgba(20,50,110,.10)}
.dock .btn{padding:10px 9px;border-radius:14px}

@media(prefers-reduced-motion:reduce){
  .oh,.timeline .hook-arrow{animation:none}
}
@media(max-width:359px){
  .oh .kw{display:none}
  .btn .t1{font-size:13px}
}

/* ═══ v6: 서비스 카드 그리드 ═══ */
.svc{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:14px}
.sv-wide{grid-column:1 / -1}
/* 신규 상품 강조 — 밝고 투명한 청색 바탕 + 도톰한 테두리 */
.sv-new{background:linear-gradient(180deg,rgba(228,240,255,.92),rgba(240,247,255,.88));
  border:2px solid var(--blue);box-shadow:0 6px 20px rgba(45,127,240,.20)}
.sv-new .sn{color:var(--navy)}
.sv-new .tag{background:var(--blue);color:#fff}
.sv-new::after{content:"NEW";position:absolute;top:9px;left:11px;font-size:9px;font-weight:900;
  letter-spacing:.06em;color:#fff;background:#F0455E;border-radius:999px;padding:2px 7px}
.sv{position:relative;background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px 13px 12px;box-shadow:0 4px 12px rgba(20,50,110,.05);text-align:center}
.sv .si{font-size:23px;line-height:1}
.sv .sn{font-size:14.5px;font-weight:800;color:var(--ink);margin-top:7px}
.sv .sd{font-size:11.5px;color:var(--gray);margin-top:3px;line-height:1.45;font-weight:500}
.tag{position:absolute;top:10px;right:10px;font-size:10px;font-weight:800;padding:3px 8px;border-radius:99px;letter-spacing:-.2px}
.tag.free{background:#E7F6EE;color:#0F8A4C}
.tag.day{background:#FFF3DE;color:#B8792A}
.tag.pay{background:#EAF2FF;color:#1D6DE3}
/* ═══ v6: 상담 카드 — 간편(채움) vs 정밀(투명+테두리) ═══ */
.consult{margin-top:9px;background:linear-gradient(180deg,#F2F7FF,#fff);border:1px solid #D7E6FB;border-radius:18px;padding:15px 13px 13px}
.consult .ct{font-size:15px;font-weight:800;color:var(--ink)}
.consult .cs{font-size:11.5px;color:var(--gray);margin-top:3px;font-weight:500}
.cbtns{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:9px}
/* 입문 리포트 안내 한 줄(2026-10-28) — 옛 오픈기념 노란 띠(.openbar) 자리. 기간·취소선 없이 포지셔닝만 */
.introline{margin-top:10px;text-align:center;font-size:11.3px;font-weight:500;
  color:var(--gray);letter-spacing:-.035em;line-height:1.45}
.introline b{font-weight:800;color:#1550B4}
.cb-wide{grid-column:1 / -1}
.cb-open{background:linear-gradient(135deg,#1F6FE0,#1550B4);border:0;color:#fff;
  box-shadow:0 6px 16px rgba(21,80,180,.30)}
.cb-visit{background:#fff;border:1.5px solid #D7E6FB;color:#2B4A78;
  box-shadow:0 2px 6px rgba(20,50,110,.05)}

/* ── 실제 리포트 미리보기 ──────────────────────────────
   상품을 사기 전에 품질을 확인할 방법이 없다는 것이 이 상품의 가장 큰 장벽이다.
   그래서 감추지 않고 전부 보여준다. 다운로드는 주지 않고 화면으로만 넘긴다. */
/* 흰 배경 위에 흰 표지를 얹으면 배경에 묻힌다.
   카드에 진한 남색 판을 깔아 썸네일을 띄우고, 위쪽 파란 버튼들과
   겹치지 않도록 색은 남색 계열로 눌러 위계를 지킨다. */
.smpwrap{margin-top:12px;padding:12px 11px 11px;border-radius:14px;
  background:linear-gradient(180deg,#F2F7FF,#E8F0FE);border:1px solid #D3E4FB}
.smptit{display:flex;align-items:center;justify-content:center;gap:5px;
  font-size:12px;font-weight:900;color:#1A3E7A;letter-spacing:-.035em;margin-bottom:9px}
.smpgrid{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.smpcard{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:0;padding:0;
  border:2px solid #1F4E96;border-radius:13px;background:#12305F;overflow:hidden;
  cursor:pointer;text-align:left;transition:.16s;box-shadow:0 5px 14px rgba(18,48,95,.24)}
.smpcard:hover{transform:translateY(-2px);border-color:#2F7FF0;box-shadow:0 10px 22px rgba(18,48,95,.34)}
.smpcard .sc-ph{position:relative;display:block;padding:6px 6px 0;background:#12305F}
/* 표지는 16:9 그대로 다 보여야 한다 — 잘라내면 제목이 날아간다.
   높이를 폭에 비례해 고정(padding-top 56.25%)하고 그 안에 이미지를 채운다.
   aspect-ratio 만 믿으면 일부 브라우저에서 세로로 늘어난다. */
.smpcard .sc-fr{position:relative;display:block;width:100%;padding-top:56.25%;
  border-radius:7px;overflow:hidden;background:#fff;box-shadow:0 2px 7px rgba(0,0,0,.28)}
.smpcard img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;
  display:block;background:#fff}
/* 장수 배지는 표지 왼쪽 위 — 오른쪽·아래는 표지 자체의 정보가 들어차 있다 */
.smpcard .sc-pg{position:absolute;left:11px;top:11px;z-index:2;padding:3px 8px;border-radius:999px;
  background:#F5B301;color:#3A2A00;font-size:9.6px;font-weight:900;letter-spacing:-.02em;
  box-shadow:0 2px 6px rgba(0,0,0,.28)}
.smpcard .sc-b{padding:8px 9px 10px;background:#12305F}
.smpcard .sc-w{display:block;font-size:10px;font-weight:800;color:#8FC0FF;letter-spacing:-.03em}
.smpcard .sc-t{display:block;font-size:12.4px;font-weight:900;color:#fff;letter-spacing:-.04em;margin-top:2px;line-height:1.3}
.smpcard .sc-n{display:inline-block;margin-top:6px;padding:3px 9px;border-radius:999px;
  background:#2F7FF0;color:#fff;font-size:9.8px;font-weight:800;letter-spacing:-.03em}
.smpsub{margin:-4px 0 9px;font-size:10.8px;line-height:1.6;color:#33558C;
  letter-spacing:-.035em;text-align:center}
.smpsub b{color:#12224A}
.smpnote{margin-top:9px;font-size:10px;color:#4E6E9C;letter-spacing:-.03em;text-align:center;line-height:1.5}
@media(max-width:352px){.smpcard .sc-t{font-size:11.4px}.smpcard .sc-w{font-size:9.4px}}
/* 전체화면 뷰어 */
.sv{position:fixed;inset:0;z-index:80;background:rgba(8,18,38,.94);display:none;
  flex-direction:column;-webkit-user-select:none;user-select:none}
.sv.on{display:flex}
.sv-top{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:11px 13px;color:#fff}
.sv-ttl{flex:1;min-width:0;font-size:12px;font-weight:800;letter-spacing:-.03em;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sv-cnt{flex:0 0 auto;font-size:11.5px;font-weight:800;opacity:.85;font-variant-numeric:tabular-nums}
.sv-x{flex:0 0 auto;width:30px;height:30px;border:0;border-radius:9px;background:rgba(255,255,255,.14);
  color:#fff;font-size:17px;line-height:1;cursor:pointer}
.sv-x:hover{background:rgba(255,255,255,.26)}
.sv-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 8px;position:relative}
.sv-stage img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;
  background:#fff;-webkit-user-drag:none;pointer-events:none}
.sv-nav{position:absolute;top:50%;transform:translateY(-50%);width:38px;height:52px;border:0;
  border-radius:10px;background:rgba(255,255,255,.16);color:#fff;font-size:20px;cursor:pointer}
.sv-nav:hover{background:rgba(255,255,255,.3)}
.sv-nav:disabled{opacity:.2;cursor:default}
.sv-prev{left:6px}.sv-next{right:6px}
.sv-bot{flex:0 0 auto;padding:9px 13px 14px;text-align:center;color:rgba(255,255,255,.72);
  font-size:10.5px;letter-spacing:-.02em;line-height:1.5}
@media(max-width:400px){.sv-nav{width:32px;height:46px;font-size:17px}}
.cb{border-radius:14px;padding:12px 10px;text-align:center;font-family:inherit;cursor:pointer}
.cb .b1{display:block;font-size:13.5px;font-weight:800;letter-spacing:-.3px}
.cb .b2{display:block;font-size:11px;margin-top:3px;font-weight:600;opacity:.92}
.cb-quick{background:linear-gradient(135deg,#EEF5FF,#E0EDFF);border:1.5px solid #93C0F5;color:#1A4E9E;box-shadow:0 2px 8px rgba(29,109,227,.12)}
.cb-deep{background:linear-gradient(135deg,#EEF5FF,#E0EDFF);border:1.5px solid #93C0F5;color:#1A4E9E;box-shadow:0 2px 8px rgba(29,109,227,.12)}
.pricenote{margin-top:8px;font-size:10.5px;color:#9AA7BD;font-weight:600}
/* ═══ v6: 하단 탭바 (기존 dock 대체) ═══ */
/* 2026-10: 상단 촌철활인 띠와 같은 남색으로 위아래를 맞춘다. 가운데 「진단」은 CTA와 같은 밝은 청색 */
.tabbar{position:fixed;left:50%;transform:translateX(-50%);bottom:0;width:100%;max-width:430px;background:#1E2A55;border-top:1px solid rgba(255,255,255,.08);display:grid;grid-template-columns:1fr 1fr 1.2fr 1fr 1fr;padding:8px 6px calc(9px + env(safe-area-inset-bottom));z-index:60}
.tb{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11.5px;font-weight:700;letter-spacing:-.02em;color:#C3CCEB;background:none;border:0;font-family:inherit}
.tb .ti{line-height:0}
.tb .ti svg{width:24px;height:24px;stroke:currentColor;stroke-width:2.2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.tb.on{color:#fff;font-weight:900}
.tb.main{margin-top:-28px}
.tb.main .ti{width:56px;height:56px;border-radius:50%;background:linear-gradient(180deg,#7FA6FF,#3B6CF5);color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 18px rgba(59,108,245,.45),inset 0 1px 0 rgba(255,255,255,.5);border:4px solid #EEF3FB}
.tb.main .ti svg{width:26px;height:26px;stroke-width:2.4}
.tb.main{color:#fff;font-weight:900}
.wallchip{display:inline-flex;align-items:center;gap:6px;margin-top:10px;background:#0F2A5C;color:#DCE9FF;font-size:11.5px;font-weight:700;padding:7px 12px;border-radius:99px}

/* ══════════════════════════════════════════════════════════════
   상품 진열 블록 (PRODUCT SHOWCASE)
   ──────────────────────────────────────────────────────────────
   작명 3종 세트를 첫 사례로 만들지만, 구조는 상품 종류와 무관하다.
   나중에 사주 리포트 10~12종을 붙일 때도 마크업만 복제하면 된다.

     .prod        상품 한 덩어리 (이미지 + 설명 + 등급 + CTA)
     .prod-hero   대표 이미지
     .prod-inc    포함 내용 3가지
     .prod-step   진행 단계
     .prod-tier   등급 카드 (가격)
     .prod-cta    신청 버튼
   ══════════════════════════════════════════════════════════════ */
.prod{background:#fff;border:1px solid var(--line);border-radius:20px;overflow:hidden;
  box-shadow:0 8px 26px rgba(20,50,110,.08);margin-top:16px}
.prod-hero{display:block;width:100%;aspect-ratio:1200/750;object-fit:cover;background:var(--bg-alt)}
.prod-body{padding:18px 16px 20px;text-align:center}
.prod-kick{font-size:11px;font-weight:900;letter-spacing:.09em;color:var(--blue);margin-bottom:7px}
.prod-h{font-size:19px;font-weight:900;line-height:1.35;letter-spacing:-.03em;color:var(--navy)}
.prod-lead{margin-top:9px;font-size:13px;line-height:1.72;color:var(--body);word-break:keep-all}

/* 포함 내용 3가지 */
.prod-inc{margin-top:15px;display:grid;gap:8px}
.prod-inc-i{display:flex;gap:10px;align-items:flex-start;text-align:left;
  background:var(--bg-alt);border-radius:12px;padding:11px 13px}
.prod-inc-n{flex:0 0 21px;height:21px;border-radius:7px;background:var(--blue);color:#fff;
  font-size:11px;font-weight:900;display:flex;align-items:center;justify-content:center;margin-top:1px}
.prod-inc-t{font-size:13px;font-weight:800;color:var(--ink);letter-spacing:-.02em}
.prod-inc-d{font-size:11.8px;line-height:1.6;color:var(--body);margin-top:2px;word-break:keep-all}

/* 진행 단계 */
.prod-steps{margin-top:15px;border-top:1px dashed var(--line);padding-top:14px;display:grid;gap:9px}
.prod-step{text-align:left;background:#F7FAFF;border:1px solid #E4EDFB;border-radius:12px;padding:11px 13px}
.prod-step b{display:block;font-size:12.6px;font-weight:900;color:var(--navy);letter-spacing:-.02em}
.prod-step span{display:block;font-size:11.6px;line-height:1.62;color:var(--body);margin-top:3px;word-break:keep-all}

.prod-peek{margin-top:13px;font-size:12.6px;font-weight:700;color:var(--navy);background:var(--bg-alt);border-radius:11px;padding:10px 12px;word-break:keep-all}
/* 샘플 뷰어 */
.gal{position:fixed;inset:0;z-index:90;background:rgba(8,20,40,.94);display:none;
  flex-direction:column;-webkit-user-select:none;user-select:none}
.gal.on{display:flex}
.gal-bar{display:flex;align-items:center;gap:10px;padding:14px 16px;color:#fff}
.gal-t{font-size:14px;font-weight:800;flex:1;min-width:0}
.gal-n{font-size:12.5px;font-weight:700;opacity:.75;white-space:nowrap}
.gal-x{width:32px;height:32px;border:0;border-radius:50%;background:rgba(255,255,255,.16);
  color:#fff;font-size:20px;line-height:1;cursor:pointer;font-family:inherit;flex:0 0 32px}
.gal-stage{flex:1;display:flex;align-items:center;justify-content:center;padding:0 14px;overflow:hidden}
.gal-stage img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;
  box-shadow:0 10px 40px rgba(0,0,0,.5);pointer-events:none}
.gal-nav{display:flex;gap:10px;justify-content:center;padding:12px}
.gal-nav button{width:46px;height:46px;border:0;border-radius:50%;background:rgba(255,255,255,.16);
  color:#fff;font-size:24px;line-height:1;cursor:pointer;font-family:inherit}
.gal-nav button:disabled{opacity:.3}
.gal-foot{text-align:center;color:rgba(255,255,255,.72);font-size:11.6px;padding:0 16px 18px}

/* 접기 — 홈이 길어지지 않도록 상세는 눌러야 펼친다 */
.prod-fold{overflow:hidden;max-height:0;opacity:0;
  transition:max-height .38s ease,opacity .3s ease}
.prod-fold.on{max-height:4200px;opacity:1}
.prod-pdf{margin-top:15px;border-top:1px dashed var(--line);padding-top:14px}
.prod-pdf-t{font-size:12.6px;font-weight:800;color:var(--navy);margin-bottom:9px}
.prod-pdf-n{font-size:11.6px;line-height:1.6;color:var(--body);background:var(--bg-alt);
  border-radius:9px;padding:8px 11px;margin-bottom:9px;word-break:keep-all}
.prod-pdf-n b{color:var(--navy)}
.prod-pdf-g{display:grid;gap:7px}
.prod-pdf-g button{display:flex;align-items:center;justify-content:center;gap:6px;
  border:1.5px solid var(--line);border-radius:11px;padding:11px;background:#fff;
  font-size:12.8px;font-weight:800;color:var(--blue);text-decoration:none;transition:.15s}
.prod-pdf-g button::before{content:"🔍";font-size:13px}
.prod-pdf-g button{width:100%;font-family:inherit;cursor:pointer}
.prod-pdf-g button:hover{background:var(--blue-p);border-color:var(--blue-l)}
.prod-more{margin-top:13px;width:100%;border:1.5px solid var(--line);background:#fff;border-radius:12px;
  padding:11px;font-family:inherit;font-size:13px;font-weight:800;color:var(--blue);cursor:pointer;
  display:flex;align-items:center;justify-content:center;gap:6px;transition:.15s}
.prod-more:hover{background:var(--blue-p);border-color:var(--blue-l)}
.prod-more i{font-style:normal;font-size:10px;transition:transform .3s}
.prod-more.on i{transform:rotate(180deg)}

/* 등급 안내 · 카드 */
.prod-same{margin-top:16px;font-size:12.2px;line-height:1.6;color:var(--body);background:#F3F7FD;border:1px solid #DCE7F5;border-radius:11px;padding:9px 12px;word-break:keep-all}
.prod-same b{color:var(--navy)}
.prod-tiers{margin-top:16px;display:grid;gap:9px}
.prod-tier{position:relative;border:1.5px solid var(--line);border-radius:14px;padding:13px 12px;background:#fff;
  display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left}
.prod-tier{text-decoration:none;color:inherit;cursor:pointer;transition:.15s}
.prod-tier:hover{border-color:var(--blue-l);box-shadow:0 4px 14px rgba(45,127,240,.14);transform:translateY(-1px)}
.prod-tier::after{content:"›";position:absolute;right:12px;top:50%;transform:translateY(-50%);
  font-size:19px;font-weight:900;color:var(--gray);line-height:1}
.prod-tier .prod-tier-p{padding-right:16px}
.prod-tier.best{border-color:var(--blue);background:var(--blue-p);box-shadow:0 4px 14px rgba(45,127,240,.16)}
.prod-tier-l .n{font-size:13.4px;font-weight:900;color:var(--ink);letter-spacing:-.02em}
.prod-tier-l .d{font-size:11.4px;color:var(--body);margin-top:2px}
.prod-tier-p{font-size:16px;font-weight:900;color:var(--navy);white-space:nowrap}
.prod-tier.best .prod-tier-p{color:var(--blue)}
.prod-best-tag{position:absolute;top:-9px;left:12px;background:var(--blue);color:#fff;
  font-size:9.6px;font-weight:900;letter-spacing:.02em;border-radius:999px;padding:3px 9px}

/* 공통 조건 · 안내 */
.prod-note{margin-top:13px;background:#FFF8E8;border:1px solid #F0DDB0;border-radius:12px;
  padding:11px 13px;font-size:11.6px;line-height:1.7;color:#7A5A18;text-align:left;word-break:keep-all}
.prod-note b{color:#5E4410}

/* CTA */
.prod-cta{margin-top:14px;display:grid;gap:8px}
.prod-cta a,.prod-cta button{display:block;width:100%;border:0;border-radius:14px;padding:14px 12px;
  font-family:inherit;font-size:14.6px;font-weight:900;letter-spacing:-.02em;text-align:center;
  text-decoration:none;cursor:pointer;transition:.15s}
.prod-cta .go{background:linear-gradient(135deg,#2F7FF0,#1D6DE3);color:#fff}
.prod-cta .go:hover{filter:brightness(1.06)}
.prod-cta .sub{background:#fff;color:var(--blue);border:1.5px solid var(--line)}
.prod-cta .sub:hover{background:var(--blue-p);border-color:var(--blue-l)}
.prod-other{margin-top:13px;font-size:12.2px;line-height:1.65;color:var(--body);word-break:keep-all}

/* 샘플 미리보기 2장 */
.prod-samples{margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:8px}
.prod-samples img{width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:12px;
  border:1px solid var(--line);background:var(--bg-alt)}
.prod-samples figcaption{font-size:10.8px;font-weight:700;color:var(--body);margin-top:5px;text-align:center}
@media(max-width:342px){ .prod-samples{grid-template-columns:1fr} }

/* ── 언어 드롭다운 (5개 국어) ── */
.langbox{position:relative}
.langbtn{font-size:11.5px;font-weight:700;color:var(--navy);border:1px solid var(--line);background:#fff;
  border-radius:999px;padding:5px 10px;cursor:pointer;font-family:inherit;white-space:nowrap;display:flex;align-items:center;gap:4px}
.langbtn:hover{background:var(--blue-p);border-color:var(--blue-l)}
.langbtn i{font-style:normal;font-size:9px;color:var(--gray);transition:transform .18s}
.langbox.open .langbtn{background:var(--blue-p);border-color:var(--blue)}
.langbox.open .langbtn i{transform:rotate(180deg)}
.langmenu{position:absolute;right:0;top:calc(100% + 7px);min-width:132px;background:#fff;
  border:1px solid var(--line);border-radius:13px;box-shadow:0 12px 32px rgba(20,50,110,.16);
  padding:5px;display:none;z-index:60}
.langbox.open .langmenu{display:block}
.langmenu button{display:block;width:100%;text-align:left;border:none;background:none;font-family:inherit;
  font-size:13px;font-weight:600;color:var(--ink);padding:9px 11px;border-radius:9px;cursor:pointer}
.langmenu button:hover{background:var(--bg)}
.langmenu button.on{background:linear-gradient(135deg,#2F7FF0,#1D6DE3);color:#fff;font-weight:800}
.langmenu button small{display:block;font-size:10.5px;font-weight:500;opacity:.62;margin-top:1px}
.langmenu button.on small{opacity:.85}

/* ══════════ v7 (2026-11-20) — 첫 화면은 그대로, 아래를 바로가기 → 무료·흥미 → 신뢰 → 가격 순으로 ══════════ */
#report,#naming,#fold-gunghap,#gunghap,#smpwrap,#rv-list{scroll-margin-top:66px}
/* 결과 카드 미리보기 — 축소 + 바로 만들기 */
.preview.v7{padding-top:26px;padding-bottom:26px}
.preview.v7 .sec-sub{margin-bottom:4px}
.pv-wrap{width:84%;margin:0 auto}
.pv-wrap .card-lux{zoom:.84}
.pv-cta{display:block;width:100%;min-height:46px;margin-top:16px;padding:6px 10px;border:0;border-radius:14px;cursor:pointer;
  background:linear-gradient(135deg,#2F7FF0,#1D6DE3);color:#fff;font-family:inherit;font-size:15px;font-weight:800;
  letter-spacing:-.03em;box-shadow:0 8px 18px rgba(37,99,235,.24)}
.pv-note{margin-top:9px;text-align:center;font-size:11.5px;color:var(--gray);font-weight:600;letter-spacing:-.03em;line-height:1.5}
.pv-note b{color:var(--navy-2)}
/* 후기 — 옆으로 넘기는 줄 */
.rvrow{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;margin:14px calc(var(--pad) * -1) 0;
  padding:2px var(--pad) 8px;scrollbar-width:none}
.rvrow::-webkit-scrollbar{display:none}
.rvrow .review{flex:0 0 84%;scroll-snap-align:center;display:flex;flex-direction:column;justify-content:center}
.rvrow .review + .review{margin-top:0}
/* 리포트·상담 — 신청 안내 한 줄, 접이식(궁합·작명) */
.howline{margin-top:10px;text-align:center;font-size:11.5px;color:#4E6E9C;font-weight:600;letter-spacing:-.03em;line-height:1.5}
.howline b{color:var(--navy)}
.fold{margin-top:10px;background:#fff;border:1px solid var(--line);border-radius:16px;overflow:hidden;
  box-shadow:0 3px 9px rgba(20,50,110,.05)}
.fold>summary{list-style:none;display:flex;align-items:center;gap:10px;padding:14px 13px;cursor:pointer}
.fold>summary::-webkit-details-marker{display:none}
.fold .fs-i{font-size:21px;line-height:1}
.fold .fs-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.fold .fs-t b{font-size:14.5px;font-weight:800;color:var(--navy);letter-spacing:-.045em;word-break:keep-all}
.fold .fs-t > span{font-size:11.5px;color:var(--gray);font-weight:600;letter-spacing:-.035em;word-break:keep-all}
.fold .fs-p{font-size:12.5px;font-weight:800;color:var(--blue);white-space:nowrap;letter-spacing:-.03em}
.fold .fs-a{font-style:normal;font-size:12px;color:var(--gray);transition:transform .2s}
.fold[open] .fs-a{transform:rotate(180deg)}
.fold-body{padding:0 11px 13px}
.fold-body .gh{margin-top:0}
.fold-body .prod{border:0;border-radius:14px;box-shadow:none}
.fold-h{font-size:16px;font-weight:800;color:var(--navy);letter-spacing:-.045em;line-height:1.4;padding:2px 3px 0;word-break:keep-all}
.fold-h b{color:var(--blue)}
.fold-s{margin:4px 3px 10px;font-size:12.5px;color:var(--gray);font-weight:500;line-height:1.5}
`;

/* ═══════════════════════════════════════════════════════════════════
   홈 다국어 사전 — 5개 국어
   용어 기준: 오행 = Five Elements (5行) / 五行 / 五行 / Cinq Phases (五行)
             영점조정 = 번역하지 않고 "실제 나와의 차이"를 설명하는 말로
             중국어 = 간체 · 일반 사용자 기준
             옮기기 어려운 용어는 () 안에 한자·한글 병기
   언어 선택은 오행 앱과 같은 저장소 키(ohaeng_lang)를 쓴다 —
   여기서 바꾸면 /ohaeng/ 으로 넘어가도 그대로 유지된다.
   ═══════════════════════════════════════════════════════════════════ */
const LANGS = ["ko", "en", "ja", "zh", "fr"] as const;
type Lang = typeof LANGS[number];
const LANGNAME: Record<Lang, string> = { ko: "한국어", en: "English", ja: "日本語", zh: "中文", fr: "Français" };

const I18N: Record<Lang, Record<string, string>> = {

ko: {},   /* 한국어는 HTML 원문을 그대로 쓴다 (applyLang 이 원본을 기억한다) */

en: {
 /* v7 (2026-11-20) — 결과 카드 · 고민 체크 · 리포트·상담 구간 (바로가기·메뉴 문구는 lib/home-nav/i18n.ts) */
 pvCta:"Make my result card · 1 min ›",
 pvNote:"The check is free · the <b>AI element reading</b> is free for KakaoTalk channel friends <s>990 KRW</s>",
 needsSub2:"Pick a worry, take a <b>30-second check</b>, and we point you in a direction · free",
 needAll:"See all <var class='wn'></var> worries ›",
 rpH2:"Want to go deeper? <b>A person reads it</b> for you",
 rpSub:"Find your direction for free first, then move on to a report or consultation only when you need it.",
 howLine:"Apply in <b>3 steps · about 3 min</b> — choose a type → birth date and time → leave your concern",
 fgP:"100,000 KRW",
 nmSet:"Baby naming · Set of Three",
 topicsN:"worries rotating",
 topicsAll:"All worries",
 nmMore:"See prices and contents",
 nmLess:"Close",
 nmPeek:"Report of 20–25 pages · framed certificate · 8-page keepsake commentary",
 nmPdfT:"See the actual deliverables",
 nmPdf1:"Preview the report",
 nmPdf2:"Preview the certificate",
 nmPdf3:"Preview the commentary",
 nmPdfN:"These samples are <b>fictional examples</b>, not real customer data.",
 nmPdfN2:"These samples are <b>fictional examples</b>, not real customer data.",
 nmGalFoot:"The full document goes only to those who order · view only",
 nmH2:"A child's name is the word they will hear <b>more than any other</b>",
 nmSub:"So it should not merely be pretty. It should fit.",
 nmKick:"Newborn naming, premium",
 nmTitle:"The Naming Set of Three",
 nmLead:"We analyse the child's Saju down to the useful god, the supporting element and the ten-year cycles to find the elements they will need for life. Only names that clear all three checks — radical elements, phonetic flow and the 81 numerology — become candidates. We also verify the characters against the Supreme Court's approved list.",
 nmInc1t:"Detailed report, 20–25 pages",
 nmInc1d:"From the full Saju analysis to a scoreboard comparing five or six candidate names",
 nmInc2t:"Framed certificate of naming (命名書)",
 nmInc2d:"The chart, the prescribed elements, the three checks, a blessing and the representative's signature. High-resolution A4 original.",
 nmInc3t:"Keepsake name commentary, 8 pages",
 nmInc3d:"What each character carries, why these sounds and stroke counts, and a letter to the child",
 nmSmp1:"The actual set",
 nmSmp2:"The certificate",
 nmS1t:"Step 1 · Saju analysis",
 nmS1d:"The strength of the Day Master, which elements run short or over, the ten gods, the ten-year cycles. From this we find the element this child will need for life, and the channel to release what runs over.",
 nmS2t:"Step 2 · Three checks",
 nmS2d:"Do the characters' own elements fill what the chart lacks? Do the surname and given name flow without clashing? Are all four numerology segments auspicious? Only names that clear all three become candidates.",
 nmS3t:"Step 3 · The set of three",
 nmS3d:"Not just a name, but the record of why this name.",
 nmSame:"All three tiers include <b>the same set of three</b>. Only the consultation differs.<br>Just <b>pick the tier you want</b> on the request form.",
 nmT1n:"Basic · report only",
 nmT1d:"No consultation · ask by chat",
 nmT2n:"Standard · chat or phone",
 nmT2d:"Includes 30 minutes by chat or phone",
 nmT3n:"Premium · in person",
 nmT3d:"60 minutes in person · at a café by agreement",
 nmWon:" KRW",
 nmWon2:" KRW",
 nmWon3:" KRW",
 nmBest:"Most chosen",
 nmNote:"First report delivered within <b>72 hours</b> · <b>two or three revisions free</b> until the name is settled · we can start from an expected birth date and <b>re-verify free of charge</b> once the actual time is known.<br>In-person meetings are arranged at a café by agreement while our office is between locations.",
 nmGo:"Request a naming →",
 nmAsk:"Ask first (KakaoTalk)",
 nmOther:"Renaming, stage names and business names follow the same process. Just tell us on the request form.",
 sv5n:"Naming Set of Three",
 sv5d:"Report · certificate · commentary",
 tagNm:"From 200,000 KRW",
 navNaming:"Naming",
 secResult:"FREE ELEMENT CHECK · RESULT",
 brand:'AI<span>sajuLab</span>.com', brandSub:'AI × Myeongnihak',
 opRib:'<b>2027 Red Sheep Year · All new</b><span>AI is free · reports: pay what you feel</span>', opRibGo:'See ›',
 voc:'AIsajuLab.com listens to every piece of customer feedback and keeps refining its analysis and report quality, so that your satisfaction and your quality of life keep improving.',
 voc2:'AIsajuLab.com listens to every piece of customer feedback and keeps refining its analysis and report quality, so that your satisfaction and your quality of life keep improving.',
 bdgFree:"First 3 a day · free",
 bdgSeats:"3/3 spots left today",
 hook:"One question, <span class=\"mark\"><b>only what matters.</b></span><br>Read by Choi Hyeung-chul himself",
 heroSub:"Career, business, love, home — send one line.<br>You get a phone-sized <b>1–3 page Key report</b> within 24 hours.",
 askCta:"Send a question, get a free answer ›",
 ownerName:"Choi Hyeung-chul · Certified management consultant who reads Saju",
 ownerLine:"AI analyzes, experts guide · <b class=\"ow-star\">★★★★★</b> Reviews ›",
 qnaLine:"Saju or tarot left you wondering? Ask anything, freely.",
 qnaGo:"KakaoTalk ›",
 ohTtl:"Like MBTI — my <span class=\"mark\"><b>Five Elements</b></span>?",
 ohMeta:"14 questions · 1 min",
 ohCta:"Find my Five Elements type · free, no sign-up ›",
 trustLine:"Privacy first · minimal storage · AI analysis + expert review",
 lrLab:"This week's read",
 lrGo:"Read ›",
 nMok:'Wood (木)', kMok:'Growth · expansion',
 nHwa:'Fire (火)', kHwa:'Passion · expression',
 nTo:'Earth (土)', kTo:'Center · stability',
 nGeum:'Metal (金)', kGeum:'Decision · execution',
 nSu:'Water (水)', kSu:'Wisdom · flow',
 dMok:'Wood (木) — the force that grows. You open new things and widen them.',
 dHwa:'Fire (火) — the force that shows. Passion and expression draw people in.',
 dTo:'Earth (土) — the force that holds. You keep the center and last.',
 dGeum:'Metal (金) — the force that concludes. Clear standards, fast decisions.',
 dSu:'Water (水) — the force that weighs. You flow flexibly and think deeply.',
 cyc:'木 <span class="arrow">→</span> 火 <span class="arrow">→</span> 土 <span class="arrow">→</span> 金 <span class="arrow">→</span> 水 <span class="arrow">→</span> back to 木',
 tlQ:'14 questions', tlA:'Done in <em>1 minute</em>!',
 ctaFree1:"Free element check", ctaFree2:'No sign-up needed',
 ctaPro1:'Expert consultation', ctaPro2:'Reports from 9,900 KRW',
 tr1n:'Privacy first', tr1l:'Minimal storage',
 tr2n:'Just 14 questions', tr2l:'Analysis in a minute',
 tr3n:'AI + expert', tr3l:'Readings checked by a person',
 disclosure:'AIsajuLab builds on myeongnihak, with AI assisting the analysis<br>to give you clearer, more accurate insight.',
 h2Svc:'What you can do here',
 tagFree:'Free', tagFree2:'Free', tagDay:'Free once a day', tagPay:'990 KRW · instant',
 sv1n:"Free element check", sv1d:'14 questions, 1 minute · no sign-up',
 sv2n:'Today\u0027s flow', sv2d:'Today\u0027s condition, read from your elements',
 sv3n:'Element match with a friend', sv3d:'Send a link and your match opens up',
 sv4n:'AI element reading', sv4d:'Automatic reading of your result · instant',
 ctT:'👨‍🏫 One-on-one expert consultation',
 ctS:'Choi Hyungchul, certified management consultant · 30 years of experience, reading it himself',
 introLine:'<b>Starter report: receive it first, pay what you feel</b> · go deeper with Special or Premium',
 tagGh:'100,000 KRW', sv6n:'Couple compatibility report', sv6d:'Two charts · 20 pages · how to talk',
 guideLink:'New here? A 1-minute guide →',
 ghT:'💞 Couple compatibility report', ghS:'No scores — we look at why you connect and why you clash',
 ghW1:'Two charts, not one', ghW1d:'We read both charts and what happens between them',
 ghW2:'And how to use it', ghW2d:'The words that land, and the words that never do',
 ghC1:'Compatibility report · 20 pages · 100,000 KRW', ghC2:'Two charts → attraction and friction → how to talk',
 ghC3:'Request →', ghX1:'Who it is for', ghX1d:'· Couples who keep having the same argument<br>· Couples about to marry<br>· When your partner’s silence makes no sense',
 ghNote:'We need your partner’s birth date and time · we can proceed without the time',
 smpCw:'Couple compatibility', smpCt:'The river and the lamp', smpCn:'See all →',
 smpTit:'📄 One sharp page beats a hundred — 10 to 20 pages, essentials only',
 smpSub:'We don\'t produce 100–200 page AI reports padded with filler. <b>Below is a real report shown in full, page by page.</b>',
 smpAw:'40s–50s · work and money', smpAt:'A gem waiting for water', smpAn:'See all →',
 smpBw:'20s–30s · career and relationships', smpBt:'A lamp waiting for firewood', smpBn:'Key pages →',
 smpNote:'The people are fictional. Your own report is written from your own chart',
 svNote:'The people are fictional. Your own report is written from your own chart',
 cbO1:'Full report, 10–20 pages · pay after', cbO2:'Expert-reviewed · pay what you feel (suggested 9,900 KRW)',
 cbQ1:'Special · 50,000 KRW', cbQ2:'Report + phone or KakaoTalk reading',
 cbD1:'Premium · 100,000 KRW', cbD2:'Report + 60-minute in-person reading',
 cbV1:'Visit · 140,000 KRW', cbV2:'We come to you · Seoul and the capital area · choose it in the detailed form',
 priceNote:'All four include the same 10–20 page report · only the consultation differs',
 h2Prev:'Here is the <b>result card</b> you will get',
 prevSub:'Your own card, named after a season and a symbol. Save it and send it straight to a friend.',
 wallchip:'📱 Sharp enough for a phone wallpaper',
 cardBrand:'✓ AIsajuLab.com', cardKicker:'My Five Elements', cardTitle:'"Spring Pine"',
 cardLine:'Spring arrives only once it has stretched out', cardPill:'甲 · Yang (陽) · Wood (木) 35%',
 cardFoot:'Balance index <b>64</b> · element to strengthen <b>Metal (金)</b>',
 h2Why:'AI does the <b>analysis</b>,<br>a <b>person</b> finds the direction',
 whySub:'Free readings, automatic AI interpretations — and the advertising hidden inside them. AIsajuLab goes another way.',
 vsLt:'AI analysis', vsLd:'Saju and data,<br>fast and objective',
 vsRt:'Expert reading', vsRd:'10 years of myeongnihak · reviewed<br>by a certified consultant',
 calibNote:'An expert consultation puts your reading side by side with your birth chart — a step we call <b>the reality check (영점 조정)</b>. A solution generated by AI does not go through it, so please choose for yourself what actually fits you.',
 h2Now:'Open right now', nowSub:'Swipe sideways.',
 sl1tag:'Right after your check', sl1h:'AI element reading<br>990 KRW',
 sl1p:'A reading tailored to your question, sent the same day by KakaoTalk. Order from the result screen after your check.',
 sl1a:'Take the check and order',
 sl2tag:'New', sl2h:'Five Elements personality check',
 sl2p:'14 questions, one minute. Your temperament as a card, named by season and symbol.',
 sl2a:'Start the check',
 sl3tag:'Reading', sl3h:'Compatibility does not<br>come out as a score',
 sl3p:'Why you connect and why you clash come from the same root.', sl3a:'Read the article',
 h2Needs:'Have you ever <b>wondered these things too?</b>',
 needsSub:'Once the check has given you a direction, a person takes it from there.',
 need1:'Should I change jobs now?', need2:'Are we actually a good match?',
 need3:'Is it alright to start my own business?', need4:'Should I buy a home now?',
 needMore:'Personal Saju · wealth · major and yearly cycles · naming — see more ▾',
 h2How:'<b>Three steps</b> are enough',
 st1t:'30 sec', st1h:'Pick a consultation type',
 op0:'▾ Choose a type', op1:'Personal Saju (birth date and time)', op2:'Career change · work',
 op3:'Love · compatibility · marriage', op4:'Startup · business · wealth',
 op5:'Property · moving · investment', op6:'Major and yearly cycles', op7:'Naming', op8:'Something else',
 st2t:'1 min', st2h:'Enter your birth date and time', st2p:'If you do not know it, just tick "not sure" →',
 st3t:'2 min', st3h:'Leave your question', st3p:'AI organises it and the institute reviews it →',
 howCta:'Request a consultation now →',
 h2Rev:'People who came before you',
 revP:'It began with the thought that everyone is given the same eight talents — that consultation moved me more than any I have had. I hope you will help me with the decisions ahead too.',
 revWho:'Jennifer · personal Saju',
 revCta:'Leave a review and get <b>50% off</b> your next consultation.',
 h2Ch:'Find us elsewhere too',
 ch1:'Daangn business profile', ch2:'Naver blog', ch3:'KakaoTalk channel',
 ch4:'Instagram', ch5:'Myeongnihak self-study cafe',
 chAdd:'Get this week’s readings on KakaoTalk',
 shareBtn:'Tell a friend about this site',
 ftBrand:'AIsajuLab.com', ftTag:'AI analyses; myeongnihak finds the direction',
 ftDisc:'Results are AI-generated content grounded in myeongnihak. They are not scientific fact and do not guarantee the future.',
 bizName:'Business name: Life &amp; Biz Growth Institute (라이프앤비즈 성장 연구소) · Representative: Choi Hyungchul',
 bizNo:'Business registration no. 688-13-03146 · Mail-order reg. no. 2026-서울강동-1350',
 bizAddr:'Address: 103-602, 60 Olympic-ro 78-gil, Gangdong-gu, Seoul, Republic of Korea',
 bizTel:'Tel +82 10-6789-1341 · Email calvincheoi@gmail.com',
 bizHost:'Hosting provider: Netlify, Inc.',
 lg1:'Terms', lg2:'Privacy policy', lg3:'Refunds', lg4:'Business info',
 copy:'© 2026 Choi Hyungchul Saju Myeongni Institute',
 tabHome:'Home', tabToday:'Today', tabDiag:'Check', tabMatch:'Match', tabConsult:'Consult'
},

ja: {
 /* v7 (2026-11-20) — 결과 카드 · 고민 체크 · 리포트·상담 구간 (바로가기·메뉴 문구는 lib/home-nav/i18n.ts) */
 pvCta:"自分の結果カードを作る · 1分 ›",
 pvNote:"診断は無料 · <b>AI 五行解説</b>もカカオトークチャンネルの友だちは無料 <s>990ウォン</s>",
 needsSub2:"悩みを選ぶと、<b>30秒チェック</b>のあと方向をお伝えします · 無料",
 needAll:"悩み<var class='wn'></var>件をすべて見る ›",
 rpH2:"もっと深く見たいなら、<b>人が直接</b>見ます",
 rpSub:"まず無料で方向をつかみ、必要なときだけレポートと相談へ進んでください。",
 howLine:"お申し込みは<b>3ステップ · 約3分</b> — 種類を選ぶ → 生年月日時 → 悩みを書く",
 fgP:"100,000ウォン",
 nmSet:"赤ちゃんの命名 3点セット",
 topicsN:"件の悩みが流れています",
 topicsAll:"悩み一覧",
 nmMore:"価格 · 内容を詳しく見る",
 nmLess:"閉じる",
 nmPeek:"精密レポート20~25P · 額装用命名書 · 保存用解説書8P",
 nmPdfT:"実際の成果物をご覧ください",
 nmPdf1:"精密レポートを見る",
 nmPdf2:"命名書を見る",
 nmPdf3:"名前解説書を見る",
 nmPdfN:"こちらのサンプルは<b>架空の例</b>であり、実際のお客様の情報ではありません。",
 nmPdfN2:"こちらのサンプルは<b>架空の例</b>であり、実際のお客様の情報ではありません。",
 nmGalFoot:"全編はお申込みの方にのみお渡しします · 画面閲覧専用",
 nmH2:"子どもの名前は、<b>生涯もっとも多く</b>呼ばれる言葉です",
 nmSub:"だから、きれいな名前ではなく、合う名前であるべきです。",
 nmKick:"新生児の命名 プレミアム",
 nmTitle:"命名 3点セット",
 nmLead:"赤ちゃんの四柱を用神・喜神・大運まで精密に分析し、生涯にわたって最適な五行を導き出します。字源五行・発音五行・81数理の三重検証をすべて通過した名前だけを候補に挙げ、大法院の人名用漢字と不用文字も併せて確認します。",
 nmInc1t:"精密レポート 20~25P",
 nmInc1d:"四柱の精密分析から、名前の候補5~6件を点数で比較したスコアボードまで",
 nmInc2t:"額装用 命名書",
 nmInc2d:"命造・処方五行・三重検証の結果・祝願文・代表署名。A4の高解像度原本",
 nmInc3t:"保存用 名前解説書 8P",
 nmInc3d:"一文字ごとの字源、音と画数の根拠、お子さまへの手紙",
 nmSmp1:"実際の3点セット",
 nmSmp2:"額装用 命名書",
 nmS1t:"第1段階 · 四柱の精密分析",
 nmS1d:"日干の強弱、五行の過不足、十神の構造、10年単位の大運まで。この子に生涯必要な五行と、あふれる気を流す通路を見つけます。",
 nmS2t:"第2段階 · 三重検証",
 nmS2d:"字源五行が四柱の不足を満たすか、姓と名の音が相剋なく流れるか、81数理の四つの格がすべて吉数か。三つすべてを通過した名前だけを候補にします。",
 nmS3t:"第3段階 · 3点セットで完成",
 nmS3d:"名前ひとつではなく、その名前がなぜこの名前なのかという記録を一緒にお渡しします。",
 nmSame:"3つの等級とも<b>3点セットの内容は同じ</b>です。違うのは相談の方法だけです。<br>申込書で<b>ご希望の等級をそのまま選択</b>してください。",
 nmT1n:"基本 · レポートのみ",
 nmT1d:"相談なし · 気になる点はトークで",
 nmT2n:"標準 · トーク/電話相談",
 nmT2d:"トークまたは電話30分を含む",
 nmT3n:"プレミアム · 対面相談",
 nmT3d:"直接会って60分 · カフェなど協議",
 nmWon:"ウォン",
 nmWon2:"ウォン",
 nmWon3:"ウォン",
 nmBest:"いちばん選ばれています",
 nmNote:"1次レポートは<b>72時間</b>以内にお渡し · 名前が決まるまで<b>2~3次の補完が無料</b> · 出生前の予定日時でも進められ、実際の出生日時が確定した時点で<b>無料で再検証</b>します。<br>対面相談は事務所の移転中のため、<b>カフェなど協議のうえ</b>で行います。",
 nmGo:"命名を申し込む →",
 nmAsk:"まず問い合わせる (カカオトーク)",
 nmOther:"改名・芸名/活動名・商号/事業体名も同じ工程で進めます。相談申込書にお書きください。",
 sv5n:"命名 3点セット",
 sv5d:"レポート · 命名書 · 解説書",
 tagNm:"20万ウォン〜",
 navNaming:"命名",
 secResult:"無料 五行性格診断 RESULT",
 brand:'AI<span>四柱ラボ</span>.com', brandSub:'AI × 命理学',
 opRib:'<b>2027 赤い羊の年 · リニューアル</b><span>AIは無料 · レポートは後払い</span>', opRibGo:'見る ›',
 voc:'AIsajuLab.com は、お客様の声と継続的な分析、レポートの品質改善を通じて、ご満足と暮らしの質の向上に力を尽くしてまいります。',
 voc2:'AIsajuLab.com は、お客様の声と継続的な分析、レポートの品質改善を通じて、ご満足と暮らしの質の向上に力を尽くしてまいります。',
 bdgFree:"毎日先着3名 無料",
 bdgSeats:"本日の残り 3/3",
 hook:"質問ひとつ、<span class=\"mark\"><b>答えは要点だけ。</b></span><br>崔亨哲所長が直接みます",
 heroSub:"転職・起業・相性・住まい、何でも一行で。<br>24時間以内にスマホで読む<b>1〜3枚のKeyレポート</b>でお答えします。",
 askCta:"質問を送って無料で答えをもらう ›",
 ownerName:"崔亨哲 · 四柱を読む経営指導士",
 ownerLine:"AIが分析、方向は専門家 · <b class=\"ow-star\">★★★★★</b> レビュー ›",
 qnaLine:"四柱やタロットを見て気になったこと、気軽にどうぞ。",
 qnaGo:"カカオトーク ›",
 ohTtl:"MBTIのように、私の<span class=\"mark\"><b>(自然) 五行</b></span>は?",
 ohMeta:"質問14個 · 1分",
 ohCta:"私の五行性格を診断する · 登録不要・無料 ›",
 trustLine:"個人情報に配慮 · 保存最小化 · AI分析 + 専門家確認",
 lrLab:"今週の読みもの",
 lrGo:"読む ›",
 nMok:'木(もく)', kMok:'成長 · 拡張',
 nHwa:'火(か)', kHwa:'情熱 · 表現',
 nTo:'土(ど)', kTo:'中心 · 安定',
 nGeum:'金(ごん)', kGeum:'決断 · 実行',
 nSu:'水(すい)', kSu:'知恵 · 流れ',
 dMok:'木 — 育つ力。新しく始め、広げていきます。',
 dHwa:'火 — 表す力。情熱と表現で人を集めます。',
 dTo:'土 — 支える力。中心を保ち、長く持ちこたえます。',
 dGeum:'金 — 締めくくる力。基準が明確で決断が速いです。',
 dSu:'水 — 汲みとる力。柔らかく流れ、深く考えます。',
 cyc:'木 <span class="arrow">→</span> 火 <span class="arrow">→</span> 土 <span class="arrow">→</span> 金 <span class="arrow">→</span> 水 <span class="arrow">→</span> ふたたび 木',
 tlQ:'質問14問', tlA:'<em>1分</em>で出ます!',
 ctaFree1:"無料 五行性格診断", ctaFree2:'登録なしですぐに',
 ctaPro1:'専門家に相談', ctaPro2:'レポート9,900ウォン〜',
 tr1n:'個人情報は安心', tr1l:'保存は最小限',
 tr2n:'たった14問', tr2l:'1分で分析',
 tr3n:'AI + 専門家', tr3l:'解釈は人が検証',
 disclosure:'AIsajuLab は命理学をもとに、AIが分析を補助して<br>よりわかりやすく確かな示唆をお届けします。',
 h2Svc:'ここでできること',
 tagFree:'無料', tagFree2:'無料', tagDay:'1日1回無料', tagPay:'990ウォン · 即時',
 sv1n:"無料 五行性格診断", sv1d:'14問1分 · 登録なしですぐに',
 sv2n:'今日の流れ', sv2d:'自分の五行で読む今日の調子',
 sv3n:'友だちと五行の相性', sv3d:'リンクを送れば二人の相性が開きます',
 sv4n:'AI 五行解説', sv4d:'診断結果の自動解説 · すぐに発行',
 ctT:'👨‍🏫 専門家との1対1相談',
 ctS:'経営指導士 チェ・ヒョンチョル · 30年の経験で直接読み解きます',
 introLine:'<b>入門レポートは先に受け取り、お気持ちは後から</b> · もっと深くはSpecial·Premiumへ',
 tagGh:'10万ウォン', sv6n:'恋愛・夫婦 相性レポート', sv6d:'二人の命式20枚 · 関係の使い方',
 guideLink:'はじめての方へ · 1分の使い方 →',
 ghT:'💞 恋愛・夫婦 相性レポート', ghS:'点数はつけません — なぜ惹かれ、なぜぶつかるのかを読みます',
 ghW1:'二人分の分析です', ghW1d:'二つの命式を読み、その間に起きることを見ます',
 ghW2:'使い方までお渡しします', ghW2d:'通じる言葉と、通じない言葉をお伝えします',
 ghC1:'相性レポート20枚 · 100,000ウォン', ghC2:'二人の命式 → 惹かれと摩擦 → 関係の使い方',
 ghC3:'申し込む →', ghX1:'こんな方へ', ghX1d:'· 同じことで繰り返し揉めるお二人<br>· 結婚を控えたお二人<br>· 相手の沈黙が理解できない方',
 ghNote:'お相手の生年月日時が必要です · 時間が不明でも進められます',
 smpCw:'恋愛・夫婦の相性', smpCt:'川と灯り', smpCn:'すべて見る →',
 smpTit:'📄 寸鉄活人 — 要点だけを10〜20ページに',
 smpSub:'分量だけを重ねた100〜200ページのAIレポートは作りません。<b>以下は実際のレポートを一枚も省かずお見せするサンプルです。</b>',
 smpAw:'40〜50代 · 仕事とお金', smpAt:'水を待つ宝石', smpAn:'すべて見る →',
 smpBw:'20〜30代 · 仕事と関係', smpBt:'薪を待つ灯り', smpBn:'主要ページを見る →',
 smpNote:'登場人物は架空です。お届けするレポートはご本人の四柱で新たに作成します',
 svNote:'登場人物は架空です。お届けするレポートはご本人の四柱で新たに作成します',
 cbO1:'個人総合レポート10〜20枚 · 後払い', cbO2:'専門家監修 · お気持ちは受け取り後に(目安 9,900ウォン)',
 cbQ1:'Special · 50,000ウォン', cbQ2:'レポート + 電話・カカオトーク相談',
 cbD1:'Premium · 100,000ウォン', cbD2:'レポート + 対面相談60分',
 cbV1:'訪問相談 · 140,000ウォン', cbV2:'お近くまで伺います · ソウル首都圏 · 詳細申込で選択',
 priceNote:'レポートは4つとも同じ10〜20枚です · 違いは相談方法だけです',
 h2Prev:'受け取る<b>結果カード</b>はこんな姿です',
 prevSub:'季節とシンボルで名づけられた自分だけのカード。保存して友だちにすぐ送れます。',
 wallchip:'📱 スマホの壁紙にできる画質',
 cardBrand:'✓ AIsajuLab.com', cardKicker:'私の五行性格', cardTitle:'「春の松」',
 cardLine:'まっすぐ伸びてこそ春が来たと知る', cardPill:'甲 · 陽(よう) · 木(もく) 35%',
 cardFoot:'バランス指数 <b>64</b> · 補うべき五行 <b>金(ごん)</b>',
 h2Why:'AIは<b>分析</b>し、<br>方向は<b>人</b>が見つけます',
 whySub:'無料の占い、AIの自動解釈… その中に潜む広告と商業性。AIsajuLab は違う道を行きます。',
 vsLt:'AIの分析', vsLd:'四柱とデータを<br>速く、客観的に',
 vsRt:'専門家の解釈', vsRd:'命理学10年 · 経営指導士が<br>直接検証',
 calibNote:'専門家の鑑定は、四柱推命の命式と照らし合わせる<b>「ズレの確認(영점 조정)」</b>という工程を経ます。AIが示すソリューションはその工程を経ていませんので、ご自身に合うものを選んでお使いください。',
 h2Now:'いま開いているもの', nowSub:'左右にスワイプしてください。',
 sl1tag:'診断のすぐ後に', sl1h:'AI 五行解説<br>990ウォン',
 sl1p:'お悩みを反映した個別解説を当日カカオトークで送付。診断後、結果画面からお申し込みください。',
 sl1a:'いま診断して申し込む',
 sl2tag:'新着', sl2h:'(自然) 五行性格の診断',
 sl2p:'質問14問、1分。季節とシンボルで読む自分の気質カード。',
 sl2a:'すぐに診断する',
 sl3tag:'読みもの', sl3h:'相性は<br>点数では出ません',
 sl3p:'惹かれる理由と、ぶつかる理由は同じ根から出ています。', sl3a:'記事を読む',
 h2Needs:'あなたにも、こんな悩み<br><b>ありませんでしたか?</b>',
 needsSub:'診断で方向が定まったら、人が直接見る相談へつながります。',
 need1:'いま、転職すべきだろうか?', need2:'この人と相性は合うだろうか?',
 need3:'起業しても大丈夫だろうか?', need4:'いま家を買ってもよいだろうか?',
 needMore:'個人四柱 · 財運 · 大運/歳運 · 命名 をもっと見る ▾',
 h2How:'相談は<b>3ステップ</b>で十分です',
 st1t:'30秒', st1h:'相談の種類を選ぶ',
 op0:'▾ 種類を選ぶ', op1:'個人四柱 (生年月日時の分析)', op2:'転職 · 仕事 · キャリア',
 op3:'恋愛 · 相性 · 結婚', op4:'起業 · 事業 · 財運',
 op5:'不動産 · 引っ越し · 投資', op6:'大運 · 歳運の流れ', op7:'命名 (名づけ)', op8:'その他の悩み',
 st2t:'1分', st2h:'生年月日時を入力', st2p:'わからなければ「不明」にチェックでも大丈夫です →',
 st3t:'2分', st3h:'悩みを書き残す', st3p:'AIが整理し、研究所が検証します →',
 howCta:'いますぐ相談を申し込む →',
 h2Rev:'先に出会った方々',
 revP:'誰にも同じ8つのタラントが与えられている、という話から始まった鑑定は、これまでで一番心に残りました。これからの大事な決断でも助けてください。',
 revWho:'Jennifer · 個人四柱',
 revCta:'レビューをいただくと、次回の相談を<b>50%割引</b>いたします。',
 h2Ch:'ほかの場所でも会えます',
 ch1:'タンジン ビジネスプロフィール', ch2:'NAVER ブログ', ch3:'カカオトークチャンネル',
 ch4:'Instagram', ch5:'命理学 Self-study カフェ',
 chAdd:'今週の読みものをカカオトークで受け取る',
 shareBtn:'友だちにこのサイトを教える',
 ftBrand:'AIsajuLab.com', ftTag:'AIが分析し、命理学が方向を見つけます',
 ftDisc:'診断結果は命理学にもとづくAI生成コンテンツであり、科学的事実や未来を保証するものではありません。',
 bizName:'商号 ライフアンドビズ(Life &amp; Biz) 成長研究所 · 代表 チェ・ヒョンチョル',
 bizNo:'事業者登録番号 688-13-03146 · 通信販売業申告 第 2026-서울강동-1350 号',
 bizAddr:'所在地 大韓民国 ソウル特別市 江東区 オリンピック路78ギル60, 103棟602号',
 bizTel:'電話 +82 10-6789-1341 · メール calvincheoi@gmail.com',
 bizHost:'ホスティング提供 Netlify, Inc.',
 lg1:'利用規約', lg2:'プライバシーポリシー', lg3:'返金・撤回', lg4:'事業者情報',
 copy:'© 2026 チェ・ヒョンチョル 四柱命理研究所',
 tabHome:'ホーム', tabToday:'今日', tabDiag:'診断', tabMatch:'相性', tabConsult:'相談'
},

zh: {
 /* v7 (2026-11-20) — 결과 카드 · 고민 체크 · 리포트·상담 구간 (바로가기·메뉴 문구는 lib/home-nav/i18n.ts) */
 pvCta:"生成我的结果卡 · 1 分钟 ›",
 pvNote:"测试免费 · <b>AI 五行解读</b>对 KakaoTalk 频道好友免费 <s>990韩元</s>",
 needsSub2:"选一个烦恼，做完<b>30秒自测</b>，为你指出方向 · 免费",
 needAll:"查看全部<var class='wn'></var>个烦恼 ›",
 rpH2:"想看得更深？<b>由真人亲自</b>来看",
 rpSub:"先免费找到方向，需要时再选择报告和咨询。",
 howLine:"申请只需<b>3步 · 约3分钟</b> — 选择类型 → 出生年月日时 → 留下烦恼",
 fgP:"100,000韩元",
 nmSet:"新生儿取名三件套",
 topicsN:"个烦恼轮播中",
 topicsAll:"全部烦恼",
 nmMore:"查看价格与内容",
 nmLess:"收起",
 nmPeek:"精密报告20~25页 · 装裱用命名书 · 收藏用释义8页",
 nmPdfT:"看看实际的成果物",
 nmPdf1:"预览精密报告",
 nmPdf2:"预览命名书",
 nmPdf3:"预览名字释义",
 nmPdfN:"以下样本为<b>虚构示例</b>，并非真实客户信息。",
 nmPdfN2:"以下样本为<b>虚构示例</b>，并非真实客户信息。",
 nmGalFoot:"完整内容仅提供给下单的客户 · 仅供屏幕查看",
 nmH2:"孩子的名字，是<b>一生被叫得最多</b>的那个词",
 nmSub:"所以它不该只是好听，而该是合适。",
 nmKick:"新生儿取名 高级版",
 nmTitle:"取名三件套",
 nmLead:"我们把宝宝的八字分析到用神、喜神与大运，找出一生最需要的五行。只有同时通过字源五行、发音五行与81数理三重检验的名字，才会进入候选，并核对大法院人名用汉字与不用字。",
 nmInc1t:"精密报告 20~25页",
 nmInc1d:"从八字精密分析，到把5~6个候选名字用分数排出的对照表",
 nmInc2t:"装裱用命名书(命名書)",
 nmInc2d:"命造 · 处方五行 · 三重检验结果 · 祝愿文 · 代表签名。A4高清原件",
 nmInc3t:"收藏用名字释义 8页",
 nmInc3d:"逐字的字源、声音与笔画的依据，以及写给孩子的一封信",
 nmSmp1:"实际三件套",
 nmSmp2:"装裱用命名书",
 nmS1t:"第一步 · 八字精密分析",
 nmS1d:"日干强弱、五行多寡、十神结构、十年一运的走势。由此找出这个孩子一生需要的五行，以及疏导过盛之气的通道。",
 nmS2t:"第二步 · 三重检验",
 nmS2d:"字源五行能否补上八字的欠缺，姓与名的声音是否顺而不相克，81数理四格是否皆为吉数。三项全过的名字才进候选。",
 nmS3t:"第三步 · 以三件套收尾",
 nmS3d:"给你的不只是一个名字，还有这个名字为什么是它的记录。",
 nmSame:"三个等级的<b>三件套内容完全相同</b>，差别只在咨询方式。<br>在申请表中<b>直接选择你想要的等级</b>即可。",
 nmT1n:"基础 · 仅报告",
 nmT1d:"不含咨询 · 有疑问可用聊天",
 nmT2n:"标准 · 聊天/电话咨询",
 nmT2d:"含聊天或电话30分钟",
 nmT3n:"高级 · 面谈",
 nmT3d:"当面60分钟 · 咖啡厅等协商",
 nmWon:"韩元",
 nmWon2:"韩元",
 nmWon3:"韩元",
 nmBest:"最多人选择",
 nmNote:"首份报告<b>72小时</b>内交付 · 名字定下之前<b>2~3次补充免费</b> · 也可按预产期先行，实际出生时辰确定后<b>免费重新校验</b>。<br>面谈因办公室迁址中，将<b>约在咖啡厅等地</b>协商进行。",
 nmGo:"申请取名 →",
 nmAsk:"先问问看 (KakaoTalk)",
 nmOther:"改名、艺名/活动名、商号/公司名也走同样流程，在申请表里写下即可。",
 sv5n:"取名三件套",
 sv5d:"报告 · 命名书 · 释义",
 tagNm:"20万韩元起",
 navNaming:"取名",
 secResult:"免费五行性格测试 RESULT",
 brand:'AI<span>四柱Lab</span>.com', brandSub:'AI × 命理学',
 opRib:'<b>2027 红羊年 · 全新改版</b><span>AI 免费 · 报告先看后付，酬金随心</span>', opRibGo:'查看 ›',
 voc:'AIsajuLab.com 将始终倾听客户的声音，持续改进分析与报告质量，努力提升您的满意度与生活品质。',
 voc2:'AIsajuLab.com 将始终倾听客户的声音，持续改进分析与报告质量，努力提升您的满意度与生活品质。',
 bdgFree:"每日前3名 免费",
 bdgSeats:"今日剩余名额 3/3",
 hook:"一个问题，<span class=\"mark\"><b>只给关键。</b></span><br>崔亨哲所长亲自解读",
 heroSub:"跳槽、创业、姻缘、买房，一句话发来即可。<br>24小时内收到手机阅读的<b>1~3页 Key 报告</b>。",
 askCta:"发送问题，免费获得答案 ›",
 ownerName:"崔亨哲 · 懂八字的经营指导师",
 ownerLine:"AI 分析，专家指路 · <b class=\"ow-star\">★★★★★</b> 评价 ›",
 qnaLine:"看了八字或塔罗后有疑问？随时提问。",
 qnaGo:"KakaoTalk ›",
 ohTtl:"像 MBTI 一样，我的<span class=\"mark\"><b>(自然) 五行</b></span>是?",
 ohMeta:"14 道题 · 1 分钟",
 ohCta:"测测我的五行性格 · 免注册免费 ›",
 trustLine:"保护隐私 · 最少存储 · AI 分析 + 专家审核",
 lrLab:"本周阅读",
 lrGo:"阅读 ›",
 nMok:'木', kMok:'成长 · 扩展',
 nHwa:'火', kHwa:'热情 · 表达',
 nTo:'土', kTo:'中心 · 稳定',
 nGeum:'金', kGeum:'决断 · 执行',
 nSu:'水', kSu:'智慧 · 流动',
 dMok:'木 — 生长的力量。你不断开启新事，把它做大。',
 dHwa:'火 — 显现的力量。用热情与表达把人聚过来。',
 dTo:'土 — 承托的力量。守住重心，撑得久。',
 dGeum:'金 — 收束的力量。标准清楚，决定得快。',
 dSu:'水 — 权衡的力量。柔韧地流动，想得也深。',
 cyc:'木 <span class="arrow">→</span> 火 <span class="arrow">→</span> 土 <span class="arrow">→</span> 金 <span class="arrow">→</span> 水 <span class="arrow">→</span> 再回到 木',
 tlQ:'14 道题', tlA:'<em>1分钟</em>就出结果!',
 ctaFree1:"免费五行性格测试", ctaFree2:'无需注册，直接开始',
 ctaPro1:'专家咨询', ctaPro2:'报告 9,900韩元起',
 tr1n:'个人信息放心', tr1l:'最少化保存',
 tr2n:'仅 14 道题', tr2l:'1分钟快速分析',
 tr3n:'AI + 专家', tr3l:'解读由人工复核',
 disclosure:'AIsajuLab 以命理学为基础，由 AI 辅助分析，<br>为你提供更易懂、更准确的洞察。',
 h2Svc:'在这里你可以做什么',
 tagFree:'免费', tagFree2:'免费', tagDay:'每天免费1次', tagPay:'990韩元 · 即时',
 sv1n:"免费五行性格测试", sv1d:'14题1分钟 · 无需注册',
 sv2n:'今日运势', sv2d:'用你的五行看今天的状态',
 sv3n:'与朋友的五行配对', sv3d:'把链接发过去，就能看到两人的配对',
 sv4n:'AI 五行解读', sv4d:'测试结果自动解读 · 即时发放',
 ctT:'👨‍🏫 专家一对一咨询',
 ctS:'经营指导师 崔炯哲 · 30年经验亲自解读',
 introLine:'<b>入门报告先收到，酬金随心</b> · 想更深入请选 Special·Premium',
 tagGh:'10万韩元', sv6n:'恋爱·夫妻 合婚报告', sv6d:'两人命式20页 · 关系使用法',
 guideLink:'第一次来吗？1分钟使用指南 →',
 ghT:'💞 恋爱·夫妻 合婚报告', ghS:'不打分 — 我们看的是为何吸引、为何冲突',
 ghW1:'两个人的分析', ghW1d:'解读两份命式，并看两者之间发生了什么',
 ghW2:'还给出使用方法', ghW2d:'告诉你哪些话说得通，哪些说不通',
 ghC1:'合婚报告20页 · 100,000韩元', ghC2:'两人命式 → 吸引与摩擦 → 关系使用法',
 ghC3:'立即申请 →', ghX1:'适合这样的两位', ghX1d:'· 总为同一件事争吵的两位<br>· 即将结婚的两位<br>· 无法理解对方沉默的人',
 ghNote:'需要对方的出生年月日时 · 不知道时辰也可以进行',
 smpCw:'恋爱·夫妻合婚', smpCt:'江水与灯火', smpCn:'查看全部 →',
 smpTit:'📄 寸铁活人 — 只留精华，10~20页',
 smpSub:'我们不做用篇幅堆砌的100～200页AI报告。<b>以下为实际报告，一页不删，原样呈现。</b>',
 smpAw:'40〜50岁 · 事业与财运', smpAt:'等水的宝石', smpAn:'查看全部 →',
 smpBw:'20〜30岁 · 职业与关系', smpBt:'等柴的灯火', smpBn:'查看重点 →',
 smpNote:'人物为虚构。您收到的报告将依据本人四柱重新撰写',
 svNote:'人物为虚构。您收到的报告将依据本人四柱重新撰写',
 cbO1:'个人综合报告10~20页 · 后付', cbO2:'专家审核 · 收到后酬金随心(建议 9,900韩元)',
 cbQ1:'Special · 50,000韩元', cbQ2:'报告 + 电话/KakaoTalk 解读',
 cbD1:'Premium · 100,000韩元', cbD2:'报告 + 面谈60分钟',
 cbV1:'上门咨询 · 140,000韩元', cbV2:'我们上门 · 首尔及首都圈 · 在详细申请中选择',
 priceNote:'四种的报告完全相同，均为10~20页 · 区别只在咨询方式',
 h2Prev:'你将拿到的<b>结果卡</b>长这样',
 prevSub:'以季节和象征命名、只属于你的一张卡。保存后可以直接发给朋友。',
 wallchip:'📱 画质足够做手机壁纸',
 cardBrand:'✓ AIsajuLab.com', cardKicker:'我的五行性格', cardTitle:'「春松」',
 cardLine:'要一直往上长，才知道春天到了', cardPill:'甲 · 阳(陽) · 木 35%',
 cardFoot:'平衡指数 <b>64</b> · 需补充的五行 <b>金</b>',
 h2Why:'AI 负责<b>分析</b>，<br>方向由<b>人</b>来找',
 whySub:'免费算命、AI 自动解读……里面藏着广告和生意。AIsajuLab 选另一条路。',
 vsLt:'AI 分析', vsLd:'把四柱和数据<br>快速、客观地理出来',
 vsRt:'专家解读', vsRd:'命理学10年 · 由经营指导师<br>亲自复核',
 calibNote:'专业咨询会把解读与八字原局逐项对照，这道工序我们称为<b>「核对真实差距(영점 조정)」</b>。AI 给出的方案没有经过它，所以请自行判断，选择真正适合自己的建议。',
 h2Now:'现在正在进行', nowSub:'左右滑动查看。',
 sl1tag:'测试后即刻', sl1h:'AI 五行解读<br>990 韩元',
 sl1p:'结合你的困惑定制解读，当天用 KakaoTalk 发送。测试后在结果页面申请。',
 sl1a:'现在测试并申请',
 sl2tag:'新上线', sl2h:'(自然) 五行性格测试',
 sl2p:'14 道题，1分钟。用季节与象征读出你的气质卡。',
 sl2a:'马上测试',
 sl3tag:'读物', sl3h:'合婚<br>不是用分数说话的',
 sl3p:'为何吸引、为何冲突，出自同一个根。', sl3a:'阅读文章',
 h2Needs:'这些事，<b>你是不是也想过?</b>',
 needsSub:'测试帮你定下方向之后，就交给真人来看。',
 need1:'现在该换工作吗?', need2:'和这个人合得来吗?',
 need3:'创业没问题吗?', need4:'现在买房合适吗?',
 needMore:'个人八字 · 财运 · 大运/流年 · 取名 查看更多 ▾',
 h2How:'咨询只要<b>3个步骤</b>',
 st1t:'30秒', st1h:'选择咨询类型',
 op0:'▾ 选择类型', op1:'个人八字 (出生年月日时分析)', op2:'跳槽 · 职业 · 事业发展',
 op3:'恋爱 · 配对 · 婚姻', op4:'创业 · 生意 · 财运',
 op5:'房产 · 搬家 · 投资', op6:'大运 · 流年走势', op7:'取名', op8:'其他困惑',
 st2t:'1分钟', st2h:'填写出生年月日时', st2p:'不知道的话，勾选「不确定」也可以 →',
 st3t:'2分钟', st3h:'写下你的困惑', st3p:'AI 先梳理，研究所再复核 →',
 howCta:'马上申请咨询 →',
 h2Rev:'先来过的人',
 revP:'咨询是从「每个人都被给了同样的八份才能」这句话开始的，那次谈话让我印象最深。以后遇到重要的决定，还请多帮忙。',
 revWho:'Jennifer · 个人八字',
 revCta:'留下评价，下次咨询可享<b>5折优惠</b>。',
 h2Ch:'在别的地方也能找到我们',
 ch1:'Daangn 商家主页', ch2:'NAVER 博客', ch3:'KakaoTalk 频道',
 ch4:'Instagram', ch5:'命理学 Self-study 社群',
 chAdd:'用 KakaoTalk 接收本周读物',
 shareBtn:'把这个网站告诉朋友',
 ftBrand:'AIsajuLab.com', ftTag:'AI 做分析，命理学找方向',
 ftDisc:'测试结果是以命理学为基础的 AI 生成内容，并非科学事实，也不保证未来。',
 bizName:'商号 Life &amp; Biz 成长研究所 (라이프앤비즈 성장 연구소) · 代表 崔炯哲',
 bizNo:'营业执照号 688-13-03146 · 通信销售业申报 第 2026-서울강동-1350 号',
 bizAddr:'地址 大韩民国 首尔特别市 江东区 奥林匹克路78街60, 103栋602号',
 bizTel:'电话 +82 10-6789-1341 · 邮箱 calvincheoi@gmail.com',
 bizHost:'主机服务商 Netlify, Inc.',
 lg1:'服务条款', lg2:'隐私政策', lg3:'退款与撤销', lg4:'企业信息',
 copy:'© 2026 崔炯哲 四柱命理研究所',
 tabHome:'首页', tabToday:'今日', tabDiag:'测试', tabMatch:'配对', tabConsult:'咨询'
},

fr: {
 /* v7 (2026-11-20) — 결과 카드 · 고민 체크 · 리포트·상담 구간 (바로가기·메뉴 문구는 lib/home-nav/i18n.ts) */
 pvCta:"Créer ma carte · 1 min ›",
 pvNote:"Le diagnostic est gratuit · la <b>lecture IA des cinq phases</b> est offerte aux amis de la chaîne KakaoTalk <s>990 KRW</s>",
 needsSub2:"Choisissez un souci : après un <b>test de 30 secondes</b>, nous vous donnons une direction · gratuit",
 needAll:"Voir les <var class='wn'></var> soucis ›",
 rpH2:"Pour aller plus loin, <b>un expert lit lui-même</b> votre thème",
 rpSub:"Trouvez d’abord votre direction gratuitement, puis passez au rapport ou à la consultation seulement si besoin.",
 howLine:"Demande en <b>3 étapes · environ 3 min</b> — type → date et heure de naissance → votre question",
 fgP:"100 000 KRW",
 nmSet:"Prénom de bébé · ensemble de trois",
 topicsN:"soucis défilent",
 topicsAll:"Tous les soucis",
 nmMore:"Voir prix et contenu",
 nmLess:"Fermer",
 nmPeek:"Rapport de 20 à 25 pages · certificat encadrable · livret de 8 pages",
 nmPdfT:"Voyez les livrables réels",
 nmPdf1:"Aperçu du rapport",
 nmPdf2:"Aperçu du certificat",
 nmPdf3:"Aperçu du livret",
 nmPdfN:"Ces exemples sont <b>fictifs</b> et ne correspondent à aucun client réel.",
 nmPdfN2:"Ces exemples sont <b>fictifs</b> et ne correspondent à aucun client réel.",
 nmGalFoot:"Le document complet est réservé aux clients · consultation à l'écran",
 nmH2:"Le prénom d'un enfant est le mot qu'il entendra <b>plus que tout autre</b>",
 nmSub:"Il ne doit donc pas seulement être joli. Il doit convenir.",
 nmKick:"Nomination du nouveau-né, premium",
 nmTitle:"L'ensemble de trois pièces",
 nmLead:"Nous analysons le Saju de l'enfant jusqu'à l'élément utile, l'élément de soutien et les cycles décennaux, afin de dégager les phases dont il aura besoin toute sa vie. Seuls les noms qui passent les trois vérifications — éléments des caractères, flux phonétique et numérologie des 81 — deviennent candidats. Les caractères sont aussi vérifiés sur la liste officielle de la Cour suprême de Corée.",
 nmInc1t:"Rapport détaillé, 20 à 25 pages",
 nmInc1d:"De l'analyse complète du Saju au tableau comparant cinq ou six noms candidats",
 nmInc2t:"Certificat de nomination encadrable (命名書)",
 nmInc2d:"Le thème, les éléments prescrits, les trois vérifications, un vœu et la signature du représentant. Original A4 haute résolution.",
 nmInc3t:"Livret explicatif à conserver, 8 pages",
 nmInc3d:"Ce que porte chaque caractère, la raison des sons et des traits, et une lettre à l'enfant",
 nmSmp1:"L'ensemble réel",
 nmSmp2:"Le certificat",
 nmS1t:"Étape 1 · Analyse du Saju",
 nmS1d:"La force du Maître du Jour, les phases en excès ou en manque, les dix dieux, les cycles de dix ans. Nous en tirons la phase dont l'enfant aura besoin, et le canal pour évacuer ce qui déborde.",
 nmS2t:"Étape 2 · Trois vérifications",
 nmS2d:"Les éléments des caractères comblent-ils ce qui manque au thème ? Le nom et le prénom s'enchaînent-ils sans conflit ? Les quatre segments numérologiques sont-ils tous favorables ? Seuls les noms qui passent les trois deviennent candidats.",
 nmS3t:"Étape 3 · L'ensemble de trois",
 nmS3d:"Pas seulement un nom, mais la trace écrite de la raison de ce nom.",
 nmSame:"Les trois formules comprennent <b>le même ensemble de trois</b>. Seule la consultation change.<br><b>Choisissez simplement la formule</b> qui vous convient sur le formulaire.",
 nmT1n:"Essentiel · rapport seul",
 nmT1d:"Sans consultation · questions par messagerie",
 nmT2n:"Standard · échange ou téléphone",
 nmT2d:"30 minutes par messagerie ou téléphone",
 nmT3n:"Premium · en personne",
 nmT3d:"60 minutes en personne · dans un café, d'un commun accord",
 nmWon:" KRW",
 nmWon2:" KRW",
 nmWon3:" KRW",
 nmBest:"Le plus choisi",
 nmNote:"Premier rapport remis sous <b>72 heures</b> · <b>deux à trois révisions offertes</b> jusqu'à ce que le nom soit arrêté · possible dès la date prévue d'accouchement, avec <b>revérification gratuite</b> une fois l'heure réelle connue.<br>Les rencontres se tiennent dans un café, d'un commun accord, le temps que notre bureau change d'adresse.",
 nmGo:"Demander une nomination →",
 nmAsk:"Poser une question (KakaoTalk)",
 nmOther:"Changement de nom, nom de scène et nom d'entreprise suivent le même processus. Indiquez-le sur le formulaire.",
 sv5n:"Ensemble de trois",
 sv5d:"Rapport · certificat · livret",
 tagNm:"Dès 200 000 KRW",
 navNaming:"Nomination",
 secResult:"DIAGNOSTIC GRATUIT · RÉSULTAT",
 brand:'AI<span>sajuLab</span>.com', brandSub:'IA × Myeongnihak (命理学)',
 opRib:"<b>2027 · Mouton rouge · Nouveau</b><span>IA gratuite · rapports à prix libre</span>", opRibGo:'Voir ›',
 voc:"AIsajuLab.com écoute chaque retour de ses clients et continue d'affiner ses analyses et la qualité de ses rapports, pour votre satisfaction et votre qualité de vie.",
 voc2:"AIsajuLab.com écoute chaque retour de ses clients et continue d'affiner ses analyses et la qualité de ses rapports, pour votre satisfaction et votre qualité de vie.",
 bdgFree:"3 premiers par jour · gratuit",
 bdgSeats:"3/3 places aujourd'hui",
 hook:"Une question, <span class=\"mark\"><b>l’essentiel seulement.</b></span><br>Lue par Choi Hyeung-chul lui-même",
 heroSub:"Carrière, projet, couple, logement : une ligne suffit.<br>Réponse en 24 h, en un <b>rapport Key de 1 à 3 pages</b> lisible sur mobile.",
 askCta:"Envoyer ma question, réponse gratuite ›",
 ownerName:"Choi Hyeung-chul · consultant en gestion certifié, lecteur de Saju",
 ownerLine:"L'IA analyse, l'expert oriente · <b class=\"ow-star\">★★★★★</b> Avis ›",
 qnaLine:"Une question après un saju ou un tarot ? Posez-la librement.",
 qnaGo:"KakaoTalk ›",
 ohTtl:"Comme le MBTI : mes <span class=\"mark\"><b>Cinq Phases</b></span> ?",
 ohMeta:"14 questions · 1 min",
 ohCta:"Découvrir mes Cinq Phases · gratuit, sans inscription ›",
 trustLine:"Vie privée respectée · stockage minimal · analyse IA + relecture experte",
 lrLab:"Lecture de la semaine",
 lrGo:"Lire ›",
 nMok:'Bois (木)', kMok:'Croissance · expansion',
 nHwa:'Feu (火)', kHwa:'Passion · expression',
 nTo:'Terre (土)', kTo:'Centre · stabilité',
 nGeum:'Métal (金)', kGeum:'Décision · exécution',
 nSu:'Eau (水)', kSu:'Sagesse · fluidité',
 dMok:"Bois (木) — la force qui pousse. Vous ouvrez et vous élargissez.",
 dHwa:"Feu (火) — la force qui se montre. Passion et expression rassemblent autour de vous.",
 dTo:"Terre (土) — la force qui soutient. Vous tenez le centre et vous durez.",
 dGeum:"Métal (金) — la force qui conclut. Des critères nets, des décisions rapides.",
 dSu:"Eau (水) — la force qui pèse. Vous coulez avec souplesse et pensez en profondeur.",
 cyc:'木 <span class="arrow">→</span> 火 <span class="arrow">→</span> 土 <span class="arrow">→</span> 金 <span class="arrow">→</span> 水 <span class="arrow">→</span> de nouveau 木',
 tlQ:'14 questions', tlA:"Résultat en <em>1 minute</em> !",
 ctaFree1:"Diagnostic gratuit", ctaFree2:'Sans inscription',
 ctaPro1:"Consultation d'expert", ctaPro2:'Rapports dès 9 900 KRW',
 tr1n:'Vie privée protégée', tr1l:'Stockage minimal',
 tr2n:'14 questions seulement', tr2l:'Analyse en une minute',
 tr3n:'IA + expert', tr3l:'Lecture revue par un humain',
 disclosure:"AIsajuLab s'appuie sur le myeongnihak, l'IA venant en soutien de l'analyse,<br>pour un éclairage plus clair et plus juste.",
 h2Svc:'Ce que vous pouvez faire ici',
 tagFree:'Gratuit', tagFree2:'Gratuit', tagDay:'1 fois par jour, gratuit', tagPay:'990 KRW · immédiat',
 sv1n:"Diagnostic gratuit", sv1d:'14 questions, 1 minute · sans inscription',
 sv2n:'Le flux du jour', sv2d:'Votre journée lue à travers vos phases',
 sv3n:'Compatibilité avec un ami', sv3d:"Envoyez le lien et votre compatibilité s'ouvre",
 sv4n:'Lecture IA des cinq phases', sv4d:'Lecture automatique de votre résultat · immédiate',
 ctT:"👨‍🏫 Consultation individuelle avec un expert",
 ctS:"Choi Hyungchul, consultant en gestion agréé · 30 ans d'expérience, lecture personnelle",
 introLine:"<b>Rapport d'entrée : recevez d'abord, prix libre</b> · pour aller plus loin, Special ou Premium",
 tagGh:'100 000 KRW', sv6n:'Rapport de compatibilité', sv6d:'Deux thèmes · 20 pages · mode d’emploi',
 guideLink:'Première visite ? Guide en 1 minute →',
 ghT:'💞 Rapport de compatibilité', ghS:'Aucune note — nous regardons pourquoi ça attire et pourquoi ça frotte',
 ghW1:'Deux thèmes, pas un', ghW1d:'Nous lisons les deux thèmes et ce qui se joue entre eux',
 ghW2:'Et le mode d’emploi', ghW2d:'Les mots qui passent, et ceux qui ne passent jamais',
 ghC1:'Compatibilité · 20 pages · 100 000 KRW', ghC2:'Deux thèmes → attirance et friction → mode d’emploi',
 ghC3:'Demander →', ghX1:'Pour qui', ghX1d:'· Les couples qui refont la même dispute<br>· Avant un mariage<br>· Quand le silence de l’autre reste opaque',
 ghNote:'La date et l’heure de naissance de votre partenaire sont nécessaires · possible sans l’heure',
 smpCw:'Compatibilité de couple', smpCt:'La rivière et la lampe', smpCn:'Tout voir →',
 smpTit:'📄 L\'essentiel en 10 à 20 pages, rien de plus',
 smpSub:'Nous ne produisons pas de rapports IA de 100 à 200 pages remplis de remplissage. <b>Voici un rapport réel, montré page par page.</b>',
 smpAw:'40–50 ans · travail et argent', smpAt:"Un joyau qui attend l'eau", smpAn:'Tout voir →',
 smpBw:'20–30 ans · carrière et liens', smpBt:'Une lampe qui attend son bois', smpBn:'Pages clés →',
 smpNote:'Les personnes sont fictives. Votre rapport est rédigé à partir de votre propre thème',
 svNote:'Les personnes sont fictives. Votre rapport est rédigé à partir de votre propre thème',
 cbO1:'Rapport complet, 10 à 20 pages · après', cbO2:"Relu par l'expert · prix libre (suggéré 9 900 KRW)",
 cbQ1:'Special · 50 000 KRW', cbQ2:'Rapport + échange par téléphone ou KakaoTalk',
 cbD1:'Premium · 100 000 KRW', cbD2:'Rapport + 60 minutes en personne',
 cbV1:'Déplacement · 140 000 KRW', cbV2:'Nous venons à vous · Séoul et sa région · à choisir dans le formulaire détaillé',
 priceNote:'Les quatre formules incluent le même rapport de 10 à 20 pages · seule la consultation change',
 h2Prev:"Voici la <b>carte de résultat</b> que vous recevrez",
 prevSub:"Votre carte, nommée d'après une saison et un symbole. Enregistrez-la et envoyez-la directement à un ami.",
 wallchip:"📱 Une qualité digne d'un fond d'écran",
 cardBrand:'✓ AIsajuLab.com', cardKicker:'Mes Cinq Phases', cardTitle:'« Pin de printemps »',
 cardLine:"Il faut pousser droit pour savoir que le printemps est là", cardPill:'甲 · Yang (陽) · Bois (木) 35 %',
 cardFoot:"Indice d'équilibre <b>64</b> · élément à renforcer <b>Métal (金)</b>",
 h2Why:"L'IA <b>analyse</b>,<br>c'est un <b>humain</b> qui trouve la direction",
 whySub:"Lectures gratuites, interprétations automatiques… et la publicité qui s'y cache. AIsajuLab prend un autre chemin.",
 vsLt:'Analyse IA', vsLd:'Le Saju et les données,<br>vite et objectivement',
 vsRt:"Lecture d'expert", vsRd:'10 ans de myeongnihak · revu<br>par un consultant agréé',
 calibNote:"Une consultation d'expert confronte la lecture au thème natal (四柱原局) — une étape que nous appelons <b>la vérification de l'écart réel (영점 조정)</b>. Une solution produite par l'IA n'y passe pas : retenez donc vous-même ce qui vous correspond vraiment.",
 h2Now:"Ce qui est ouvert en ce moment", nowSub:'Faites défiler latéralement.',
 sl1tag:'Juste après votre test', sl1h:'Lecture IA des cinq phases<br>990 KRW',
 sl1p:'Une lecture adaptée à votre question, envoyée le jour même par KakaoTalk. À demander depuis l\u0027écran de résultat.',
 sl1a:'Faire le diagnostic et commander',
 sl2tag:'Nouveau', sl2h:'Diagnostic des Cinq Phases',
 sl2p:'14 questions, une minute. Votre tempérament sur une carte, nommée par saison et symbole.',
 sl2a:'Commencer le diagnostic',
 sl3tag:'À lire', sl3h:'La compatibilité ne se<br>résume pas à une note',
 sl3p:'Ce qui attire et ce qui frotte viennent de la même racine.', sl3a:"Lire l'article",
 h2Needs:"Vous aussi, <b>vous êtes-vous déjà demandé ceci ?</b>",
 needsSub:"Une fois la direction trouvée, un humain prend le relais.",
 need1:'Dois-je changer de travail maintenant ?', need2:'Sommes-nous vraiment compatibles ?',
 need3:'Puis-je me lancer à mon compte ?', need4:'Est-ce le moment d\u0027acheter un logement ?',
 needMore:'Saju personnel · richesse · grands cycles · choix du nom — voir plus ▾',
 h2How:'<b>Trois étapes</b> suffisent',
 st1t:'30 s', st1h:'Choisir le type de consultation',
 op0:'▾ Choisir un type', op1:'Saju personnel (date et heure de naissance)', op2:'Reconversion · métier · carrière',
 op3:'Amour · compatibilité · mariage', op4:'Création · entreprise · richesse',
 op5:'Immobilier · déménagement · investissement', op6:'Grands cycles et cycles annuels', op7:'Choix du nom', op8:'Autre question',
 st2t:'1 min', st2h:'Saisir date et heure de naissance', st2p:'Si vous ne les connaissez pas, cochez « je ne sais pas » →',
 st3t:'2 min', st3h:'Laisser votre question', st3p:"L'IA la met en forme, l'institut la relit →",
 howCta:'Demander une consultation →',
 h2Rev:'Celles et ceux qui sont venus avant vous',
 revP:"La consultation a commencé par cette idée : chacun reçoit les mêmes huit talents. Rien ne m'avait autant touchée. J'espère pouvoir compter sur vous pour mes prochaines décisions.",
 revWho:'Jennifer · Saju personnel',
 revCta:"Laissez un avis et bénéficiez de <b>50 % de réduction</b> sur votre prochaine consultation.",
 h2Ch:'On se retrouve aussi ailleurs',
 ch1:'Profil pro Daangn', ch2:'Blog Naver', ch3:'Chaîne KakaoTalk',
 ch4:'Instagram', ch5:'Café Self-study myeongnihak',
 chAdd:'Recevoir les lectures de la semaine sur KakaoTalk',
 shareBtn:'Parler du site à un ami',
 ftBrand:'AIsajuLab.com', ftTag:"L'IA analyse ; le myeongnihak trouve la direction",
 ftDisc:"Les résultats sont un contenu généré par IA fondé sur le myeongnihak. Ils ne constituent pas un fait scientifique et ne garantissent pas l'avenir.",
 bizName:'Raison sociale : Life &amp; Biz Growth Institute (라이프앤비즈 성장 연구소) · Représentant : Choi Hyungchul',
 bizNo:"N° d'enregistrement 688-13-03146 · Vente à distance n° 2026-서울강동-1350",
 bizAddr:'Adresse : 103-602, 60 Olympic-ro 78-gil, Gangdong-gu, Séoul, République de Corée',
 bizTel:'Tél. +82 10-6789-1341 · E-mail calvincheoi@gmail.com',
 bizHost:'Hébergeur : Netlify, Inc.',
 lg1:"Conditions", lg2:'Confidentialité', lg3:'Remboursement', lg4:"Informations légales",
 copy:'© 2026 Institut Saju Myeongni Choi Hyungchul',
 tabHome:'Accueil', tabToday:"Aujourd'hui", tabDiag:'Diagnostic', tabMatch:'Compatibilité', tabConsult:'Consultation'
}

};

/* v7 — 바로가기 6칸·전체 메뉴 문구는 lib/home-nav 가 갖고 있다. 홈 사전에 합쳐 두면 applyLang 이 한 번에 바꾼다 */
(["en", "ja", "zh", "fr"] as const).forEach((l) => Object.assign(I18N[l], NAV_I18N[l]));

/* 새 단장 이벤트 띠 — 문구는 지금 실제로 받을 수 있는 것만 적는다(감수 리포트 후불 복채는 2단계에 더한다) */
const OPEN_RIBBON_HTML = `<a class="oprib" href="${OPEN_EVENT.guideHref}"><img src="/newyear/2027/sheep-mini.png" alt="" width="22" height="22"><span class="oprib-tx" data-i="opRib"><b>2027 붉은 양의 해 · AI사주랩 새 단장</b><span>AI는 무료 · 리포트는 먼저 받고 복채 자율</span></span><span class="oprib-go" data-i="opRibGo">보기 ›</span></a>`;

const HTML = String.raw`
<div class="shell">
<!--OPEN_RIBBON-->
  <div class="topbar">
    <div class="brandbox">
      <div class="brand"><span class="bn" data-i="brand">AI<span>사주랩</span>.com</span> <small data-i="brandSub">AI × 명리학</small></div>
      <!-- 등급 칩 — 머리줄에 등급 버튼이 들어갈 자리가 없을 때만 보인다(.lvnarrow) -->
      <a class="aj-lv" data-aj-level data-pending href="/me?utm=lvchip" style="visibility:hidden"></a>
    </div>
    <div class="util">
      <span class="ver">v1.0.0</span>
      <button class="shr" type="button" data-go="share" data-from="top" aria-label="공유하기" title="친구에게 공유하기">
        <svg viewBox="0 0 24 24"><circle cx="18" cy="5.5" r="2.8"/><circle cx="6" cy="12" r="2.8"/><circle cx="18" cy="18.5" r="2.8"/><path d="M8.5 10.6 15.5 6.9M8.5 13.4l7 3.7"/></svg>
      </button>
      <button class="inst" id="instbtn" type="button" aria-label="홈 화면에 추가" title="홈 화면에 앱처럼 추가">
        <svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="2.6"/><path d="M12 8v6M9 11h6"/></svg><span id="instlab">홈 추가</span>
      </button>
      <div class="langbox" id="langbox">
        <button class="langbtn" id="langbtn" type="button" aria-haspopup="true" aria-expanded="false">
          <span id="langnow">한국어</span><i>▾</i>
        </button>
        <div class="langmenu" id="langmenu" role="menu">
          <button type="button" data-setlang="ko">한국어<small>Korean</small></button>
          <button type="button" data-setlang="en">English<small>영어</small></button>
          <button type="button" data-setlang="ja">日本語<small>일본어</small></button>
          <button type="button" data-setlang="zh">中文<small>중국어</small></button>
          <button type="button" data-setlang="fr">Français<small>프랑스어</small></button>
        </div>
      </div>
      <!-- 등급 버튼(2027-01-01) — 손님·친구·회원·지인·단골. 누르면 내 현황(/me). 그려지기 전에는 자리만 차지한다 -->
      <a class="aj-lvb" data-aj-level="badge" data-pending href="/me?utm=lvchip" style="visibility:hidden"></a>
      <div class="burger" data-go="menu" data-from="top"><i></i><i></i><i></i></div>
    </div>
  </div>

  <!-- v7 · 전체 메뉴(≡) — 예전에는 누르면 마이페이지로 넘어갔다. 이제 사이트 전체 목차를 연다. 내용은 lib/home-nav/items.ts -->
  <!--NAVSHEET_SLOT-->

  <div class="voc top" data-i="voc">AI사주랩.com은 항상 고객님의 VOC와 지속적인 분석, 리포트 Quality 개선을 통해 고객 만족도, 삶의 질 향상에 최선을 다하겠습니다.</div>
  <!--WORDS_SLOT-->

  <!-- ══════════ 히어로 : 첫 화면 (2026-10-04 전면 개편) ══════════
       순서 = ① 질문 하나·1~3매 Key 리포트(무료 1문 1답 CTA) → ② 오늘의 기운·읽을거리 → ③ 소장 → ④ (자연) 오행
       원칙 = 첫 화면의 채움 버튼은 「질문 보내고 무료 답 받기」 하나뿐. 오행 진단은 연한 바탕으로 한 단계 낮춘다.
       근거 = 2개월 진단(2026-10-04): 홈 방문 85%가 스크롤·클릭 없이 이탈 → 메시지 1개 + 행동 1개로 재구성. -->
  <div class="hero">
    <div class="blob b1"></div><div class="blob b2"></div>

    <!-- ① 질문 블록 -->
    <h1 class="hook" data-i="hook">질문 하나, <span class="mark"><b>답은 핵심만.</b></span><br>최형철 소장이 직접 봅니다</h1>
    <!-- 설명 2줄 자리 → 고민 주제 롤링(2줄씩 위로 순환, 2026-10-11). 내용은 /admin/topics -->
    <!--TOPICS_SLOT-->
    <!-- 「오늘 한 줄」 1줄 소통 — 최신 10개 롤링, 끝의 「+ 한 줄」→ /talk (2026-10-17). lib/talk -->
    <!--TALK_SLOT-->
    <div class="badges">
      <span class="bdg outline" data-i="bdgFree">선착순 Daily 3명 무료</span>
      <span class="bdg seats" id="seats" data-seats="3" data-cap="3" data-i="bdgSeats">오늘 남은 자리 3/3</span>
    </div>
    <button class="askbtn" type="button" data-go="ask" data-from="hero" data-i="askCta">질문 보내고 무료 답 받기 ›</button>

    <!-- ② 데일리 카드: 오늘의 기운 + 이번 주 읽을거리 (글이 없으면 읽을거리 줄은 사라진다) -->
    <div class="daily">
      <button class="todaybar" id="todaybar" type="button" data-go="today" data-from="todaybar" aria-label="오늘의 기운 보기">
        <span class="tb-tx">
          <span class="tb-lab" id="tb-lab">오늘</span>
          <span class="tb-han" id="tb-han">나의 오늘 행동 방향은?</span>
        </span>
        <span class="tb-go" id="tb-go">오늘의 기운 ›</span>
      </button>
      <!--LEARN_ROW-->
    </div>

    <!-- ③ 소장 — "이 사람을 믿을 수 있나"에 3초 안에 답하는 줄. 실제 사진을 쓴다(캐릭터는 카드뉴스용) -->
    <button class="owner" type="button" data-go="reviews" data-from="hero">
      <img src="/img/choi-profile.jpg" alt="최형철 소장" width="50" height="50" loading="eager">
      <span class="ow-tx">
        <span class="ow-n" data-i="ownerName">최형철 · 사주보는 경영지도사</span>
        <span class="ow-l" data-i="ownerLine">AI는 분석, 방향은 전문가 · <b class="ow-star">★★★★★</b> 후기 ›</span>
      </span>
    </button>

    <!-- ③-1 무료 Q&A 한 줄 (2026-10-14) — 소장 박스 바로 아래. 사주·타로의 개념·AI 결과 해석 질문은 카톡 채널 1:1로,
         본인 사주 풀이는 위 1문1답·리포트로 나눈다. 답은 보통 당일, 밀리면 월·목 아침 채널 발송에 모아서. -->
    <button class="qna-line" type="button" data-go="kakao" data-from="hero_qna" aria-label="카카오톡으로 질문하기">
      <span class="ql-ic">💬</span>
      <span class="ql-tx" data-i="qnaLine">사주, 타로 보면서, 본 후 궁금했던 것, 자유롭게 물어보세요.</span>
      <span class="ql-go" data-i="qnaGo">카톡 ›</span>
    </button>

    <!-- ④ (자연) 오행 — 두 번째 행동. 카드 순환·상세 패널은 기존 그대로 -->
    <div class="ohhead">
      <h2 class="ohttl" data-i="ohTtl">MBTI처럼, 나의 <span class="mark"><b>(자연) 오행</b></span>은?</h2>
      <span class="ohmeta" data-i="ohMeta">질문 14개 · 1분</span>
    </div>
    <!-- 오행 순환 스트립 -->
    <div class="ohwrap" id="ohwrap">
      <div class="ohstrip">
        <div class="oh" data-di="dMok" data-d="목(木) — 자라나는 힘. 새로 벌이고 넓혀 갑니다.">
          <span class="han" style="background:#22A06B">木</span>
          <span class="sym">🌲</span><span class="nm" data-i="nMok">목(木)</span><span class="kw" data-i="kMok">성장 · 확장</span>
        </div>
        <div class="oh" data-di="dHwa" data-d="화(火) — 드러내는 힘. 열정과 표현으로 사람을 모읍니다.">
          <span class="han" style="background:#EF4444">火</span>
          <span class="sym">🔥</span><span class="nm" data-i="nHwa">화(火)</span><span class="kw" data-i="kHwa">열정 · 표현</span>
        </div>
        <div class="oh" data-di="dTo" data-d="토(土) — 붙드는 힘. 중심을 잡고 오래 버팁니다.">
          <span class="han" style="background:#8B5E3C">土</span>
          <span class="sym">⛰️</span><span class="nm" data-i="nTo">토(土)</span><span class="kw" data-i="kTo">중심 · 안정</span>
        </div>
        <div class="oh" data-di="dGeum" data-d="금(金) — 매듭짓는 힘. 기준이 분명하고 결정이 빠릅니다.">
          <span class="han" style="background:#94A3B8">金</span>
          <span class="sym">💎</span><span class="nm" data-i="nGeum">금(金)</span><span class="kw" data-i="kGeum">결단 · 실행</span>
        </div>
        <div class="oh" data-di="dSu" data-d="수(水) — 헤아리는 힘. 유연하게 흐르며 깊이 생각합니다.">
          <span class="han" style="background:#2B7FEF">水</span>
          <span class="sym">💧</span><span class="nm" data-i="nSu">수(水)</span><span class="kw" data-i="kSu">지혜 · 흐름</span>
        </div>
      </div>
      <div class="cycnote" id="cycnote" data-i="cyc">木 <span class="arrow">→</span> 火 <span class="arrow">→</span> 土 <span class="arrow">→</span> 金 <span class="arrow">→</span> 水 <span class="arrow">→</span> 다시 木</div>

      <!-- 카드를 누르면 열리는 상세 패널.
           읽고 끝나지 않도록 항상 「내 오행 진단하기」로 끝맺는다.
           「더 읽기」는 해당 오행 글이 실제로 있을 때만 나타난다(app/page.tsx 가 넘겨줌). -->
      <div class="ohpanel" id="ohpanel" hidden>
        <div class="ohp-head">
          <span class="ohp-han" id="ohp-han">木</span>
          <span class="ohp-name" id="ohp-name">목(木)</span>
          <button type="button" class="ohp-x" id="ohp-x" aria-label="닫기">✕</button>
        </div>
        <p class="ohp-d" id="ohp-d"></p>
        <p class="ohp-who" id="ohp-who"></p>
        <div class="ohp-today" id="ohp-today"></div>
        <div class="ohp-btns">
          <a class="ohp-read" id="ohp-read" href="/learn" hidden>더 읽기 →</a>
          <button type="button" class="ohp-go" id="ohp-go" data-go="ohaeng" data-from="ohpanel">내 오행 진단하기 →</button>
        </div>
      </div>
    </div>

    <button class="btn-oh" type="button" data-go="ohaeng" data-from="hero" data-i="ohCta">내 오행 성격 진단하기 · 가입 없이 무료 ›</button>
    <div class="trustline" data-i="trustLine">개인정보 안심 · 저장 최소화 · AI 분석 + 전문가 검수</div>

    <div class="sv" id="sv" role="dialog" aria-modal="true" aria-label="리포트 미리보기">
      <div class="sv-top">
        <span class="sv-ttl" id="sv-ttl"></span>
        <span class="sv-cnt" id="sv-cnt"></span>
        <button class="sv-x" id="sv-x" type="button" aria-label="닫기">×</button>
      </div>
      <div class="sv-stage" id="sv-stage">
        <button class="sv-nav sv-prev" id="sv-prev" type="button" aria-label="이전 장">‹</button>
        <img id="sv-img" alt="">
        <button class="sv-nav sv-next" id="sv-next" type="button" aria-label="다음 장">›</button>
      </div>
      <div class="sv-bot" id="sv-bot"></div>
    </div>

    <div class="instsheet" id="instsheet" aria-hidden="true">
      <div class="is-in">
        <p class="is-t" id="is-t"></p>
        <p class="is-s" id="is-s"></p>
        <ol id="is-ol"></ol>
        <button class="is-x" id="is-x" type="button"></button>
      </div>
    </div>
    <div class="pwabar" id="pwabar">
      <span class="pw-ic">📲</span>
      <span class="pw-tx" id="pw-tx">매일 아침 오늘의 기운을 보시려면 홈 화면에 추가하세요</span>
      <button class="pw-go" id="pw-go" type="button">추가</button>
      <button class="pw-x" id="pw-x" type="button" aria-label="안내 닫기">×</button>
    </div>

    <div class="disclosure" data-i="disclosure">AI사주랩은 명리학을 기반으로 AI가 보조 분석하여<br>더 쉽고 정확한 인사이트를 제공합니다.</div>
  </div>

  <!-- v7 · 바로가기 6칸 — 첫 화면 바로 아래에서 사이트 전체를 한눈에 (2026-11-20). 내용은 lib/home-nav/items.ts -->
  <!--QUICK_SLOT-->

  <!-- 결과 카드 — v7: 첫 화면 바로 다음 구간으로 올리고, 줄여서 「바로 만들기」 버튼을 붙였다 -->
  <section class="preview v7" data-sec="result">
    <div class="sec-label" data-i="secResult">무료 오행 성격 진단 RESULT</div>
    <h2 data-i="h2Prev">받게 될 <b>결과 카드</b>는 이런 모습</h2>
    <p class="sec-sub" data-i="prevSub">계절과 상징으로 이름 붙인 나만의 카드. 저장해서 친구에게 바로 보낼 수 있어요.</p>
    <div style="text-align:center;margin:10px 0 16px"><span class="wallchip" data-i="wallchip">📱 폰 배경화면으로 저장 가능한 화질</span></div>

    <div class="pv-wrap"><div class="card-lux">
      <div class="card-in">
        <div class="card-brand" data-i="cardBrand">✓ AI사주랩.com</div>
        <div class="card-emoji">✨🌲✨</div>
        <div class="card-kicker" data-i="cardKicker">나의 오행 성격</div>
        <div class="card-title" data-i="cardTitle">「봄 소나무」</div>
        <div class="card-en">Spring Pine</div>
        <div class="card-line" data-i="cardLine">쭉쭉 뻗어야 봄이 온 줄 안다</div>
        <div class="card-pill" data-i="cardPill">甲 · 양(陽) · 목(木) 35%</div>
        <div class="caps">
          <div class="cap"><div class="tube" style="height:86px"><span class="num" style="color:#22A06B">7</span><span class="pel" style="height:22px;background:#22A06B"></span></div><div class="pct">35%</div><div class="han" style="color:#1E40AF">木</div></div>
          <div class="cap"><div class="tube" style="height:64px"><span class="num" style="color:#EF4444">4</span><span class="pel" style="height:16px;background:#EF4444"></span></div><div class="pct">20%</div><div class="han" style="color:#DC2626">火</div></div>
          <div class="cap"><div class="tube" style="height:54px"><span class="num" style="color:#B45309">3</span><span class="pel" style="height:14px;background:#B45309"></span></div><div class="pct">15%</div><div class="han" style="color:#B45309">土</div></div>
          <div class="cap"><div class="tube" style="height:44px"><span class="num" style="color:#94A3B8">2</span><span class="pel" style="height:12px;background:#94A3B8"></span></div><div class="pct">10%</div><div class="han" style="color:#64748B">金</div></div>
          <div class="cap"><div class="tube" style="height:64px"><span class="num" style="color:#2B7FEF">4</span><span class="pel" style="height:16px;background:#2B7FEF"></span></div><div class="pct">20%</div><div class="han" style="color:#1D4ED8">水</div></div>
        </div>
        <div class="card-foot" data-i="cardFoot">균형지수 <b>64</b> · 보완이 필요한 기운 <b>금(金)</b></div>
        <div class="card-url">AIsajuLab.com</div>
      </div>
    </div></div>
    <button class="pv-cta" type="button" data-go="nav" data-from="result" data-to="ohaeng" data-i="pvCta">내 결과 카드 만들기 · 1분 ›</button>
    <div class="pv-note" data-i="pvNote">진단은 무료 · <b>AI 오행 해설</b>도 카톡 채널 친구는 무료 <s>990원</s></div>
  </section>

  <!--LEARN_SLOT-->

  <!-- 고민 — v7: 4카드를 오행 앱이 아니라 해당 고민 랜딩(30초 체크)으로 잇는다 -->
  <section data-sec="worry">
    <div class="sec-label">WORRY CHECK</div>
    <h2 data-i="h2Needs">당신도 이런 고민, <b>해본 적 있나요?</b></h2>
    <p class="sec-sub" data-i="needsSub2">고민을 고르면 <b>30초 체크</b> 뒤 방향을 짚어 드립니다 · 무료</p>
    <div class="needs">
      <a class="need" href="/q/last-chance-83?utm=home_need"><i>💼</i><span data-i="need1">지금, 이직해야 할까?</span></a>
      <a class="need" href="/q/marriage?utm=home_need"><i>💗</i><span data-i="need2">이 사람과 궁합이 맞을까?</span></a>
      <a class="need" href="/q/severance-startup?utm=home_need"><i>📈</i><span data-i="need3">창업해도 괜찮을까?</span></a>
      <a class="need" href="/q/buy-home?utm=home_need"><i>🏠</i><span data-i="need4">지금 집을 사도 될까?</span></a>
      <a class="need more" href="/q?utm=home_need"><span data-i="needAll">고민 <var class="wn"><!--TOPIC_N--></var>가지 전체 보기 ›</span></a>
    </div>
  </section>

  <!-- 후기 — v7: 가격 앞으로 올리고 옆으로 넘기는 한 줄로 -->
  <section data-sec="reviews">
    <div class="sec-label">REVIEWS</div>
    <h2 data-i="h2Rev">먼저 만난 분들</h2>
    <div id="rv-list" class="rvrow"><!--REVIEWS_SLOT--></div>
    <div class="review-cta" data-i="revCta">후기를 남겨 주시면 다음 상담 <b>50% 할인</b>을 드려요.</div>

    <button type="button" class="rv-open" id="rv-open">후기 남기기</button>

    <form class="rv-form" id="rv-form" novalidate>
      <div class="rv-row">
        <label id="rv-l-star">얼마나 도움이 되셨나요?</label>
        <div class="rv-stars" id="rv-stars">
          <button type="button" class="rv-star" data-v="1" aria-label="1">★</button>
          <button type="button" class="rv-star" data-v="2" aria-label="2">★</button>
          <button type="button" class="rv-star" data-v="3" aria-label="3">★</button>
          <button type="button" class="rv-star" data-v="4" aria-label="4">★</button>
          <button type="button" class="rv-star" data-v="5" aria-label="5">★</button>
        </div>
      </div>
      <div class="rv-row">
        <label id="rv-l-name">어떻게 불러 드릴까요?</label>
        <input id="rv-name" type="text" maxlength="20" autocomplete="off" placeholder="닉네임 또는 성함">
      </div>
      <div class="rv-row">
        <label><span id="rv-l-text">상담은 어떠셨나요?</span><span class="rv-count" id="rv-count">0/400</span></label>
        <textarea id="rv-text" maxlength="400" placeholder="상담에서 가장 도움이 된 점을 편하게 적어 주세요."></textarea>
      </div>
      <button type="submit" class="rv-send" id="rv-send">후기 보내기</button>
      <div class="rv-guide" id="rv-guide">확인 후 게시되며, 개인정보는 적지 말아 주세요.</div>
    </form>

    <div class="rv-msg" id="rv-msg"></div>
  </section>

  <!-- 대조 -->
  <section class="contrast" data-sec="why">
    <div class="sec-label">WHY US</div>
    <h2 data-i="h2Why">AI는 <b>분석</b>하고,<br>방향은 <b>사람</b>이 찾습니다</h2>
    <p class="sec-sub" data-i="whySub">무료 사주, AI 자동 풀이… 그 속에 숨어 있는 광고와 상업성. AI사주랩은 다르게 갑니다.</p>
    <div class="vs">
      <div class="box"><div class="t" data-i="vsLt">AI 분석</div><div class="d" data-i="vsLd">사주와 데이터를<br>빠르고 객관적으로</div></div>
      <div class="mid">≠</div>
      <div class="box r"><div class="t" data-i="vsRt">전문가 해석</div><div class="d" data-i="vsRd">명리학 10년 · 경영지도사가<br>직접 검수</div></div>
    </div>
    <div class="calibnote" data-i="calibNote">전문가 상담은 사주팔자의 <b>「영점 조정」</b> 과정을 거칩니다. AI가 제시한 솔루션은 그 과정을 거치지 않으므로, 나에게 맞는 솔루션을 직접 선택해 활용해 주세요.</div>
  </section>

  <!-- v7 · 리포트·상담 — 무료 체험과 후기 다음에 가격. 궁합·작명은 접어 두고 누르면 펼친다 (2026-11-20)
       가격 버튼·샘플·궁합·작명의 내용은 예전 그대로이고 자리만 옮겼다.
       예전 「지금 열려 있는 것」 슬라이드와 「상담 3단계」 섹션은 다른 블록과 겹쳐 이 구간의 한 줄(.howline)과 결과 카드 안내로 합쳤다 -->
  <section id="report" data-sec="price">
    <div class="sec-label">REPORT · CONSULTING</div>
    <h2 data-i="rpH2">더 깊이 보고 싶다면, <b>사람이 직접</b> 봅니다</h2>
    <p class="sec-sub" data-i="rpSub">무료로 방향을 잡은 뒤, 필요할 때만 리포트와 상담으로 이어 가세요.</p>
    <!-- 상담 — 간편(채움) 우선, 정밀(투명+테두리) -->
    <div class="consult">
      <div class="ct" data-i="ctT">👨‍🏫 전문가 1:1 상담</div>
      <div class="cs" data-i="ctS">경영지도사 최형철 · 30년 경력이 직접 해석합니다</div>
      <!-- 2026-10-28 가격 정책: 9,900원은 '입문 리포트'의 기본가(기간·취소선 없음). 재이용·깊은 상담은 Special·Premium으로 안내
           2026-12-31 2단계: 입문 리포트는 후불 — 회원이 먼저 받고 복채는 자율(제안 9,900원). 다른 언어 화면도 같은 날 후불로 바꿨다(문구는 각 언어 사전의 introLine·cbO1·cbO2) -->
      <div class="introline" data-i="introLine"><b>입문 리포트는 먼저 받고, 복채는 자율</b> · 깊은 상담은 Special·Premium</div>
      <div class="cbtns">
        <button class="cb cb-open cb-wide" data-go="consult" data-from="svc_open" data-ev="open_price_click" data-q="mode=simple&item=reportOnly"><span class="b1" data-i="cbO1">개인 종합 리포트 10~20장 · 후불</span><span class="b2" data-i="cbO2">소장 감수 · 먼저 받고, 복채는 자율(제안 9,900원)</span></button>
        <button class="cb cb-quick" data-go="consult" data-from="svc_quick" data-q="mode=simple&item=reportPlusCall"><span class="b1" data-i="cbQ1">Special · 50,000원</span><span class="b2" data-i="cbQ2">리포트 + 전화·톡 상담</span></button>
        <button class="cb cb-deep" data-go="consult" data-from="svc_deep" data-q="mode=simple&item=reportPlusMeeting"><span class="b1" data-i="cbD1">Premium · 100,000원</span><span class="b2" data-i="cbD2">리포트 + 대면 상담 60분</span></button>
        <button class="cb cb-visit cb-wide" data-go="consult" data-from="svc_visit" data-q="mode=detail&naming=140000"><span class="b1" data-i="cbV1">방문 상담 · 140,000원</span><span class="b2" data-i="cbV2">고객 근처로 찾아갑니다 · 서울·수도권 · 디테일 신청에서 선택</span></button>
      </div>
      <div class="pricenote" data-i="priceNote">리포트는 네 가지 모두 같은 10~20장입니다 · 차이는 상담 방식뿐입니다</div>
      <div class="smpwrap" id="smpwrap">
        <div class="smptit" data-i="smpTit">📄 촌철활인(寸鐵活人) · 핵심만 10~20장에 담습니다</div>
        <div class="smpsub" data-i="smpSub">분량으로 채운 100~200장짜리 AI 리포트는 만들지 않습니다. 읽고 바로 쓸 수 있는 말만 남깁니다. <b>아래는 실제 리포트를 한 장도 빼지 않고 그대로 보여드리는 샘플입니다.</b></div>
        <div class="smpgrid">
          <button class="smpcard" data-smp="a" data-from="consult">
            <span class="sc-ph"><span class="sc-fr"><img src="/img/report-sample/a01.webp" alt="" loading="lazy" width="1280" height="720"></span><span class="sc-pg">20장</span></span>
            <span class="sc-b"><span class="sc-w" data-i="smpAw">40~50대 · 일과 재물</span><span class="sc-t" data-i="smpAt">물을 기다리는 보석</span><span class="sc-n" data-i="smpAn">전체 보기 →</span></span>
          </button>
          <button class="smpcard" data-smp="b" data-from="consult">
            <span class="sc-ph"><span class="sc-fr"><img src="/img/report-sample/b01.webp" alt="" loading="lazy" width="1280" height="720"></span><span class="sc-pg">7장</span></span>
            <span class="sc-b"><span class="sc-w" data-i="smpBw">20~30대 · 커리어와 관계</span><span class="sc-t" data-i="smpBt">장작을 기다리는 등불</span><span class="sc-n" data-i="smpBn">주요 장 보기 →</span></span>
          </button>
        </div>
        <div class="smpnote" data-i="smpNote">등장인물은 가상이며, 받으시는 리포트는 본인 사주로 새로 작성됩니다</div>
      </div>
      <div class="howline" data-i="howLine">신청은 <b>3단계 · 약 3분</b> — 종류 선택 → 생년월일시 → 고민 남기기</div>
    </div>

    <details class="fold" id="fold-gunghap" data-fold="gunghap">
      <summary><span class="fs-i">💞</span><span class="fs-t"><b data-i="sv6n">연애 · 부부 궁합 리포트</b><span data-i="sv6d">두 사람 명식 20장 · 관계 사용법까지</span></span><span class="fs-p" data-i="fgP">100,000원</span><i class="fs-a">▾</i></summary>
      <div class="fold-body">
      <div class="gh" id="gunghap">
        <div class="gh-t" data-i="ghT">💞 연애 · 부부 궁합 리포트</div>
        <div class="gh-s" data-i="ghS">점수를 매기지 않습니다 — 왜 끌리고 왜 부딪히는지를 봅니다</div>
        <div class="gh-why">
          <div class="gh-w"><b data-i="ghW1">두 사람 몫입니다</b><span data-i="ghW1d">명식을 두 벌 분석하고 그 사이를 봅니다</span></div>
          <div class="gh-w"><b data-i="ghW2">관계 사용법까지</b><span data-i="ghW2d">통하는 말과 통하지 않는 말을 드립니다</span></div>
        </div>
        <button class="gh-cta" data-go="consult" data-from="svc_gunghap" data-ev="gunghap_click" data-q="mode=detail&naming=100000">
          <span><span class="g1" data-i="ghC1">궁합 리포트 20장 · 100,000원</span><span class="g2" data-i="ghC2">두 분의 명식 → 끌림과 마찰 → 관계 사용법</span></span>
          <span class="g3" data-i="ghC3">신청하기 →</span>
        </button>
        <div class="smpgrid" style="margin-top:9px">
          <button class="smpcard smp-gh" data-smp="c" data-from="gunghap">
            <span class="sc-ph"><span class="sc-fr"><img src="/img/report-sample/c01.webp" alt="" loading="lazy" width="1280" height="720"></span><span class="sc-pg">20장</span></span>
            <span class="sc-b"><span class="sc-w" data-i="smpCw">연애 · 부부 궁합</span><span class="sc-t" data-i="smpCt">강물과 등불</span><span class="sc-n" data-i="smpCn">전체 보기 →</span></span>
          </button>
          <div class="gh-w" style="display:flex;flex-direction:column;justify-content:center;gap:5px">
            <b data-i="ghX1">이런 분께 드립니다</b>
            <span data-i="ghX1d">· 같은 일로 반복해 다투는 두 분<br>· 결혼을 앞두고 확인하고 싶은 두 분<br>· 상대의 침묵이 이해되지 않는 분</span>
          </div>
        </div>
        <div class="gh-note" data-i="ghNote">상대의 생년월일시가 필요합니다 · 시간을 모르셔도 진행할 수 있습니다</div>
      </div>
      </div>
    </details>
    <details class="fold" id="naming" data-fold="naming">
      <summary><span class="fs-i">✍️</span><span class="fs-t"><b data-i="nmSet">신생아 작명 3종 세트</b><span data-i="sv5d">정밀 리포트 · 명명서 · 풀이서</span></span><span class="fs-p" data-i="tagNm">20만원부터</span><i class="fs-a">▾</i></summary>
      <div class="fold-body">
        <div class="fold-h" data-i="nmH2">아이의 이름은 <b>평생 가장 많이</b> 불리는 단어입니다</div>
        <p class="fold-s" data-i="nmSub">그래서 예쁜 이름이 아니라, 맞는 이름이어야 합니다.</p>
    <div class="prod">
      <img class="prod-hero" src="/img/naming-3set.jpg" alt="" loading="lazy" width="1200" height="750">
      <div class="prod-body">
        <div class="prod-kick" data-i="nmKick">신생아 작명 프리미엄</div>
        <div class="prod-h" data-i="nmTitle">작명 3종 세트</div>
        <div class="prod-peek" data-i="nmPeek">정밀 리포트 20~25P · 액자용 명명서 · 소장용 풀이서 8P</div>
        <div class="prod-pdf">
          <div class="prod-pdf-t" data-i="nmPdfT">실제 결과물을 직접 확인해 보세요</div>
          <div class="prod-pdf-n" data-i="nmPdfN">아래 샘플은 <b>가상의 예시</b>입니다. 실제 고객 정보가 아닙니다.</div>
          <div class="prod-pdf-g">
            <button type="button" data-gal="report" data-i="nmPdf1">정밀 리포트 미리보기</button>
            <button type="button" data-gal="cert" data-i="nmPdf2">명명서 미리보기</button>
            <button type="button" data-gal="comm" data-i="nmPdf3">이름 풀이서 미리보기</button>
          </div>
        </div>

        <button class="prod-more" id="nmMore" type="button" aria-expanded="false">
          <span data-i="nmMore">가격 · 구성 자세히 보기</span><i>▾</i></button>

        <div class="prod-fold" id="nmFold">
        <p class="prod-lead" data-i="nmLead">아기의 사주를 용신·희신·대운까지 정밀 분석해 평생 최적의 오행을 도출하고, 자원오행 · 발음오행 · 81수리 삼중 검증을 모두 통과한 이름만 후보로 올립니다. 대법원 인명용 한자와 불용문자도 함께 확인합니다.</p>

        <div class="prod-inc">
          <div class="prod-inc-i"><div class="prod-inc-n">1</div><div>
            <div class="prod-inc-t" data-i="nmInc1t">정밀 리포트 20~25P</div>
            <div class="prod-inc-d" data-i="nmInc1d">사주 정밀 분석부터 이름 후보 5~6개를 점수로 비교한 스코어보드까지</div></div></div>
          <div class="prod-inc-i"><div class="prod-inc-n">2</div><div>
            <div class="prod-inc-t" data-i="nmInc2t">액자용 명명서(命名書)</div>
            <div class="prod-inc-d" data-i="nmInc2d">명조 · 처방 오행 · 삼중 검증 결과 · 축원문 · 대표 서명. A4 고해상도 원본</div></div></div>
          <div class="prod-inc-i"><div class="prod-inc-n">3</div><div>
            <div class="prod-inc-t" data-i="nmInc3t">소장용 이름 풀이서 8P</div>
            <div class="prod-inc-d" data-i="nmInc3d">글자별 자원 풀이, 소리와 획수의 근거, 아이에게 보내는 편지</div></div></div>
        </div>

        <div class="prod-samples">
          <figure><img src="/img/naming-3set-sq.jpg" alt="" loading="lazy" width="900" height="900">
            <figcaption data-i="nmSmp1">실제 3종 세트</figcaption></figure>
          <figure><img src="/img/naming-cert-sq.jpg" alt="" loading="lazy" width="900" height="900">
            <figcaption data-i="nmSmp2">액자용 명명서</figcaption></figure>
        </div>

        <div class="prod-pdf-n" style="margin:9px 0 0" data-i="nmPdfN2">아래 샘플은 <b>가상의 예시</b>입니다. 실제 고객 정보가 아닙니다.</div>

        <div class="prod-steps">
          <div class="prod-step"><b data-i="nmS1t">1단계 · 사주 정밀 분석</b>
            <span data-i="nmS1d">일간의 강약, 오행의 과부족, 십신 구조, 10년 단위 대운까지. 이 아이에게 평생 필요한 오행과 넘치는 기운을 흘려보낼 통로를 찾습니다.</span></div>
          <div class="prod-step"><b data-i="nmS2t">2단계 · 삼중 검증</b>
            <span data-i="nmS2d">자원오행이 사주의 부족을 채우는가, 성과 이름의 소리가 상극 없이 흐르는가, 81수리 네 구간이 모두 길수인가. 셋을 모두 통과한 이름만 후보에 올립니다.</span></div>
          <div class="prod-step"><b data-i="nmS3t">3단계 · 3종 세트로 완성</b>
            <span data-i="nmS3d">이름 하나가 아니라, 그 이름이 왜 이 이름인지에 대한 기록을 함께 드립니다.</span></div>
        </div>



        <div class="prod-same" data-i="nmSame">세 등급 모두 <b>결과물 3종은 동일</b>합니다. 차이는 상담 방식뿐입니다.<br>신청서에서 <b>원하시는 등급을 그대로 선택</b>하시면 됩니다.</div>
        <div class="prod-tiers">
          <a class="prod-tier" href="/consult?mode=detail&naming=200000" data-tier="basic">
            <div class="prod-tier-l"><div class="n" data-i="nmT1n">기본 · 리포트만</div>
              <div class="d" data-i="nmT1d">상담 없음 · 궁금한 건 톡으로</div></div>
            <div class="prod-tier-p">200,000<span data-i="nmWon">원</span></div>
          </a>
          <a class="prod-tier best" href="/consult?mode=detail&naming=250000" data-tier="std">
            <span class="prod-best-tag" data-i="nmBest">가장 많이 선택</span>
            <div class="prod-tier-l"><div class="n" data-i="nmT2n">표준 · 톡/전화 상담</div>
              <div class="d" data-i="nmT2d">톡 또는 전화 30분 포함</div></div>
            <div class="prod-tier-p">250,000<span data-i="nmWon2">원</span></div>
          </a>
          <a class="prod-tier" href="/consult?mode=detail&naming=300000" data-tier="prem">
            <div class="prod-tier-l"><div class="n" data-i="nmT3n">프리미엄 · 대면 상담</div>
              <div class="d" data-i="nmT3d">직접 만나 60분 · 카페 등 협의</div></div>
            <div class="prod-tier-p">300,000<span data-i="nmWon3">원</span></div>
          </a>
        </div>

        <div class="prod-note" data-i="nmNote">1차 리포트 <b>72시간</b> 내 전달 · 이름 확정까지 <b>2~3차 보완 무료</b> · 출생 전 예정일시로도 진행 가능하며 실제 출생일시 확정 시 <b>무료 재검증</b>합니다.<br>대면 상담은 사무실 이전 중이라 <b>카페 등 협의</b>로 진행합니다.</div>

        <div class="prod-cta">
          <a class="go" href="/consult?mode=detail&naming=250000" data-i="nmGo">작명 신청하기 →</a>
          <button class="sub" data-go="kakao" data-from="naming" data-i="nmAsk">먼저 물어보기 (카카오톡)</button>
        </div>

        <p class="prod-other" data-i="nmOther">개명 · 예명/활동명 · 상호/사업체명도 동일한 프로세스로 진행됩니다. 상담 신청서에 남겨 주세요.</p>
        </div>
      </div>
    </div>
      </div>
    </details>
  </section>

  <!-- 샘플 뷰어 — 다운로드 없이 화면에서만 본다 -->
  <div class="gal" id="gal" aria-hidden="true">
    <div class="gal-bar">
      <span class="gal-t" id="galT"></span>
      <span class="gal-n" id="galN"></span>
      <button class="gal-x" id="galX" type="button" aria-label="Close">×</button>
    </div>
    <div class="gal-stage" id="galStage"></div>
    <div class="gal-nav">
      <button type="button" id="galP" aria-label="Prev">‹</button>
      <button type="button" id="galNx" aria-label="Next">›</button>
    </div>
    <div class="gal-foot" data-i="nmGalFoot">전체 분량은 신청하신 분께만 드립니다 · 화면 보기 전용</div>
  </div>

  <!-- 채널 -->
  <section data-sec="channels">
    <div class="sec-label">CHANNELS</div>
    <h2 data-i="h2Ch">다른 곳에서도 만나요</h2>
    <div class="channels" style="margin-top:14px;text-align:center;display:flex;flex-wrap:wrap;justify-content:center;gap:8px">
      <a class="ch-btn" href="https://www.daangn.com/kr/local-profile/yhqzhrhmoopf/?referrer=share" target="_blank" rel="noopener" data-i="ch1">당근 비즈프로필</a>
      <a class="ch-btn hot naver" href="https://m.blog.naver.com/naming_supporter" target="_blank" rel="noopener" data-i="ch2">네이버 블로그</a>
      <a class="ch-btn" href="https://open.kakao.com/o/gj3iUKai" target="_blank" rel="noopener" data-i="ch3">카카오톡 채널</a>
      <a class="ch-btn hot insta" href="https://www.instagram.com/choi_calvin" target="_blank" rel="noopener" data-i="ch4">인스타그램</a>
      <a class="ch-btn" href="https://cafe.daangn.com/sajupalja-myeon?utm_medium=copy_link" target="_blank" rel="noopener" data-i="ch5">명리학 Self-study 카페</a>
      <a class="ch-btn kko" href="https://pf.kakao.com/_cERaX/friend" target="_blank" rel="noopener" data-go="chadd" data-from="home_ch" data-i="chAdd">이번 주 읽을거리를 카톡으로 받기</a>
    </div>
    <div style="text-align:center">
      <button class="sharebar" type="button" data-go="share" data-from="channels">
        <svg viewBox="0 0 24 24"><circle cx="18" cy="5.5" r="2.8"/><circle cx="6" cy="12" r="2.8"/><circle cx="18" cy="18.5" r="2.8"/><path d="M8.5 10.6 15.5 6.9M8.5 13.4l7 3.7"/></svg>
        <span data-i="shareBtn">친구에게 이 사이트 알려주기</span>
      </button>
    </div>
  </section>

  <div class="voc bot" data-i="voc2">AI사주랩.com은 항상 고객님의 VOC와 지속적인 분석, 리포트 Quality 개선을 통해 고객 만족도, 삶의 질 향상에 최선을 다하겠습니다.</div>

  <footer>
    <b data-i="ftBrand">AI사주랩.com</b><br>
    <span data-i="ftTag">AI는 분석하고, 명리학은 방향을 찾습니다</span><br>
    <span data-i="ftDisc">진단 결과는 명리학에 기반한 AI 생성 콘텐츠이며, 과학적 사실이나 미래를 보장하지 않습니다.</span><br><br>
    <span class="biz">
      <span data-i="bizName">상호 라이프앤비즈(Life &amp; Biz) 성장 연구소 · 대표 최형철</span><br>
      <span data-i="bizNo">사업자등록번호 688-13-03146 · 통신판매업신고 제 2026-서울강동-1350 호</span><br>
      <span data-i="bizAddr">사업장 소재지 서울특별시 강동구 올림픽로78길 60, 103동 602호 (천호동, 강동밀레니얼중흥S클래스)</span><br>
      <span data-i="bizTel">전화 010-6789-1341 · 이메일 calvincheoi@gmail.com</span><br>
      <span data-i="bizHost">호스팅 제공자 Netlify, Inc.</span>
    </span><br>
    <a class="lg" href="/legal/#t1" data-i="lg1">이용약관</a>
    <a class="lg" href="/legal/#t2" data-i="lg2">개인정보처리방침</a>
    <a class="lg" href="/legal/#t3" data-i="lg3">환불·청약철회</a>
    <a class="lg" href="/legal/#t4" data-i="lg4">사업자정보</a><br><br>
    <span data-i="copy">© 2026 최형철 사주명리 연구소</span>
  </footer>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>

<nav class="tabbar">
  <button class="tb on" data-go="top" data-from="tab"><span class="ti"><svg viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/></svg></span><span data-i="tabHome">홈</span></button>
  <button data-go="today" data-from="tab" class="tb"><span class="ti"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/></svg></span><span data-i="tabToday">오늘</span></button>
  <button data-go="ohaeng" data-from="tab" class="tb main"><span class="ti"><svg viewBox="0 0 24 24"><path d="M12 3.5 13.8 10 20.5 12 13.8 14 12 20.5 10.2 14 3.5 12 10.2 10Z"/></svg></span><span data-i="tabDiag">진단</span></button>
  <button data-go="match" data-from="tab" class="tb"><span class="ti"><svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-9-9.3C1.9 7.2 4.2 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.9 1.2-1.8 2.8-2.9 4.8-2.9 3 0 5.3 2.7 4.2 6.2C20.5 15.4 12 20 12 20Z"/></svg></span><span data-i="tabMatch">궁합</span></button>
  <button data-go="consult" data-from="tab" class="tb"><span class="ti"><svg viewBox="0 0 24 24"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H12l-4.5 4v-4h-1A2.5 2.5 0 0 1 4 13.5Z"/></svg></span><span data-i="tabConsult">상담</span></button>
</nav>

`;

function rid() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
/* 계측 공통 규칙 (2026-10-17)
   ① 내 기기 제외 — /?notrack=1 을 한 번 열면 그 기기는 이후 집계에서 빠진다(/?notrack=0 으로 해제).
      운영자가 관리자 화면을 수시로 드나들면서 생기는 기록이 전체의 40%를 넘어, 지표를 믿을 수 없었다.
   ② 채널 꼬리표 30일 만료 — 예전에는 한 번 붙은 utm 이 그 기기에 영원히 남아,
      끝난 이벤트(popup)의 꼬리표가 몇 달 뒤 방문까지 따라다녔다. */
const UTM_TTL = 30 * 24 * 3600 * 1000;

function isNoTrack(ls: Storage, q: URLSearchParams): boolean {
  try {
    const v = q.get("notrack");
    if (v === "1") { ls.setItem("aisaju_notrack", "1"); alert("이 기기는 방문 통계에서 제외됩니다."); }
    if (v === "0") { ls.removeItem("aisaju_notrack"); alert("이 기기를 방문 통계에 다시 넣습니다."); }
    return ls.getItem("aisaju_notrack") === "1";
  } catch { return false; }
}

/** 저장된 채널 꼬리표를 읽는다 — 30일이 지났으면 버리고 '직접 방문'으로 본다 */
function readUtm(ls: Storage): Record<string, string> {
  try {
    const saved = JSON.parse(ls.getItem("aisaju_utm") || "{}");
    if (saved && saved.t && Date.now() - Number(saved.t) < UTM_TTL) return saved;
    ls.removeItem("aisaju_utm");
  } catch {}
  return {};
}

/** 어느 앱 안에서 열렸는지 (2026-10-17) — 고민 랜딩(links.ts)·오행 앱(track.js)과 같은 규칙 */
function appName(): string {
  try {
    const ua = navigator.userAgent || "";
    if (/Instagram/i.test(ua)) return "instagram";
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "facebook";
    if (/Barcelona|Threads/i.test(ua)) return "threads";
    if (/KAKAOTALK/i.test(ua)) return "kakao";
    if (/NAVER\(/i.test(ua)) return "naver";
    if (/Daangn|Karrot|TowneersApp/i.test(ua)) return "daangn";
    if (/\bLine\//i.test(ua)) return "line";
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return "pwa";
    if (/; wv\)|WebView/i.test(ua)) return "webview";
  } catch {}
  return "browser";
}
function track(name: string, props: Record<string, unknown> = {}) {
  try {
    const ss = window.sessionStorage, ls = window.localStorage;
    const q = new URLSearchParams(window.location.search);
    if (isNoTrack(ls, q)) return;
    /* 운영자 유입(카카오 파트너센터에서 넘어온 방문)은 탭을 닫을 때까지 세지 않는다 (2026-11-20) */
    if (/business\.kakao\.com/i.test(document.referrer || "")) ss.setItem("aisaju_internal", "1");
    if (ss.getItem("aisaju_internal") === "1") return;
    let sid = ss.getItem("aisaju_sid"); if (!sid) { sid = rid(); ss.setItem("aisaju_sid", sid); }
    let vid = ls.getItem("aisaju_vid"); if (!vid) { vid = rid(); ls.setItem("aisaju_vid", vid); }
    const now: Record<string, string> = {};
    ["utm","utm_source","utm_medium","utm_campaign"].forEach(k => { const v = q.get(k); if (v) now[k] = v; });
    /* 공유 버튼으로 퍼진 주소(…/#s)로 들어온 방문 — utm=share 로 셈한다.
       기록한 뒤 #s 는 주소에서 지워, 이 사람이 다시 공유할 때 꼬리표가 겹치지 않게 한다 */
    if (window.location.hash === "#s") {
      now.utm = "share";
      try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch {}
    }
    if (Object.keys(now).length) { now.t = String(Date.now()); ls.setItem("aisaju_utm", JSON.stringify(now)); }
    const u = readUtm(ls);
    const w = window.innerWidth;
    fetch(SB_URL + "/rest/v1/events", {
      method: "POST", keepalive: true,
      headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, Prefer: "return=minimal" },
      body: JSON.stringify({ session_id: sid, visitor_id: vid, name, step: null, props,
        utm: u.utm||null, utm_source: u.utm_source||null, utm_medium: u.utm_medium||null, utm_campaign: u.utm_campaign||null,
        referrer: document.referrer||null, path: window.location.pathname,
        device: w<768?"mobile":w<1024?"tablet":"desktop", lang: document.documentElement.lang||"ko", app: appName() }),
    }).catch(()=>{});
  } catch {}
}

/** 홈 첫 화면 고민 주제 롤링 — app/page.tsx 가 DB(home_topics)에서 읽어 넘겨준다 (2026-10-11, v3 2026-11-05) */
export type HomeTopicItem = HomeTopic;

const escT = (v: string) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * <!--TOPICS_SLOT--> 에 넣을 블록. 주제가 없으면 예전 설명 2줄을 그대로 보여 준다.
 * v3: 서버는 전체 주제를 DB 순서로 내보내고, 바로 뒤의 인라인 스크립트(lib/home-topics/roll.ts)가 첫 그림 전에
 *     방문마다 다른 순서로 섞고 앞 4줄을 복제해 붙인다 — 홈이 CDN 에 5분 캐시돼도 조합은 매번 다르다.
 *     규칙에 쓰는 값은 li 의 data-g(축)·data-tone·data-w(가중)·data-slot(시간대)에 싣는다.
 */
function topicsBlockHtml(topics?: HomeTopicItem[] | null): string {
  if (!topics || topics.length === 0) {
    return `<p class="sub" data-i="heroSub">이직·창업·궁합·집, 뭐든 한 줄로 보내 주세요.<br>24시간 안에 폰으로 보는 <b>1~3매 Key 리포트</b>로 답합니다.</p>`;
  }
  /* 각 언어 문구는 data-l-<lang> 에 실어 두고, applyLang 이 언어가 바뀔 때 바꿔 끼운다. 번역이 비면 한국어 */
  const attrs = (ko: string, key: "category" | "title", t: HomeTopicItem) =>
    `data-l-ko="${escT(ko)}"` + (["en", "ja", "zh", "fr"] as const).map((l) => { const v = t.i18n?.[l]?.[key]; return v ? ` data-l-${l}="${escT(v)}"` : ""; }).join("");
  const li = (t: HomeTopicItem) =>
    `<li data-g="${escT(t.grp || "")}" data-tone="${t.tone === "heavy" ? "heavy" : "light"}" data-w="${t.weight || 1}" data-slot="${escT(t.time_slot || "any")}">` +
    `<a href="${escT(topicHref(t))}" data-topic="${escT(t.slug)}" data-link="${t.link_type === "ask" ? "ask" : "q"}">` +
    `<span class="tk">✓</span><span class="tc" ${attrs(t.category, "category", t)}>${escT(t.category)}</span><span class="tt" ${attrs(t.title, "title", t)}>${escT(t.title)}</span><span class="ta">›</span></a></li>`;
  /* 창(TOPIC_WINDOW)보다 적으면 돌리지 않고 그대로. 순서 섞기·복제는 인라인 스크립트가 한다 */
  /* 아래 띠: 왼쪽 개수 안내 「44(/108)가지 고민이 돌고 있어요」(v4: 108번뇌 목표를 함께), 오른쪽 전체 목록(/q) 링크 (v3.0) */
  const all = `<a class="tall" href="/q?utm=home_all" data-topic="_all"><span class="tn"><b>${topics.length}</b><em class="tgoal">(/${TOPIC_GOAL})</em> <span data-i="topicsN">가지 고민이 돌고 있어요</span></span><span class="tg"><span data-i="topicsAll">고민 전체 List</span><i>›</i></span></a>`;
  return `<div class="topics" id="topics" data-n="${topics.length}" data-win="${TOPIC_WINDOW}" data-roll="${topics.length > TOPIC_WINDOW ? 1 : 0}" aria-label="지금 많이 보는 고민"><ul id="topics-ul">${topics.map(li).join("")}</ul>${all}</div>${rollScriptTag("topics")}`;
}

/** 홈에 띄울 이번 주 읽을거리 — app/page.tsx 가 DB에서 읽어 넘겨준다 */
export interface HomeLearn {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  cards: string[];
}

/** 자리 표시(<!--LEARN_SLOT-->)에 넣을 블록을 만든다. 글이 없으면 빈 문자열 → 블록 자체가 사라진다 */
function learnBlockHtml(learn?: HomeLearn | null) {
  if (!learn) return "";
  const esc = (t: string) =>
    t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const cards = (learn.cards || []).slice(0, 4);
  const cardHtml = cards.length
    ? `<div class="lh-cards">${cards
        .map(
          (src, i) =>
            `<img src="${esc(src)}" alt="" loading="lazy" data-lh="${i}">`
        )
        .join("")}</div>`
    : "";
  return `
  <section data-sec="learn">
    <div class="lh">
      <div class="lh-t">📖 이번 주 읽을거리</div>
      ${cardHtml}
      <span class="lh-cat">${esc(learn.category)}</span>
      <div class="lh-h">${esc(learn.title)}</div>
      <div class="lh-p">${esc(learn.excerpt)}</div>
      <div class="lh-row">
        <a class="lh-go" href="/learn/${esc(learn.slug)}">글 읽기 →</a>
        <a class="lh-all" href="/learn">모든 글 보기</a>
      </div>
    </div>
  </section>`;
}

/** 첫 화면 데일리 카드의 둘째 줄(<!--LEARN_ROW-->). 글이 없으면 줄 자체가 사라져 오늘의 기운만 남는다 (2026-10-04) */
function learnRowHtml(learn?: HomeLearn | null) {
  if (!learn) return "";
  const esc = (t: string) =>
    String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return `
      <a class="lrow" href="/learn/${esc(learn.slug)}?utm=home_daily" data-ev="learn_row">
        <span class="lr-tx">
          <span class="lr-lab"><span data-i="lrLab">이번 주 읽을거리</span> · ${esc(learn.category)}</span>
          <span class="lr-h">${esc(learn.title)}</span>
        </span>
        <span class="lr-go" data-i="lrGo">글 읽기 ›</span>
      </a>`;
}

export interface HomeReview {
  id: string;
  name: string;
  content: string;
  rating: number | null;
  created_at: string;
}

/**
 * 자리 표시(<!--REVIEWS_SLOT-->)에 넣을 후기 목록을 만든다.
 *
 * · 여기 들어오는 것은 app/page.tsx 가 승인(is_published=true)된 것만 골라 넘긴 글이다.
 * · 고객이 쓴 글이 그대로 HTML 에 들어가므로 반드시 esc() 로 막는다.
 * · 아직 게시된 후기가 없으면 기존 예시 후기를 그대로 보여준다
 *   (data-i 가 붙어 있어 5개 언어 번역도 그대로 작동한다).
 */
function reviewsBlockHtml(reviews?: HomeReview[] | null) {
  const esc = (t: string) =>
    String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  if (!reviews || reviews.length === 0) {
    return `
    <div class="review">
      <div class="stars">★★★★★</div>
      <p data-i="revP">누구에게나 똑같은 8개의 달란트를 주신다고 시작해 주신 상담, 역대급 감동이었습니다. 앞으로도 중요한 결정에 도움 부탁드려요.</p>
      <div class="who" data-i="revWho">Jennifer · 개인사주</div>
    </div>`;
  }

  return reviews
    .map((r) => {
      const n = Math.min(5, Math.max(0, Math.round(Number(r.rating) || 0)));
      const stars = n > 0 ? `<div class="stars">${"★".repeat(n)}${"☆".repeat(5 - n)}</div>` : "";
      const when = (r.created_at || "").slice(0, 10).replace(/-/g, ".");
      return `
    <div class="review">
      ${stars}
      <p>${esc(r.content)}</p>
      <div class="who">${esc(r.name)}</div>
      <div class="when">${esc(when)}</div>
    </div>`;
    })
    .join("");
}

export default function HomeV6(
  { learn, reviews, ohaengLinks, words, topics, talk, openEvent }:
  { learn?: HomeLearn | null; reviews?: HomeReview[] | null; ohaengLinks?: Record<string, string | null> | null; words?: DailyWord[] | null; topics?: HomeTopicItem[] | null; talk?: TalkItem[] | null;
    /** 새 단장 이벤트 띠를 보일지 — 날짜 판단은 서버(app/page.tsx)가 해서 넘긴다(서버·브라우저가 같은 화면을 그리도록) */ openEvent?: boolean }
) {
  useEffect(() => {
    /* 봇·미리보기 크롤러는 세지 않는다 (2026-09-22) */
    const isBot = navigator.webdriver || /bot|crawl|spider|slurp|facebookexternalhit|kakaotalk-scrap|Yeti|preview|headless|lighthouse/i.test(navigator.userAgent);
    const trk = (n: string, p: Record<string, unknown> = {}) => { if (!isBot) track(n, p); };
    trk("home_view");
    /* ── 고민 주제 롤링: 한 줄씩 위로, 끝에 가면 소리 없이 처음으로 (2026-10-11, v3 2026-11-05 4줄·2.8초) ── */
    const tkBox = document.getElementById("topics"), tkUl = document.getElementById("topics-ul") as HTMLElement | null;
    let tkTimer: ReturnType<typeof setInterval> | null = null;
    if (tkBox && tkUl) {
      /* 서버 HTML 의 인라인 스크립트가 이미 순서를 섞었으면 data-ready=1. 사이트 안에서 홈으로 돌아와 스크립트가 안 돈 경우만 여기서 같은 규칙을 돌린다 */
      if (tkBox.dataset.ready !== "1") { try { new Function("box", ROLL_BODY)(tkBox); } catch {} }
    }
    if (tkBox && tkUl && tkBox.dataset.roll === "1") {
      const n = parseInt(tkBox.dataset.n || "0", 10), H = TOPIC_LINE_PX; let i = 0, hold = false;
      const step = () => {
        if (hold || document.visibilityState === "hidden") return;
        i += 1; tkUl.classList.add("anim"); tkUl.style.transform = `translateY(-${i * H}px)`;
        if (i >= n) setTimeout(() => { tkUl.classList.remove("anim"); i = 0; tkUl.style.transform = "translateY(0)"; }, 460);
      };
      tkTimer = setInterval(step, TOPIC_TICK_MS);
      const pause = () => { hold = true; }, go = () => { hold = false; };
      tkBox.addEventListener("touchstart", pause, { passive: true }); tkBox.addEventListener("touchend", go);
      tkBox.addEventListener("mouseenter", pause); tkBox.addEventListener("mouseleave", go);
      tkBox.addEventListener("click", (e) => {
        const a = (e.target as HTMLElement).closest("a[data-topic]") as HTMLElement | null;
        if (a) trk("home_topic_click", { slug: a.dataset.topic, link: a.dataset.link, pos: i });
      });
    }
    /* 스크롤 깊이(25·50·75·100%)·체류 시간 — 홈 이탈 73%가 어디서 나가는지 보기 위해 */
    const marks = [25, 50, 75, 100]; const sent: Record<number, boolean> = {};
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const p = h <= 0 ? 100 : Math.round((window.scrollY / h) * 100);
      marks.forEach((m) => { if (p >= m && !sent[m]) { sent[m] = true; trk("scroll_depth", { pct: m }); } });
    };
    const t0 = Date.now(); let dwellSent = false;
    const dwell = () => { if (dwellSent) return; dwellSent = true; trk("dwell", { sec: Math.round((Date.now() - t0) / 1000) }); };
    const onVis = () => { if (document.visibilityState === "hidden") dwell(); };
    window.addEventListener("scroll", onScroll, { passive: true });
    /* v7 — 구간 도달(sec_view): 각 블록이 화면에 4분의 1 이상 들어오면 방문당 한 번 기록.
       25%·50% 눈금만으로는 어느 블록에서 멈췄는지 알 수 없었다 */
    const secSeen: Record<string, boolean> = {};
    let secIo: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      secIo = new IntersectionObserver((ents) => ents.forEach((en) => {
        const k = (en.target as HTMLElement).dataset.sec || "";
        if (en.isIntersecting && k && !secSeen[k]) { secSeen[k] = true; trk("sec_view", { sec: k }); }
      }), { threshold: 0.25 });
      document.querySelectorAll("[data-sec]").forEach((el) => secIo!.observe(el));
    }
    window.addEventListener("pagehide", dwell);
    document.addEventListener("visibilitychange", onVis);
    const root = document.querySelector(".v6"); if (!root) return;
    /* Today's 촌철활인 한마디 — 12초 순환·보완 오행 강조 (lib/daily-words) */
    const dailyWords = mountDailyWords(root as HTMLElement);
    /* 「오늘 한 줄」 롤링 (lib/talk) */
    const talkRoll = mountTalk(root as HTMLElement, trk);

    /* ══════════ 언어 전환 ══════════
       · 원본(한국어)은 첫 실행 때 요소마다 기억해 둔다 — ko 사전을 따로 두지 않아도 된다
       · 선택은 오행 앱과 같은 키(ohaeng_lang)에 저장한다 → /ohaeng/ 으로 넘어가도 유지 */
    const LS_KEY = "ohaeng_lang";
    const readLang = (): Lang => {
      try {
        const raw = localStorage.getItem(LS_KEY);
        if (raw) { const v = JSON.parse(raw); if ((LANGS as readonly string[]).includes(v)) return v as Lang; }
        const a = localStorage.getItem("aisaju_lang");
        if (a && (LANGS as readonly string[]).includes(a)) return a as Lang;
      } catch {}
      const n = (navigator.language || "ko").toLowerCase();
      if (n.startsWith("ko")) return "ko";
      if (n.startsWith("ja")) return "ja";
      if (n.startsWith("zh")) return "zh";
      if (n.startsWith("fr")) return "fr";
      return "en";
    };

    const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-i]"));
    const dNodes = Array.from(root.querySelectorAll<HTMLElement>("[data-di]"));
    const origin = new Map<HTMLElement, string>();
    nodes.forEach(el => origin.set(el, el.innerHTML));
    const dOrigin = new Map<HTMLElement, string>();
    dNodes.forEach(el => dOrigin.set(el, el.getAttribute("data-d") || ""));

    /* v7 — 고민 개수: 서버가 넣어 준 수를 기억했다가, 번역문 안의 빈칸(.wn)에 다시 채운다 */
    const WORRY_N = (root.querySelector(".wn")?.textContent || "").trim() || "44";
    let LANG: Lang = readLang();

    /* ══════════ 오늘의 기운 스트립 ══════════
       · 계산식은 오행 앱(public/ohaeng/index.html)의 dayGanji · seasonEl 과 동일하다.
         한쪽만 고치면 홈과 앱의 값이 어긋나므로 반드시 두 곳을 함께 고칠 것.
       · 이동은 data-go="today" → /ohaeng/#today (기존 라우팅 그대로 사용) */
    const renderTodayBar = (() => {
      const GAN10 = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
      const JI12 = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
      const GAN_EL = ["wood", "wood", "fire", "fire", "earth", "earth", "metal", "metal", "water", "water"];
      const EL_HAN: Record<string, string> = { wood: "木", fire: "火", earth: "土", metal: "金", water: "水" };
      /* 질문을 앞세운다 — 「오늘의 행동」보다 「내 행동 방향은?」이 매일 눌리게 만든다 */
      /* [질문, 버튼, 날짜 앞말] — 2026-10 첫 화면 개편: 윗줄 = 날짜·간지(작게), 아랫줄 = 질문(굵게), 버튼 = 「오늘의 기운」 */
      const LAB: Record<string, [string, string, string]> = {
        ko: ["나의 오늘 행동 방향은?", "오늘의 기운", "오늘"],
        en: ["What should I do today?", "Today's energy", "Today"],
        ja: ["今日の私の動き方は?", "今日の気", "今日"],
        zh: ["我今天该怎么做?", "今日气运", "今天"],
        fr: ["Ma direction du jour ?", "Énergie du jour", "Auj."],
      };
      const LOC: Record<string, string> = { ko: "ko-KR", en: "en-US", ja: "ja-JP", zh: "zh-CN", fr: "fr-FR" };
      const jdn = (y: number, m: number, d: number) => {
        const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
        return d + Math.floor((153 * mm + 2) / 5) + 365 * yy
          + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
      };
      /* 절기 근사(입춘·입하·입추·입동) + 각 계절 끝 18일은 토(土用) */
      const seasonEl = (dt: Date) => {
        const md = (dt.getMonth() + 1) * 100 + dt.getDate();
        const inR = (a: number, b: number) => md >= a && md < b;
        let base = "water";
        if (inR(204, 505)) base = "wood";
        else if (inR(505, 807)) base = "fire";
        else if (inR(807, 1107)) base = "metal";
        const soil = inR(417, 505) || inR(720, 807) || inR(1020, 1107) || inR(117, 204);
        return soil ? "earth" : base;
      };
      return (lang: string) => {
        const dt = new Date();
        const i = ((jdn(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()) - 11) % 60 + 60) % 60;
        const gz = GAN10[i % 10] + JI12[i % 12];
        const dayEl = EL_HAN[GAN_EL[i % 10]];
        const seaEl = EL_HAN[seasonEl(dt)];
        const [ask, goWord, todayWord] = LAB[lang] || LAB.ko;
        /* 요일 이름만 각 언어에서 가져오고, 형식은 M/D(요일) 로 통일한다 */
        let when = (dt.getMonth() + 1) + "/" + dt.getDate();
        try {
          const wd = new Intl.DateTimeFormat(LOC[lang] || "ko-KR", { weekday: "short" }).format(dt);
          when = when + "(" + wd.replace(/^周/, "周") + ")";
        } catch { /* 구형 브라우저는 숫자 표기로 둔다 */ }
        const put = (id: string, t: string) => { const e = document.getElementById(id); if (e) e.textContent = t; };
        const lab = document.getElementById("tb-lab");
        if (lab) lab.innerHTML = todayWord + " " + when + " · <b>" + seaEl + " · " + gz + "(" + dayEl + ")</b>";
        put("tb-han", ask);
        put("tb-go", goWord + " ›");
      };
    })();

    /* ══════════ 무료 1문 1답 남은 자리 ══════════
       /api/ask 가 DB 함수(free_ask_status)로 오늘(KST) 접수 수를 세어 준다. 실패하면 3/3 그대로 둔다.
       마감이면 배지를 회색으로, 버튼 문구는 「오늘 마감 · 내일 다시」로 바꾼다(버튼은 그대로 /ask 로 간다). */
    const SEAT_TXT: Record<string, [string, string, string]> = {
      ko: ["오늘 남은 자리 {n}/{c}", "오늘 마감 · 내일 다시", "오늘 마감 · 내일 다시 열려요 ›"],
      en: ["{n}/{c} spots left today", "Full today · back tomorrow", "Full today · opens again tomorrow ›"],
      ja: ["本日の残り {n}/{c}", "本日終了 · また明日", "本日終了 · 明日また開きます ›"],
      zh: ["今日剩余名额 {n}/{c}", "今日已满 · 明天再来", "今日已满 · 明天再开放 ›"],
      fr: ["{n}/{c} places aujourd'hui", "Complet · à demain", "Complet aujourd'hui · réouvre demain ›"],
    };
    let seatState: { remaining: number; cap: number } | null = null;
    const renderSeats = (lang: string) => {
      const el = document.getElementById("seats"); const btn = root.querySelector<HTMLElement>(".askbtn");
      if (!el || !seatState) return;
      const [tpl, fullTxt, fullBtn] = SEAT_TXT[lang] || SEAT_TXT.ko;
      const full = seatState.remaining <= 0;
      el.textContent = full ? fullTxt : tpl.replace("{n}", String(seatState.remaining)).replace("{c}", String(seatState.cap));
      el.classList.toggle("full", full);
      el.dataset.seats = String(seatState.remaining);
      if (btn) { btn.classList.toggle("full", full); if (full) btn.textContent = fullBtn; }
    };
    fetch("/api/ask", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(d => {
      if (!d || typeof d.remaining !== "number") return;
      seatState = { remaining: d.remaining, cap: d.cap || 3 };
      renderSeats(LANG);
    }).catch(() => {});

    /* ══════════ 홈 화면 추가 안내 ══════════
       화면이 길어지지 않도록 다음을 모두 만족할 때만 나타난다.
         ① 이미 설치해 실행 중이 아님  ② 닫은 적 없음  ③ 두 번째 방문부터
       안드로이드는 실제 설치 버튼을, iOS 는 사파리 수동 절차를 안내한다.
       (iOS 는 beforeinstallprompt 를 지원하지 않아 버튼으로 설치시킬 방법이 없다) */
    const renderPwaBar = (() => {
      const TXT: Record<string, { and: string; ios: string; go: string }> = {
        ko: { and: "매일 아침 보시려면 홈 화면에 추가하세요", ios: "공유 → 「홈 화면에 추가」로 매일 아침 확인하세요", go: "추가" },
        en: { and: "Add to your home screen to check each morning", ios: "Share → “Add to Home Screen” to check each morning", go: "Add" },
        ja: { and: "毎朝見るにはホーム画面に追加してください", ios: "共有 →「ホーム画面に追加」で毎朝どうぞ", go: "追加" },
        zh: { and: "添加到主屏幕，每天早上都能看", ios: "分享 →「添加到主屏幕」，每天早上都能看", go: "添加" },
        fr: { and: "Ajoutez à l'écran d'accueil pour le voir chaque matin", ios: "Partager → « Sur l'écran d'accueil »", go: "Ajouter" },
      };
      const bar = document.getElementById("pwabar");
      const tx = document.getElementById("pw-tx");
      const go = document.getElementById("pw-go") as HTMLButtonElement | null;
      const xb = document.getElementById("pw-x");
      if (!bar || !tx || !go || !xb) return () => { /* 요소가 없으면 아무것도 하지 않는다 */ };

      const nav = navigator as Navigator & { standalone?: boolean };
      const installed = window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
      const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

      let visits = 1;
      let dismissed = false;
      try {
        dismissed = localStorage.getItem("pwa_hide") === "1";
        visits = (parseInt(localStorage.getItem("pwa_visits") || "0", 10) || 0) + 1;
        localStorage.setItem("pwa_visits", String(visits));
      } catch { /* 저장이 막혀 있으면 첫 방문으로 본다 */ }

      const eligible = !installed && !dismissed && visits >= 2;

      const hide = () => bar.classList.remove("on");
      xb.addEventListener("click", (e) => {
        e.stopPropagation();
        try { localStorage.setItem("pwa_hide", "1"); } catch { /* noop */ }
        hide();
        track("pwa_dismiss");
      });
      go.addEventListener("click", async (e) => {
        e.stopPropagation();
        const p = (window as unknown as { __pwaPrompt?: { prompt: () => void; userChoice: Promise<{ outcome: string }> } }).__pwaPrompt;
        if (!p) return;
        track("pwa_click");
        p.prompt();
        try {
          const r = await p.userChoice;
          track("pwa_result", { outcome: r.outcome });
          if (r.outcome === "accepted") hide();
        } catch { /* 사용자가 그냥 닫은 경우 */ }
      });
      window.addEventListener("pwa-installed", hide);

      return (lang: string) => {
        if (!eligible) return;
        const t = TXT[lang] || TXT.ko;
        const hasPrompt = !!(window as unknown as { __pwaPrompt?: unknown }).__pwaPrompt;
        /* 안드로이드에서 설치 프롬프트가 아직 안 왔으면 조용히 기다린다 */
        if (!hasPrompt && !isIOS) { hide(); return; }
        tx.textContent = isIOS ? t.ios : t.and;
        go.textContent = t.go;
        go.style.display = isIOS ? "none" : "";
        bar.classList.add("on");
      };
    })();

    /* ══════════ 상단바 「홈 추가」 버튼 (2026-10-04) ══════════
       pwabar(두 번째 방문부터 뜨는 안내 줄)와 달리 항상 보이는 입구. 설치되어 실행 중이면 숨긴다.
       · 안드로이드 Chrome 등 설치 프롬프트가 잡혀 있으면 → 바로 설치 창
       · iOS Safari / 카카오·인스타 앱 내 브라우저 → 플랫폼별 절차 안내 시트 */
    const installUi = (() => {
      type T = { lab: string; t: string; s: string; ios: string[]; and: string[]; sam: string[]; inapp: string[]; tip: string; done: string; x: string };
      const TXT: Record<string, T> = {
        ko: { lab: "홈 추가", t: "홈 화면에 AI사주랩 추가", s: "앱처럼 아이콘으로 바로 열고, 매일 아침 오늘의 기운을 확인하세요.",
          ios: ["화면 아래 <em>공유 버튼(네모에 화살표 ↑)</em>을 누릅니다", "<em>「홈 화면에 추가」</em>를 선택합니다", "오른쪽 위 <em>추가</em>를 누르면 끝"],
          and: ["<em>주소창 오른쪽 끝의 점 세 개(⋮)</em>를 누릅니다 — 주소창이 아래에 있으면 아래 오른쪽입니다", "<em>「홈 화면에 추가」</em> 또는 <em>「앱 설치」</em>를 선택합니다", "<em>추가(설치)</em>를 누르면 끝"],
          sam: ["화면 <em>아래 오른쪽 메뉴(≡)</em>를 누릅니다", "<em>「현재 페이지 추가」</em> → <em>「홈 화면」</em>을 선택합니다", "<em>추가</em>를 누르면 끝"],
          inapp: ["오른쪽 위 <em>⋮ 또는 공유</em>를 눌러 <em>「다른 브라우저로 열기」</em>(Chrome/Safari)", "브라우저에서 다시 <em>홈 추가</em>를 누릅니다", "<em>「홈 화면에 추가」</em> → 추가"],
          tip: "이미 추가하셨다면 홈 화면·앱 목록에서 <em>AI사주랩</em> 아이콘을 찾아 주세요. 메뉴에 「앱 열기」가 보이는 것도 이미 설치됐다는 뜻입니다.",
          done: "이미 홈 화면 앱으로 보고 계십니다 ✓", x: "확인" },
        en: { lab: "Add", t: "Add AIsajuLab to Home Screen", s: "Open it like an app and check today's energy every morning.",
          ios: ["Tap the <em>Share</em> button at the bottom", "Choose <em>“Add to Home Screen”</em>", "Tap <em>Add</em>"],
          and: ["Tap the <em>⋮ menu at the end of the address bar</em>", "Choose <em>“Add to Home screen”</em> or <em>“Install app”</em>", "Tap <em>Add</em>"],
          sam: ["Tap the <em>≡ menu</em> at the bottom right", "Choose <em>“Add page to”</em> → <em>“Home screen”</em>", "Tap <em>Add</em>"],
          inapp: ["Tap <em>⋮ or Share</em> → <em>“Open in browser”</em> (Chrome/Safari)", "Tap <em>Add</em> again in the browser", "<em>“Add to Home Screen”</em> → Add"],
          tip: "Already added? Look for the <em>AIsajuLab</em> icon on your home screen. “Open app” in the menu also means it is installed.",
          done: "You are already in the home-screen app ✓", x: "OK" },
      };
      const btn = document.getElementById("instbtn");
      const lab = document.getElementById("instlab");
      const sheet = document.getElementById("instsheet");
      const tEl = document.getElementById("is-t"), sEl = document.getElementById("is-s"), ol = document.getElementById("is-ol"), xEl = document.getElementById("is-x");
      if (!btn || !lab || !sheet || !tEl || !sEl || !ol || !xEl) return (_l: string) => { /* noop */ };
      const nav = navigator as Navigator & { standalone?: boolean };
      const installed = window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
      const ua = navigator.userAgent;
      const isIOS = /iphone|ipad|ipod/i.test(ua);
      const isSamsung = /SamsungBrowser/i.test(ua);
      const inApp = /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(inapp|Line\//i.test(ua);
      const close = () => { sheet.classList.remove("on"); sheet.setAttribute("aria-hidden", "true"); };
      const openGuide = (l: string) => {
        const t = TXT[l] || TXT.en;
        const how = inApp ? "inapp" : isIOS ? "ios" : isSamsung ? "samsung" : "android";
        const steps = inApp ? t.inapp : isIOS ? t.ios : isSamsung ? t.sam : t.and;
        tEl.textContent = t.t; sEl.textContent = t.s; xEl.textContent = t.x;
        ol.innerHTML = steps.map((st, i) => `<li><b>${i + 1}</b><span>${st}</span></li>`).join("")
          + `<li class="is-tip"><b>i</b><span>${t.tip}</span></li>`;
        sheet.classList.add("on"); sheet.setAttribute("aria-hidden", "false");
        track("install_guide", { how });
      };
      xEl.addEventListener("click", close);
      sheet.addEventListener("click", (e) => { if (e.target === sheet) close(); });
      btn.addEventListener("click", async () => {
        /* 이미 홈 화면 앱으로 열려 있으면 — 버튼은 두되 안내만 */
        if (installed) { showToast((TXT[LANG] || TXT.en).done); return; }
        const p = (window as unknown as { __pwaPrompt?: { prompt: () => void; userChoice: Promise<{ outcome: string }> } }).__pwaPrompt;
        if (p) {
          track("install_click", { how: "prompt" });
          p.prompt();
          try { const r = await p.userChoice; track("install_result", { outcome: r.outcome }); if (r.outcome === "accepted") showToast((TXT[LANG] || TXT.en).done); } catch { /* 닫음 */ }
          return;
        }
        openGuide(LANG);
      });
      return (l: string) => {
        lab.textContent = (TXT[l] || TXT.en).lab;
        btn.classList.add("on");   /* 항상 보인다 — 설치 여부와 상관없이 입구는 한 곳 */
      };
    })();

    /* ══════════ 후기 남기기 ══════════
       · 보낸 글은 /api/reviews 가 항상 「승인 대기」로 저장한다. 홈에 보이는 목록은
         서버(app/page.tsx)가 승인된 것만 내려보낸 것이라, 방금 쓴 글은 바로 뜨지 않는다.
         → 광고·비방 글이 홈에 즉시 노출되는 것을 막기 위한 구조이므로 임의로 바꾸지 말 것.
       · 50% 할인은 별도 쿠폰 발급 없이, 완료 안내에서 카카오톡으로 말씀해 달라고 안내한다.
       · 문구는 오늘의 기운·홈화면 안내와 같은 방식으로 5개 언어를 여기서 함께 관리한다. */
    const renderReviewForm = (() => {
      interface RvTxt {
        open: string; close: string; star: string; name: string; namePh: string;
        text: string; textPh: string; send: string; sending: string; guide: string;
        ok: string; need: string; short: string; link: string; fail: string;
      }
      const TXT: Record<string, RvTxt> = {
        ko: {
          open: "후기 남기기", close: "닫기", star: "얼마나 도움이 되셨나요?",
          name: "어떻게 불러 드릴까요?", namePh: "닉네임 또는 성함",
          text: "상담은 어떠셨나요?", textPh: "상담에서 가장 도움이 된 점을 편하게 적어 주세요.",
          send: "후기 보내기", sending: "보내는 중…",
          guide: "확인 후 게시되며, 개인정보는 적지 말아 주세요.",
          ok: "후기 감사합니다. 확인 후 게시됩니다. 다음 상담 신청 때 카카오톡으로 「후기 할인」이라고 말씀해 주시면 50% 적용해 드려요.",
          need: "성함과 후기 내용을 입력해 주세요.", short: "후기는 10자 이상 남겨 주세요.",
          link: "후기에는 링크를 넣을 수 없습니다.",
          fail: "잠시 후 다시 시도해 주세요.",
        },
        en: {
          open: "Leave a review", close: "Close", star: "How helpful was it?",
          name: "What should we call you?", namePh: "Nickname or name",
          text: "How was your consultation?", textPh: "Tell us what helped you most.",
          send: "Send review", sending: "Sending…",
          guide: "Published after a quick check. Please don't include personal details.",
          ok: "Thank you. Your review will appear after a quick check. Mention “review discount” on KakaoTalk for 50% off your next consultation.",
          need: "Please enter your name and review.", short: "Please write at least 10 characters.",
          link: "Links can't be included in a review.",
          fail: "Something went wrong. Please try again.",
        },
        ja: {
          open: "レビューを書く", close: "閉じる", star: "どのくらい役に立ちましたか?",
          name: "お名前(ニックネーム可)", namePh: "ニックネームまたはお名前",
          text: "鑑定はいかがでしたか?", textPh: "一番役に立った点をお気軽にどうぞ。",
          send: "送信する", sending: "送信中…",
          guide: "確認後に掲載されます。個人情報は書かないでください。",
          ok: "ありがとうございます。確認後に掲載されます。次回のご相談時にカカオトークで「レビュー割引」とお伝えいただくと50%割引いたします。",
          need: "お名前とレビュー内容をご入力ください。", short: "10文字以上でお願いします。",
          link: "レビューにリンクは入れられません。",
          fail: "しばらくしてからもう一度お試しください。",
        },
        zh: {
          open: "写评价", close: "关闭", star: "对您有多大帮助?",
          name: "怎么称呼您?", namePh: "昵称或姓名",
          text: "这次咨询如何?", textPh: "请写下对您帮助最大的地方。",
          send: "提交评价", sending: "提交中…",
          guide: "确认后公开，请勿填写个人信息。",
          ok: "感谢您的评价，确认后将会公开。下次咨询时在KakaoTalk上说「评价优惠」即可享5折。",
          need: "请填写姓名和评价内容。", short: "评价请至少写10个字。",
          link: "评价中不能包含链接。",
          fail: "请稍后再试。",
        },
        fr: {
          open: "Laisser un avis", close: "Fermer", star: "Cela vous a-t-il aidé ?",
          name: "Comment vous appeler ?", namePh: "Pseudo ou nom",
          text: "Comment s'est passée la consultation ?", textPh: "Dites-nous ce qui vous a le plus aidé.",
          send: "Envoyer", sending: "Envoi…",
          guide: "Publié après vérification. N'indiquez pas de données personnelles.",
          ok: "Merci ! Votre avis sera publié après vérification. Mentionnez « avis » sur KakaoTalk pour 50 % de réduction.",
          need: "Merci d'indiquer votre nom et votre avis.", short: "Merci d'écrire au moins 10 caractères.",
          link: "Les liens ne sont pas autorisés dans un avis.",
          fail: "Une erreur est survenue. Réessayez.",
        },
      };

      const openBtn = document.getElementById("rv-open") as HTMLButtonElement | null;
      const form = document.getElementById("rv-form") as HTMLFormElement | null;
      const starBox = document.getElementById("rv-stars");
      const nameEl = document.getElementById("rv-name") as HTMLInputElement | null;
      const textEl = document.getElementById("rv-text") as HTMLTextAreaElement | null;
      const sendBtn = document.getElementById("rv-send") as HTMLButtonElement | null;
      const msgEl = document.getElementById("rv-msg");
      const countEl = document.getElementById("rv-count");
      const lStar = document.getElementById("rv-l-star");
      const lName = document.getElementById("rv-l-name");
      const lText = document.getElementById("rv-l-text");
      const guideEl = document.getElementById("rv-guide");
      if (!openBtn || !form || !starBox || !nameEl || !textEl || !sendBtn || !msgEl) {
        return () => { /* 요소가 없으면 아무것도 하지 않는다 */ };
      }

      let cur: RvTxt = TXT.ko;
      let rating = 0;
      let busy = false;
      let done = false;

      const paintStars = () => {
        starBox.querySelectorAll<HTMLElement>(".rv-star").forEach(b => {
          b.classList.toggle("on", Number(b.dataset.v || "0") <= rating);
        });
      };
      const say = (kind: "ok" | "no", text: string) => {
        msgEl.textContent = text;
        msgEl.className = "rv-msg on " + (kind === "ok" ? "ok" : "no");
      };
      const clearSay = () => { msgEl.className = "rv-msg"; };

      openBtn.addEventListener("click", () => {
        if (done) return;
        const on = form.classList.toggle("on");
        openBtn.textContent = on ? cur.close : cur.open;
        if (on) {
          clearSay();
          track("review_form_open");
          form.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });

      starBox.addEventListener("click", (e) => {
        const b = (e.target as HTMLElement)?.closest?.(".rv-star") as HTMLElement | null;
        if (!b) return;
        rating = Number(b.dataset.v || "0");
        paintStars();
      });

      textEl.addEventListener("input", () => {
        if (countEl) countEl.textContent = textEl.value.length + "/400";
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (busy) return;
        const name = nameEl.value.trim();
        const content = textEl.value.trim();
        if (!name || !content) { say("no", cur.need); return; }
        if (content.length < 10) { say("no", cur.short); return; }
        /* 서버(app/api/reviews)와 같은 규칙 — 여기서 걸러야 안내 문구도 해당 언어로 나간다 */
        if (/https?:\/\/|www\.|\.com|\.net|\.kr\b/i.test(content)) { say("no", cur.link); return; }

        busy = true;
        sendBtn.disabled = true;
        sendBtn.textContent = cur.sending;
        clearSay();
        try {
          const res = await fetch("/api/reviews", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, content, rating: rating || null }),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            say("no", json?.error || cur.fail);
            return;
          }
          const sentRating = rating;
          done = true;
          form.classList.remove("on");
          form.reset();
          rating = 0; paintStars();
          if (countEl) countEl.textContent = "0/400";
          openBtn.style.display = "none";
          say("ok", cur.ok);
          track("review_submit", { rating: sentRating });
        } catch {
          say("no", cur.fail);
        } finally {
          busy = false;
          sendBtn.disabled = false;
          sendBtn.textContent = cur.send;
        }
      });

      return (lang: string) => {
        cur = TXT[lang] || TXT.ko;
        if (!done) openBtn.textContent = form.classList.contains("on") ? cur.close : cur.open;
        if (lStar) lStar.textContent = cur.star;
        if (lName) lName.textContent = cur.name;
        if (lText) lText.textContent = cur.text;
        nameEl.placeholder = cur.namePh;
        textEl.placeholder = cur.textPh;
        if (!busy) sendBtn.textContent = cur.send;
        if (guideEl) guideEl.textContent = cur.guide;
      };
    })();

    /* 순환 안내줄(cycnote)의 기준 문장. applyLang 이 언어가 바뀔 때마다 다시 채운다. */
    let cycBase = "";
    /* 언마운트 때 힌트 타이머를 멈추기 위한 고리 */
    let stopHint: () => void = () => { /* 패널이 없으면 할 일 없음 */ };

    /* ══════════ 오행 카드 상세 패널 ══════════
       카드를 누르면 ① 그 오행의 성격 ② 오늘 기운과의 관계 ③ 읽을거리·진단 버튼이 열린다.
       · ②는 매일 바뀐다 — 다시 찾아올 이유를 만드는 부분이다.
       · 문구는 전부 「좋은 하루입니다」식 방향 제시형으로만 쓴다.
         단정("~하면 안 됩니다")이나 불안을 부르는 표현, 특정 오행을 나쁘게 말하는 표현은 금지.
       · 상극은 「나쁜 관계」가 아니라 「다듬어 주는 관계」로 쓴다.
       · 일진 계산식은 renderTodayBar / 오행 앱(public/ohaeng)과 반드시 같아야 한다.
         한 곳만 고치면 홈의 오늘 기운과 값이 어긋난다. */
    const renderOhPanel = (() => {
      const KEYS = ["wood", "fire", "earth", "metal", "water"] as const;
      type ElKey = (typeof KEYS)[number];
      const HAN: Record<ElKey, string> = { wood: "木", fire: "火", earth: "土", metal: "金", water: "水" };
      const COLOR: Record<ElKey, string> = { wood: "#22A06B", fire: "#EF4444", earth: "#8B5E3C", metal: "#94A3B8", water: "#2B7FEF" };
      /* 상생: 木→火→土→金→水→木 */
      const GEN: Record<ElKey, ElKey> = { wood: "fire", fire: "earth", earth: "metal", metal: "water", water: "wood" };
      /* 상극: 木→土→水→火→金→木 */
      const CTRL: Record<ElKey, ElKey> = { wood: "earth", earth: "water", water: "fire", fire: "metal", metal: "wood" };
      type Rel = "same" | "genMe" | "meGen" | "meCtrl" | "ctrlMe";

      const NAME: Record<string, Record<ElKey, string>> = {
        ko: { wood: "목(木)", fire: "화(火)", earth: "토(土)", metal: "금(金)", water: "수(水)" },
        en: { wood: "Wood", fire: "Fire", earth: "Earth", metal: "Metal", water: "Water" },
        ja: { wood: "木", fire: "火", earth: "土", metal: "金", water: "水" },
        zh: { wood: "木", fire: "火", earth: "土", metal: "金", water: "水" },
        fr: { wood: "Bois", fire: "Feu", earth: "Terre", metal: "Métal", water: "Eau" },
      };
      /* 「이런 분들」 — 공감 한 줄. 우열을 매기지 않는다. */
      const WHO: Record<string, Record<ElKey, string>> = {
        ko: {
          wood: "“일단 시작하고 보자”가 편한 분들입니다.",
          fire: "“말로 풀어야 정리가 된다”는 분들입니다.",
          earth: "주변이 먼저 기대게 되는 분들입니다.",
          metal: "“아닌 건 아니다”가 분명한 분들입니다.",
          water: "결정 전에 끝까지 생각해 보는 분들입니다.",
        },
        en: {
          wood: "People at ease with “let's just start and see”.",
          fire: "People who sort things out by talking them through.",
          earth: "People others lean on first.",
          metal: "People clear about what they will not accept.",
          water: "People who think it all the way through before deciding.",
        },
        ja: {
          wood: "「まず始めてみよう」が楽な方です。",
          fire: "「話してこそ整理がつく」という方です。",
          earth: "周りが自然と頼ってくる方です。",
          metal: "「違うものは違う」がはっきりしている方です。",
          water: "決める前にとことん考える方です。",
        },
        zh: {
          wood: "习惯「先做了再说」的人。",
          fire: "「说出来才理得清」的人。",
          earth: "周围人会先来依靠的人。",
          metal: "「不行就是不行」很分明的人。",
          water: "决定前会想到底的人。",
        },
        fr: {
          wood: "Celles et ceux à l'aise avec « commençons, on verra ».",
          fire: "Celles et ceux qui s'éclaircissent les idées en parlant.",
          earth: "Celles et ceux sur qui l'entourage s'appuie en premier.",
          metal: "Celles et ceux qui savent dire ce qu'ils refusent.",
          water: "Celles et ceux qui réfléchissent jusqu'au bout avant de décider.",
        },
      };
      /* 오늘 기운과의 관계 — {T}=오늘 기운, {M}=내 기운. 조사 문제를 피하려 「에/에서」로 통일했다. */
      const REL: Record<string, Record<Rel, string>> = {
        ko: {
          same: "오늘은 <b>{T}</b>의 날 — {M}에 같은 기운이 겹칩니다. 밀어붙이는 힘이 세지니 속도만 한 번 살펴보세요.",
          genMe: "오늘은 <b>{T}</b>의 날 — {M}에 힘을 실어 주는 기운입니다. 배우고 채우기에 좋은 하루입니다.",
          meGen: "오늘은 <b>{T}</b>의 날 — {M}에서 내보내는 기운입니다. 표현하고 결과로 만들기에 좋은 하루입니다.",
          meCtrl: "오늘은 <b>{T}</b>의 날 — {M}에서 다루는 기운입니다. 챙기고 관리하기에 좋은 하루입니다.",
          ctrlMe: "오늘은 <b>{T}</b>의 날 — {M}에 기준을 세워 주는 기운입니다. 점검하고 정리하기에 좋은 하루입니다.",
        },
        en: {
          same: "Today is a <b>{T}</b> day — the same energy doubles up on {M}. Momentum runs high, so keep an eye on your pace.",
          genMe: "Today is a <b>{T}</b> day — it feeds {M}. A good day to learn and take things in.",
          meGen: "Today is a <b>{T}</b> day — {M} gives outward. A good day to express and to finish things.",
          meCtrl: "Today is a <b>{T}</b> day — {M} handles it. A good day to tend and manage.",
          ctrlMe: "Today is a <b>{T}</b> day — it sets a standard for {M}. A good day to review and tidy up.",
        },
        ja: {
          same: "今日は<b>{T}</b>の日 — {M}に同じ気が重なります。勢いが増す分、ペースだけ確かめてみてください。",
          genMe: "今日は<b>{T}</b>の日 — {M}に力を貸してくれる気です。学び、満たすのに良い一日です。",
          meGen: "今日は<b>{T}</b>の日 — {M}から出ていく気です。表現し、形にするのに良い一日です。",
          meCtrl: "今日は<b>{T}</b>の日 — {M}が扱う気です。整え、管理するのに良い一日です。",
          ctrlMe: "今日は<b>{T}</b>の日 — {M}に基準を与えてくれる気です。見直し、整理するのに良い一日です。",
        },
        zh: {
          same: "今天是<b>{T}</b>之日 — 与{M}同气相叠。势头会更强，留意一下节奏就好。",
          genMe: "今天是<b>{T}</b>之日 — 为{M}添力的气。适合学习与充实自己。",
          meGen: "今天是<b>{T}</b>之日 — 由{M}向外发的气。适合表达，也适合把事情做出成果。",
          meCtrl: "今天是<b>{T}</b>之日 — {M}所掌管的气。适合打理与管理。",
          ctrlMe: "今天是<b>{T}</b>之日 — 为{M}立下标准的气。适合检视与整理。",
        },
        fr: {
          same: "Aujourd'hui est un jour <b>{T}</b> — la même énergie se superpose à {M}. L'élan est fort : surveillez seulement le rythme.",
          genMe: "Aujourd'hui est un jour <b>{T}</b> — il nourrit {M}. Une bonne journée pour apprendre et se remplir.",
          meGen: "Aujourd'hui est un jour <b>{T}</b> — {M} donne vers l'extérieur. Une bonne journée pour s'exprimer et concrétiser.",
          meCtrl: "Aujourd'hui est un jour <b>{T}</b> — {M} le gère. Une bonne journée pour entretenir et organiser.",
          ctrlMe: "Aujourd'hui est un jour <b>{T}</b> — il pose un cadre pour {M}. Une bonne journée pour revoir et ranger.",
        },
      };
      const UI: Record<string, { read: string; go: string; close: string; hint: string }> = {
        ko: { read: "더 읽기 →", go: "내 오행 진단하기 →", close: "닫기", hint: "👆 궁금한 기운을 눌러 보세요" },
        en: { read: "Read more →", go: "Find my element →", close: "Close", hint: "👆 Tap an element to see more" },
        ja: { read: "もっと読む →", go: "私の五行を診断 →", close: "閉じる", hint: "👆 気になる気をタップ" },
        zh: { read: "阅读更多 →", go: "测我的五行 →", close: "关闭", hint: "👆 点一下感兴趣的五行" },
        fr: { read: "Lire la suite →", go: "Trouver mon élément →", close: "Fermer", hint: "👆 Touchez un élément" },
      };

      /* 오늘 일간의 오행 — renderTodayBar 와 같은 공식 (JDN 기반) */
      const todayEl = ((): ElKey => {
        const GAN_EL: ElKey[] = ["wood", "wood", "fire", "fire", "earth", "earth", "metal", "metal", "water", "water"];
        const dt = new Date();
        const y = dt.getFullYear(), m = dt.getMonth() + 1, d = dt.getDate();
        const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
        const jdn = d + Math.floor((153 * mm + 2) / 5) + 365 * yy
          + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
        const i = ((jdn - 11) % 60 + 60) % 60;
        return GAN_EL[i % 10];
      })();

      const relOf = (my: ElKey): Rel => {
        if (my === todayEl) return "same";
        if (GEN[todayEl] === my) return "genMe";
        if (GEN[my] === todayEl) return "meGen";
        if (CTRL[my] === todayEl) return "meCtrl";
        return "ctrlMe";
      };

      const wrap = document.getElementById("ohwrap");
      const note = document.getElementById("cycnote");
      const panel = document.getElementById("ohpanel");
      const pHan = document.getElementById("ohp-han");
      const pName = document.getElementById("ohp-name");
      const pDesc = document.getElementById("ohp-d");
      const pWho = document.getElementById("ohp-who");
      const pToday = document.getElementById("ohp-today");
      const pRead = document.getElementById("ohp-read") as HTMLAnchorElement | null;
      const pGo = document.getElementById("ohp-go");
      const pX = document.getElementById("ohp-x");
      if (!wrap || !note || !panel || !pHan || !pName || !pDesc || !pWho || !pToday || !pRead || !pGo || !pX) {
        return () => { /* 요소가 없으면 아무것도 하지 않는다 */ };
      }

      const cards = Array.from(wrap.querySelectorAll<HTMLElement>(".oh"));
      let open: ElKey | null = null;
      let lang = "ko";
      let tapped = false;
      let hintTimer: ReturnType<typeof setInterval> | null = null;

      const paint = () => {
        if (!open) return;
        const idx = KEYS.indexOf(open);
        const nm = (NAME[lang] || NAME.ko)[open];
        const ui = UI[lang] || UI.ko;
        pHan.textContent = HAN[open];
        pHan.style.background = COLOR[open];
        pName.textContent = nm;
        /* 성격 한 줄은 카드가 이미 5개 언어로 들고 있는 값을 그대로 쓴다.
           제목에 이름이 이미 있으므로 「목(木) — 」 같은 앞머리는 덜어낸다. */
        let desc = cards[idx]?.getAttribute("data-d") || "";
        for (const sep of [" — ", " - ", " · "]) {
          if (desc.startsWith(nm + sep)) { desc = desc.slice((nm + sep).length); break; }
        }
        pDesc.textContent = desc;
        pWho.textContent = (WHO[lang] || WHO.ko)[open];
        const nmOf = NAME[lang] || NAME.ko;
        pToday.innerHTML = (REL[lang] || REL.ko)[relOf(open)]
          .replace("{T}", nmOf[todayEl])
          .replace("{M}", nmOf[open]);
        pGo.textContent = ui.go;
        pRead.textContent = ui.read;
        pX.setAttribute("aria-label", ui.close);
        const href = ohaengLinks?.[open] || null;
        if (href) { pRead.href = href; pRead.hidden = false; } else { pRead.hidden = true; }
      };

      const close = () => {
        open = null;
        panel.hidden = true;
        cards.forEach(c => c.classList.remove("on"));
        wrap.classList.remove("paused");
      };

      const openCard = (key: ElKey, idx: number) => {
        if (open === key) { close(); return; }
        open = key;
        cards.forEach(c => c.classList.remove("on"));
        cards[idx]?.classList.add("on");
        wrap.classList.add("paused");
        panel.hidden = false;
        paint();
        track("ohaeng_card_open", { element: key, today: todayEl });
      };

      cards.forEach((c, i) => c.addEventListener("click", () => {
        if (!tapped) {
          tapped = true;
          if (hintTimer) { clearInterval(hintTimer); hintTimer = null; }
          note.classList.remove("hint");
          note.innerHTML = cycBase;
        }
        openCard(KEYS[i], i);
      }));
      pX.addEventListener("click", close);

      /* 카드가 눌린다는 사실을 알리는 힌트.
         새 줄을 만들면 CTA 가 아래로 밀리므로, 기존 순환 안내줄에 번갈아 띄운다. */
      let hintOn = false;
      hintTimer = setInterval(() => {
        if (tapped || open) return;
        hintOn = !hintOn;
        if (hintOn) {
          note.classList.add("hint");
          note.textContent = (UI[lang] || UI.ko).hint;
        } else {
          note.classList.remove("hint");
          note.innerHTML = cycBase;
        }
      }, 4200);
      stopHint = () => { if (hintTimer) { clearInterval(hintTimer); hintTimer = null; } };

      return (l: string) => {
        lang = l;
        /* 언어가 바뀌면 열려 있던 패널도 그 언어로 다시 그린다 */
        paint();
      };
    })();

    /* ══════════ 리포트 미리보기 뷰어 ══════════
       PPT 발표처럼 한 장씩 넘겨 본다. 다운로드는 주지 않는다.
       · 이미지는 미리 다 받지 않는다 — 현재 장과 다음 장만 가져와
         20장을 다 봐도 전송량이 1MB 를 넘지 않는다.
       · 몇 장까지 보는지 계측한다(sample_page). 이탈 지점이 곧 리포트 개선 근거다. */
    const SMP: Record<string, { n: number; pre: string; key: string }> = {
      a: { n: 20, pre: "a", key: "smpAt" },
      b: { n: 7, pre: "b", key: "smpBt" },
      c: { n: 20, pre: "c", key: "smpCt" },
    };
    const sv = document.getElementById("sv");
    const svImg = document.getElementById("sv-img") as HTMLImageElement | null;
    const svTtl = document.getElementById("sv-ttl");
    const svCnt = document.getElementById("sv-cnt");
    const svBot = document.getElementById("sv-bot");
    const svPrev = document.getElementById("sv-prev") as HTMLButtonElement | null;
    const svNext = document.getElementById("sv-next") as HTMLButtonElement | null;
    let svSet = "a";
    let svAt = 1;
    let svMax = 1;

    const svSrc = (pre: string, i: number) =>
      "/img/report-sample/" + pre + String(i).padStart(2, "0") + ".webp";

    const svDraw = () => {
      const m = SMP[svSet];
      if (!m || !svImg) return;
      svImg.src = svSrc(m.pre, svAt);
      if (svCnt) svCnt.textContent = svAt + " / " + m.n;
      if (svPrev) svPrev.disabled = svAt <= 1;
      if (svNext) svNext.disabled = svAt >= m.n;
      /* 다음 장을 미리 받아 두면 넘길 때 흰 화면이 보이지 않는다 */
      if (svAt < m.n) { const p = new Image(); p.src = svSrc(m.pre, svAt + 1); }
      if (svAt > svMax) {
        svMax = svAt;
        if (svAt === Math.ceil(m.n / 2) || svAt === m.n) {
          track("sample_page", { set: svSet, page: svAt, of: m.n });
        }
      }
    };

    const svGo = (d: number) => {
      const m = SMP[svSet];
      if (!m) return;
      const next = svAt + d;
      if (next < 1 || next > m.n) return;
      svAt = next;
      svDraw();
    };

    const svOpen = (set: string) => {
      if (!SMP[set] || !sv) return;
      svSet = set; svAt = 1; svMax = 1;
      const dict = I18N[LANG] || {};
      const t = document.querySelector('[data-i="' + SMP[set].key + '"]');
      if (svTtl) svTtl.textContent = (t && t.textContent) || "";
      if (svBot) svBot.textContent = (dict.svNote as string) || "등장인물은 가상이며, 받으시는 리포트는 본인 사주로 새로 작성됩니다";
      sv.classList.add("on");
      document.body.style.overflow = "hidden";
      svDraw();
      track("sample_open", { set });
    };

    const svClose = () => {
      if (!sv) return;
      sv.classList.remove("on");
      document.body.style.overflow = "";
      track("sample_close", { set: svSet, reached: svMax, of: SMP[svSet].n });
    };

    document.getElementById("sv-x")?.addEventListener("click", svClose);
    svPrev?.addEventListener("click", () => svGo(-1));
    svNext?.addEventListener("click", () => svGo(1));
    sv?.addEventListener("click", (e) => { if (e.target === sv) svClose(); });

    const svKey = (e: KeyboardEvent) => {
      if (!sv || !sv.classList.contains("on")) return;
      if (e.key === "Escape") svClose();
      else if (e.key === "ArrowLeft") svGo(-1);
      else if (e.key === "ArrowRight") svGo(1);
    };
    window.addEventListener("keydown", svKey);

    /* 바깥에서 「샘플 리포트 보기」로 바로 들어오는 길 (2026-10-12)
       오행 앱 결과 화면의 다리(/?sample=a&utm_source=ohaeng)가 쓴다.
       오행 완료자 73대 중 사이트 리포트·상담까지 간 기기가 3대뿐이라, 결제 전에 돈 안 드는
       한 걸음(20장 미리보기)을 먼저 보여 주려는 것. 주소의 utm 은 track() 이 그대로 집계한다. */
    try {
      const qsmp = new URLSearchParams(window.location.search).get("sample");
      if (qsmp && SMP[qsmp]) {
        window.setTimeout(() => svOpen(qsmp), 350);
      }
    } catch {}

    /* 손가락으로 넘기기 */
    let tx = 0, ty = 0;
    const stage = document.getElementById("sv-stage");
    const onTS = (e: TouchEvent) => { tx = e.changedTouches[0].clientX; ty = e.changedTouches[0].clientY; };
    const onTE = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - tx;
      const dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) svGo(dx < 0 ? 1 : -1);
    };
    stage?.addEventListener("touchstart", onTS, { passive: true });
    stage?.addEventListener("touchend", onTE, { passive: true });

    /* 저장·드래그 억제 — 완전한 차단은 불가능하지만 대부분 걸러진다 */
    sv?.addEventListener("contextmenu", (e) => e.preventDefault());
    sv?.addEventListener("dragstart", (e) => e.preventDefault());

    /* 등급 버튼이 머리줄에 들어가는지 잰다 — 로고와 오른쪽 단추 묶음이 닿으면 버튼을 접고 로고 아래 칩으로 바꾼다(.lvnarrow).
       등급·언어·글꼴·화면 폭이 바뀔 때마다 다시 잰다 */
    const fitLevel = () => {
      const tb = root.querySelector<HTMLElement>(".topbar"), logo = root.querySelector<HTMLElement>(".topbar .brand .bn"), util = root.querySelector<HTMLElement>(".topbar .util");
      if (!tb || !logo || !util) return;
      tb.classList.remove("lvnarrow");
      tb.classList.toggle("lvnarrow", logo.getBoundingClientRect().right + 6 > util.getBoundingClientRect().left);
    };
    let fitRaf = 0;
    const fitSoon = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fitLevel); };
    window.addEventListener("aisaju:level", fitSoon);
    window.addEventListener("resize", fitSoon);
    try { void document.fonts?.ready.then(fitSoon); } catch { /* 옛 브라우저 */ }

    /* 등급 표시 — /level.js 가 화면보다 늦게 실릴 수 있어, 실릴 때까지 잠깐 기다렸다가 그린다(사이트 안에서 홈으로 돌아온 경우에도 여기서 그린다) */
    let lvTries = 0, lvTimer = 0;
    const drawLevel = () => {
      window.clearInterval(lvTimer);
      const go = () => { const a = (window as unknown as { AJLevel?: { scan(l?: string): void } }).AJLevel; if (!a) return false; a.scan(LANG); return true; };
      if (!go()) lvTimer = window.setInterval(() => { if (go() || ++lvTries > 20) window.clearInterval(lvTimer); }, 150);
    };

    const applyLang = () => {
      const dict = I18N[LANG] || {};
      nodes.forEach(el => {
        const k = el.dataset.i || "";
        const v = dict[k];
        el.innerHTML = (v !== undefined && v !== "") ? v : (origin.get(el) || "");
      });
      dNodes.forEach(el => {
        const k = el.dataset.di || "";
        const v = dict[k];
        el.setAttribute("data-d", (v !== undefined && v !== "") ? v : (dOrigin.get(el) || ""));
      });
      root.querySelectorAll<HTMLElement>(".wn").forEach(el => { el.textContent = WORRY_N; });
      /* 고민 주제 롤링 — data-l-<lang> 문구로 바꿔 끼운다 (2026-10-11) */
      root.querySelectorAll<HTMLElement>("#topics [data-l-ko]").forEach(el => {
        const v = el.getAttribute("data-l-" + LANG) || el.getAttribute("data-l-ko") || "";
        el.textContent = v; el.setAttribute("lang", LANG);
      });
      const now = document.getElementById("langnow");
      if (now) now.textContent = LANGNAME[LANG];
      document.documentElement.lang = LANG;
      root.querySelectorAll<HTMLElement>("[data-setlang]").forEach(b =>
        b.classList.toggle("on", b.dataset.setlang === LANG));
      /* 순환 안내문의 기준 문장도 새 언어로 갱신한다 */
      const note = document.getElementById("cycnote");
      if (note) cycBase = note.innerHTML;
      /* 오늘의 기운 스트립도 같은 언어로 다시 그린다 */
      renderTodayBar(LANG);
      renderSeats(LANG);
      renderPwaBar(LANG); installUi(LANG);
      /* 후기 폼 문구도 같은 언어로 맞춘다 */
      renderReviewForm(LANG);
      /* 오행 카드 패널도 같은 언어로 다시 그린다 */
      renderOhPanel(LANG);
      /* 촌철활인 한마디는 한국어에서만, 다른 언어는 VOC 문구 */
      dailyWords.setLang(LANG);
      /* 머리줄 등급 버튼도 같은 언어로 (public/level.js · 2027-01-01). 언어가 바뀌면 단추 폭이 달라지므로 자리도 다시 잰다 */
      drawLevel(); fitSoon();
    };

    /* 설치 프롬프트가 화면을 그린 뒤에 도착하는 경우를 위해 한 번 더 그린다 */
    const onPwaReady = () => { renderPwaBar(LANG); installUi(LANG); };
    window.addEventListener("pwa-ready", onPwaReady);

    const setLang = (l: Lang) => {
      LANG = l;
      /* Next.js 쪽(LanguageProvider)은 raw 문자열 aisaju_lang 을 쓰므로 함께 기록한다 */
      try { localStorage.setItem(LS_KEY, JSON.stringify(l)); localStorage.setItem("aisaju_lang", l); } catch {}
      applyLang();
      track("lang_change", { lang: l });
    };

    const box = document.getElementById("langbox");
    const btn = document.getElementById("langbtn");
    const closeMenu = () => { box?.classList.remove("open"); btn?.setAttribute("aria-expanded", "false"); };
    const onDocClick = (e: Event) => { if (box && !box.contains(e.target as Node)) closeMenu(); };
    document.addEventListener("click", onDocClick);

    /* ── 샘플 뷰어 ── PDF 다운로드 대신 이미지로만 보여 준다 */
    const GAL: Record<string, { t: string; n: number; src: string[] }> = {
      report: { t: "정밀 리포트", n: 23, src: ["/img/sample/report-1.jpg", "/img/sample/report-2.jpg", "/img/sample/report-3.jpg", "/img/sample/report-4.jpg"] },
      cert:   { t: "액자용 명명서", n: 1, src: ["/img/sample/cert-1.jpg"] },
      comm:   { t: "이름 풀이서", n: 8, src: ["/img/sample/comm-1.jpg", "/img/sample/comm-2.jpg", "/img/sample/comm-3.jpg"] },
    };
    let galKey = "report", galI = 0;
    const galEl = document.getElementById("gal");
    const drawGal = () => {
      const g = GAL[galKey]; if (!g) return;
      const stage = document.getElementById("galStage");
      const im = new window.Image();
      im.src = g.src[galI]; im.alt = ""; im.draggable = false;
      if (stage) { stage.innerHTML = ""; stage.appendChild(im); }
      const tEl = document.getElementById("galT");
      const nEl = document.getElementById("galN");
      if (tEl) tEl.textContent = g.t;
      if (nEl) nEl.textContent = (galI + 1) + " / " + g.src.length + (g.n > g.src.length ? "  (전체 " + g.n + "P)" : "");
      const pB = document.getElementById("galP") as HTMLButtonElement | null;
      const nB = document.getElementById("galNx") as HTMLButtonElement | null;
      if (pB) pB.disabled = galI === 0;
      if (nB) nB.disabled = galI >= g.src.length - 1;
    };
    const openGal = (k: string) => {
      galKey = k; galI = 0;
      galEl?.classList.add("on");
      galEl?.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      drawGal(); track("naming_sample", { doc: k });
    };
    const closeGal = () => {
      galEl?.classList.remove("on");
      galEl?.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    };
    document.getElementById("galX")?.addEventListener("click", closeGal);
    document.getElementById("galP")?.addEventListener("click", () => { if (galI > 0) { galI--; drawGal(); } });
    document.getElementById("galNx")?.addEventListener("click", () => { if (galI < GAL[galKey].src.length - 1) { galI++; drawGal(); } });
    galEl?.addEventListener("click", (e) => { if (e.target === galEl) closeGal(); });
    galEl?.addEventListener("contextmenu", (e) => e.preventDefault());

    applyLang();

    /* ══════════ 공유 ══════════
       · 폰은 OS 공유 시트(카톡·문자·메모가 그대로 뜬다), 그게 없는 PC는 주소 복사로 떨어진다
       · 보내는 것은 주소 한 줄뿐이다. 제목·설명을 같이 실으면 카톡이 그냥 글로 취급해
         미리보기 카드를 만들지 않는 일이 있었다. 카드 안의 제목·그림은 app/layout.tsx 의 openGraph 가 정한다
       · 추적은 ?utm= 대신 #s 를 쓴다. # 뒤는 서버로 가지 않아 카톡 미리보기에 영향이 없고,
         들어온 브라우저에서 track() 이 읽어 「지인 소개 유입」으로 기록한 뒤 주소에서 지운다 */
    const SHARE_URL = "https://aisajulab.com/#s";
    const SHARE_L: Record<Lang, { t: string; d: string; ok: string; no: string }> = {
      ko: { t: "AI사주랩.com", d: "나의 오행 성격, 1분이면 나옵니다 — 가입 없이",
            ok: "주소를 복사했습니다. 붙여넣기로 보내세요", no: "주소: aisajulab.com" },
      en: { t: "AIsajuLab.com", d: "Your Five-Element type in one minute — no sign-up",
            ok: "Link copied. Paste it to share", no: "Link: aisajulab.com" },
      ja: { t: "AIsajuLab.com", d: "私の五行タイプ、1分でわかります — 登録不要",
            ok: "リンクをコピーしました", no: "リンク: aisajulab.com" },
      zh: { t: "AIsajuLab.com", d: "我的五行性格，1分钟出结果 — 无需注册",
            ok: "已复制链接", no: "链接: aisajulab.com" },
      fr: { t: "AIsajuLab.com", d: "Votre type des cinq éléments en une minute — sans inscription",
            ok: "Lien copié", no: "Lien : aisajulab.com" },
    };

    const toastEl = root.querySelector<HTMLElement>("#toast");
    let toastTimer = 0;
    const showToast = (msg: string) => {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add("on");
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toastEl.classList.remove("on"), 2400);
    };

    const doShare = async (from: string) => {
      track("share_click", { from });
      const L = SHARE_L[LANG] || SHARE_L.ko;
      if (typeof navigator !== "undefined" && navigator.share) {
        try {
          await navigator.share({ url: SHARE_URL });
          track("share_done", { from, how: "sheet" });
        } catch {
          /* 사용자가 공유 시트를 닫은 경우 — 아무 일도 없었던 것처럼 둔다 */
        }
        return;
      }
      try {
        await navigator.clipboard.writeText(SHARE_URL);
        showToast(L.ok);
        track("share_done", { from, how: "copy" });
      } catch {
        showToast(L.no);
      }
    };

    const onClick = (e: Event) => {
      const smp = (e.target as HTMLElement)?.closest?.("[data-smp]") as HTMLElement | null;
      if (smp) { e.preventDefault(); svOpen(smp.dataset.smp || "a"); return; }
      const t = e.target as HTMLElement;

      /* 언어 드롭다운 */
      const lb = t.closest("[data-setlang]") as HTMLElement | null;
      if (lb) { setLang(lb.dataset.setlang as Lang); closeMenu(); return; }
      if (t.closest("#langbtn")) {
        const open = box?.classList.toggle("open");
        btn?.setAttribute("aria-expanded", open ? "true" : "false");
        track("lang_click", { from: "top" });
        return;
      }

      const gb = t.closest("[data-gal]") as HTMLElement | null;
      if (gb) { openGal(gb.dataset.gal || "report"); return; }

      /* 작명 상세 펼치기 — 두 구역을 함께 여닫는다 */
      if (t.closest("#nmMore")) {
        const fold2 = document.getElementById("nmFold2");
        const fold = document.getElementById("nmFold");
        const btn = document.getElementById("nmMore");
        const open = fold?.classList.toggle("on");
        fold2?.classList.toggle("on", !!open);
        btn?.classList.toggle("on", !!open);
        btn?.setAttribute("aria-expanded", open ? "true" : "false");
        const label = btn?.querySelector("[data-i]") as HTMLElement | null;
        if (label) {
          label.dataset.i = open ? "nmLess" : "nmMore";
          label.innerHTML = (I18N[LANG] && I18N[LANG][label.dataset.i]) || label.innerHTML;
        }
        track("naming_expand", { open: !!open });
        return;
      }

      /* 읽을거리로 나가는 클릭 — 예전에는 기록이 없어 「무반응」으로 잡혔다 (2026-11-20) */
      const la = t.closest("a.lrow, a.lh-go, a.lh-all") as HTMLElement | null;
      if (la) { track("learn_click", { from: la.classList.contains("lrow") ? "hero" : la.classList.contains("lh-go") ? "block" : "all" }); return; }

      const b = t.closest("[data-go]") as HTMLElement | null;
      if (!b) return;
      const go = b.dataset.go, from = b.dataset.from || "home";
      if (b.dataset.ev === "report_open") track("report_open", { kind: "report", from });
      if (go === "kakao") { track("consult_open", { from }); window.open(KAKAO, "_blank"); }
      else if (go === "gunghap") {
        /* 서비스 카드에서 누르면 아래 궁합 블록으로 데려간다 — 상품 설명을 건너뛰지 않게 */
        track("gunghap_open", { from });
        nav.jump("gunghap");
      }
      else if (go === "consult") {
        /* data-q 가 있으면 고객유형·신청방식 두 화면을 건너뛰고 바로 신청서를 연다.
           상품과 가격을 보고 마음먹은 사람에게 다시 분류를 묻는 건 이탈 지점이다.
           item= 은 키로, price= 는 금액으로 항목을 맞춘다(관리자 추가 항목은 키가 자동 생성됨). */
        const q = b.dataset.q || "";
        track("consult_open", { from, kind: q ? "direct" : "custom" });
        window.location.href = q ? `/consult?${q}` : "/consult";
      }
      else if (go === "ask") {
        /* 무료 1문 1답 — 홈 첫 화면의 유일한 채움 버튼. 마감돼도 /ask 로 보내 「내일 다시 · 9,900원」 안내를 보게 한다 */
        track("ask_click", { from, seats: Number(document.getElementById("seats")?.dataset.seats ?? -1) });
        window.location.href = "/ask?utm=home_ask";
      }
      else if (go === "reviews") {
        track("owner_click", { from });
        document.getElementById("rv-list")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      else if (go === "ohaeng") { track("svc_click", { to: "ohaeng", from }); window.location.href = "/ohaeng/"; }
      else if (go === "chadd") { track("channel_add_click", { from }); /* 링크는 새 탭으로 그대로 열린다 */ }
      else if (go === "nav") { nav.go(b.dataset.to || "", from); }   /* v7: 바로가기·전체 메뉴·결과 카드 버튼 */
      else if (go === "menu") { track("menu_click", { from }); nav.open(); }   /* v7: 마이페이지 대신 전체 메뉴 */
      else if (go === "today")  { track("svc_click", { to: "today", from });  window.location.href = "/ohaeng/#today"; }
      else if (go === "match")  { track("svc_click", { to: "match", from });  window.location.href = "/ohaeng/#match"; }
      else if (go === "report") { track("svc_click", { to: "report", from }); window.location.href = "/ohaeng/#report"; }
      else if (go === "naming") {
        track("svc_click", { to: "naming", from });
        nav.jump("naming");
      }
      else if (go === "share") { void doShare(from); }
      else if (go === "top") { window.scrollTo({ top: 0, behavior: "smooth" }); }
    };
    /* v7 — 바로가기 6칸·전체 메뉴(≡)의 이동과 기록 (lib/home-nav) */
    const nav = mountHomeNav(root as HTMLElement, track, { kakaoUrl: KAKAO });
    root.addEventListener("click", onClick);

    return () => {
      root.removeEventListener("click", onClick);
      document.removeEventListener("click", onDocClick);
      window.removeEventListener("pwa-ready", onPwaReady);
      window.clearInterval(lvTimer);
      cancelAnimationFrame(fitRaf);
      window.removeEventListener("aisaju:level", fitSoon);
      window.removeEventListener("resize", fitSoon);
      dailyWords.destroy();
      talkRoll.destroy();
      if (tkTimer) clearInterval(tkTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", dwell);
      secIo?.disconnect();
      nav.destroy();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("keydown", svKey);
      stage?.removeEventListener("touchstart", onTS);
      stage?.removeEventListener("touchend", onTE);
      document.body.style.overflow = "";
      stopHint();
    };
  }, []);

  /* v7 — 게시 중인 고민 주제 수. 주제를 못 읽은 경우에만 기본값 */
  const topicN = topics && topics.length ? topics.length : 44;

  return (
    <div className="v6">
      <style dangerouslySetInnerHTML={{ __html: CSS + WORDS_CSS + TALK_CSS + NAV_CSS }} />
      <div
        dangerouslySetInnerHTML={{
          __html: HTML
            /* 촌철활인이 있으면 상단 VOC 문구는 숨겨 두고(한국어 외 언어에서 다시 보임) 그 자리에 한마디를 넣는다 */
            .replace('<div class="voc top" data-i="voc">', words && words.length ? '<div class="voc top" data-i="voc" hidden>' : '<div class="voc top" data-i="voc">')
            .replace("<!--OPEN_RIBBON-->", openEvent ? OPEN_RIBBON_HTML : "")
            .replace("<!--WORDS_SLOT-->", wordsBlockHtml(words))
            .replace("<!--TOPICS_SLOT-->", topicsBlockHtml(topics))
            .replace("<!--TALK_SLOT-->", talkBlockHtml(talk))
            .replace("<!--LEARN_ROW-->", learnRowHtml(learn))
            .replace("<!--LEARN_SLOT-->", learnBlockHtml(learn))
            .replace("<!--REVIEWS_SLOT-->", reviewsBlockHtml(reviews))
            /* v7 — 바로가기 6칸 · 전체 메뉴(lib/home-nav), 그리고 고민 개수(관리자에서 주제를 늘리면 같이 바뀐다) */
            .replace("<!--QUICK_SLOT-->", quickBlockHtml(topicN))
            .replace("<!--NAVSHEET_SLOT-->", navSheetHtml(topicN))
            .split("<!--TOPIC_N-->").join(String(topicN)),
        }}
      />
    </div>
  );
}
