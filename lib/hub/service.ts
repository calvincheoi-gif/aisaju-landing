/**
 * 회원 · 방문 도장 · 감수 요청권 · 후불 복채 — 흐름 (서버 전용)
 *
 *   join        이름·연락처로 가입(같은 연락처·같은 이름이면 이 기기를 그 회원에 잇는다). 초대 주소로 왔으면 지인·단골.
 *   withdraw    탈퇴 — 회원 정보(이름·연락처)와 기기 연결을 지운다.
 *   stateFor    내 상태를 돌려주며, 오늘 처음 온 것이면 방문 도장을 하나 찍는다.
 *   reserve     감수 요청 한 건을 장부에 올린다 — 자격·한 달 한도·하루 한도를 여기서 본다.
 *   tip         복채를 보냈다고 알린다(0원 = 「이번엔 마음만」).
 *   admin*      등급 바꾸기 · 초대 주소 만들기 · 복채 확인 · 요청 취소
 *
 * 누가 회원인지는 브라우저의 쿠키(aj_hub, 서버만 읽는다)로 안다. 쿠키 값의 SHA-256만 표에 둔다.
 * 비밀번호·문자 인증이 없는 가벼운 가입이다 — 그래서 내 상태 말고는 아무것도 돌려주지 않는다(연락처·신청 내용 없음).
 */
import { createHash, randomBytes, randomUUID } from "crypto";
import { kstDay } from "@/lib/newyear/season";
import { hubLimits, REVIEW_KINDS, TIP_MAX, type HubTier, type ReviewKind } from "./policy";
import {
  bumpInvite, countMemberRequestsSince, countMembersSince, countRequestsOn, deleteMember, getInvite, insertInvite, insertMember, insertRequest, isRegularPhone,
  linkDevice, listInvites, listMembers, listRequests, memberById, memberByPhone, memberByToken, requestByRef, unlinkDevice, updateMember, updateRequest,
} from "./store";
import type { HubInvite, HubMember, HubRequest, HubState } from "./types";

export class HubError extends Error {
  constructor(message: string, public status = 400, public code = "invalid") { super(message); }
}

export const HUB_COOKIE = "aj_hub";
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const newToken = () => randomBytes(24).toString("hex");
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const monthStart = (day: string) => `${day.slice(0, 8)}01`;
const mask = (name: string) => (name ? name[0] + "○".repeat(Math.min(2, Math.max(1, [...name].length - 1))) : "");

/** 휴대폰 번호 — 국내는 숫자만 남겨 01x… 10~11자리, 해외는 + 로 시작하는 8~15자리(+국가번호부터) */
export function normPhone(v: unknown): string | null {
  const raw = String(v ?? "").trim();
  const d = raw.replace(/\D/g, "");
  if (raw.startsWith("+") && !d.startsWith("82")) return d.length >= 8 && d.length <= 15 ? `+${d}` : null;
  const k = d.replace(/^82/, "0");
  return /^01[016789]\d{7,8}$/.test(k) ? k : null;
}
/** 같은 사람이 적은 이름인가 — 띄어쓰기·대소문자는 가리지 않는다 */
const sameName = (a: string, b: string) => a.replace(/\s+/g, "").toLowerCase() === b.replace(/\s+/g, "").toLowerCase();
/** 10분 안에 새 가입이 이만큼 몰리면 잠시 멈춘다(자동 가입 걸러내기 — 평소에는 닿지 않는 값) */
const JOIN_BURST = 30;

async function memberOf(token: string | null | undefined): Promise<HubMember | null> {
  if (!token || !/^[0-9a-f]{32,64}$/.test(token)) return null;
  return memberByToken(hashToken(token));
}

/** 오늘 처음 온 것이면 방문 도장을 찍는다 */
async function touch(m: HubMember, channel?: boolean): Promise<HubMember> {
  const today = kstDay();
  const patch: Partial<HubMember> = {};
  if (m.last_day < today) { patch.last_day = today; patch.visit_days = m.visit_days + 1; }
  if (channel && !m.channel) patch.channel = true;
  return Object.keys(patch).length ? updateMember(m.id, patch) : m;
}

async function buildState(m: HubMember | null): Promise<HubState> {
  const lim = hubLimits();
  const today = kstDay();
  const todayUsed = await countRequestsOn(today);
  const base = { need: lim.visitDays, todayUsed, todayMax: lim.dailyMax };
  if (!lim.enabled) return { ...base, joined: !!m, canRequest: false, reason: "off" };
  if (!m) return { ...base, joined: false, canRequest: false, reason: "join" };
  const visitOk = m.tier !== "member" || m.visit_days >= lim.visitDays;
  const monthUsed = await countMemberRequestsSince(m.id, monthStart(today));
  const monthQuota = lim.monthly[m.tier];
  const reason = !visitOk ? "visit" : monthUsed >= monthQuota ? "month" : todayUsed >= lim.dailyMax ? "today" : undefined;
  return { ...base, joined: true, nameMasked: mask(m.name), tier: m.tier, visitDays: m.visit_days, visitOk, monthUsed, monthQuota, canRequest: !reason, reason };
}

export async function stateFor(token: string | null | undefined, opts: { channel?: boolean } = {}): Promise<HubState> {
  let m = await memberOf(token);
  if (m) m = await touch(m, opts.channel);
  return buildState(m);
}

/** 초대 주소의 등급 — 쓸 수 있는 주소가 아니면 null */
async function inviteTier(code: string | undefined): Promise<{ inv: HubInvite; tier: Exclude<HubTier, "member"> } | null> {
  const c = clip(code, 24);
  if (!c) return null;
  const inv = await getInvite(c);
  if (!inv || inv.used >= inv.max_uses || (inv.expires_at && inv.expires_at < new Date().toISOString())) return null;
  return { inv, tier: inv.tier };
}
const RANK: Record<HubTier, number> = { member: 0, acq: 1, regular: 2 };

export interface JoinInput { name?: string; phone?: string; agree?: boolean; invite?: string; channel?: boolean }

/** 가입 — 돌려주는 token 을 쿠키에 심는다 */
export async function join(input: JoinInput, token?: string | null): Promise<{ state: HubState; token: string; isNew: boolean; inviteApplied: boolean }> {
  const name = clip(input.name, 20), phone = normPhone(input.phone);
  if ([...name].length < 2) throw new HubError("이름을 두 글자 이상 적어 주세요.", 400, "name_short");
  if (!phone) throw new HubError("휴대폰 번호를 확인해 주세요. 예: 010-1234-5678 (해외 번호는 +국가번호부터)", 400, "phone");
  if (!input.agree) throw new HubError("개인정보 수집·이용에 동의해 주세요.", 400, "agree");
  const today = kstDay();
  const invited = await inviteTier(input.invite);
  let m = await memberByPhone(phone);
  const isNew = !m;
  let inviteApplied = false;
  if (!m) {
    if ((await countMembersSince(new Date(Date.now() - 10 * 60_000).toISOString())) >= JOIN_BURST) throw new HubError("지금 가입이 몰리고 있습니다. 잠시 뒤 다시 시도해 주세요.", 429, "busy");
    let tier: HubTier = (await isRegularPhone(phone)) ? "regular" : "member";      // 관리 화면의 단골 표에 있는 번호는 처음부터 단골
    if (invited && RANK[invited.tier] > RANK[tier]) { tier = invited.tier; inviteApplied = true; }
    const ts = new Date().toISOString();
    m = await insertMember({
      id: randomUUID(), created_at: ts, updated_at: ts, name, phone, tier, invite_code: inviteApplied ? invited!.inv.code : null,
      first_day: today, last_day: today, visit_days: 1, channel: !!input.channel, note: null,
    });
  } else {
    /* 같은 연락처로 다시 가입 = 이 기기를 그 회원에 잇는 것. 이름이 같아야 잇는다 —
       번호를 잘못 적어 남의 회원 자리에 들어가거나, 남의 번호로 그 사람의 요청권을 쓰는 일을 막는다 */
    if (!sameName(m.name, name)) throw new HubError("이 연락처는 다른 이름으로 가입돼 있습니다. 가입 때 적은 이름으로 다시 적어 주세요. 기억나지 않으면 카카오톡 채널로 알려 주세요.", 409, "name");
    if (invited && RANK[invited.tier] > RANK[m.tier]) { m = await updateMember(m.id, { tier: invited.tier, invite_code: invited.inv.code }); inviteApplied = true; }
    m = await touch(m, input.channel);
  }
  if (inviteApplied) await bumpInvite(invited!.inv.code, invited!.inv.used + 1);
  const tk = token && /^[0-9a-f]{32,64}$/.test(token) ? token : newToken();
  await linkDevice(hashToken(tk), m.id);
  return { state: await buildState(m), token: tk, isNew, inviteApplied };
}

/** 이미 가입한 회원이 초대 주소로 들어온 경우 — 등급만 올린다 */
export async function applyInvite(token: string | null | undefined, code: string): Promise<HubState> {
  const m = await memberOf(token);
  if (!m) throw new HubError("먼저 가입해 주세요.", 401, "join");
  const invited = await inviteTier(code);
  if (!invited) throw new HubError("쓸 수 없는 초대 주소입니다. 받으신 주소를 다시 확인해 주세요.", 404, "invite");
  if (RANK[invited.tier] <= RANK[m.tier]) return buildState(m);
  const next = await updateMember(m.id, { tier: invited.tier, invite_code: invited.inv.code });
  await bumpInvite(invited.inv.code, invited.inv.used + 1);
  return buildState(next);
}

/** 이 기기에서 나가기 — 회원 기록은 남는다(같은 연락처로 다시 이으면 된다) */
export async function leave(token: string | null | undefined): Promise<void> {
  if (token && /^[0-9a-f]{32,64}$/.test(token)) await unlinkDevice(hashToken(token));
}

/** 탈퇴 — 이름·연락처와 기기 연결을 지운다. 이미 낸 감수 요청·주문은 그대로 처리된다(장부에는 회원 연결만 끊긴 채 남는다) */
export async function withdraw(token: string | null | undefined): Promise<void> {
  const m = await memberOf(token);
  if (!m) throw new HubError("가입한 기기에서만 탈퇴할 수 있습니다. 같은 이름·연락처로 다시 이은 뒤 눌러 주세요.", 401, "join");
  await deleteMember(m.id);
}

const REASON_MSG: Record<NonNullable<HubState["reason"]>, (s: HubState) => string> = {
  off: () => "지금은 감수 요청을 잠시 쉬고 있습니다. 카카오톡 채널로 문의해 주세요.",
  join: () => "감수 요청은 회원만 낼 수 있습니다. 이름과 연락처로 가입해 주세요.",
  visit: (s) => `가입 뒤 서로 다른 날 ${s.need}번 방문하시면 감수 요청권이 열립니다. 지금 ${s.visitDays ?? 1}번째 방문입니다 — 내일 다시 들러 주세요.`,
  month: (s) => `이번 달 감수 요청(${s.monthQuota}건)을 모두 쓰셨습니다. 다음 달 1일에 다시 열립니다.`,
  today: (s) => `오늘 감수 요청은 마감됐습니다(하루 ${s.todayMax}건 선착순). 내일 0시에 다시 열립니다.`,
};
export const reasonMessage = (s: HubState): string => (s.reason ? REASON_MSG[s.reason](s) : "");

/**
 * 감수 요청 한 건을 장부에 올린다. 자격이 안 되면 HubError(403).
 * 주문·신청을 저장하기 직전에 부르고, 저장에 실패하면 cancelRequest 로 되돌린다.
 */
export async function reserve(token: string | null | undefined, kind: ReviewKind, refNo: string, name?: string | null, suggest?: number | null): Promise<HubRequest> {
  if (!REVIEW_KINDS[kind]) throw new HubError("감수 리포트 종류를 확인해 주세요.");
  let m = await memberOf(token);
  if (m) m = await touch(m);
  const s = await buildState(m);
  if (!s.canRequest) throw new HubError(reasonMessage(s), s.reason === "join" ? 401 : 403, s.reason);
  return insertRequest({
    id: randomUUID(), created_at: new Date().toISOString(), day_kst: kstDay(), member_id: m!.id, kind, ref_no: clip(refNo, 30), name: clip(name ?? m!.name, 20) || null,
    suggest: saneSuggest(suggest, REVIEW_KINDS[kind].suggest), status: "open", tip_state: "none", tip_amount: null, tip_payer: null, tip_at: null,
  });
}
/** 제안 복채 — 터무니없는 값이면 그 리포트의 기본 제안값으로 */
function saneSuggest(v: number | null | undefined, fallback: number): number {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 0 && n <= TIP_MAX ? n : fallback;
}
export async function cancelRequest(refNo: string): Promise<void> {
  const r = await requestByRef(refNo);
  if (r && r.status !== "cancelled") await updateRequest(r.id, { status: "cancelled" });
}

/** 복채 — 접수번호로 알린다. 0원은 「이번엔 마음만」 */
export async function tip(refNo: string, amount: unknown, payer: unknown): Promise<HubRequest> {
  const r = await requestByRef(clip(refNo, 30).toUpperCase());
  if (!r || r.status === "cancelled") throw new HubError("접수번호를 찾지 못했습니다. NY- 또는 CS- 로 시작하는 번호를 확인해 주세요.", 404, "ref");
  const n = Math.floor(Number(amount));
  if (!Number.isFinite(n) || n < 0 || n > TIP_MAX) throw new HubError("금액을 확인해 주세요.");
  if (r.tip_state === "confirmed") return r;                                 // 이미 확인된 복채는 건드리지 않는다
  const who = clip(payer, 20);
  if (n > 0 && [...who].length < 2) throw new HubError("보내신 분의 이름을 적어 주세요.");
  return updateRequest(r.id, { tip_state: n > 0 ? "claimed" : "zero", tip_amount: n, tip_payer: who || null, tip_at: new Date().toISOString() });
}
/** 복채 안내에 보여 줄 것 — 접수번호만으로는 이름·연락처를 돌려주지 않는다 */
export async function tipInfo(refNo: string): Promise<{ refNo: string; kind: ReviewKind; name: string; suggest: number; tipState: HubRequest["tip_state"]; tipAmount: number | null } | null> {
  const r = await requestByRef(clip(refNo, 30).toUpperCase());
  if (!r || r.status === "cancelled") return null;
  const k = REVIEW_KINDS[r.kind];
  return { refNo: r.ref_no, kind: r.kind, name: k.name, suggest: r.suggest ?? k.suggest, tipState: r.tip_state, tipAmount: r.tip_amount };
}

/* ── 관리 화면 ── */
export async function adminOverview(days = 100) {   // 지난달 복채 내역을 다음 달 결산 때까지 내려받을 수 있게 넉넉히
  const today = kstDay();
  const since = kstDay(new Date(Date.now() - days * 86400_000));
  const [members, invites, requests, todayUsed] = await Promise.all([listMembers(), listInvites(), listRequests(since), countRequestsOn(today)]);
  return { today, todayUsed, limits: hubLimits(), members, invites, requests };
}
export async function adminSetTier(id: string, tier: HubTier, note?: string): Promise<HubMember> {
  if (!["member", "acq", "regular"].includes(tier)) throw new HubError("등급을 확인해 주세요.");
  if (!(await memberById(id))) throw new HubError("회원을 찾지 못했습니다.", 404);
  return updateMember(id, note === undefined ? { tier } : { tier, note: clip(note, 200) || null });
}
export async function adminCreateInvite(label: string, tier: "acq" | "regular", maxUses: number, days: number): Promise<HubInvite> {
  const code = randomBytes(5).toString("hex");                                // 10자 — 짐작할 수 없게
  return insertInvite({
    code, label: clip(label, 40) || null, tier: tier === "regular" ? "regular" : "acq", max_uses: Math.min(500, Math.max(1, Math.floor(maxUses) || 1)), used: 0,
    created_at: new Date().toISOString(), expires_at: days > 0 ? new Date(Date.now() + days * 86400_000).toISOString() : null,
  });
}
/** 주문 화면(「2027 새해운」)에서 입금을 확인하거나 미입금으로 돌렸을 때 — 장부의 복채 상태를 같이 맞춘다(한 곳에서만 눌러도 되게) */
export async function syncTipFromOrder(refNo: string, to: "confirmed" | "none"): Promise<void> {
  const r = await requestByRef(refNo);
  if (!r) return;
  if (to === "confirmed") { if (r.tip_state === "claimed") await updateRequest(r.id, { tip_state: "confirmed" }); }
  else if (r.tip_state !== "none") await updateRequest(r.id, { tip_state: "none", tip_amount: null, tip_payer: null, tip_at: null });
}
/** 고객이 「보냈어요」를 누르지 않고 보낸 복채(카톡 송금 · 현금 등)를 소장님이 직접 적는다 — 바로 「확인」 상태가 된다 */
export async function adminRecordTip(id: string, amount: unknown, payer: unknown): Promise<HubRequest> {
  const n = Math.floor(Number(amount));
  if (!Number.isFinite(n) || n <= 0 || n > TIP_MAX) throw new HubError("금액을 확인해 주세요.");
  return updateRequest(id, { tip_state: "confirmed", tip_amount: n, tip_payer: clip(payer, 20) || null, tip_at: new Date().toISOString() });
}
export async function adminSetRequest(id: string, action: "confirm_tip" | "reset_tip" | "cancel" | "reopen"): Promise<HubRequest> {
  if (action === "confirm_tip") return updateRequest(id, { tip_state: "confirmed" });
  if (action === "reset_tip") return updateRequest(id, { tip_state: "none", tip_amount: null, tip_payer: null, tip_at: null });
  return updateRequest(id, { status: action === "cancel" ? "cancelled" : "open" });
}
