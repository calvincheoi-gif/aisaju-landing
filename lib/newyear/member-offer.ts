/**
 * 2027 새해운 — 「멤버 무료」 정책.
 * (2026-12-31 소장님 결정: AI가 써 주는 것은 멤버에게 무료, 소장님 손을 거친 리포트·상담만 유료)
 *
 * 멤버 = 카카오톡 채널 친구. 브라우저에서 알아보는 방식은 public/member.js 에 있다.
 * 대상  = catalog.ts 에서 memberFree 가 붙은 상품(토정비결 한 장 · 사주명리 한 장).
 *         감수가 들어가는 상세본(2,990원 · 19,900원)은 넣지 않는다.
 * 990원은 없어지지 않는다 — 채널을 추가하지 않은 분, 같은 상품을 한 번 더 받는 분의 값으로 남는다.
 *
 * 이 파일(과 환경변수)만 고치면 되는 것
 *   · 무료로 여는 장수 — 한 기기에서 상품마다 몇 장   → MEMBER_FREE_PER_DEVICE (기본 5 · 가족·친구 것까지, 2026-12-31 소장님 결정)
 *       화면·이용 안내의 「5장」 문구가 이 값을 그대로 쓴다. 급히 줄이거나 늘릴 때만 NY_MEMBER_FREE_PER_DEVICE 로 덮어쓴다(그때는 문구와 어긋난다)
 *   · 하루 전체 한도(AI 비용 상한)                      → NY_MEMBER_FREE_DAILY_MAX  (기본 30, 한 장 1건 ≈ 20~40원)
 *   · 멤버 무료를 잠깐 끄기                             → NY_MEMBER_FREE=0
 *   · 「990원」 사선 표기를 언제까지 보일지              → STRIKE_UNTIL
 */
import type { Product } from "./catalog";
import { kstDay, SEASON } from "./season";

/* 화면에서는 「멤버」를 「친구(카톡 채널 친구)」로 부른다 — 「회원」과 같은 말이라 헷갈렸다(2027-01-01 등급 이름 1안). 코드 안의 이름은 그대로 둔다 */
export const MEMBER_LABEL = "친구 무료";
export const MEMBER_WHO = "카톡 채널 친구";
/** 한 기기에서 상품마다 무료로 받는 장수 — 본인 것과 가족·친구 것까지 */
export const MEMBER_FREE_PER_DEVICE = 5;

/** 「990원 → 멤버 무료」처럼 정가에 사선을 긋는 표기는 이 날(한국 날짜)까지. 지나면 사선 없이 「멤버 무료」만 보인다 */
export const STRIKE_UNTIL: string = SEASON.end;

export const strikeOn = (d = new Date()): boolean => kstDay(d) <= STRIKE_UNTIL;

/** 멤버에게 무료로 여는 상품인가 */
export const isMemberFreeProduct = (p: Pick<Product, "memberFree" | "pay" | "review">): boolean =>
  !!p.memberFree && p.pay === "claim" && !p.review;

/**
 * 멤버 무료로 열린 주문인가 — 한 장(claim) 상품인데 결제 상태가 「무료(none)」인 것.
 * 표(newyear_orders)에 칸을 더하지 않고 이 조합으로 구분한다(값 990원 → 0원으로 바뀌어 저장된다).
 */
export const isMemberFreeOrder = (p: Pick<Product, "pay">, paymentStatus: string): boolean =>
  p.pay === "claim" && paymentStatus === "none";

/** 한도 — 서버에서만 부른다(환경변수) */
export function memberLimits(): { enabled: boolean; perDevice: number; dailyMax: number } {
  const num = (v: string | undefined, d: number) => {
    if (v === undefined || v.trim() === "") return d;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : d;
  };
  return {
    enabled: process.env.NY_MEMBER_FREE !== "0",
    perDevice: num(process.env.NY_MEMBER_FREE_PER_DEVICE, MEMBER_FREE_PER_DEVICE),
    dailyMax: num(process.env.NY_MEMBER_FREE_DAILY_MAX, 30),
  };
}
