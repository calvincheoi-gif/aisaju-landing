/** 회원·감수 요청 장부 — 표 모양 (supabase/migrations/20261231_hub.sql) */
import type { HubTier, ReviewKind } from "./policy";

export interface HubMember {
  id: string;
  created_at: string;
  updated_at: string;
  name: string;
  /** 국내는 숫자만(01012345678), 해외는 +국가번호부터(+15125551234) */
  phone: string;
  tier: HubTier;
  invite_code: string | null;
  /** 가입한 날 · 마지막으로 온 날 (한국 날짜 YYYY-MM-DD) */
  first_day: string;
  last_day: string;
  /** 서로 다른 날 방문한 수(가입일 포함) */
  visit_days: number;
  /** 카톡 채널 친구로 알려진 브라우저에서 가입·방문했는가(참고용) */
  channel: boolean;
  note: string | null;
}

export interface HubInvite {
  code: string;
  label: string | null;
  tier: Exclude<HubTier, "member">;
  max_uses: number;
  used: number;
  created_at: string;
  expires_at: string | null;
}

/** 감수 요청 장부 한 줄 — 하루 한도·한 달 한도·복채 기록이 모두 여기서 나온다 */
export interface HubRequest {
  id: string;
  created_at: string;
  /** 요청한 날 (한국 날짜) */
  day_kst: string;
  member_id: string | null;
  kind: ReviewKind;
  /** 접수번호 — 새해운 NY-…, 상담 신청서 CS-… */
  ref_no: string;
  name: string | null;
  /** 요청할 때 보여 준 제안 복채(원) — 복채 칸의 기준값이자, 나중에 「제안 대비 실제 복채」를 보는 값 */
  suggest: number | null;
  status: "open" | "cancelled";
  /** 복채: none 아직 · zero 「이번엔 마음만」 · claimed 보냈다고 알림 · confirmed 소장님 확인 */
  tip_state: "none" | "zero" | "claimed" | "confirmed";
  tip_amount: number | null;
  tip_payer: string | null;
  tip_at: string | null;
}

/** 브라우저에 알려 주는 내 상태 — 연락처·이름 전체는 돌려주지 않는다 */
export interface HubState {
  joined: boolean;
  /** 이름 첫 글자 + ○ (예: 최○○) */
  nameMasked?: string;
  tier?: HubTier;
  visitDays?: number;
  /** 요청권이 열리는 방문 일수 */
  need: number;
  /** 방문 조건을 채웠는가(지인·단골은 처음부터) */
  visitOk?: boolean;
  monthUsed?: number;
  monthQuota?: number;
  /** 오늘 받은 감수 요청 수 / 하루 한도 */
  todayUsed: number;
  todayMax: number;
  /** 지금 감수 요청을 낼 수 있는가 · 안 되면 이유 */
  canRequest: boolean;
  reason?: "off" | "join" | "visit" | "month" | "today";
}
