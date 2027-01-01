"use client";

import type { Lang } from "@/lib/i18n";
import { levelOf, levelText } from "@/lib/hub/levels";
import type { HubState } from "@/lib/hub/types";
import { useHubDict } from "./useHubDict";

/**
 * 내 회원 상태 한 장 — 등급 · 방문 도장 · 이번 달 요청권 · 오늘 남은 자리.
 * 가입 전에는 「오늘 남은 자리」만 보여 준다.
 */
export default function HubStatus({ s, compact, lang }: { s: HubState; compact?: boolean; lang?: Lang }) {
  const { d, lang: L } = useHubDict(lang);
  const left = Math.max(0, s.todayMax - s.todayUsed);
  const got = Math.min(s.need, s.visitDays ?? 0);
  const stamps = Array.from({ length: s.need }, (_, i) => i < got);
  const special = s.tier === "acq" || s.tier === "regular";
  /* 이름 옆 등급 — 머리줄 칩·등급 카드와 같은 이름을 쓴다(도장이 모자라면 「회원 준비」). 이름은 lib/hub/levels.ts */
  const levelName = levelText(L).name[levelOf({ channel: false, joined: s.joined, tier: s.tier, visitOk: s.visitOk })];
  return (
    <div lang={L} className="rounded-2xl bg-[#12224A] px-4 py-3.5 text-white">
      {/* 긴 언어에서는 한 줄에 다 안 들어간다 — 그때는 「남은 자리」가 아랫줄로 내려간다 */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <p className="min-w-0 max-w-full truncate text-[14.5px] font-extrabold">
          {s.joined ? <>{d.nameOf(s.nameMasked ?? "")} <span className="ml-1 rounded-full bg-[#FFE066] px-2 py-0.5 align-[1px] text-[11.5px] font-black text-[#12224A]">{levelName}</span></> : d.notMember}
        </p>
        <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-black ${left > 0 ? "bg-white/15 text-[#FFE58A]" : "bg-white/10 text-[#9DB8F5]"}`}>{d.seats(left, s.todayMax)}</span>
      </div>
      {s.joined && (
        <div className="mt-2.5 flex items-center gap-3">
          {special ? (
            <p className="break-keep text-[12.5px] text-[#C9D6F5]">{d.special}</p>
          ) : (
            <>
              <div className="flex gap-1.5" aria-label={d.stampsAria(got, s.need)}>
                {stamps.map((on, i) => (
                  <span key={i} className={`grid h-7 w-7 place-items-center rounded-full border-2 text-[12px] font-black ${on ? "border-[#FFE066] bg-[#FFE066] text-[#12224A]" : "border-dashed border-white/35 text-white/45"}`}>{on ? "✓" : i + 1}</span>
                ))}
              </div>
              <p className="min-w-0 break-keep text-[12.5px] leading-snug text-[#C9D6F5]">{s.visitOk ? d.stampsDone : d.stampsMore}</p>
            </>
          )}
        </div>
      )}
      {s.joined && !compact && typeof s.monthQuota === "number" && (
        <p className="mt-2 text-[12px] text-[#9DB8F5]">{d.monthLeft(Math.max(0, s.monthQuota - (s.monthUsed ?? 0)), s.monthQuota)}</p>
      )}
    </div>
  );
}
