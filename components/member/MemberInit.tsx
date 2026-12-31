"use client";

import { useEffect } from "react";
import { track } from "@/lib/worries/links";
import "@/lib/member/client";      // window.AJMember 의 형(type)을 알려 준다

/**
 * 멤버 인식 모듈(public/member.js)에 사이트의 기록 함수를 이어 준다 — 화면에는 아무것도 그리지 않는다.
 * 「채널 추가 → 돌아옴 → 멤버」가 일어난 횟수(member_join)가 다른 클릭 기록과 같은 표(events)에 쌓인다.
 * app/layout.tsx 에 한 번만 얹는다.
 */
export default function MemberInit() {
  useEffect(() => {
    let tries = 0;
    const link = () => {
      if (!window.AJMember) return false;
      window.AJMember.setTracker((name, props) => track(name, props));
      return true;
    };
    if (link()) return;
    const id = window.setInterval(() => { if (link() || ++tries > 20) window.clearInterval(id); }, 150);
    return () => window.clearInterval(id);
  }, []);
  return null;
}
