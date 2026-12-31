import { NextResponse } from "next/server";
import { adminCreateInvite, adminOverview, adminRecordTip, adminSetRequest, adminSetTier, HubError } from "@/lib/hub/service";
import { syncOrderFromTip } from "@/lib/newyear/service";
import { HubStoreError, hubStoreMode } from "@/lib/hub/store";
import type { HubTier } from "@/lib/hub/policy";

/**
 * 회원 · 감수 요청 · 복채 — 관리자 API (다른 관리자 API와 같은 x-admin-password 인증)
 *   GET   /api/admin/hub                                    회원 · 초대 주소 · 감수 요청 장부 · 오늘 받은 수
 *   POST  /api/admin/hub {action:"invite", label, tier, maxUses, days}      지인 초대 주소 만들기
 *   PATCH /api/admin/hub {action:"tier", id, tier, note?}                    회원 등급 바꾸기
 *                        {action:"request", id, to:"confirm_tip"|"reset_tip"|"cancel"|"reopen"}
 *                        {action:"record_tip", id, amount, payer?}             고객이 알리지 않고 보낸 복채를 직접 기록(바로 확인 상태)
 * 새해운 상세본(NY-)의 복채를 여기서 확인·되돌림·기록하면 그 주문의 결제 칸도 같이 맞춘다.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const authed = (req: Request) => !!process.env.ADMIN_PASSWORD && req.headers.get("x-admin-password") === process.env.ADMIN_PASSWORD;
const deny = () => NextResponse.json({ error: "비밀번호가 올바르지 않습니다." }, { status: 401 });
const fail = (e: unknown) => {
  if (e instanceof HubError) return NextResponse.json({ error: e.message }, { status: e.status });
  if (e instanceof HubStoreError) return NextResponse.json({ error: e.message }, { status: 500 });
  return NextResponse.json({ error: e instanceof Error ? e.message : "오류" }, { status: 500 });
};

export async function GET(req: Request) {
  if (!authed(req)) return deny();
  try { return NextResponse.json({ ...(await adminOverview()), store: hubStoreMode() }, { headers: { "Cache-Control": "no-store" } }); }
  catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  if (!authed(req)) return deny();
  let b: { action?: string; label?: string; tier?: string; maxUses?: number; days?: number };
  try { b = await req.json(); } catch { return NextResponse.json({ error: "잘못된 요청" }, { status: 400 }); }
  if (b.action !== "invite") return NextResponse.json({ error: "지원하지 않는 요청" }, { status: 400 });
  try { return NextResponse.json({ invite: await adminCreateInvite(String(b.label || ""), b.tier === "regular" ? "regular" : "acq", Number(b.maxUses || 1), Number(b.days ?? 30)) }); }
  catch (e) { return fail(e); }
}

export async function PATCH(req: Request) {
  if (!authed(req)) return deny();
  let b: { action?: string; id?: string; tier?: string; note?: string; to?: string; amount?: number; payer?: string };
  try { b = await req.json(); } catch { return NextResponse.json({ error: "잘못된 요청" }, { status: 400 }); }
  if (!b.id) return NextResponse.json({ error: "대상을 고르세요" }, { status: 400 });
  try {
    if (b.action === "tier") return NextResponse.json({ member: await adminSetTier(b.id, b.tier as HubTier, b.note) });
    if (b.action === "request" && (b.to === "confirm_tip" || b.to === "reset_tip" || b.to === "cancel" || b.to === "reopen")) {
      const r = await adminSetRequest(b.id, b.to);
      if (r.kind.startsWith("ny:") && b.to === "confirm_tip") await syncOrderFromTip(r.ref_no, "confirmed", r.tip_amount, r.tip_payer);
      if (r.kind.startsWith("ny:") && b.to === "reset_tip") await syncOrderFromTip(r.ref_no, "none");
      return NextResponse.json({ request: r });
    }
    if (b.action === "record_tip") {
      const r = await adminRecordTip(b.id, b.amount, b.payer);
      if (r.kind.startsWith("ny:")) await syncOrderFromTip(r.ref_no, "confirmed", r.tip_amount, r.tip_payer);
      return NextResponse.json({ request: r });
    }
    return NextResponse.json({ error: "지원하지 않는 요청" }, { status: 400 });
  } catch (e) { return fail(e); }
}
