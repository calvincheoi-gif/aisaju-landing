"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { ReviewKind } from "@/lib/hub/policy";
import TipBox from "./TipBox";
import { useHubDict } from "./useHubDict";

/**
 * 복채 보내기(/bokchae) — 접수번호만 알면 어디서든 열 수 있는 한 장.
 * 카톡으로 리포트를 받은 분(입문 리포트 CS-…)이나, 주문 화면 주소를 잃어버린 분이 쓴다.
 * 접수번호로는 리포트 이름과 제안 복채만 보여 준다(이름·연락처·내용은 보여 주지 않는다).
 */
type Info = { refNo: string; kind: ReviewKind; suggest: number };

export default function BokchaePanel() {
  const { d, lang } = useHubDict();
  const [ref, setRef] = useState("");
  const [info, setInfo] = useState<Info | null>(null);
  /* 오류는 종류만 기억한다 — 글은 그릴 때 지금 언어로 고른다(주소의 ?ref= 로 바로 찾는 때는 화면 언어가 아직 정해지기 전이다) */
  const [busy, setBusy] = useState(false), [err, setErr] = useState<null | "badRef" | "notFound" | "net">(null);

  async function find(v: string) {
    const code = v.trim().toUpperCase();
    if (!/^(NY|CS)-\d{6}-\d{4}$/.test(code)) { setErr("badRef"); return; }
    setBusy(true); setErr(null); setInfo(null);
    try {
      const j = await fetch(`/api/hub/tip?ref=${encodeURIComponent(code)}`, { cache: "no-store" }).then((r) => r.json());
      if (!j.ok) setErr("notFound"); else setInfo({ refNo: j.info.refNo, kind: j.info.kind, suggest: j.info.suggest });
    } catch { setErr("net"); }
    finally { setBusy(false); }
  }
  useEffect(() => { const q = new URLSearchParams(window.location.search).get("ref"); if (q) { setRef(q.toUpperCase()); void find(q); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  return (
    <div lang={lang} className="mx-auto w-full max-w-[560px] px-5 pb-16 pt-6">
      <h1 className="text-[24px] font-black tracking-[-0.03em] text-[#12224A]">{d.bkTitle}</h1>
      <p className="mt-1 break-keep text-[13.5px] leading-relaxed text-[#64748B]">{d.bkSub}</p>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void find(ref); }} className="mt-4 rounded-2xl border border-[#DCE7F8] bg-white px-4 py-4">
        <label className="block text-[13px] font-bold text-[#334155]">{d.refLabel}</label>
        <div className="mt-1.5 flex gap-2">
          <input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={20} placeholder="NY-270105-1234" autoCapitalize="characters" className="min-w-0 flex-1 rounded-xl border border-[#DCE7F8] bg-white px-3.5 py-3 text-[15px] uppercase outline-none focus:border-[#3B6CF5]" />
          <button type="submit" disabled={busy} className="shrink-0 rounded-xl bg-[#12224A] px-4 py-3 text-[14px] font-extrabold text-white disabled:opacity-60">{busy ? d.finding : d.find}</button>
        </div>
        <p className="mt-1.5 break-keep text-[12px] text-[#94A3B8]">{d.refHint}</p>
        {err && <p role="alert" className="mt-2.5 break-keep rounded-xl bg-[#FFF1F1] px-3.5 py-2.5 text-[13px] font-semibold text-[#B42318]">{d[err]}</p>}
      </form>
      {info && (
        <>
          <p className="mt-4 break-keep text-[14.5px] font-extrabold text-[#12224A]">{d.kind[info.kind] ?? info.kind}</p>
          <TipBox key={info.refNo} refNo={info.refNo} suggest={info.suggest} />
        </>
      )}
    </div>
  );
}
