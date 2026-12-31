/**
 * 회원·감수 요청 장부 — 저장소 (서버 전용).
 *
 * 운영: Supabase 표 hub_members · hub_member_devices · hub_invites · hub_review_requests
 *       (service_role 키로만 읽고 쓴다 — 표에는 공개 정책을 두지 않는다)
 * 개발: 관리자 키가 없으면 메모리에 담는다(새해운 저장소와 같은 방식).
 * 다른 모듈은 이 파일의 함수만 부른다.
 */
import { getSupabaseAdminClient } from "@/lib/supabase";
import type { HubInvite, HubMember, HubRequest } from "./types";

export class HubStoreError extends Error {}

type Mem = { members: Map<string, HubMember>; devices: Map<string, string>; invites: Map<string, HubInvite>; requests: Map<string, HubRequest> };
const mem = (): Mem => {
  const g = globalThis as unknown as { __hub?: Mem };
  if (!g.__hub) g.__hub = { members: new Map(), devices: new Map(), invites: new Map(), requests: new Map() };
  return g.__hub;
};

function db() {
  const client = getSupabaseAdminClient();
  if (client) return client;
  if (process.env.NODE_ENV === "production" && process.env.NY_ALLOW_MEMORY_STORE !== "1") throw new HubStoreError("서버에 Supabase 관리자 키가 없습니다.");
  return null;
}
const now = () => new Date().toISOString();
const fail = (m: string): never => { throw new HubStoreError(m); };
/** 수를 세는 조회의 결과. 값 없이 돌아오면(표가 아직 없을 때 머리글 조회는 오류 없이 빈 값이 온다) 0으로 넘기지 않고 오류로 본다 —
    하루·한 달 한도가 조용히 풀리는 일을 막는다 */
const counted = (count: number | null, error: { message: string } | null): number => {
  if (error) fail(error.message);
  if (typeof count !== "number") fail("수를 세지 못했습니다(표를 확인하세요).");
  return count as number;
};

/* ── 회원 ── */
export async function memberByToken(tokenHash: string): Promise<HubMember | null> {
  const c = db();
  if (!c) { const id = mem().devices.get(tokenHash); return id ? mem().members.get(id) ?? null : null; }
  const { data: d, error: e1 } = await c.from("hub_member_devices").select("member_id").eq("token_hash", tokenHash).maybeSingle();
  if (e1) fail(e1.message);
  if (!d) return null;
  const { data, error } = await c.from("hub_members").select("*").eq("id", (d as { member_id: string }).member_id).maybeSingle();
  if (error) fail(error.message);
  return (data as HubMember | null) ?? null;
}
export async function memberByPhone(phone: string): Promise<HubMember | null> {
  const c = db();
  if (!c) return [...mem().members.values()].find((m) => m.phone === phone) ?? null;
  const { data, error } = await c.from("hub_members").select("*").eq("phone", phone).maybeSingle();
  if (error) fail(error.message);
  return (data as HubMember | null) ?? null;
}
export async function memberById(id: string): Promise<HubMember | null> {
  const c = db();
  if (!c) return mem().members.get(id) ?? null;
  const { data, error } = await c.from("hub_members").select("*").eq("id", id).maybeSingle();
  if (error) fail(error.message);
  return (data as HubMember | null) ?? null;
}
export async function insertMember(row: HubMember): Promise<HubMember> {
  const c = db();
  if (!c) { mem().members.set(row.id, row); return row; }
  const { data, error } = await c.from("hub_members").insert(row).select("*").single();
  if (error) fail(error.message);
  return data as HubMember;
}
export async function updateMember(id: string, patch: Partial<Omit<HubMember, "id" | "created_at">>): Promise<HubMember> {
  const next = { ...patch, updated_at: now() };
  const c = db();
  if (!c) {
    const cur = mem().members.get(id) ?? fail("회원을 찾지 못했습니다.");
    const row = { ...cur, ...next } as HubMember; mem().members.set(id, row); return row;
  }
  const { data, error } = await c.from("hub_members").update(next).eq("id", id).select("*").single();
  if (error) fail(error.message);
  return data as HubMember;
}
export async function linkDevice(tokenHash: string, memberId: string): Promise<void> {
  const c = db();
  if (!c) { mem().devices.set(tokenHash, memberId); return; }
  const { error } = await c.from("hub_member_devices").upsert({ token_hash: tokenHash, member_id: memberId, last_seen_at: now() }, { onConflict: "token_hash" });
  if (error) fail(error.message);
}
export async function unlinkDevice(tokenHash: string): Promise<void> {
  const c = db();
  if (!c) { mem().devices.delete(tokenHash); return; }
  const { error } = await c.from("hub_member_devices").delete().eq("token_hash", tokenHash);
  if (error) fail(error.message);
}
/** 탈퇴 — 회원과 기기 연결을 지운다. 감수 요청 장부는 남되 회원과의 연결만 끊긴다(member_id = null) */
export async function deleteMember(id: string): Promise<void> {
  const c = db();
  if (!c) {
    const m = mem();
    m.members.delete(id);
    for (const [k, v] of [...m.devices]) if (v === id) m.devices.delete(k);
    for (const r of m.requests.values()) if (r.member_id === id) r.member_id = null;
    return;
  }
  const { error } = await c.from("hub_members").delete().eq("id", id);
  if (error) fail(error.message);
}
/** 그 시각 이후 새로 가입한 수 — 한꺼번에 몰리는 자동 가입을 걸러내는 데 쓴다 */
export async function countMembersSince(iso: string): Promise<number> {
  const c = db();
  if (!c) return [...mem().members.values()].filter((m) => m.created_at >= iso).length;
  const { count, error } = await c.from("hub_members").select("id", { count: "exact", head: true }).gte("created_at", iso);
  return counted(count, error);
}
export async function listMembers(limit = 300): Promise<HubMember[]> {
  const c = db();
  if (!c) return [...mem().members.values()].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
  const { data, error } = await c.from("hub_members").select("*").order("created_at", { ascending: false }).limit(limit);
  if (error) fail(error.message);
  return (data as HubMember[]) ?? [];
}
/** 관리 화면의 단골 표(members — 전화번호로 등록)에 있는 번호인가. 하이픈 유무를 가리지 않는다 */
export async function isRegularPhone(phone: string): Promise<boolean> {
  const c = db();
  if (!c) return false;
  const dashed = /^\d{11}$/.test(phone) ? `${phone.slice(0, 3)}-${phone.slice(3, 7)}-${phone.slice(7)}` : /^\d{10}$/.test(phone) ? `${phone.slice(0, 3)}-${phone.slice(3, 6)}-${phone.slice(6)}` : phone;
  const { data, error } = await c.from("members").select("id").in("phone", [phone, dashed]).limit(1);
  if (error) return false;                                   // 단골 표를 못 읽어도 가입은 막지 않는다
  return !!data && data.length > 0;
}

/* ── 지인 초대 주소 ── */
export async function getInvite(code: string): Promise<HubInvite | null> {
  const c = db();
  if (!c) return mem().invites.get(code) ?? null;
  const { data, error } = await c.from("hub_invites").select("*").eq("code", code).maybeSingle();
  if (error) fail(error.message);
  return (data as HubInvite | null) ?? null;
}
export async function insertInvite(row: HubInvite): Promise<HubInvite> {
  const c = db();
  if (!c) { mem().invites.set(row.code, row); return row; }
  const { data, error } = await c.from("hub_invites").insert(row).select("*").single();
  if (error) fail(error.message);
  return data as HubInvite;
}
export async function bumpInvite(code: string, used: number): Promise<void> {
  const c = db();
  if (!c) { const v = mem().invites.get(code); if (v) v.used = used; return; }
  const { error } = await c.from("hub_invites").update({ used }).eq("code", code);
  if (error) fail(error.message);
}
export async function listInvites(): Promise<HubInvite[]> {
  const c = db();
  if (!c) return [...mem().invites.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const { data, error } = await c.from("hub_invites").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) fail(error.message);
  return (data as HubInvite[]) ?? [];
}

/* ── 감수 요청 장부 ── */
export async function insertRequest(row: HubRequest): Promise<HubRequest> {
  const c = db();
  if (!c) { mem().requests.set(row.id, row); return row; }
  const { data, error } = await c.from("hub_review_requests").insert(row).select("*").single();
  if (error) fail(error.message);
  return data as HubRequest;
}
export async function requestByRef(refNo: string): Promise<HubRequest | null> {
  const c = db();
  if (!c) return [...mem().requests.values()].find((r) => r.ref_no === refNo) ?? null;
  const { data, error } = await c.from("hub_review_requests").select("*").eq("ref_no", refNo).maybeSingle();
  if (error) fail(error.message);
  return (data as HubRequest | null) ?? null;
}
export async function updateRequest(id: string, patch: Partial<Omit<HubRequest, "id" | "created_at">>): Promise<HubRequest> {
  const c = db();
  if (!c) {
    const cur = mem().requests.get(id) ?? fail("요청을 찾지 못했습니다.");
    const row = { ...cur, ...patch } as HubRequest; mem().requests.set(id, row); return row;
  }
  const { data, error } = await c.from("hub_review_requests").update(patch).eq("id", id).select("*").single();
  if (error) fail(error.message);
  return data as HubRequest;
}
/** 그날(한국 날짜) 받은 감수 요청 수 — 취소한 건은 세지 않는다 */
export async function countRequestsOn(day: string): Promise<number> {
  const c = db();
  if (!c) return [...mem().requests.values()].filter((r) => r.day_kst === day && r.status !== "cancelled").length;
  const { count, error } = await c.from("hub_review_requests").select("id", { count: "exact", head: true }).eq("day_kst", day).neq("status", "cancelled");
  return counted(count, error);
}
/** 그 회원이 그날 이후 낸 감수 요청 수(한 달 한도 확인용) */
export async function countMemberRequestsSince(memberId: string, sinceDay: string): Promise<number> {
  const c = db();
  if (!c) return [...mem().requests.values()].filter((r) => r.member_id === memberId && r.day_kst >= sinceDay && r.status !== "cancelled").length;
  const { count, error } = await c.from("hub_review_requests").select("id", { count: "exact", head: true }).eq("member_id", memberId).gte("day_kst", sinceDay).neq("status", "cancelled");
  return counted(count, error);
}
export async function listRequests(sinceDay: string): Promise<HubRequest[]> {
  const c = db();
  if (!c) return [...mem().requests.values()].filter((r) => r.day_kst >= sinceDay).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const { data, error } = await c.from("hub_review_requests").select("*").gte("day_kst", sinceDay).order("created_at", { ascending: false }).limit(500);
  if (error) fail(error.message);
  return (data as HubRequest[]) ?? [];
}
export const hubStoreMode = (): "supabase" | "memory" => (getSupabaseAdminClient() ? "supabase" : "memory");
