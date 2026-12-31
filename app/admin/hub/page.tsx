"use client";

import { useEffect, useState, type FormEvent } from "react";
import { REVIEW_KINDS, TIER_LABEL, type HubTier } from "@/lib/hub/policy";
import type { HubInvite, HubMember, HubRequest } from "@/lib/hub/types";

/**
 * 회원 · 감수 요청 · 복채 (2026-12-31~ 2단계)
 *   ① 오늘 받은 감수 요청 수(하루 한도)  ② 감수 요청 장부 — 복채 확인·요청 취소  ③ 회원 — 등급 바꾸기(회원 · 지인 · 단골)
 *   ④ 지인 초대 주소 만들기 — 받은 사람은 방문 조건 없이 감수 요청을 낼 수 있다
 * 새해운 상세본의 초안·감수는 「2027 새해운」 화면에서, 입문 리포트는 「상담 신청 내역」에서 한다. 여기는 자격·한도·복채 장부다.
 * 인증은 다른 관리자 화면과 같은 공용 비밀번호.
 */
const STORAGE_KEY = "aisaju_admin_password";
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
const md = (iso: string) => { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const phoneFmt = (p: string) => (/^\d{11}$/.test(p) ? `${p.slice(0, 3)}-${p.slice(3, 7)}-${p.slice(7)}` : p);
const TIP_LABEL: Record<HubRequest["tip_state"], string> = { none: "아직", zero: "마음만(0원)", claimed: "보냈다고 알림", confirmed: "확인" };
const input = "rounded-md border border-border bg-white px-2.5 py-1.5 text-[13px] text-ink-900 outline-none focus:border-indigo-400";
const btn = "rounded-md border border-border bg-white px-2.5 py-1 text-[12.5px] font-semibold text-ink-900 hover:border-indigo-400 disabled:opacity-50";

type Data = { today: string; todayUsed: number; limits: { dailyMax: number; visitDays: number; enabled: boolean }; members: HubMember[]; invites: HubInvite[]; requests: HubRequest[]; store: string };

export default function AdminHubPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [askCancel, setAskCancel] = useState<string | null>(null);
  const [rec, setRec] = useState<{ id: string; amount: string; payer: string } | null>(null);   // 복채 직접 기록 중인 줄
  const [label, setLabel] = useState(""), [tier, setTier] = useState<"acq" | "regular">("acq"), [maxUses, setMaxUses] = useState(1), [days, setDays] = useState(30);
  const H = (pw = password) => ({ "x-admin-password": pw, "Content-Type": "application/json" });

  async function load(pw: string) {
    try {
      const res = await fetch("/api/admin/hub", { headers: H(pw), cache: "no-store" });
      if (res.status === 401) { setAuthed(false); setErr("비밀번호가 올바르지 않습니다."); sessionStorage.removeItem(STORAGE_KEY); return; }
      const j = await res.json();
      if (!res.ok) { setErr(j.error ?? "불러오지 못했습니다."); return; }
      setData(j as Data); setAuthed(true); setErr(null);
    } catch { setErr("네트워크 오류"); }
  }
  useEffect(() => { const s = sessionStorage.getItem(STORAGE_KEY); if (s) { setPassword(s); void load(s); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  function login(e: FormEvent) { e.preventDefault(); sessionStorage.setItem(STORAGE_KEY, password); void load(password); }

  async function send(method: "POST" | "PATCH", body: Record<string, unknown>, done: string) {
    setMsg(null);
    const res = await fetch("/api/admin/hub", { method, headers: H(), body: JSON.stringify(body) });
    const j = await res.json();
    if (!res.ok) { setMsg(j.error ?? "처리하지 못했습니다."); return null; }
    setMsg(done); await load(password); return j;
  }
  const inviteUrl = (code: string) => `${typeof window === "undefined" ? "" : window.location.origin}/me?inv=${code}`;
  const copy = async (text: string) => { try { await navigator.clipboard.writeText(text); setMsg("복사했습니다 — 카카오톡으로 보내 주세요."); } catch { setMsg(text); } };

  if (!authed)
    return (
      <main className="mx-auto max-w-sm px-6 py-16">
        <h1 className="text-[20px] font-bold text-ink-900">회원 · 감수 요청 · 복채</h1>
        <form onSubmit={login} className="mt-4 space-y-3">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="관리자 비밀번호" className={`${input} w-full`} />
          <button type="submit" className="w-full rounded-md bg-indigo-600 px-4 py-2 text-[14px] font-semibold text-white">들어가기</button>
          {err && <p className="text-[13px] text-red-600">{err}</p>}
        </form>
      </main>
    );
  if (!data) return <main className="px-6 py-10 text-[14px] text-body">불러오는 중…</main>;

  const memberName = (id: string | null) => data.members.find((m) => m.id === id);
  /* 이번 달 요약 — 「먼저 받고 복채는 자율」이 실제로 어떻게 돌아가는지 한 줄로 */
  const month = data.today.slice(0, 7);
  const mine = data.requests.filter((r) => r.status === "open" && r.day_kst.slice(0, 7) === month);
  const answered = mine.filter((r) => r.tip_state !== "none");
  const paid = mine.filter((r) => (r.tip_state === "claimed" || r.tip_state === "confirmed") && (r.tip_amount ?? 0) > 0);
  const paidSum = paid.reduce((a, r) => a + (r.tip_amount ?? 0), 0);
  const suggestOf = (r: HubRequest) => r.suggest ?? REVIEW_KINDS[r.kind]?.suggest ?? 0;
  const paidSuggest = paid.reduce((a, r) => a + suggestOf(r), 0);
  /* 월 결산용 — 그 달(한국 시각)에 받은 복채를 CSV 로. 매출은 받은 달 기준이라 요청한 날이 아니라 복채를 알린 때로 가른다 */
  const kst = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600_000).toISOString();
  const prevMonth = (() => { const d = new Date(`${data.today}T00:00:00Z`); d.setUTCDate(0); return d.toISOString().slice(0, 7); })();
  function downloadTips(ym: string) {
    const rows = data!.requests.filter((r) => r.status === "open" && (r.tip_amount ?? 0) > 0 && r.tip_at && kst(r.tip_at).slice(0, 7) === ym && (r.tip_state === "claimed" || r.tip_state === "confirmed"));
    const cell = (v: unknown) => { const t = String(v ?? ""); return `"${(/^[=+\-@]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`; };   // 수식으로 읽히지 않게
    const head = ["복채 받은 때(한국 시각)", "접수번호", "리포트", "받는 분", "보낸 분", "복채 금액", "제안 복채", "상태"];
    const body = rows.map((r) => [kst(r.tip_at!).slice(0, 16).replace("T", " "), r.ref_no, REVIEW_KINDS[r.kind]?.name ?? r.kind, r.name ?? "", r.tip_payer ?? "", r.tip_amount ?? 0, suggestOf(r), r.tip_state === "confirmed" ? "입금 확인" : "보냈다고 알림(입금 미확인)"]);
    const csv = "\uFEFF" + [head, ...body].map((a) => a.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `AI사주랩_복채내역_${ym}.csv`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    setMsg(`${ym} 복채 ${rows.length}건을 내려받았습니다${rows.length ? "" : "(받은 복채가 없습니다)"}.`);
  }
  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-[22px] font-bold text-ink-900">회원 · 감수 요청 · 복채</h1>
        <p className="text-[13px] text-body">오늘({data.today}) 감수 요청 <b className="text-ink-900">{data.todayUsed} / {data.limits.dailyMax}</b> · 요청권은 가입 + 서로 다른 날 {data.limits.visitDays}번 방문 {data.limits.enabled ? "" : "· 지금 받기 중지"} {data.store === "memory" ? "· 메모리 저장(시험)" : ""}</p>
      </div>
      <p className="mt-2 rounded-md bg-bg-alt px-3 py-2 text-[12.5px] text-body">이번 달({month}) 감수 요청 <b className="text-ink-900">{mine.length}건</b> · 복채 답 {answered.length}건(보냄 {paid.length} · 마음만 {answered.length - paid.length}) · 받은 복채 <b className="text-ink-900">{won(paidSum)}</b>{paid.length > 0 && paidSuggest > 0 ? ` · 제안 대비 ${Math.round((paidSum / paidSuggest) * 100)}%` : ""} <span className="text-[11.5px]">(「보냈다고 알림」 포함 — 입금은 통장에서 확인)</span>
        <span className="ml-2 inline-flex flex-wrap gap-1 align-middle">
          <button className={btn} onClick={() => downloadTips(month)}>이번 달 복채 내역(CSV)</button>
          <button className={btn} onClick={() => downloadTips(prevMonth)}>지난달({prevMonth})</button>
        </span></p>
      {msg && <p className="mt-3 break-all rounded-md bg-indigo-50 px-3 py-2 text-[13px] text-indigo-700">{msg}</p>}

      <section className="mt-6">
        <h2 className="text-[16px] font-bold text-ink-900">감수 요청 장부 <span className="text-[12.5px] font-normal text-body">최근 100일 · {data.requests.length}건</span></h2>
        <p className="mt-1 text-[12.5px] text-body">새해운 상세본(NY-)의 초안·감수·승인은 「2027 새해운」에서, 입문 리포트(CS-)는 「상담 신청 내역」에서 합니다. 복채를 받으면 여기서 「복채 확인」을 눌러 주세요(새해운 상세본은 「2027 새해운」의 입금 확인과 서로 맞춰집니다). 고객이 알리지 않고 보낸 복채는 「복채 직접 기록」으로 적습니다.</p>
        <div className="mt-2 overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <thead className="bg-bg-alt text-[12px] text-body"><tr><th className="px-3 py-2">받은 때</th><th className="px-3 py-2">접수번호</th><th className="px-3 py-2">리포트</th><th className="px-3 py-2">회원</th><th className="px-3 py-2">복채</th><th className="px-3 py-2">처리</th></tr></thead>
            <tbody>
              {data.requests.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-body">아직 감수 요청이 없습니다.</td></tr>}
              {data.requests.map((r) => { const m = memberName(r.member_id); return (
                <tr key={r.id} className={`border-t border-border ${r.status === "cancelled" ? "text-gray-400 line-through" : ""}`}>
                  <td className="whitespace-nowrap px-3 py-2">{md(r.created_at)}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-semibold">{r.ref_no}</td>
                  <td className="px-3 py-2">{REVIEW_KINDS[r.kind]?.name ?? r.kind}<span className="ml-1 whitespace-nowrap text-[11.5px] text-body">제안 {won(suggestOf(r))}</span></td>
                  <td className="px-3 py-2">{r.name ?? m?.name ?? "-"}{m && <span className="ml-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] text-indigo-700">{TIER_LABEL[m.tier]}</span>}{m && <span className="ml-1 text-[11.5px] text-body">{phoneFmt(m.phone)}</span>}</td>
                  <td className="px-3 py-2">{TIP_LABEL[r.tip_state]}{r.tip_amount ? ` · ${won(r.tip_amount)}` : ""}{r.tip_payer ? ` · ${r.tip_payer}` : ""}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1 no-underline">
                      {r.tip_state === "claimed" && <button className={btn} onClick={() => void send("PATCH", { action: "request", id: r.id, to: "confirm_tip" }, "복채를 확인으로 바꿨습니다.")}>복채 확인</button>}
                      {(r.tip_state === "claimed" || r.tip_state === "zero" || r.tip_state === "confirmed") && <button className={btn} onClick={() => void send("PATCH", { action: "request", id: r.id, to: "reset_tip" }, "복채 기록을 처음으로 돌렸습니다.")}>되돌리기</button>}
                      {r.status === "open" && (r.tip_state === "none" || r.tip_state === "zero") && rec?.id !== r.id && <button className={btn} onClick={() => setRec({ id: r.id, amount: "", payer: r.name ?? "" })}>복채 직접 기록</button>}
                      {rec?.id === r.id && (
                        <span className="flex flex-wrap items-center gap-1">
                          <input value={rec.amount} onChange={(e) => setRec({ ...rec, amount: e.target.value.replace(/[^\d]/g, "") })} inputMode="numeric" placeholder="금액" aria-label="받은 복채 금액" className={`${input} w-20`} />
                          <input value={rec.payer} onChange={(e) => setRec({ ...rec, payer: e.target.value })} maxLength={20} placeholder="보낸 분" aria-label="보낸 분" className={`${input} w-20`} />
                          <button className={`${btn} border-indigo-300 text-indigo-700`} disabled={!Number(rec.amount)} onClick={() => { const v = rec; setRec(null); void send("PATCH", { action: "record_tip", id: v.id, amount: Number(v.amount), payer: v.payer }, "받은 복채를 기록했습니다."); }}>받음 기록</button>
                          <button className={btn} onClick={() => setRec(null)}>닫기</button>
                        </span>
                      )}
                      {r.status !== "open" ? <button className={btn} onClick={() => void send("PATCH", { action: "request", id: r.id, to: "reopen" }, "요청을 되살렸습니다.")}>되살리기</button>
                        : askCancel === r.id ? <><button className={`${btn} border-red-300 text-red-700`} onClick={() => { setAskCancel(null); void send("PATCH", { action: "request", id: r.id, to: "cancel" }, "요청을 취소했습니다. 하루·한 달 한도에서 빠졌습니다."); }}>취소 확정</button><button className={btn} onClick={() => setAskCancel(null)}>그대로</button></>
                        : <button className={btn} onClick={() => setAskCancel(r.id)}>요청 취소</button>}
                    </div>
                  </td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-[16px] font-bold text-ink-900">지인 초대 주소</h2>
        <p className="mt-1 text-[12.5px] text-body">이 주소로 가입한 분은 방문 조건 없이 감수 요청을 낼 수 있습니다(한 달 2건, 먼저 처리). 주소는 카카오톡으로 직접 보내 주세요.</p>
        <form onSubmit={(e) => { e.preventDefault(); void send("POST", { action: "invite", label, tier, maxUses, days }, "초대 주소를 만들었습니다.").then((j) => { if (j?.invite) { setLabel(""); void copy(inviteUrl(j.invite.code)); } }); }} className="mt-2 flex flex-wrap items-end gap-2 rounded-lg border border-border bg-white p-3">
          <label className="text-[12px] text-body">메모(누구에게)<br /><input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} placeholder="예: 김○○ 대표" className={`${input} mt-1 w-44`} /></label>
          <label className="text-[12px] text-body">등급<br /><select value={tier} onChange={(e) => setTier(e.target.value as "acq" | "regular")} className={`${input} mt-1`}><option value="acq">지인</option><option value="regular">단골</option></select></label>
          <label className="text-[12px] text-body">쓸 수 있는 횟수<br /><input type="number" min={1} max={500} value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))} className={`${input} mt-1 w-20`} /></label>
          <label className="text-[12px] text-body">유효 기간(일)<br /><input type="number" min={0} max={365} value={days} onChange={(e) => setDays(Number(e.target.value))} className={`${input} mt-1 w-20`} /></label>
          <button type="submit" className="rounded-md bg-indigo-600 px-3.5 py-2 text-[13px] font-semibold text-white">주소 만들고 복사</button>
        </form>
        <div className="mt-2 overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="bg-bg-alt text-[12px] text-body"><tr><th className="px-3 py-2">만든 때</th><th className="px-3 py-2">메모</th><th className="px-3 py-2">등급</th><th className="px-3 py-2">사용</th><th className="px-3 py-2">주소</th></tr></thead>
            <tbody>
              {data.invites.length === 0 && <tr><td colSpan={5} className="px-3 py-5 text-center text-body">만든 초대 주소가 없습니다.</td></tr>}
              {data.invites.map((v) => (
                <tr key={v.code} className="border-t border-border">
                  <td className="whitespace-nowrap px-3 py-2">{md(v.created_at)}</td><td className="px-3 py-2">{v.label ?? "-"}</td><td className="px-3 py-2">{TIER_LABEL[v.tier]}</td>
                  <td className="px-3 py-2">{v.used} / {v.max_uses}{v.expires_at && v.expires_at < new Date().toISOString() ? " · 기간 지남" : ""}</td>
                  <td className="px-3 py-2"><button className={btn} onClick={() => void copy(inviteUrl(v.code))}>주소 복사</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-[16px] font-bold text-ink-900">회원 <span className="text-[12.5px] font-normal text-body">{data.members.length}명</span></h2>
        <div className="mt-2 overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <thead className="bg-bg-alt text-[12px] text-body"><tr><th className="px-3 py-2">가입</th><th className="px-3 py-2">이름</th><th className="px-3 py-2">연락처</th><th className="px-3 py-2">방문(일)</th><th className="px-3 py-2">마지막 방문</th><th className="px-3 py-2">채널</th><th className="px-3 py-2">등급</th></tr></thead>
            <tbody>
              {data.members.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-center text-body">아직 가입한 회원이 없습니다.</td></tr>}
              {data.members.map((m) => (
                <tr key={m.id} className="border-t border-border">
                  <td className="whitespace-nowrap px-3 py-2">{m.first_day.slice(5)}</td><td className="px-3 py-2 font-semibold">{m.name}</td><td className="whitespace-nowrap px-3 py-2">{phoneFmt(m.phone)}</td>
                  <td className="px-3 py-2">{m.visit_days}</td><td className="whitespace-nowrap px-3 py-2">{m.last_day.slice(5)}</td><td className="px-3 py-2">{m.channel ? "친구" : "-"}</td>
                  <td className="px-3 py-2"><select value={m.tier} onChange={(e) => void send("PATCH", { action: "tier", id: m.id, tier: e.target.value as HubTier }, `${m.name} 님을 ${TIER_LABEL[e.target.value as HubTier]}(으)로 바꿨습니다.`)} className={input}><option value="member">회원</option><option value="acq">지인</option><option value="regular">단골</option></select></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
