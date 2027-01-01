"use client";

import type { Lang } from "@/lib/i18n";
import { HUB_DEFAULT } from "@/lib/hub/policy";
import { LADDER, LADDER_AT, levelOf, levelText, type LevelKey } from "@/lib/hub/levels";
import type { HubState } from "@/lib/hub/types";
import { MEMBER_FREE_PER_DEVICE } from "@/lib/newyear/member-offer";
import { rich } from "./rich";
import { useHubDict } from "./useHubDict";

/**
 * 등급 카드(내 현황 맨 위) — 지금 등급 · 등급 줄 · 조건 체크 · 다음 단계 (2027-01-01)
 *
 *   · 등급은 「가장 높은 것 하나」만 크게 보인다. 이름은 lib/hub/levels.ts 에서 온다.
 *   · 채널 추가와 가입은 따로 움직인다(회원인데 채널 친구가 아닐 수 있다) — 그래서 조건은 체크 두 줄로 따로 보여 준다.
 *     채널을 추가하지 않은 회원에게는 「카톡 채널 추가 → AI 한 장 무료」가 빈 칸으로 남아, 추가할 이유가 보인다.
 *   · 지인은 사다리의 한 칸이 아니라 표식이다 — 등급 줄에서는 「회원」 칸에 서고, 아래에 한 줄로 알려 준다.
 *
 * 색은 머리줄 칩(public/level.js)과 같은 값을 쓴다 — 진한 바탕에 흰색·노란 글씨(2027-01-01 소장님).
 */
const TONE: Record<LevelKey, string> = {
  guest: "border-[#2563EB] bg-[#2563EB] text-white",
  friend: "border-[#3C1E1E] bg-[#3C1E1E] text-[#FEE500]",
  pre: "border-[#1E3A8A] bg-[#1E3A8A] text-white",
  member: "border-[#12224A] bg-[#12224A] text-[#FFE066]",
  acq: "border-[#12224A] bg-[#12224A] text-[#FFE066]",
  regular: "border-[#8A1538] bg-[#8A1538] text-[#FFE28A]",
};

function Check({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-black ${on ? "bg-[#12B76A] text-white" : "border-2 border-dashed border-[#C5D3E8] text-transparent"}`}>✓</span>
  );
}

export default function LevelCard({ state, channel, onChannel, onJoin, lang }: {
  state: HubState | null;
  /** 이 브라우저가 카톡 채널 친구인가 (lib/member/client.ts 의 useMember) */
  channel: boolean;
  /** 「추가하기」 — 채널 추가 화면을 연다 */
  onChannel: () => void;
  /** 「가입하기」 — 가입 칸으로 내려간다 */
  onJoin: () => void;
  lang?: Lang;
}) {
  const { d, lang: L } = useHubDict(lang);
  const names = levelText(L).name;
  const joined = !!state?.joined;
  const key = levelOf({ channel, joined, tier: state?.tier, visitOk: state?.visitOk });
  const at = LADDER_AT[key];
  const need = state?.need ?? HUB_DEFAULT.visitDays;
  const got = joined ? Math.min(need, state?.visitDays ?? 0) : 0;
  const special = key === "acq" || key === "regular";
  const quota = state?.monthQuota ?? HUB_DEFAULT.monthly[special ? "acq" : "member"];
  const joinOk = key === "member" || special;
  const initial = joined && state?.nameMasked ? [...state.nameMasked][0] : [...names[key]][0];

  return (
    <section lang={L} aria-label={d.lv.now} className="rounded-2xl border border-[#DCE7F8] bg-white px-4 py-4">
      <div className="flex items-center gap-3">
        <span aria-hidden className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border text-[17px] font-black ${TONE[key]}`}>{initial}</span>
        <div className="min-w-0">
          <p className="text-[12px] font-bold text-[#64748B]">{d.lv.now}</p>
          <p className="flex flex-wrap items-baseline gap-x-2 text-[21px] font-black leading-tight tracking-[-0.03em] text-[#12224A]">
            {names[key]}
            {joined && state?.nameMasked && <span className="text-[13px] font-bold text-[#64748B]">{d.nameOf(state.nameMasked)}</span>}
          </p>
        </div>
      </div>

      {/* 등급 줄 — 지금 서 있는 칸만 색을 넣는다(지나온 칸을 「했다」고 하지 않는다: 채널 추가 없이 회원이 된 분도 있다) */}
      <ol aria-label={d.lv.ladderAria} className="mt-3.5 grid grid-cols-4 gap-1.5">
        {LADDER.map((k) => {
          const here = k === at;
          return (
            <li key={k} aria-current={here ? "step" : undefined}
              className={`truncate rounded-lg border px-1 py-2 text-center text-[12.5px] ${here ? `${TONE[key]} font-black` : "border-[#E4ECF8] bg-white font-semibold text-[#94A3B8]"}`}>
              {names[k]}
            </li>
          );
        })}
      </ol>
      {key === "acq" && <p className="mt-2 break-keep text-[12px] text-[#64748B]">{d.lv.acqNote}</p>}

      {/* 조건 체크 — 채널 추가 · 가입(+도장) */}
      <ul className="mt-3.5 divide-y divide-[#EEF3FB] border-y border-[#EEF3FB]">
        <li className="flex items-start gap-2.5 py-3">
          <Check on={channel} />
          <div className="min-w-0 flex-1">
            <p className="break-keep text-[14px] font-extrabold text-[#12224A]">{d.lv.chTitle}</p>
            <p className="mt-0.5 break-keep text-[12.5px] leading-snug text-[#64748B]">{d.lv.chDesc(MEMBER_FREE_PER_DEVICE)}</p>
          </div>
          {channel
            ? <span className="shrink-0 whitespace-nowrap pt-0.5 text-[12px] font-bold text-[#039855]">{d.lv.chDone}</span>
            : <button type="button" onClick={onChannel} className="shrink-0 whitespace-nowrap rounded-full bg-[#FEE500] px-3 py-2 text-[12.5px] font-extrabold text-[#3C1E1E]">{d.lv.chBtn}</button>}
        </li>
        <li className="flex items-start gap-2.5 py-3">
          <Check on={joinOk} />
          <div className="min-w-0 flex-1">
            <p className="break-keep text-[14px] font-extrabold text-[#12224A]">{special ? d.lv.specialTitle(names[key]) : d.lv.joinTitle(got, need)}</p>
            <p className="mt-0.5 break-keep text-[12.5px] leading-snug text-[#64748B]">{special ? d.lv.specialDesc(quota) : d.lv.joinDesc(quota)}</p>
          </div>
          {joinOk
            ? <span className="shrink-0 whitespace-nowrap pt-0.5 text-[12px] font-bold text-[#039855]">{d.lv.joinDone}</span>
            : joined
              ? <span className="shrink-0 whitespace-nowrap pt-0.5 text-[12px] font-bold text-[#1D4ED8]">{d.lv.joinWait}</span>
              : <button type="button" onClick={onJoin} className="shrink-0 whitespace-nowrap rounded-full bg-[#12224A] px-3 py-2 text-[12.5px] font-extrabold text-white">{d.lv.joinBtn}</button>}
        </li>
      </ul>

      <p className="mt-3 break-keep rounded-xl bg-[#F7FAFF] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#334155]">{rich(d.lv.next[key])}</p>
    </section>
  );
}
