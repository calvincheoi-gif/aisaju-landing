/**
 * 「2027 붉은 양의 해 맞이 — AI사주랩 새 단장」 이벤트 (2026-12-31 소장님 결정: 지금 바로 시작).
 *
 * 무엇을 알리나: 사이트가 「유료 판매 창구」에서 「무료·소통 채널」로 바뀌었다는 것.
 *   · AI로 보는 것은 무료(주역 카드는 누구나, 한 장 요약·AI 오행 해설은 카톡 채널 친구)
 *   · 소장 감수 리포트는 먼저 받고 복채는 마음 가는 만큼 — 2단계(회원·감수 요청권)와 함께 연다
 *
 * 화면에 놓는 것(모두 이 파일의 기간을 본다):
 *   · 홈 맨 위 띠 한 줄          components/HomeV6.tsx 의 <!--OPEN_RIBBON-->
 *   · 홈 팝업의 머리말·한 줄      components/newyear/NySeasonPopup.tsx
 *   · 이용 안내의 「새 단장」 칸   app/guide/page.tsx (#open)
 * 끄려면 until 을 지난 날짜로 바꾸거나 on 을 false 로.
 */
import { kstDay } from "@/lib/newyear/season";

export const OPEN_EVENT = {
  key: "open2027",
  on: true,
  /** 이 날(한국 날짜)까지 띠·팝업 문구를 보인다 — 설 연휴 끝 */
  until: "2027-02-09",
  /** 띠를 누르면 가는 곳 */
  guideHref: "/guide?utm=ribbon#open",
} as const;

export const openEventOn = (d = new Date()): boolean => OPEN_EVENT.on && kstDay(d) <= OPEN_EVENT.until;
