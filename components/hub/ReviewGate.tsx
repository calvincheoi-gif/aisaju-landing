"use client";

import { type ReactNode } from "react";
import { useHub } from "@/lib/hub/client";
import { useMember, memberBegin } from "@/lib/member/client";
import type { Lang } from "@/lib/i18n";
import HubJoin from "./HubJoin";
import HubStatus from "./HubStatus";
import { rich } from "./rich";
import { useHubDict } from "./useHubDict";

/**
 * 감수 요청 문지기 — 소장 감수 리포트(후불 복채) 신청서 앞에 선다.
 *   가입 전        가입 칸을 보여 준다
 *   가입, 도장 부족  「다른 날 한 번 더 오시면 열립니다」 + 다시 오기 쉽게 하는 것들
 *   한 달·하루 한도  언제 다시 열리는지
 *   자격 있음       children(신청서)을 그대로 보여 준다
 * 진짜 판정은 서버가 한다(lib/hub/service.ts reserve) — 여기는 안내다.
 * lang: 화면 언어를 고정할 때(2027 새해운 화면은 한국어뿐이라 "ko").
 */
const box = "rounded-2xl border border-[#DCE7F8] bg-white px-4 py-4";

export default function ReviewGate({ from, children, lang }: { from: string; children: ReactNode; lang?: Lang }) {
  const { state, loading } = useHub();
  const member = useMember();
  const { d, lang: L } = useHubDict(lang);

  if (loading) return <p lang={L} className="rounded-2xl bg-white px-4 py-6 text-center text-[13.5px] text-[#64748B]">{d.gateLoading}</p>;
  if (!state) return <p lang={L} className="rounded-2xl bg-[#FFF1F1] px-4 py-4 text-[13.5px] font-semibold text-[#B42318]">{d.gateLoadFail}</p>;

  return (
    <div lang={L} className="space-y-3">
      <HubStatus s={state} compact={!state.canRequest} lang={lang} />
      {state.canRequest ? children : state.reason === "join" ? (
        <>
          <div className={box}>
            <p className="break-keep text-[15px] font-extrabold text-[#12224A]">{d.gateTitle}</p>
            <ol className="mt-2 space-y-1.5 text-[13.5px] leading-relaxed text-[#334155]">
              {d.gateSteps.map((t, i) => <li key={i} className="break-keep">{i + 1}. {rich(t)}</li>)}
            </ol>
            <p className="mt-2 break-keep text-[12px] text-[#94A3B8]">{d.gateNote(state.todayMax)}</p>
          </div>
          <HubJoin from={from} lang={lang} />
        </>
      ) : (
        <div className={box}>
          {state.reason === "visit" && (
            <>
              <p className="break-keep text-[15px] font-extrabold text-[#12224A]">{d.visitTitle}</p>
              <p className="mt-1.5 break-keep text-[13.5px] leading-relaxed text-[#334155]">{rich(d.visitDesc)}</p>
              <div className="mt-3 grid gap-2">
                {!member && (
                  <button type="button" onClick={() => memberBegin(`gate_${from}`)} className="rounded-xl bg-[#FEE500] px-4 py-2.5 text-center text-[#3C1E1E]">
                    <span className="block text-[14.5px] font-extrabold">{d.chBtn}</span>
                    <span className="block text-[11.5px] font-semibold opacity-75">{d.chBtnSub}</span>
                  </button>
                )}
                <a href={d.meanwhile.href} className="rounded-xl border border-[#DCE7F8] px-4 py-3 text-center text-[14px] font-bold text-[#12224A]">{d.meanwhile.label}</a>
              </div>
            </>
          )}
          {state.reason === "month" && <p className="break-keep text-[14px] font-bold leading-relaxed text-[#12224A]">{d.reason.month(state.monthQuota ?? 1)}</p>}
          {state.reason === "today" && <p className="break-keep text-[14px] font-bold leading-relaxed text-[#12224A]">{d.reason.today(state.todayMax)}</p>}
          {state.reason === "off" && <p className="break-keep text-[14px] font-bold leading-relaxed text-[#12224A]">{d.reason.off}</p>}
        </div>
      )}
    </div>
  );
}
