/**
 * 등급 표시 — 이름 · 순서 · 문구 한 곳 (2027-01-01 소장님 결정: 1안 「손님 → 친구 → 회원 → 단골 · 지인은 표식」)
 *
 * 등급 자체(조건·혜택)는 2026-12-31에 정한 그대로다 — 이 파일은 그것을 「보이게」 하는 말만 갖는다.
 *   손님   아무 조건 없음
 *   친구   카카오톡 채널 친구 — AI 한 장·해설 무료            (알아보는 곳: public/member.js)
 *   회원   이름·연락처 가입 + 서로 다른 날 2번 방문 — 소장 감수 요청권  (lib/hub/policy.ts)
 *   단골   상담·리포트 고객 — 30% 할인 + 방문 조건 없이 요청
 *   지인   소장님 초대 주소로 가입 — 사다리의 한 칸이 아니라 「표식」이다(방문 조건 없이 요청, 먼저 처리)
 *
 * 화면에는 「가장 높은 등급 하나」만 보인다. 채널 추가와 가입은 따로 움직이므로(회원인데 채널 친구가 아닐 수 있다)
 * 조건은 내 현황(/me)의 체크 목록으로 따로 보여 준다 — components/hub/LevelCard.tsx
 *
 * 이름을 바꾸려면 이 파일의 LEVEL_TEXT 만 고친다.
 *   · 홈 머리줄 칩 · 인사 띠 · 「친구가 되셨어요」 알림  → app/layout.tsx 가 window.AJ_LEVELS 로 실어 주고 public/level.js 가 그린다
 *   · 내 현황의 등급 카드 · 등급표                      → lib/hub/i18n.ts 가 여기 이름을 가져다 쓴다
 * 문구 안의 {name} {lv} {got} {need} 는 그리는 쪽이 채운다(그래서 값은 모두 글자뿐이다 — 함수는 브라우저로 실어 보낼 수 없다).
 */
import type { Lang } from "@/lib/i18n";
import type { HubTier } from "./policy";

/** pre = 가입은 했지만 방문 도장이 모자란 상태(회원 준비) */
export type LevelKey = "guest" | "friend" | "pre" | "member" | "acq" | "regular";
/** 화면에 그리는 사다리 4칸 */
export type LadderKey = "guest" | "friend" | "member" | "regular";
export const LADDER: LadderKey[] = ["guest", "friend", "member", "regular"];
/** 각 등급이 사다리의 어느 칸에 서는가 — 회원 준비·지인은 「회원」 칸 */
export const LADDER_AT: Record<LevelKey, LadderKey> = { guest: "guest", friend: "friend", pre: "member", member: "member", acq: "member", regular: "regular" };

export interface LevelInput { channel: boolean; joined?: boolean; tier?: HubTier; visitOk?: boolean }
/** 지금 등급 — 같은 규칙이 public/level.js 에도 있다(빌드를 거치지 않는 파일이라). 고칠 때는 두 곳을 같이 고친다 */
export function levelOf(i: LevelInput): LevelKey {
  if (i.joined) {
    if (i.tier === "regular") return "regular";
    if (i.tier === "acq") return "acq";
    return i.visitOk ? "member" : "pre";
  }
  return i.channel ? "friend" : "guest";
}

export interface LevelText {
  name: Record<LevelKey, string>;
  /** 머리줄 칩 — 등급 이름 옆의 한마디 */
  chip: { guest: string; friend: string; pre: string; named: string; aria: string };
  /** 인사 띠(public/visitor.js) — 손님은 예전 인사 그대로라 여기 없다.
   *  today · todayLong = 등급 인사 뒤에 붙는 「오늘 방문자 수」(2027-01-02). 자리가 되면 긴 말, 좁으면 짧은 말 — 고르는 일은 visitor.js */
  greet: { friend: string; pre: string; member: string; acq: string; regular: string; today: string; todayLong: string };
  /** 채널 친구가 된 순간의 알림 */
  toast: { friendTitle: string; friendSub: string; go: string; close: string };
}

export const LEVEL_TEXT: Record<Lang, LevelText> = {
  ko: {
    name: { guest: "손님", friend: "친구", pre: "회원 준비", member: "회원", acq: "지인", regular: "단골" },
    chip: { guest: "혜택 보기", friend: "AI 한 장 무료", pre: "도장 {got}/{need}", named: "{name}님", aria: "내 등급 {lv} — 내 현황 보기" },
    greet: {
      friend: "채널 {lv}님, 어서 오세요 · AI 한 장 무료",
      pre: "{name}님, 어서 오세요 · 방문 도장 {got}/{need}",
      member: "{name}님, 다시 오셨네요 · {lv}",
      acq: "{name}님, 어서 오세요 · {lv}",
      regular: "{name}님, 다시 오셨네요 · {lv}",
      today: "오늘 {n}명 방문",
      todayLong: "오늘 {n}명이 함께했어요",
    },
    toast: { friendTitle: "채널 친구가 되셨어요", friendSub: "AI 한 장 요약 · 오행 해설이 무료로 열렸습니다", go: "내 현황", close: "닫기" },
  },
  en: {
    name: { guest: "Visitor", friend: "Friend", pre: "Member soon", member: "Member", acq: "Invited", regular: "Regular" },
    chip: { guest: "See perks", friend: "AI free", pre: "{got}/{need}", named: "{name}", aria: "My tier: {lv} — open my status" },
    greet: {
      friend: "Welcome back, friend · AI readings free",
      pre: "Welcome, {name} · stamps {got}/{need}",
      member: "Welcome back, {name} · {lv}",
      acq: "Welcome, {name} · {lv}",
      regular: "Welcome back, {name} · {lv}",
      today: "{n} today",
      todayLong: "{n} here today",
    },
    toast: { friendTitle: "You're a channel friend now", friendSub: "AI one-page readings and the element reading are free", go: "My status", close: "Close" },
  },
  ja: {
    name: { guest: "訪問者", friend: "友だち", pre: "会員準備中", member: "会員", acq: "ご招待", regular: "常連" },
    chip: { guest: "特典を見る", friend: "AI一枚 無料", pre: "{got}/{need}", named: "{name}さん", aria: "現在の等級 {lv} — マイ状況を見る" },
    greet: {
      friend: "{lv}さん、ようこそ · AI一枚 無料",
      pre: "{name}さん、ようこそ · スタンプ {got}/{need}",
      member: "{name}さん、おかえりなさい · {lv}",
      acq: "{name}さん、ようこそ · {lv}",
      regular: "{name}さん、おかえりなさい · {lv}",
      today: "本日 {n}人",
      todayLong: "本日 {n}人が来訪",
    },
    toast: { friendTitle: "チャンネルの友だちになりました", friendSub: "AI一枚要約と五行解説が無料になりました", go: "マイ状況", close: "閉じる" },
  },
  zh: {
    name: { guest: "访客", friend: "好友", pre: "准会员", member: "会员", acq: "受邀", regular: "老客户" },
    chip: { guest: "查看权益", friend: "AI 一页免费", pre: "{got}/{need}", named: "{name}", aria: "当前等级 {lv} — 查看我的状态" },
    greet: {
      friend: "频道{lv}，欢迎回来 · AI 一页免费",
      pre: "{name}，欢迎 · 印章 {got}/{need}",
      member: "{name}，欢迎回来 · {lv}",
      acq: "{name}，欢迎 · {lv}",
      regular: "{name}，欢迎回来 · {lv}",
      today: "今日 {n} 人",
      todayLong: "今日已有 {n} 人到访",
    },
    toast: { friendTitle: "您已成为频道好友", friendSub: "AI 一页摘要与五行解读已免费开放", go: "我的状态", close: "关闭" },
  },
  fr: {
    name: { guest: "Visiteur", friend: "Ami", pre: "Bientôt membre", member: "Membre", acq: "Invité", regular: "Habitué" },
    chip: { guest: "Avantages", friend: "IA offerte", pre: "{got}/{need}", named: "{name}", aria: "Mon niveau : {lv} — voir mon statut" },
    greet: {
      friend: "Bienvenue · lectures IA offertes",
      pre: "Bienvenue, {name} · tampons {got}/{need}",
      member: "Bon retour, {name} · {lv}",
      acq: "Bienvenue, {name} · {lv}",
      regular: "Bon retour, {name} · {lv}",
      today: "{n} aujourd'hui",
      todayLong: "{n} en visite aujourd'hui",
    },
    toast: { friendTitle: "Vous êtes ami de la chaîne", friendSub: "Résumés IA et lecture des cinq phases offerts", go: "Mon statut", close: "Fermer" },
  },
};

export const levelText = (lang: Lang): LevelText => LEVEL_TEXT[lang] ?? LEVEL_TEXT.ko;
/** 회원 등급(member·acq·regular)의 이름 — lib/hub/i18n.ts 의 tier 칸이 이것을 쓴다 */
export const tierNames = (lang: Lang): Record<HubTier, string> => {
  const n = levelText(lang).name;
  return { member: n.member, acq: n.acq, regular: n.regular };
};
