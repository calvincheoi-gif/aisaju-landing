"use client";

import { useState, type KeyboardEvent } from "react";
import { track } from "@/lib/worries/links";
import { useHub } from "@/lib/hub/client";
import { HUB_DEFAULT } from "@/lib/hub/policy";
import type { Lang } from "@/lib/i18n";
import { useHubDict } from "./useHubDict";

/**
 * 회원 가입 칸 — 이름·연락처·동의 세 가지. 비밀번호·인증 문자 없이 끝난다.
 * 같은 연락처·같은 이름으로 다시 적으면 이 기기를 그 회원에 잇는다(폰을 바꿨을 때).
 * from: 어디에 놓인 가입 칸인지 — 기록(hub_join)에 남긴다. lang: 화면 언어를 고정할 때.
 * <form> 을 쓰지 않는다 — 상담 신청서처럼 다른 신청서 안에 놓일 때 신청서가 대신 제출되는 일을 막기 위해서다.
 */
const inputCls = "w-full rounded-xl border border-[#DCE7F8] bg-white px-3.5 py-3 text-[15px] text-[#16233F] outline-none focus:border-[#3B6CF5] focus:ring-2 focus:ring-[#3B6CF5]/15";

export default function HubJoin({ from, onJoined, lang }: { from: string; onJoined?: () => void; lang?: Lang }) {
  const { join, state } = useHub();
  const { d, lang: L } = useHubDict(lang);
  const [name, setName] = useState(""), [phone, setPhone] = useState(""), [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    setErr(null);
    if (!agree) { setErr(d.needAgree); return; }
    setBusy(true);
    const r = await join(name, phone, agree);
    setBusy(false);
    /* 서버 문장은 한국어뿐이라, 사유 코드로 이 화면 언어의 문구를 고른다 */
    if (!r.ok) { setErr(d.err[r.code ?? ""] ?? (L === "ko" ? r.error : undefined) ?? d.joinFail); return; }
    track("hub_join", { from, isNew: !!r.isNew, tier: r.state?.tier ?? "member" });
    onJoined?.();
  }

  /* 입력 칸에서 Enter 를 누르면 가입 — 바깥 신청서가 제출되지 않게 여기서 멈춘다 */
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => { if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") { e.preventDefault(); e.stopPropagation(); void submit(); } };

  return (
    <div role="group" lang={L} aria-label={d.joinAria} onKeyDown={onKey} className="rounded-2xl border border-[#DCE7F8] bg-white px-4 py-4">
      <p className="break-keep text-[15px] font-extrabold text-[#12224A]">{d.joinTitle}</p>
      <p className="mt-1 break-keep text-[12.5px] leading-relaxed text-[#64748B]">{d.joinDesc(state?.need ?? HUB_DEFAULT.visitDays)}</p>
      <label className="mt-3 block text-[13px] font-bold text-[#334155]">{d.nameLabel}</label>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="name" placeholder={d.namePh} className={`mt-1.5 ${inputCls}`} />
      <label className="mt-3 block text-[13px] font-bold text-[#334155]">{d.phoneLabel}</label>
      <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} inputMode="tel" autoComplete="tel" placeholder={d.phonePh} className={`mt-1.5 ${inputCls}`} />
      <p className="mt-1 break-keep text-[11.5px] text-[#94A3B8]">{d.phoneHint}</p>
      <label className="mt-3 flex items-start gap-2.5 rounded-xl bg-[#F7FAFF] px-3.5 py-3 text-[12.5px] leading-relaxed text-[#334155]">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 flex-none" />
        <span className="break-keep">{d.consent} <a href="/legal/" target="_blank" className="font-semibold text-[#3B6CF5] underline">{d.privacy}</a></span>
      </label>
      {err && <p role="alert" className="mt-2.5 break-keep rounded-xl bg-[#FFF1F1] px-3.5 py-2.5 text-[13px] font-semibold text-[#B42318]">{err}</p>}
      <button type="button" onClick={() => void submit()} disabled={busy} className="mt-3 block w-full rounded-full bg-gradient-to-b from-[#6896FF] to-[#3B6CF5] px-5 py-3.5 text-[15.5px] font-extrabold text-white shadow-[0_8px_20px_rgba(59,108,245,.28)] disabled:opacity-60">{busy ? d.busy : d.joinBtn}</button>
    </div>
  );
}
