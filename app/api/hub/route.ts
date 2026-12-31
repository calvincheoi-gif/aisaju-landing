import { NextResponse } from "next/server";
import { applyInvite, HUB_COOKIE, HubError, join, leave, stateFor, withdraw } from "@/lib/hub/service";
import { HubStoreError } from "@/lib/hub/store";

/**
 * 회원(가입 · 방문 도장 · 감수 요청권) — 고객용
 *   GET  /api/hub[?ch=1]                                   내 상태. 오늘 처음이면 방문 도장을 찍는다
 *   POST /api/hub { action:"join", name, phone, agree, invite?, channel? }   가입(같은 연락처면 이 기기를 잇는다)
 *   POST /api/hub { action:"invite", code }                 이미 가입한 회원이 초대 주소로 들어왔을 때
 *   POST /api/hub { action:"leave" }                        이 기기에서 나가기(회원 기록은 남는다)
 *   POST /api/hub { action:"withdraw" }                     탈퇴 — 이름·연락처와 기기 연결을 지운다
 * 누구인지는 서버만 읽는 쿠키(aj_hub)로 안다. 응답에는 연락처·이름 전체를 싣지 않는다.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const readToken = (req: Request): string | null => {
  const m = (req.headers.get("cookie") || "").match(new RegExp(`(?:^|; )${HUB_COOKIE}=([0-9a-f]{32,64})`));
  return m ? m[1] : null;
};
const fail = (e: unknown) => {
  if (e instanceof HubError) return NextResponse.json({ ok: false, error: e.message, code: e.code }, { status: e.status });
  if (e instanceof HubStoreError) return NextResponse.json({ ok: false, error: "지금은 처리할 수 없습니다. 잠시 뒤 다시 시도해 주세요." }, { status: 503 });
  return NextResponse.json({ ok: false, error: "처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요." }, { status: 500 });
};
const noStore = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  try {
    const channel = new URL(req.url).searchParams.get("ch") === "1";
    return NextResponse.json({ ok: true, state: await stateFor(readToken(req), { channel }) }, { headers: noStore });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  let b: { action?: string; name?: string; phone?: string; agree?: boolean; invite?: string; channel?: boolean; code?: string };
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, error: "요청 형식이 올바르지 않습니다." }, { status: 400 }); }
  try {
    if (b.action === "join") {
      const r = await join({ name: b.name, phone: b.phone, agree: b.agree, invite: b.invite, channel: b.channel }, readToken(req));
      const res = NextResponse.json({ ok: true, state: r.state, isNew: r.isNew, inviteApplied: r.inviteApplied }, { headers: noStore });
      res.cookies.set(HUB_COOKIE, r.token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 400 });
      return res;
    }
    if (b.action === "invite") return NextResponse.json({ ok: true, state: await applyInvite(readToken(req), String(b.code || "")) }, { headers: noStore });
    if (b.action === "leave" || b.action === "withdraw") {
      if (b.action === "withdraw") await withdraw(readToken(req)); else await leave(readToken(req));
      const res = NextResponse.json({ ok: true, state: await stateFor(null) }, { headers: noStore });
      res.cookies.set(HUB_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
      return res;
    }
    return NextResponse.json({ ok: false, error: "지원하지 않는 요청입니다." }, { status: 400 });
  } catch (e) { return fail(e); }
}
