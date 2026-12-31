"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/worries/links";
import { siteConfig } from "@/lib/site-config";

/**
 * 복채 칸 — 감수 리포트를 받아 본 뒤에만 나온다. 「마음 가는 만큼, 0원도 괜찮습니다」.
 *   ① 금액을 고르거나 적는다(제안 복채가 기준)  ② 카카오페이·계좌로 보낸다  ③ 「복채 보냈어요」로 알린다
 *   「이번엔 마음만」을 누르면 0원으로 남고, 후기 한 줄을 권한다.
 * 실제 송금은 사이트 밖에서 일어난다 — 여기서는 알림만 받는다(/api/hub/tip).
 */
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
type TipState = "none" | "zero" | "claimed" | "confirmed";

export default function TipBox({ refNo, suggest, defaultPayer }: { refNo: string; suggest: number; defaultPayer?: string | null }) {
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
    if (n > 0 && payer.trim().length < 2) { setMsg("보내시는 분의 이름을 적어 주세요."); return; }
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/hub/tip", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refNo, amount: n, payer: payer.trim() }) });
      const j = await res.json();
      if (!j.ok) { setMsg(j.error ?? "알리지 못했습니다. 잠시 뒤 다시 눌러 주세요."); return; }
      setSt(j.tipState as TipState); setPaid(j.tipAmount ?? n);
      track("tip_claim", { ref: refNo.slice(0, 2), amount: n, suggest });
    } catch { setMsg("네트워크가 불안정합니다. 다시 눌러 주세요."); }
    finally { setBusy(false); }
  }
  const copy = async (text: string, done: string) => { try { await navigator.clipboard.writeText(text); setMsg(done); } catch { setMsg(text); } };

  if (st === null) return null;
  const shell = "mt-5 rounded-2xl border-2 border-[#F2C94C] bg-[#FFFBEA] px-4 py-4";

  if (st === "claimed" || st === "confirmed")
    return (
      <div className={shell}>
        <p className="text-[15px] font-extrabold text-[#12224A]">고맙습니다. 복채 {won(paid ?? 0)} {st === "confirmed" ? "잘 받았습니다" : "보내셨다고 전했습니다"}</p>
        <p className="mt-1.5 break-keep text-[13px] leading-relaxed text-[#475569]">궁금한 점이 남았다면 접수번호와 함께 카카오톡 채널로 물어 주세요. 후기 한 줄도 큰 힘이 됩니다.</p>
        <a href="/?utm=tip_review#rv-list" className="mt-3 inline-block rounded-full bg-[#12224A] px-4 py-2.5 text-[13.5px] font-extrabold text-white">후기 한 줄 남기기</a>
      </div>
    );
  if (st === "zero")
    return (
      <div className={shell}>
        <p className="text-[15px] font-extrabold text-[#12224A]">마음 고맙게 받았습니다</p>
        <p className="mt-1.5 break-keep text-[13px] leading-relaxed text-[#475569]">복채는 언제든 마음이 움직일 때 보내 주셔도 됩니다. 후기 한 줄을 남겨 주시면 다음 분께 큰 도움이 됩니다.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href="/?utm=tip_review#rv-list" className="rounded-full bg-[#12224A] px-4 py-2.5 text-[13.5px] font-extrabold text-white">후기 한 줄 남기기</a>
          <button type="button" onClick={() => setSt("none")} className="rounded-full border border-[#E7D9A6] bg-white px-4 py-2.5 text-[13.5px] font-bold text-[#12224A]">복채 보내기</button>
        </div>
      </div>
    );

  return (
    <div className={shell}>
      <p className="text-[16px] font-black text-[#12224A]">복채는 마음 가는 만큼</p>
      <p className="mt-1.5 break-keep text-[13.5px] leading-relaxed text-[#475569]">받아 보시고 도움이 되셨다면 보내 주세요. 제안 복채는 <b>{won(suggest)}</b>이고, <b>0원도 괜찮습니다.</b></p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[suggest, half].map((n, i) => (
          <button key={n} type="button" onClick={() => { setAmount(n); setCustom(""); }} className={`rounded-xl border px-2 py-2.5 text-center text-[13.5px] font-extrabold ${!custom.trim() && amount === n ? "border-[#12224A] bg-[#12224A] text-white" : "border-[#E7D9A6] bg-white text-[#12224A]"}`}>
            <span className="block text-[10.5px] font-bold opacity-70">{i === 0 ? "제안" : "절반"}</span>{won(n)}
          </button>
        ))}
        <label className={`rounded-xl border px-2 py-1.5 text-center ${custom.trim() ? "border-[#12224A]" : "border-[#E7D9A6]"} bg-white`}>
          <span className="block text-[10.5px] font-bold text-[#64748B]">직접 적기</span>
          <input value={custom} onChange={(e) => setCustom(e.target.value)} inputMode="numeric" placeholder="금액" aria-label="복채 금액 직접 적기" className="w-full bg-transparent text-center text-[13.5px] font-extrabold text-[#12224A] outline-none" />
        </label>
      </div>
      <label className="mt-3 block text-[12.5px] font-bold text-[#334155]">보내시는 분 이름 <span className="font-medium text-[#94A3B8]">· 카카오페이·은행에 표시되는 이름</span></label>
      <input value={payer} onChange={(e) => setPayer(e.target.value)} maxLength={20} placeholder="예: 홍길동" className="mt-1.5 w-full rounded-xl border border-[#E7D9A6] bg-white px-3.5 py-2.5 text-[15px] outline-none focus:border-[#12224A]" />
      <a href={siteConfig.payment.kakaoPayUrl} target="_blank" rel="noopener noreferrer" onClick={() => setSent(true)} className="mt-3 block rounded-xl bg-[#FEE500] px-4 py-3.5 text-center text-[15px] font-extrabold text-[#3C1E1E]">카카오페이로 {value > 0 ? won(value) : "복채"} 보내기</a>
      <button type="button" onClick={() => { void copy(siteConfig.payment.account, `계좌번호를 복사했습니다 — ${siteConfig.payment.bank} ${siteConfig.payment.account} (${siteConfig.payment.holder})`); setSent(true); }} className="mt-2 block w-full rounded-xl border border-[#E7D9A6] bg-white px-4 py-3 text-[13.5px] font-bold text-[#12224A]">계좌이체 — {siteConfig.payment.bank} {siteConfig.payment.account} 복사</button>
      <p className="mt-1.5 break-keep text-center text-[11.5px] text-[#94A3B8]">카카오페이에서는 금액을 직접 적어 보내시면 됩니다.</p>
      {sent && <button type="button" disabled={busy || value <= 0} onClick={() => void send(value)} className="mt-3 block w-full rounded-full bg-gradient-to-b from-[#6896FF] to-[#3B6CF5] px-5 py-3.5 text-[15.5px] font-extrabold text-white shadow-[0_8px_20px_rgba(59,108,245,.28)] disabled:opacity-60">{busy ? "전하는 중…" : `복채 ${value > 0 ? won(value) : ""} 보냈어요`}</button>}
      <button type="button" disabled={busy} onClick={() => void send(0)} className="mt-2 block w-full px-4 py-2 text-[13px] font-semibold text-[#64748B] underline">이번엔 마음만 전할게요 (0원)</button>
      {msg && <p role="status" className="mt-2 break-keep rounded-xl bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#334155]">{msg}</p>}
      <p className="mt-2 break-keep text-[11px] leading-relaxed text-[#94A3B8]">접수번호 {refNo} · 현금영수증이 필요하시면 카카오톡 채널로 알려 주세요.</p>
    </div>
  );
}
