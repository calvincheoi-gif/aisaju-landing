/**
 * 회원 · 방문 도장 · 감수 요청권 · 후불 복채 — 정책값 한 곳 (2026-12-31 소장님 결정, 2단계).
 *
 * 등급 (아래로 갈수록 소장님 시간을 먼저 쓴다)
 *   방문자   누구나 무료인 것
 *   멤버     카톡 채널 친구 — AI 한 장·해설 무료 (public/member.js · lib/newyear/member-offer.ts)
 *   회원     이름·연락처로 가입 + 서로 다른 날 2번 방문 → 소장 감수 요청권, 복채는 받아 본 뒤 자율
 *   지인·단골 소장님이 준 초대 주소로 가입했거나 관리 화면에서 지정 — 방문 조건 없이 요청, 먼저 처리
 *
 * 감수 리포트 3종은 모두 「먼저 받고, 복채는 마음 가는 만큼」이다. 상담은 예전처럼 따로 받는다.
 * 숫자를 바꾸려면 이 파일(또는 환경변수)만 고친다 — 화면 문구도 이 값을 읽는다.
 */
export type HubTier = "member" | "acq" | "regular";
export const TIER_LABEL: Record<HubTier, string> = { member: "회원", acq: "지인", regular: "단골" };

/** 감수 리포트 종류 — 장부(hub_review_requests)의 kind 값. ny: 새해운 상세본 · cs: 상담 신청서의 입문 리포트 */
export type ReviewKind = "ny:tojeong-detail" | "ny:saju-premium" | "cs:reportOnly";
export const REVIEW_KINDS: Record<ReviewKind, { name: string; suggest: number; lead: string }> = {
  "ny:tojeong-detail": { name: "토정비결 상세본", suggest: 2990, lead: "영업일 2일 이내" },
  "ny:saju-premium": { name: "사주명리 2027 새해운 프리미엄", suggest: 19900, lead: "영업일 2일 이내" },
  "cs:reportOnly": { name: "개인 종합 입문 리포트", suggest: 9900, lead: "3일 이내" },
};

const num = (v: string | undefined, d: number) => {
  if (v === undefined || v.trim() === "") return d;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : d;
};

/** 화면 문구가 쓰는 기본값 — 환경변수로 덮어쓰면 문구와 어긋나므로 급할 때만 쓴다 */
export const HUB_DEFAULT = {
  /** 요청권이 열리는 방문 일수(가입한 날 포함, 서로 다른 날) */
  visitDays: 2,
  /** 감수 요청 하루 한도 — 3종 합산, 한국 날짜 0시에 다시 열린다 */
  dailyMax: 4,
  /** 한 사람이 한 달에 낼 수 있는 감수 요청 수 */
  monthly: { member: 1, acq: 2, regular: 2 } as Record<HubTier, number>,
} as const;

/** 서버에서만 부른다(환경변수) */
export function hubLimits() {
  return {
    enabled: process.env.HUB_REVIEW !== "0",                                   // 감수 요청 받기를 잠깐 멈출 때 HUB_REVIEW=0
    visitDays: num(process.env.HUB_VISIT_DAYS, HUB_DEFAULT.visitDays),
    dailyMax: num(process.env.HUB_REVIEW_DAILY_MAX, HUB_DEFAULT.dailyMax),
    monthly: HUB_DEFAULT.monthly,
  };
}

/** 복채 — 0원부터. 터무니없는 값만 막는다 */
export const TIP_MAX = 3_000_000;
