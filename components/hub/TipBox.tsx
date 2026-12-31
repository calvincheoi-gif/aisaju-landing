"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/worries/links";
import { siteConfig } from "@/lib/site-config";
import { formatPrice, type Lang } from "@/lib/i18n";
import { rich } from "./rich";
import { useHubDict } from "./useHubDict";

/**
 * 복채 칸 — 감수 리포트를 받아 본 뒤에만 나온다. 「마음 가는 만큼, 0원도 괜찮습니다」.
 *   ① 금액을 고르거나 적는다(제안 복채가 기준)  ② 카카오페이·계좌로 보낸다  ③ 「복채 보냈어요」로 알린다
 *   「이번엔 마음만」을 누르면 0원으로 남고, 후기 한 줄을 권한다.
 * 실제 송금은 사이트 밖에서 일어난다 — 여기서는 알림만 받는다(/api/hub/tip).
 * lang: 화면 언어를 고정할 때(2027 새해운 주문 화면은 "ko").
 */
type TipState = "none" | "zero" | "claimed" | "confirmed";

export default function TipBox({ refNo, suggest, defaultPayer, lang }: { refNo: string; suggest: number; defaultPayer?: string | null; lang?: Lang }) {
  const { d, lang: L } = useHubDict(lang);
  const won = (n: number) => formatPrice(n, L);
  const [st, setSt] = useState<TipState | null>(null);
  const [paid, setPaid] = useState<number | null>(null);
  const [amount, setAmount] = useState<number>(suggest);
  const [custom, setCustom] = useState("");
  const [payer, setPayer] = useState(defaultPayer ?? "");
  const [sent, setSent] = useState(false);            // 송금 단추나 계좌 복사를 거쳤는가
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    void fetch(`/api/hub/tip?ref=${encodeURIComponent(refNo)}`, { cache: "no-store" }).then((r) => r.json()).then((j) => {
      if (j?.ok && j.info) { setSt(j.info.tipState as TipState); setPaid(j.info.tipAmount ?? null); } else setSt("none");
    }).catch(() => setSt("none"));
  }, [refNo]);

  const half = Math.max(1000, Math.round(suggest / 2 / 100) * 100);
  const value = custom.trim() ? Math.max(0, Math.floor(Number(custom.replace(/[^\d]/g, "")) || 0)) : amount;

  async function send(n: number) {
    if (n > 0 && payer.trim().length < 2) { setMsg(d.needPayer); return; }
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/hub/tip", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refNo, amount: n, payer: payer.trim() }) });
      const j = await res.json();
      if (!j.ok) { setMsg(L === "ko" ? j.error ?? d.tipFail : d.tipFail); return; }
      setSt(j.tipState as TipState); setPaid(j.tipAmount ?? n);
      track("tip_claim", { ref: refNo.slice(0, 2), amount: n, suggest });
    } catch { setMsg(d.net); }
    finally { setBusy(false); }
  }
  const copy = async (text: string, done: string) => { try { await navigator.clipboard.writeText(text); setMsg(done); } catch { setMsg(text); } };

  /* 은행 이름과 계좌번호는 한 덩어리로 보인다 — 줄이 바뀌어도 중간에서 끊기지 않게 */
  const acct = `${siteConfig.payment.bank} ${siteConfig.payment.account}`;
  const [bankPre, bankPost = ""] = d.bankCopy(siteConfig.payment.bank, siteConfig.payment.account).split(acct);

  if (st === null) return null;
  const shell = "mt-5 rounded-2xl border-2 border-[#F2C94C] bg-[#FFFBEA] px-4 py-4";

  if (st === "claimed" || st === "confirmed")
    return (
      <div lang={L} className={shell}>
        <p className="break-keep text-[15px] font-extrabold text-[#12224A]">{st === "confirmed" ? d.thanksConfirmed(won(paid ?? 0)) : d.thanksClaimed(won(paid ?? 0))}</p>
        <p className="mt-1.5 break-keep text-[13px] leading-relaxed text-[#475569]">{d.afterNote}</p>
        <a href="/?utm=tip_review#rv-list" className="mt-3 inline-block rounded-full bg-[#12224A] px-4 py-2.5 text-[13.5px] font-extrabold text-white">{d.reviewBtn}</a>
      </div>
    );
  if (st === "zero")
    return (
      <div lang={L} className={shell}>
        <p className="break-keep text-[15px] font-extrabold text-[#12224A]">{d.zeroTitle}</p>
        <p className="mt-1.5 break-keep text-[13px] leading-relaxed text-[#475569]">{d.zeroDesc}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href="/?utm=tip_review#rv-list" className="rounded-full bg-[#12224A] px-4 py-2.5 text-[13.5px] font-extrabold text-white">{d.reviewBtn}</a>
          <button type="button" onClick={() => setSt("none")} className="rounded-full border border-[#E7D9A6] bg-white px-4 py-2.5 text-[13.5px] font-bold text-[#12224A]">{d.sendTip}</button>
        </div>
      </div>
    );

  return (
    <div lang={L} className={shell}>
      <p className="text-[16px] font-black text-[#12224A]">{d.tipTitle}</p>
      <p className="mt-1.5 break-keep text-[13.5px] leading-relaxed text-[#475569]">{rich(d.tipDesc(won(suggest)))}</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[suggest, half].map((n, i) => (
          <button key={n} type="button" onClick={() => { setAmount(n); setCustom(""); }} className={`rounded-xl border px-1.5 py-2.5 text-center text-[13px] font-extrabold ${!custom.trim() && amount === n ? "border-[#12224A] bg-[#12224A] text-white" : "border-[#E7D9A6] bg-white text-[#12224A]"}`}>
            <span className="block text-[10.5px] font-bold opacity-70">{i === 0 ? d.optSuggest : d.optHalf}</span>{won(n)}
          </button>
        ))}
        <label className={`rounded-xl border px-2 py-1.5 text-center ${custom.trim() ? "border-[#12224A]" : "border-[#E7D9A6]"} bg-white`}>
          <span className="block text-[10.5px] font-bold text-[#64748B]">{d.optCustom}</span>
          <input value={custom} onChange={(e) => setCustom(e.target.value)} inputMode="numeric" placeholder={d.amountPh} aria-label={d.amountAria} className="w-full bg-transparent text-center text-[13.5px] font-extrabold text-[#12224A] outline-none" />
        </label>
      </div>
      <label className="mt-3 block break-keep text-[12.5px] font-bold text-[#334155]">{d.payerLabel} <span className="font-medium text-[#94A3B8]">{d.payerHint}</span></label>
      <input value={payer} onChange={(e) => setPayer(e.target.value)} maxLength={20} placeholder={d.payerPh} className="mt-1.5 w-full rounded-xl border border-[#E7D9A6] bg-white px-3.5 py-2.5 text-[15px] outline-none focus:border-[#12224A]" />
      <a href={siteConfig.payment.kakaoPayUrl} target="_blank" rel="noopener noreferrer" onClick={() => setSent(true)} className="mt-3 block break-keep rounded-xl bg-[#FEE500] px-4 py-3.5 text-center text-[15px] font-extrabold text-[#3C1E1E]">{d.kakaoPay(value > 0 ? won(value) : null)}</a>
      <button type="button" onClick={() => { void copy(siteConfig.payment.account, d.bankCopied(siteConfig.payment.bank, siteConfig.payment.account, siteConfig.payment.holder)); setSent(true); }} className="mt-2 block w-full break-keep rounded-xl border border-[#E7D9A6] bg-white px-4 py-3 text-[13.5px] font-bold text-[#12224A]">{bankPre}<span className="whitespace-nowrap">{acct}</span>{bankPost}</button>
      <p className="mt-1.5 break-keep text-center text-[11.5px] text-[#94A3B8]">{d.kakaoHint}</p>
      {sent && <button type="button" disabled={busy || value <= 0} onClick={() => void send(value)} className="mt-3 block w-full break-keep rounded-full bg-gradient-to-b from-[#6896FF] to-[#3B6CF5] px-5 py-3.5 text-[15.5px] font-extrabold text-white shadow-[0_8px_20px_rgba(59,108,245,.28)] disabled:opacity-60">{busy ? d.sending : d.sentBtn(value > 0 ? won(value) : null)}</button>}
      <button type="button" disabled={busy} onClick={() => void send(0)} className="mt-2 block w-full px-4 py-2 text-[13px] font-semibold text-[#64748B] underline">{d.zeroBtn}</button>
      {msg && <p role="status" className="mt-2 break-keep rounded-xl bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#334155]">{msg}</p>}
      <p className="mt-2 break-keep text-[11px] leading-relaxed text-[#94A3B8]">{d.tipFoot(refNo)}</p>
    </div>
  );
}
