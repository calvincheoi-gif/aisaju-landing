"use client";

/**
 * 멤버(카카오톡 채널 친구) — React 화면용 도우미.
 *
 * 멤버인지 판단하고 기억하는 일은 public/member.js(window.AJMember) 한 곳이 맡는다
 * (오행 앱처럼 빌드를 거치지 않는 화면도 같은 파일을 쓰기 때문이다).
 * 이 파일은 React 화면이 그것을 쓰기 쉽게 감싼 것뿐이다 — 규칙을 바꾸려면 public/member.js 를 고친다.
 */
import { useEffect, useState } from "react";
import { siteConfig } from "@/lib/site-config";

export interface MemberInfo { ok: true; src: string; from: string; at: string }

interface AJMemberApi {
  is(): boolean;
  info(): MemberInfo | null;
  begin(from: string): void;
  wait(from: string): void;
  confirm(from: string): MemberInfo;
  settle(): boolean;
  on(fn: (v: MemberInfo) => void): () => void;
  setTracker(fn: ((name: string, props: Record<string, unknown>) => void) | null): void;
  CHANNEL_ADD: string;
  /* 등급 표시(2027-01-01)용 — public/level.js 가 쓴다 */
  /** /api/hub 가 준 마지막 회원 상태를 이 브라우저에 기억해 둔 것 */
  hub(): { joined: true; tier: string; name: string; days: number; need: number; ok: boolean } | null;
  /** 회원 상태를 새로 받았을 때 알려 준다 — 등급 칩이 바로 바뀐다 */
  setHub(state: unknown): void;
  track(name: string, props?: Record<string, unknown>): void;
}

declare global {
  interface Window { AJMember?: AJMemberApi }
}

const api = (): AJMemberApi | undefined => (typeof window === "undefined" ? undefined : window.AJMember);

/** 이 브라우저가 멤버인가 */
export const isMember = (): boolean => !!api()?.is();

/** 멤버가 된 길(chadd · link) — 서버에 참고용으로 넘긴다 */
export const memberSource = (): string => api()?.info()?.src ?? "";

/** 채널 추가 화면을 새 창으로 연다. 돌아오면 멤버가 된다 */
export function memberBegin(from: string): void {
  const m = api();
  if (m) m.begin(from);
  else window.open(siteConfig.channels.kakaoChannelAdd, "_blank", "noopener");   // member.js 가 아직 안 실렸어도 채널 화면은 연다
}

/** 「추가했어요」를 직접 누른 경우 — 바로 멤버로 */
export const memberConfirm = (from: string): void => { api()?.confirm(from); };

/**
 * 멤버 여부를 화면에 반영한다. 채널 추가 화면에서 돌아오는 순간 true 로 바뀐다.
 * onJoin 은 "이 화면을 보는 도중에" 멤버가 됐을 때만 한 번 불린다(이미 멤버였던 경우에는 부르지 않는다).
 */
export function useMember(onJoin?: () => void): boolean {
  const [member, setMember] = useState(false);
  useEffect(() => {
    let off: (() => void) | undefined;
    let was = isMember();
    const sync = () => {
      const now = isMember();
      setMember(now);
      if (now && !was) { was = true; onJoin?.(); }
    };
    /* member.js 는 defer 로 실려 화면보다 조금 늦을 수 있다 — 실릴 때까지 잠깐 기다렸다가 연결한다 */
    let tries = 0;
    const link = () => {
      const m = api();
      if (!m) return false;
      was = m.is(); setMember(was);
      off = m.on(sync);
      return true;
    };
    const id = link() ? 0 : window.setInterval(() => { if (link() || ++tries > 20) window.clearInterval(id); }, 150);
    window.addEventListener("aisaju:member", sync);
    return () => { if (id) window.clearInterval(id); off?.(); window.removeEventListener("aisaju:member", sync); };
    // onJoin 은 화면이 처음 뜰 때의 것을 쓴다(다시 연결하지 않는다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return member;
}
