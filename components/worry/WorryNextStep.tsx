"use client";

import { useEffect, useState } from "react";
import type { Worry } from "@/lib/worries/types";
import { askHref, consultHref, ohaengHref, track } from "@/lib/worries/links";

/**
 * 블록 ⑥ 다음 단계 — 유일한 채움 버튼은 「무료 1문 1답」(질문이 미리 채워져 열림).
 * 보조는 테두리 버튼 「1분 오행 진단」. 오늘 남은 자리는 /api/ask 에서 실시간으로.
 * v3(2026-11-05): 맨 아래 글자 링크로 유료 상담 길을 연다 — 무료 → 더 깊은 리포트·상담 → 유료 순서.
 *   버튼이 아니라 한 줄 링크인 이유: 첫 화면의 채움 버튼은 무료 1문 1답 하나라는 원칙을 지키기 위해.
 */
export default function WorryNextStep({ w, resultTag }: { w: Worry; resultTag?: string }) {
  const [left, setLeft] = useState<{ remaining: number; cap: number } | null>(null);
  const [hrefs, setHrefs] = useState({ ask: "/ask", ohaeng: "/ohaeng/", consult: "/consult?mode=simple" });

  useEffect(() => {
    setHrefs({ ask: askHref(w.slug, w.askPrefill), ohaeng: ohaengHref(w.slug), consult: consultHref(w.slug) });
    fetch("/api/ask", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && typeof d.remaining === "number" && setLeft({ remaining: d.remaining, cap: d.cap }))
      .catch(() => {});
  }, [w.slug, w.askPrefill]);

  const full = left ? left.remaining <= 0 : false;

  return (
    <section className="mx-[18px] mt-5 rounded-2xl border border-[#DCE7F8] bg-white p-5 text-center shadow-[0_6px_20px_rgba(18,34,74,.06)]">
      <div className="flex items-center justify-center gap-2">
        <span className="rounded-full border border-[#E3EAF6] bg-white px-3 py-1 text-[12px] font-bold text-[#2B3A66] shadow-[0_1px_2px_rgba(18,34,74,.05),0_3px_10px_rgba(18,34,74,.05)]">선착순 Daily 3명 무료</span>
        {left && (
          <span className={`rounded-full px-3 py-1 text-[12px] font-bold ${full ? "border border-[#E3EAF6] bg-[#EEF2F7] text-[#64748B]" : "border border-[#F5B921]/35 bg-[#FFE08A]/55 text-[#7A4F00]"}`}>
            {full ? "오늘 마감 · 내일 다시" : `오늘 남은 자리 ${left.remaining}/${left.cap}`}
          </span>
        )}
      </div>
      <h3 className="mt-3.5 text-[18px] font-black leading-snug text-[#12224A]">
        같은 고민도,<br />답은 사주마다 다릅니다
      </h3>
      <p className="mt-2 text-[13px] leading-relaxed text-[#64748B]">
        질문은 이미 적어 두었어요. <b className="text-[#12224A]">생년월일만 넣으면 끝.</b><br />
        최형철 소장이 24시간 안에 폰으로 보는 1~3매 리포트로 답합니다.
      </p>

      <a
        href={hrefs.ask}
        onClick={() => track("q_cta_ask", { slug: w.slug, result: resultTag || null })}
        className="mt-4 flex h-[54px] items-center justify-center rounded-2xl text-[17px] font-black text-white shadow-[0_10px_22px_rgba(37,99,235,.30)]"
        style={{ background: "linear-gradient(180deg,#5B8CFF 0%,#2563EB 100%)" }}
      >
        {full ? "내일 자리 알아보기 ›" : "내 사주로 무료 답 받기 ›"}
      </a>
      <a
        href={hrefs.ohaeng}
        onClick={() => track("q_cta_ohaeng", { slug: w.slug, result: resultTag || null })}
        className="mt-2.5 flex h-[48px] items-center justify-center rounded-2xl border-[1.5px] border-[#2563EB] bg-white text-[15px] font-extrabold text-[#2563EB]"
      >
        1분 오행 성격 진단 먼저 해 보기
      </a>

      <p className="mt-3.5 text-[12.5px] leading-relaxed text-[#64748B]">
        무료 답으로 부족하다면 —{" "}
        <a
          href={hrefs.consult}
          onClick={() => track("q_cta_paid", { slug: w.slug, result: resultTag || null })}
          className="font-bold text-[#1E3A8A] underline decoration-[#93C5FD] underline-offset-2"
        >
          개인 종합 리포트(10~20장) — 먼저 받고 복채는 자율
        </a>
        <br />대운·세운까지 짚는 Special 상담도 같은 곳에서 신청할 수 있어요.
      </p>

      {w.note && (
        <p className="mt-4 rounded-xl bg-[#F5F9FF] p-3 text-left text-[12px] leading-relaxed text-[#475569]">※ {w.note}</p>
      )}
    </section>
  );
}
