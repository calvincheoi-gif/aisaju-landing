"use client";

import { TIER_LABEL } from "@/lib/hub/policy";
import type { HubState } from "@/lib/hub/types";

/**
 * 내 회원 상태 한 장 — 등급 · 방문 도장 · 이번 달 요청권 · 오늘 남은 자리.
 * 가입 전에는 「오늘 남은 자리」만 보여 준다.
 */
export default function HubStatus({ s, compact }: { s: HubState; compact?: boolean }) {
  const left = Math.max(0, s.todayMax - s.todayUsed);
  const stamps = Array.from({ length: s.need }, (_, i) => i < Math.min(s.need, s.visitDays ?? 0));
  const special = s.tier === "acq" || s.tier === "regular";
  return (
    <div className="rounded-2xl bg-[#12224A] px-4 py-3.5 text-white">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-[14.5px] font-extrabold">
          {s.joined ? <>{s.nameMasked} 님 <span className="ml-1 rounded-full bg-[#FFE066] px-2 py-0.5 align-[1px] text-[11.5px] font-black text-[#12224A]">{TIER_LABEL[s.tier ?? "member"]}</span></> : "아직 회원이 아니에요"}
        </p>
        <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-black ${left > 0 ? "bg-white/15 text-[#FFE58A]" : "bg-white/10 text-[#9DB8F5]"}`}>오늘 남은 자리 {left}/{s.todayMax}</span>
      </div>
      {s.joined && (
        <div className="mt-2.5 flex items-center gap-3">
          {special ? (
            <p className="break-keep text-[12.5px] text-[#C9D6F5]">방문 조건 없이 감수 요청을 낼 수 있습니다.</p>
          ) : (
            <>
              <div className="flex gap-1.5" aria-label={`방문 도장 ${Math.min(s.need, s.visitDays ?? 0)}/${s.need}`}>
                {stamps.map((on, i) => (
                  <span key={i} className={`grid h-7 w-7 place-items-center rounded-full border-2 text-[12px] font-black ${on ? "border-[#FFE066] bg-[#FFE066] text-[#12224A]" : "border-dashed border-white/35 text-white/45"}`}>{on ? "✓" : i + 1}</span>
                ))}
              </div>
              <p className="min-w-0 break-keep text-[12.5px] leading-snug text-[#C9D6F5]">{s.visitOk ? "방문 도장을 모두 모았습니다." : "다른 날 한 번 더 오시면 감수 요청권이 열립니다."}</p>
            </>
          )}
        </div>
      )}
      {s.joined && !compact && typeof s.monthQuota === "number" && (
        <p className="mt-2 text-[12px] text-[#9DB8F5]">이번 달 감수 요청 {Math.max(0, s.monthQuota - (s.monthUsed ?? 0))}건 남음 (한 달 {s.monthQuota}건)</p>
      )}
    </div>
  );
}
