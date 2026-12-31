"use client";

import { useEffect, useState } from "react";
import { won, type Product } from "@/lib/newyear/catalog";
import { isMemberFreeProduct, MEMBER_LABEL, strikeOn } from "@/lib/newyear/member-offer";

/**
 * 2027 새해운 — 값 표기 한 곳.
 *   멤버 무료 상품(토정·사주 한 장) : 「990원(사선) 멤버 무료」 — 사선은 member-offer.ts 의 STRIKE_UNTIL 까지만 보인다
 *   후불 상세본(토정 상세 · 프리미엄) : 「후불 · 복채 자율」 — 제안 복채(2,990원 · 19,900원)는 설명 줄에
 *   그 밖의 상품                    : 값 그대로(무료)
 * 목록·신청서·주문 화면이 모두 이 부품을 쓴다 — 표기를 바꾸려면 여기만 고친다.
 */
export function useStrike(): boolean {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(strikeOn()), []);
  return on;
}

export default function NyPrice({ p, className }: { p: Product; className?: string }) {
  const strike = useStrike();
  /* 후불 상세본(2026-12-31~): 받는 값이 아니라 「후불 · 복채 자율」 — 제안 복채는 상품 설명 줄에 적는다 */
  if (p.pay === "after") return <span className={className}>후불 · 복채 자율</span>;
  if (!isMemberFreeProduct(p)) return <span className={className}>{won(p.price)}</span>;
  return (
    <span className={className}>
      {strike && <s className="mr-1 font-semibold opacity-55">{won(p.price)}</s>}
      {MEMBER_LABEL}
    </span>
  );
}
