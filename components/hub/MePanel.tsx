"use client";

import { useEffect, useState } from "react";
import { rememberInvite, useHub } from "@/lib/hub/client";
import { HUB_DEFAULT, REVIEW_KINDS } from "@/lib/hub/policy";
import { formatPrice } from "@/lib/i18n";
import { useMember, memberBegin } from "@/lib/member/client";
import { recentOrders, type RecentOrder } from "@/lib/newyear/client";
import { getProduct, NEWYEAR } from "@/lib/newyear/catalog";
import { MEMBER_FREE_PER_DEVICE } from "@/lib/newyear/member-offer";
import HubJoin from "./HubJoin";
import HubStatus from "./HubStatus";
import LevelCard from "./LevelCard";
import { rich } from "./rich";
import { useHubDict } from "./useHubDict";

/**
 * 내 현황(/me) — 등급 · 방문 도장 · 감수 요청권 · 이 기기에서 신청한 내역 · 나가기/탈퇴.
 * 맨 위는 등급 카드(LevelCard · 2027-01-01): 지금 등급 · 등급 줄 · 조건 체크 · 다음 단계. 홈 머리줄의 등급 칩을 누르면 여기로 온다.
 * 소장님이 준 초대 주소(/me?inv=코드)도 여기로 온다: 가입 전이면 가입할 때 함께 적용되고, 이미 회원이면 바로 등급이 오른다.
 * 새해운 상세본 2종은 한국어 화면뿐이라, 다른 언어에서는 입문 리포트만 요청 목록에 보인다.
 */
const card = "rounded-2xl border border-[#DCE7F8] bg-white px-4 py-4";
const row = "flex items-center justify-between gap-3 rounded-xl border border-[#DCE7F8] px-3.5 py-3 text-[14px] font-bold text-[#12224A]";

export default function MePanel() {
  const { state, loading, applyInvite, leave, withdraw } = useHub();
  const { d, lang } = useHubDict();
  const won = (n: number) => formatPrice(n, lang);
  const member = useMember();
  const [recent, setRecent] = useState<RecentOrder[]>([]);
  /* 알림은 종류만 기억하고, 글은 그릴 때 지금 언어로 고른다. text 는 서버가 준 한국어 안내(한국어 화면에서만 쓴다) */
  const [note, setNote] = useState<null | { k: "inviteApplied" | "doneLeave" | "doneWithdraw" | "actFail" } | { text: string }>(null);
  const [invite, setInvite] = useState("");
  const [ask, setAsk] = useState<null | "leave" | "withdraw">(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setRecent(recentOrders()); setInvite(rememberInvite()); }, []);
  /* 이미 회원인데 초대 주소로 들어왔으면 그 자리에서 등급을 올린다 */
  useEffect(() => {
    if (!state?.joined || !invite || state.tier !== "member") return;
    void applyInvite(invite).then((r) => { setInvite(""); setNote(r.ok ? { k: "inviteApplied" } : r.error ? { text: r.error } : null); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.joined, invite]);

  /* 나가기·탈퇴는 화면 안에서 한 번 더 확인한다(브라우저 확인 창은 카톡 안 브라우저에서 안 뜨는 일이 있다) */
  async function confirmAsk() {
    if (!ask || busy) return;
    setBusy(true);
    const r = ask === "withdraw" ? await withdraw() : await leave();
    setBusy(false);
    setNote(r.ok ? { k: ask === "withdraw" ? "doneWithdraw" : "doneLeave" } : { k: "actFail" });
    setAsk(null);
  }

  const noteText = !note ? null : "k" in note ? d[note.k] : lang === "ko" ? note.text : d.actFail;
  const reqMsg = !state ? "" : state.canRequest ? d.reqCan : state.reason === "visit" ? d.reqVisit : state.reason === "today" ? d.reqToday : state.reason === "month" ? d.reqMonth : d.reqOff;
  const tiers = d.tiers({ free: MEMBER_FREE_PER_DEVICE, days: state?.need ?? HUB_DEFAULT.visitDays, m1: HUB_DEFAULT.monthly.member, m2: HUB_DEFAULT.monthly.acq });

  return (
    <div lang={lang} className="mx-auto w-full max-w-[560px] px-5 pb-16 pt-6">
      <h1 className="text-[24px] font-black tracking-[-0.03em] text-[#12224A]">{d.meTitle}</h1>
      <p className="mt-1 break-keep text-[13.5px] text-[#64748B]">{d.meSub}</p>

      <div className="mt-4 space-y-3">
        {loading && <p className={`${card} text-center text-[13.5px] text-[#64748B]`}>{d.loading}</p>}
        {!loading && !state && <p className="rounded-2xl bg-[#FFF1F1] px-4 py-4 text-[13.5px] font-semibold text-[#B42318]">{d.loadFail}</p>}
        {state && <LevelCard state={state} channel={member} onChannel={() => memberBegin("me_level")} onJoin={() => document.getElementById("hub-join")?.scrollIntoView({ behavior: "smooth", block: "center" })} />}
        {state && <HubStatus s={state} />}
        {noteText && <p role="status" className="break-keep rounded-xl bg-[#ECFDF5] px-3.5 py-3 text-[13px] font-semibold text-[#047857]">{noteText}</p>}
        {state && !state.joined && invite && <p className="break-keep rounded-xl bg-[#FFFBEA] px-3.5 py-3 text-[13px] font-semibold text-[#7A5B00]">{d.inviteArrived}</p>}
        {state && !state.joined && <div id="hub-join"><HubJoin from="me" /></div>}

        {state?.joined && (
          <div className={card}>
            <p className="text-[15px] font-extrabold text-[#12224A]">{d.reqTitle}</p>
            <p className="mt-1 break-keep text-[12.5px] leading-relaxed text-[#64748B]">{reqMsg}</p>
            <div className="mt-3 grid gap-2">
              {lang === "ko" && (
                <>
                  <a href={`${NEWYEAR.path}/saju-premium?utm=me`} className={row}><span className="min-w-0 break-keep">{d.kind["ny:saju-premium"]}</span><span className="shrink-0 text-[12px] font-semibold text-[#64748B]">{d.suggestTag(won(REVIEW_KINDS["ny:saju-premium"].suggest))}</span></a>
                  <a href={`${NEWYEAR.path}/tojeong-detail?utm=me`} className={row}><span className="min-w-0 break-keep">{d.kind["ny:tojeong-detail"]}</span><span className="shrink-0 text-[12px] font-semibold text-[#64748B]">{d.suggestTag(won(REVIEW_KINDS["ny:tojeong-detail"].suggest))}</span></a>
                </>
              )}
              <a href="/consult?mode=simple&item=reportOnly&utm=me" className={row}><span className="min-w-0 break-keep">{d.kind["cs:reportOnly"]}</span><span className="shrink-0 text-[12px] font-semibold text-[#64748B]">{d.suggestTag(won(REVIEW_KINDS["cs:reportOnly"].suggest))}</span></a>
            </div>
            <a href="/bokchae?utm=me" className="mt-3 block break-keep text-center text-[13px] font-semibold text-[#3B6CF5] underline">{d.tipLink}</a>
          </div>
        )}

        {recent.length > 0 && (
          <div className={card}>
            <p className="text-[15px] font-extrabold text-[#12224A]">{d.recentTitle}</p>
            <div className="mt-2 grid gap-1.5">
              {recent.slice(0, 8).map((r) => (
                <a key={r.token} href={`${NEWYEAR.path}/o/${r.token}`} className="flex items-center justify-between rounded-xl bg-[#F7FAFF] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#12224A]"><span className="min-w-0 truncate">{getProduct(r.productKey)?.name ?? d.recentFallback}</span><span className="shrink-0 text-[12px] text-[#64748B]">{r.refNo}</span></a>
              ))}
            </div>
          </div>
        )}

        <div className={card}>
          <p className="text-[15px] font-extrabold text-[#12224A]">{d.tiersTitle}</p>
          <ul className="mt-2 space-y-2 text-[13.5px] leading-relaxed text-[#334155]">
            {tiers.map((t, i) => <li key={i} className="break-keep">{rich(t)}</li>)}
          </ul>
          <p className="mt-2 break-keep text-[12px] text-[#94A3B8]">{d.tiersNote(state?.todayMax ?? HUB_DEFAULT.dailyMax)}</p>
        </div>

        {state?.joined && !ask && (
          <p className="text-center text-[12.5px] text-[#94A3B8]">
            <button type="button" onClick={() => setAsk("leave")} className="px-2 py-2 underline">{d.leave}</button>
            <span aria-hidden> · </span>
            <button type="button" onClick={() => setAsk("withdraw")} className="px-2 py-2 underline">{d.withdraw}</button>
          </p>
        )}
        {state?.joined && ask && (
          <div className={card}>
            <p className="break-keep text-[14px] font-extrabold text-[#12224A]">{ask === "withdraw" ? d.askWithdrawTitle : d.askLeaveTitle}</p>
            <p className="mt-1.5 break-keep text-[12.5px] leading-relaxed text-[#64748B]">{ask === "withdraw" ? d.askWithdrawDesc : d.askLeaveDesc}</p>
            <div className="mt-3 flex gap-2">
              <button type="button" disabled={busy} onClick={() => void confirmAsk()} className="flex-1 rounded-xl bg-[#12224A] px-4 py-3 text-[14px] font-extrabold text-white disabled:opacity-60">{busy ? d.busy : ask === "withdraw" ? d.doWithdraw : d.doLeave}</button>
              <button type="button" disabled={busy} onClick={() => setAsk(null)} className="flex-1 rounded-xl border border-[#DCE7F8] px-4 py-3 text-[14px] font-bold text-[#12224A]">{d.keep}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
