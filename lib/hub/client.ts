"use client";

/**
 * 회원 — 브라우저 쪽 도우미. 상태는 /api/hub 한 곳에서 받는다(쿠키는 서버만 읽는다).
 *   useHub()        { state, loading, error, join, refresh, leave }
 *   hubFlagOn()     이 브라우저가 가입한 적이 있는가 — 방문 도장용 표시(aisaju_hub). public/member.js 가 하루 한 번 /api/hub 를 부른다
 */
import { useCallback, useEffect, useState } from "react";
import { isMember } from "@/lib/member/client";
import type { HubState } from "./types";

const FLAG = "aisaju_hub";          // "1" = 가입한 브라우저 (값 자체는 권한이 아니다 — 서버 쿠키가 권한)
const DAY = "aisaju_hub_day";       // 오늘 방문 도장을 이미 찍었는지 (한국 날짜)
const INV = "aisaju_inv";           // 초대 주소로 들어왔을 때의 코드 — 가입할 때 함께 보낸다
const OPEN = "aisaju_hub_open";     // 「요청권이 열렸습니다」 알림을 이미 보여 줬는지 (public/member.js 가 쓴다)

type Res = { ok: boolean; state?: HubState; error?: string; code?: string; isNew?: boolean; inviteApplied?: boolean };
async function call(method: "GET" | "POST", body?: unknown): Promise<Res> {
  try {
    const res = await fetch(`/api/hub${method === "GET" && isMember() ? "?ch=1" : ""}`, {
      method, cache: "no-store", credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined,
    });
    return (await res.json()) as Res;
  } catch { return { ok: false, error: "네트워크가 불안정합니다. 연결을 확인하고 다시 시도해 주세요." }; }
}
const kstDay = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
const mark = (joined: boolean) => { try { if (joined) { localStorage.setItem(FLAG, "1"); localStorage.setItem(DAY, kstDay()); } else localStorage.removeItem(FLAG); } catch { /* 저장 못 해도 진행 */ } };

export const hubFlagOn = (): boolean => { try { return localStorage.getItem(FLAG) === "1"; } catch { return false; } };
/** 초대 주소(?inv=코드)로 들어왔으면 기억해 둔다 */
export function rememberInvite(): string {
  try {
    const q = new URLSearchParams(window.location.search).get("inv");
    if (q && /^[0-9a-z]{6,24}$/i.test(q)) localStorage.setItem(INV, q);
    return localStorage.getItem(INV) || "";
  } catch { return ""; }
}

/* 한 화면에서 여러 부품이 같이 쓰므로 한 번만 불러 나눠 쓴다.
   latest = 가장 최근에 받은 상태. 나중에 화면에 붙는 부품(가입 칸 · 문지기)은 처음 불러온 값이 아니라 이것을 받는다 —
   그러지 않으면 가입·탈퇴 뒤에 새로 붙은 부품이 옛 상태를 다시 퍼뜨려 화면이 되돌아간다. */
let shared: Promise<Res> | null = null;
let latest: HubState | null = null;
const listeners = new Set<(s: HubState) => void>();
/* 받은 상태는 public/member.js 에도 알려 준다 — 머리줄 등급 칩(public/level.js)이 가입·탈퇴·승급을 바로 따라오게 (2027-01-01) */
const remember = (s: HubState) => { try { window.AJMember?.setHub(s); } catch { /* member.js 가 아직 안 실렸어도 진행 */ } };
const publish = (s?: HubState) => { if (s) { latest = s; remember(s); mark(s.joined); listeners.forEach((fn) => fn(s)); } };

export function useHub() {
  const [state, setState] = useState<HubState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listeners.add(setState);
    if (latest) { setState(latest); setLoading(false); }
    else {
      if (!shared) shared = call("GET");
      /* 불러오는 사이에 가입·탈퇴가 먼저 끝났으면(latest 가 생겼으면) 늦게 온 첫 응답은 버린다 */
      void shared.then((r) => { if (latest) setState(latest); else if (r.ok && r.state) publish(r.state); else setError(r.error ?? null); setLoading(false); });
    }
    return () => { listeners.delete(setState); };
  }, []);

  const refresh = useCallback(async () => { shared = call("GET"); const r = await shared; if (r.ok) publish(r.state); return r; }, []);
  const join = useCallback(async (name: string, phone: string, agree: boolean) => {
    setError(null);
    const r = await call("POST", { action: "join", name, phone, agree, invite: rememberInvite(), channel: isMember() });
    if (r.ok) { publish(r.state); try { if (r.inviteApplied) localStorage.removeItem(INV); } catch { /* 무시 */ } } else setError(r.error ?? "가입하지 못했습니다.");
    return r;
  }, []);
  const applyInvite = useCallback(async (code: string) => { const r = await call("POST", { action: "invite", code }); if (r.ok) { publish(r.state); try { localStorage.removeItem(INV); } catch { /* 무시 */ } } return r; }, []);
  const leave = useCallback(async () => { const r = await call("POST", { action: "leave" }); if (r.ok) publish(r.state); return r; }, []);
  /** 탈퇴 — 이름·연락처와 기기 연결을 지운다 */
  const withdraw = useCallback(async () => { const r = await call("POST", { action: "withdraw" }); if (r.ok) { publish(r.state); try { localStorage.removeItem(OPEN); } catch { /* 무시 */ } } return r; }, []);

  return { state, loading, error, join, refresh, applyInvite, leave, withdraw };
}
