"use client";

import { type ReactNode } from "react";
import { useHub } from "@/lib/hub/client";
import { useMember, memberBegin } from "@/lib/member/client";
import { HUB_DEFAULT } from "@/lib/hub/policy";
import HubJoin from "./HubJoin";
import HubStatus from "./HubStatus";

/**
 * 감수 요청 문지기 — 소장 감수 리포트(후불 복채) 신청서 앞에 선다.
 *   가입 전        가입 칸을 보여 준다
 *   가입, 도장 부족  「다른 날 한 번 더 오시면 열립니다」 + 다시 오기 쉽게 하는 것들
 *   한 달·하루 한도  언제 다시 열리는지
 *   자격 있음       children(신청서)을 그대로 보여 준다
 * 진짜 판정은 서버가 한다(lib/hub/service.ts reserve) — 여기는 안내다.
 */
const box = "rounded-2xl border border-[#DCE7F8] bg-white px-4 py-4";

export default function ReviewGate({ from, children }: { from: string; children: ReactNode }) {
  const { state, loading, error } = useHub();
  const member = useMember();

  if (loading) return <p className="rounded-2xl bg-white px-4 py-6 text-center text-[13.5px] text-[#64748B]">회원 상태를 확인하고 있습니다…</p>;
  if (!state) return <p className="rounded-2xl bg-[#FFF1F1] px-4 py-4 text-[13.5px] font-semibold text-[#B42318]">{error ?? "회원 상태를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요."}</p>;

  return (
    <div className="space-y-3">
      <HubStatus s={state} compact={!state.canRequest} />
      {state.canRequest ? children : state.reason === "join" ? (
        <>
          <div className={box}>
            <p className="break-keep text-[15px] font-extrabold text-[#12224A]">소장 감수 리포트는 회원에게 엽니다</p>
            <ol className="mt-2 space-y-1.5 text-[13.5px] leading-relaxed text-[#334155]">
              <li className="break-keep">1. 아래에서 <b>가입</b>합니다(이름·연락처).</li>
              <li className="break-keep">2. <b>다른 날 한 번 더</b> 들르면 감수 요청권이 열립니다.</li>
              <li className="break-keep">3. 요청하면 최형철 소장이 직접 감수해 전달합니다. <b>복채는 받아 본 뒤, 마음 가는 만큼</b>입니다.</li>
            </ol>
            <p className="mt-2 break-keep text-[12px] text-[#94A3B8]">감수 요청은 하루 {HUB_DEFAULT.dailyMax}건 선착순입니다. 소장님께 초대 주소를 받으셨다면 방문 조건 없이 바로 열립니다.</p>
          </div>
          <HubJoin from={from} />
        </>
      ) : (
        <div className={box}>
          {state.reason === "visit" && (
            <>
              <p className="break-keep text-[15px] font-extrabold text-[#12224A]">가입됐습니다. 오늘이 첫 번째 도장이에요</p>
              <p className="mt-1.5 break-keep text-[13.5px] leading-relaxed text-[#334155]">내일이든 모레든 <b>다른 날 한 번 더</b> 오시면 감수 요청권이 열립니다. 그동안 AI 한 장 요약은 바로 받아 보실 수 있어요.</p>
              <div className="mt-3 grid gap-2">
                {!member && (
                  <button type="button" onClick={() => memberBegin(`gate_${from}`)} className="rounded-xl bg-[#FEE500] px-4 py-2.5 text-center text-[#3C1E1E]">
                    <span className="block text-[14.5px] font-extrabold">카톡 채널 추가하기</span>
                    <span className="block whitespace-nowrap text-[11.5px] font-semibold opacity-75">월·목 아침 소식이 오면 다시 들르기 쉬워요</span>
                  </button>
                )}
                <a href="/2027?utm=gate" className="rounded-xl border border-[#DCE7F8] px-4 py-3 text-center text-[14px] font-bold text-[#12224A]">AI 한 장 요약 먼저 받기</a>
              </div>
            </>
          )}
          {state.reason === "month" && <p className="break-keep text-[14px] font-bold leading-relaxed text-[#12224A]">이번 달 감수 요청({state.monthQuota}건)을 모두 쓰셨습니다. 다음 달 1일에 다시 열립니다.</p>}
          {state.reason === "today" && <p className="break-keep text-[14px] font-bold leading-relaxed text-[#12224A]">오늘 감수 요청은 마감됐습니다(하루 {state.todayMax}건 선착순). 내일 0시에 다시 열립니다.</p>}
          {state.reason === "off" && <p className="break-keep text-[14px] font-bold leading-relaxed text-[#12224A]">지금은 감수 요청을 잠시 쉬고 있습니다. 카카오톡 채널로 문의해 주세요.</p>}
        </div>
      )}
    </div>
  );
}
