"use client";

import { useEffect, useState } from "react";
import { rememberInvite, useHub } from "@/lib/hub/client";
import { HUB_DEFAULT, REVIEW_KINDS, TIER_LABEL } from "@/lib/hub/policy";
import { useMember, memberBegin } from "@/lib/member/client";
import { recentOrders, type RecentOrder } from "@/lib/newyear/client";
import { getProduct, NEWYEAR } from "@/lib/newyear/catalog";
import { MEMBER_FREE_PER_DEVICE } from "@/lib/newyear/member-offer";
import HubJoin from "./HubJoin";
import HubStatus from "./HubStatus";

/**
 * 내 현황(/me) — 등급 · 방문 도장 · 감수 요청권 · 이 기기에서 신청한 내역.
 * 소장님이 준 초대 주소(/me?inv=코드)도 여기로 온다: 가입 전이면 가입할 때 함께 적용되고, 이미 회원이면 바로 등급이 오른다.
 */
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
const card = "rounded-2xl border border-[#DCE7F8] bg-white px-4 py-4";

export default function MePanel() {
  const { state, loading, error, applyInvite, leave, withdraw } = useHub();
  const [ask, setAsk] = useState<null | "leave" | "withdraw">(null);
  const [busy, setBusy] = useState(false);
  async function confirmAsk() {
    if (!ask || busy) return;
    setBusy(true);
    const r = ask === "withdraw" ? await withdraw() : await leave();
    setBusy(false);
    setNote(r.ok ? (ask === "withdraw" ? "탈퇴했습니다. 이름·연락처와 이 기기의 연결을 지웠습니다." : "이 기기에서 나갔습니다. 같은 이름·연락처로 다시 가입하면 그대로 이어집니다.") : r.error ?? "처리하지 못했습니다. 잠시 뒤 다시 눌러 주세요.");
    setAsk(null);
  }
  const member = useMember();
  const [recent, setRecent] = useState<RecentOrder[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [invite, setInvite] = useState("");

  useEffect(() => { setRecent(recentOrders()); setInvite(rememberInvite()); }, []);
  /* 이미 회원인데 초대 주소로 들어왔으면 그 자리에서 등급을 올린다 */
  useEffect(() => {
    if (!state?.joined || !invite || state.tier !== "member") return;
    void applyInvite(invite).then((r) => { setInvite(""); setNote(r.ok ? "초대 주소가 적용됐습니다. 방문 조건 없이 감수 요청을 낼 수 있습니다." : r.error ?? null); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.joined, invite]);

  return (
    <div className="mx-auto w-full max-w-[560px] px-5 pb-16 pt-6">
      <h1 className="text-[24px] font-black tracking-[-0.03em] text-[#12224A]">내 현황</h1>
      <p className="mt-1 break-keep text-[13.5px] text-[#64748B]">등급과 방문 도장, 소장 감수 요청권을 한곳에서 봅니다.</p>

      <div className="mt-4 space-y-3">
        {loading && <p className={`${card} text-center text-[13.5px] text-[#64748B]`}>불러오는 중…</p>}
        {!loading && !state && <p className="rounded-2xl bg-[#FFF1F1] px-4 py-4 text-[13.5px] font-semibold text-[#B42318]">{error ?? "불러오지 못했습니다. 잠시 뒤 다시 열어 주세요."}</p>}
        {state && <HubStatus s={state} />}
        {note && <p role="status" className="break-keep rounded-xl bg-[#ECFDF5] px-3.5 py-3 text-[13px] font-semibold text-[#047857]">{note}</p>}
        {state && !state.joined && invite && <p className="break-keep rounded-xl bg-[#FFFBEA] px-3.5 py-3 text-[13px] font-semibold text-[#7A5B00]">초대 주소로 오셨습니다. 아래에서 가입하시면 방문 조건 없이 감수 요청권이 열립니다.</p>}
        {state && !state.joined && <HubJoin from="me" />}

        {state?.joined && (
          <div className={card}>
            <p className="text-[15px] font-extrabold text-[#12224A]">소장 감수 리포트 요청</p>
            <p className="mt-1 break-keep text-[12.5px] leading-relaxed text-[#64748B]">{state.canRequest ? "지금 요청하실 수 있습니다. 복채는 받아 본 뒤 마음 가는 만큼입니다." : state.reason === "visit" ? "다른 날 한 번 더 오시면 열립니다." : state.reason === "today" ? "오늘은 마감됐습니다. 내일 0시에 다시 열립니다." : state.reason === "month" ? "이번 달 요청을 모두 쓰셨습니다." : "지금은 요청을 받지 않습니다."}</p>
            <div className="mt-3 grid gap-2">
              <a href={`${NEWYEAR.path}/saju-premium?utm=me`} className="flex items-center justify-between rounded-xl border border-[#DCE7F8] px-3.5 py-3 text-[14px] font-bold text-[#12224A]"><span>{REVIEW_KINDS["ny:saju-premium"].name}</span><span className="text-[12px] font-semibold text-[#64748B]">제안 복채 {won(REVIEW_KINDS["ny:saju-premium"].suggest)}</span></a>
              <a href={`${NEWYEAR.path}/tojeong-detail?utm=me`} className="flex items-center justify-between rounded-xl border border-[#DCE7F8] px-3.5 py-3 text-[14px] font-bold text-[#12224A]"><span>{REVIEW_KINDS["ny:tojeong-detail"].name}</span><span className="text-[12px] font-semibold text-[#64748B]">제안 복채 {won(REVIEW_KINDS["ny:tojeong-detail"].suggest)}</span></a>
              <a href="/consult?mode=simple&item=reportOnly&utm=me" className="flex items-center justify-between rounded-xl border border-[#DCE7F8] px-3.5 py-3 text-[14px] font-bold text-[#12224A]"><span>{REVIEW_KINDS["cs:reportOnly"].name} 10~20장</span><span className="text-[12px] font-semibold text-[#64748B]">제안 복채 {won(REVIEW_KINDS["cs:reportOnly"].suggest)}</span></a>
            </div>
            <a href="/bokchae?utm=me" className="mt-3 block text-center text-[13px] font-semibold text-[#3B6CF5] underline">받아 본 리포트의 복채 보내기</a>
          </div>
        )}

        {recent.length > 0 && (
          <div className={card}>
            <p className="text-[15px] font-extrabold text-[#12224A]">이 기기에서 신청한 내역</p>
            <div className="mt-2 grid gap-1.5">
              {recent.slice(0, 8).map((r) => (
                <a key={r.token} href={`${NEWYEAR.path}/o/${r.token}`} className="flex items-center justify-between rounded-xl bg-[#F7FAFF] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#12224A]"><span className="min-w-0 truncate">{getProduct(r.productKey)?.name ?? "신청"}</span><span className="shrink-0 text-[12px] text-[#64748B]">{r.refNo}</span></a>
              ))}
            </div>
          </div>
        )}

        <div className={card}>
          <p className="text-[15px] font-extrabold text-[#12224A]">등급마다 받는 것</p>
          <ul className="mt-2 space-y-2 text-[13.5px] leading-relaxed text-[#334155]">
            <li className="break-keep"><b>방문자</b> — 오늘의 기운 · 주역 새해 카드 · 오행 진단 · 읽을거리 · 무료 1문 1답</li>
            <li className="break-keep"><b>멤버</b>(카톡 채널 친구) — 토정비결·사주명리 한 장 요약 무료(가족·친구 {MEMBER_FREE_PER_DEVICE}장까지) · AI 오행 해설{member ? " ✓" : ""}</li>
            <li className="break-keep"><b>{TIER_LABEL.member}</b>(가입 + 서로 다른 날 {HUB_DEFAULT.visitDays}번 방문) — 소장 감수 리포트 요청, 복채는 받아 본 뒤 자율 · 한 달 {HUB_DEFAULT.monthly.member}건</li>
            <li className="break-keep"><b>{TIER_LABEL.acq}·{TIER_LABEL.regular}</b>(소장님 초대·지정) — 방문 조건 없이 요청, 먼저 처리 · 한 달 {HUB_DEFAULT.monthly.acq}건</li>
          </ul>
          <p className="mt-2 break-keep text-[12px] text-[#94A3B8]">감수 요청은 하루 {HUB_DEFAULT.dailyMax}건 선착순입니다. 상담은 예전처럼 따로 신청합니다.</p>
          {!member && <button type="button" onClick={() => memberBegin("me")} className="mt-3 block w-full rounded-xl bg-[#FEE500] px-4 py-3 text-[14.5px] font-extrabold text-[#3C1E1E]">카톡 채널 추가하고 멤버 되기</button>}
        </div>

        {state?.joined && !ask && (
          <p className="text-center text-[12.5px] text-[#94A3B8]">
            <button type="button" onClick={() => setAsk("leave")} className="px-2 py-2 underline">이 기기에서 나가기</button>
            <span aria-hidden> · </span>
            <button type="button" onClick={() => setAsk("withdraw")} className="px-2 py-2 underline">회원 탈퇴</button>
          </p>
        )}
        {state?.joined && ask && (
          <div className={card}>
            <p className="break-keep text-[14px] font-extrabold text-[#12224A]">{ask === "withdraw" ? "회원에서 탈퇴할까요?" : "이 기기에서 나갈까요?"}</p>
            <p className="mt-1.5 break-keep text-[12.5px] leading-relaxed text-[#64748B]">
              {ask === "withdraw"
                ? "이름·연락처와 방문 도장, 기기 연결을 지웁니다. 이미 내신 감수 요청은 그대로 전해 드립니다. 다시 가입하면 도장은 처음부터 모읍니다."
                : "이 브라우저의 연결만 끊습니다. 회원 기록과 도장은 남아 있어, 같은 이름·연락처로 다시 가입하면 그대로 이어집니다."}
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" disabled={busy} onClick={() => void confirmAsk()} className="flex-1 rounded-xl bg-[#12224A] px-4 py-3 text-[14px] font-extrabold text-white disabled:opacity-60">{busy ? "처리 중…" : ask === "withdraw" ? "탈퇴하기" : "나가기"}</button>
              <button type="button" disabled={busy} onClick={() => setAsk(null)} className="flex-1 rounded-xl border border-[#DCE7F8] px-4 py-3 text-[14px] font-bold text-[#12224A]">그대로 두기</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
