import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { cancelRequest, HubError, reserve } from "@/lib/hub/service";

export const runtime = "nodejs";

interface ConsultBody {
  utm?: string | null;
  deviceCode?: string | null;
  referrer?: string | null;
  couponCode?: string | null;
  name: string;
  gender?: string;
  birthInfo: string;
  contact: string;
  customerType: "general" | "member";
  applicationMode: "simple" | "detail";
  packageKey?: string;
  purposes?: string[];
  addons?: string[];
  concern: string;
  estimatedPrice: number;
  paymentMethod?: "bank" | "kakaopay";
  discountRate?: number;
  discountSource?: "auto" | "manual" | "none";
  /** 신청서가 만든 접수번호(CS-…) — 후불 입문 리포트의 감수 요청 장부·복채 안내에 쓴다 */
  refNo?: string;
  /** "after" = 후불(감수 요청권으로 신청, 복채는 받아 본 뒤 자율). 신청서가 후불 화면을 보여 준 경우에만 보낸다 */
  payMode?: "after";
}

/**
 * 후불(감수 요청권) 신청인가 — 간편 신청의 「리포트만」(입문 리포트)이고 신청서가 후불로 보낸 경우. 2026-12-31~
 * 표시(payMode)가 없으면 예전처럼 선불 신청으로 받는다: 배포 전에 열어 둔 화면, 아직 후불 안내를 옮기지 않은
 * 다른 언어 화면이 여기에 해당한다. 선불은 입금을 확인한 뒤에 일하므로 요청권 확인을 건너뛰어도 소장님 시간이 새지 않는다.
 */
const isAfterPay = (b: ConsultBody) => b.applicationMode === "simple" && b.packageKey === "reportOnly" && b.payMode === "after";

export async function POST(req: Request) {
  let body: ConsultBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  if (!body.name || !body.birthInfo || !body.contact || !body.concern) {
    return NextResponse.json({ error: "필수 항목이 누락되었습니다." }, { status: 400 });
  }

  /* 후불 입문 리포트: 저장하기 전에 감수 요청권을 장부에 올린다(가입 · 방문 도장 · 한 달 · 하루 4건 확인).
     자격이 안 되면 접수하지 않고 사유를 돌려준다. 상담이 붙은 상품은 이 길을 타지 않는다. */
  const after = isAfterPay(body);
  const refNo = /^CS-\d{6}-\d{4}$/.test(String(body.refNo || "")) ? String(body.refNo) : null;
  if (after) {
    if (!refNo) return NextResponse.json({ saved: false, error: "접수번호를 만들지 못했습니다. 다시 신청해 주세요." }, { status: 400 });
    const hubToken = ((req.headers.get("cookie") || "").match(/(?:^|; )aj_hub=([0-9a-f]{32,64})/) || [])[1] ?? null;
    try { await reserve(hubToken, "cs:reportOnly", refNo, body.name, body.estimatedPrice); }
    catch (e) {
      if (e instanceof HubError) return NextResponse.json({ saved: false, error: e.message, code: e.code }, { status: e.status });
      return NextResponse.json({ saved: false, error: "지금은 감수 요청을 받을 수 없습니다. 잠시 뒤 다시 시도해 주세요." }, { status: 503 });
    }
  }
  /** 저장에 실패하면 올려 둔 감수 요청을 되돌린다(하루·한 달 한도에서 빠지게) */
  const undo = async () => { if (after && refNo) await cancelRequest(refNo).catch(() => undefined); };

  const supabase = getSupabaseServerClient();

  if (!supabase) {
    await undo();
    return NextResponse.json({
      saved: false,
      message:
        "현재 DB 연동이 준비 중이라 자동 저장되지 않았습니다. 이메일로 전달된 내용을 참고해 수동으로 연락드리겠습니다.",
    });
  }

  const id = crypto.randomUUID();

  const insertPromise = supabase.from("consultations").insert({
    id,
    name: body.name,
    gender: body.gender ?? null,
    birth_info: body.birthInfo,
    contact: body.contact,
    customer_type: body.customerType,
    application_mode: body.applicationMode,
    package_key: body.packageKey ?? null,
    purposes: body.purposes ?? null,
    addons: body.addons ?? null,
    concern: body.concern,
    estimated_price: body.estimatedPrice,
    status: "received",
    payment_method: after ? "after" : body.paymentMethod ?? null,          // after = 후불(복채 자율)
    /* 후불 요청은 관리 화면의 메모 칸에 접수번호를 적어 둔다 — 감수 요청 장부(「회원·감수·복채」)의 CS- 번호와 맞춰 보는 자리 */
    ...(after ? { expert_note: `후불 감수 요청 · 접수번호 ${refNo} · 복채 안내 /bokchae?ref=${refNo}` } : {}),
    payment_status: "pending",
    discount_rate: body.discountRate ?? 0,
    discount_source: body.discountSource ?? "none",
    utm: body.utm ?? null,
    device_code: body.deviceCode ?? null,
    referrer: body.referrer ?? null,
    coupon_code: body.couponCode ?? null,
  });

  const timeoutPromise = new Promise<{ timedOut: true }>((resolve) =>
    setTimeout(() => resolve({ timedOut: true }), 8000)
  );

  try {
    const result = await Promise.race([insertPromise, timeoutPromise]);

    if ("timedOut" in result) {
      await undo();
      return NextResponse.json(
        {
          saved: false,
          error: "DB 응답이 지연되고 있습니다. 이메일로 접수된 내용을 확인해 연락드리겠습니다.",
        },
        { status: 504 }
      );
    }

    const { error } = result;
    if (error) {
      await undo();
      return NextResponse.json(
        { saved: false, error: `DB 저장 중 오류가 발생했습니다: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ saved: true, id });
  } catch (e) {
    await undo();
    return NextResponse.json(
      {
        saved: false,
        error: `DB 연결 중 예외가 발생했습니다: ${e instanceof Error ? e.message : String(e)}`,
      },
      { status: 500 }
    );
  }
}
