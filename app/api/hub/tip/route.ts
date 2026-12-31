import { NextResponse } from "next/server";
import { HubError, tip, tipInfo } from "@/lib/hub/service";
import { HubStoreError } from "@/lib/hub/store";
import { markTipOnOrder } from "@/lib/newyear/service";

/**
 * 후불 복채 — 감수 리포트를 받아 본 뒤, 마음 가는 만큼 (0원도 된다)
 *   GET  /api/hub/tip?ref=NY-261231-1234        그 접수번호의 리포트 이름·제안 복채·지금 상태
 *   POST /api/hub/tip { refNo, amount, payer }  「보냈어요」 알림. amount 0 = 「이번엔 마음만」
 * 실제 송금은 카카오페이·계좌로 하고, 여기서는 알림만 받는다(입금 대조는 소장님이 한다).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (e: unknown) => {
  if (e instanceof HubError) return NextResponse.json({ ok: false, error: e.message, code: e.code }, { status: e.status });
  if (e instanceof HubStoreError) return NextResponse.json({ ok: false, error: "지금은 처리할 수 없습니다. 잠시 뒤 다시 시도해 주세요." }, { status: 503 });
  return NextResponse.json({ ok: false, error: "처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요." }, { status: 500 });
};

export async function GET(req: Request) {
  try {
    const info = await tipInfo(new URL(req.url).searchParams.get("ref") || "");
    if (!info) return NextResponse.json({ ok: false, error: "접수번호를 찾지 못했습니다." }, { status: 404 });
    return NextResponse.json({ ok: true, info }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  let b: { refNo?: string; amount?: number; payer?: string };
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, error: "요청 형식이 올바르지 않습니다." }, { status: 400 }); }
  try {
    const r = await tip(String(b.refNo || ""), b.amount, b.payer);
    /* 새해운 상세본: 주문에도 적어 둔다 — 관리 화면의 입금 확인과 기존 「송금 완료」 알림 메일이 그대로 쓰인다 */
    if (r.kind.startsWith("ny:")) await markTipOnOrder(r.ref_no, r.tip_amount ?? 0, r.tip_payer);
    return NextResponse.json({ ok: true, tipState: r.tip_state, tipAmount: r.tip_amount });
  } catch (e) { return fail(e); }
}
