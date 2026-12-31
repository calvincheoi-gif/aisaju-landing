/**
 * 2027 새해운 — 주문 흐름(서버). API 라우트는 이 파일의 함수만 부른다.
 *
 *   createOrder   신청 → 산출(엔진) → 주문 저장. 무료 카드는 여기서 바로 완성한다.
 *   claimPayment  고객의 「입금 완료」 신고. 한 장 상품은 생성 대기로, 상세본은 입금 확인 대기로.
 *   claimMemberFree  멤버(카톡 채널 친구) 무료 발행 — 한 장 상품만. 기기당·하루 한도 안에서 생성 대기로 (2026-12-31~).
 *   generateCard  한 장 상품 자동 생성(AI 초안 1회). 한 주문에 한 번만 돈다.
 *   markTipOnOrder  후불 상세본의 복채 알림을 주문에 적는다(2026-12-31~). 자격·한도·장부는 lib/hub/.
 *   admin*        입금 확인·초안·저장·승인·전달 — 상세본의 감수 흐름.
 */
import { randomUUID } from "crypto";
import { getProduct, PRODUCTS, type Product } from "./catalog";
import { isMemberFreeOrder, isMemberFreeProduct, memberLimits } from "./member-offer";
import { productOpen, SEASON, seasonState, startLabel } from "./season";
import { checkContent } from "./content/validate";
import { draftPartCount, priorDigest } from "./content/parts";
import { DraftError, runDraft, type DraftContext } from "./content/writer";
import { compute, InputError } from "./engines";
import { TEMPLATE_VERSION, type FieldValues } from "./render/spec";
import { cancelRequest, HubError, reserve, syncTipFromOrder } from "@/lib/hub/service";
import type { ReviewKind } from "@/lib/hub/policy";
import { beginGeneration, countByDevice, countMemberFree, countUnconfirmedClaims, getById, getByRef, getByToken, insertOrder, listOpenNotices, listUnconfirmedClaims, markNoticeMatched, saveNotice, updateById } from "./store/server";
import { nameMatches, noticeKey, parseAmount, pickOrder } from "./paynotice";
import type { OrderInput, OrderRow } from "./types";

export class FlowError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export { InputError };

export const REVIEWER = "최형철";
/** 「입금 완료」만으로 바로 만드는 상품(990원 한 장) */
const CLAIM_PRODUCTS = PRODUCTS.filter((x) => x.pay === "claim").map((x) => x.key as string);
/** 멤버(카톡 채널 친구)에게 무료로 여는 상품(한 장 2종) — 정책은 member-offer.ts */
const MEMBER_PRODUCTS = PRODUCTS.filter(isMemberFreeProduct).map((x) => x.key as string);
/** 입금 확인 전 자동 생성 한도(최근 24시간, 미확인 건수). 넘으면 입금 확인 뒤에 만든다. 환경변수 NY_MAX_UNCONFIRMED 로 조정 */
const MAX_UNCONFIRMED_AUTO = Math.max(0, Number(process.env.NY_MAX_UNCONFIRMED ?? 20) || 0);
/**
 * 한 장 990원 상품: 고객이 송금 뒤 「송금 완료」를 누르면 바로 만든다(신뢰 방식, 2026-11-26 소장님 확정 — 실시간 수동 확인이 어려움).
 * 입금 대조는 매일 저녁 보고로. 끄려면(입금 확인 뒤 생성) 환경변수 NY_AUTO_ON_CLAIM=0.
 */
const AUTO_ON_CLAIM = process.env.NY_AUTO_ON_CLAIM !== "0";
const kstDate = (d = new Date()) => new Date(d.getTime() + 9 * 3600_000).toISOString().slice(0, 10).replace(/-/g, ".");
const refNo = () => {
  const d = new Date(Date.now() + 9 * 3600_000).toISOString();
  return `NY-${d.slice(2, 4)}${d.slice(5, 7)}${d.slice(8, 10)}-${Math.floor(1000 + Math.random() * 9000)}`;
};
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** 발행 정보 칸(sys.*) — 초안 때 임시로 넣고, 승인할 때 승인일로 다시 쓴다 */
function sysFields(o: Pick<OrderRow, "ref_no">, reviewed: boolean): FieldValues {
  const today = kstDate();
  return {
    "sys.issued": today,
    "sys.reviewer": reviewed ? REVIEWER : `${REVIEWER}(감수 전)`,
    "sys.pubWho": reviewed ? `AI 초안 · 감수 ${REVIEWER} · ${today}` : `AI 초안 · 감수 전`,
    "sys.pubNo": `${o.ref_no} · ${today}`,
  };
}

function draftCtx(p: Product, o: OrderRow, brief: string, part = 0): DraftContext {
  return { product: p.key, family: p.family, brief, name: o.name ?? undefined, concern: o.input.concern, prior: priorDigest(p.key, part, o.content) };
}

export interface CreateMeta { /** 회원 쿠키 값 — 후불 상세본(감수 요청권)에만 쓴다 */ hubToken?: string | null; utm?: string | null; referrer?: string | null; deviceCode?: string | null; /** 미리보기 주소(운영 도메인이 아닌 곳)에서 온 요청 — 시즌 전 시험을 허용 */ preview?: boolean }

export async function createOrder(productKey: string, raw: OrderInput, meta: CreateMeta): Promise<OrderRow> {
  const p = getProduct(productKey);
  if (!p) throw new FlowError("상품을 찾지 못했습니다.", 404);
  /* 시즌 기간에만 접수한다(lib/newyear/season.ts). 기간 밖 시험은 NY_SEASON_FORCE=1 */
  const st = seasonState();
  if (!productOpen(p.review) && process.env.NY_SEASON_FORCE !== "1" && !meta.preview)
    throw new FlowError(st === "before" || st === "pre" ? `${p.name}은(는) ${startLabel()}에 열립니다. 한 장 상품(주역 무료 · 토정 · 사주)은 지금 받을 수 있어요.` : "2027 새해운 시즌이 끝났습니다. 이미 받으신 결과는 그 주소에서 계속 보실 수 있습니다.", 403);
  const input: OrderInput = {
    name: clip(raw.name, 20) || undefined, contact: clip(raw.contact, 40) || undefined, gender: raw.gender === "male" || raw.gender === "female" ? raw.gender : undefined,
    birth: raw.birth ? { year: Number(raw.birth.year), month: Number(raw.birth.month), day: Number(raw.birth.day), isLunar: !!raw.birth.isLunar, isLeapMonth: !!raw.birth.isLunar && !!raw.birth.isLeapMonth } : undefined,
    /* 시각: 없음·null = 모름. 값이 왔으면 숫자로만 바꿔 두고, 범위·모양 검사는 엔진(needTime)이 한다 — 틀린 값을 「모름」으로 삼키지 않는다 */
    time: raw.time == null ? null : { hour: Number((raw.time as { hour?: unknown }).hour), minute: Number((raw.time as { minute?: unknown }).minute ?? 0) },
    place: clip(raw.place, 20) || undefined, longitude: Number.isFinite(Number(raw.longitude)) && raw.longitude ? Number(raw.longitude) : null,
    category: clip(raw.category, 12) || undefined, question: clip(raw.question, 60) || undefined, lines: raw.lines, concern: clip(raw.concern, 300) || undefined,
  };
  if (p.needs.includes("name") && !input.name) throw new InputError("이름을 적어 주세요.");
  if (p.needs.includes("contact") && !input.contact) throw new InputError("결과를 전해 드릴 연락처를 적어 주세요.");
  const device = clip(meta.deviceCode, 60) || null;
  const after = p.pay === "after";
  if (p.pay === "free" && (await countByDevice(device, 24, p.key)) >= 10) throw new FlowError("오늘은 충분히 뽑으셨어요. 내일 다시 뽑아 보세요.", 429);

  const eng = compute(p.key, input);                       // 입력이 틀리면 여기서 InputError
  const id = randomUUID(), now = new Date().toISOString();
  const base: OrderRow = {
    id, created_at: now, updated_at: now, ref_no: refNo(), share_token: randomUUID(), product_key: p.key, target_year: 2027, price: after ? 0 : p.price,
    name: input.name ?? null, contact: input.contact ?? null, payer_name: null, input, computed: { ...eng.computed, brief: eng.brief },
    content: eng.fields, content_source: eng.complete ? "bank" : null, template_version: TEMPLATE_VERSION,
    /* 후불(after): 결제 단계 없이 바로 초안·감수 대기열로. 받는 값은 0원이고, 복채는 받아 본 뒤에 따로 적힌다 */
    status: p.pay === "free" ? "ready" : after ? "queued" : "awaiting_payment", payment_status: p.pay === "free" || after ? "none" : "pending",
    paid_claimed_at: null, paid_confirmed_at: null, gen_started_at: null, gen_attempts: 0, gen_error: null,
    reviewer: null, reviewed_at: null, review_note: null, delivered_at: p.pay === "free" ? now : null, viewed_at: null, view_count: 0,
    utm: clip(meta.utm, 60) || null, referrer: clip(meta.referrer, 200) || null, device_code: device,
  };
  if (p.pay === "free" && !checkContent(p.key, eng.fields).ok) throw new FlowError("카드를 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.", 500);
  if (p.review) base.content = { ...eng.fields, ...sysFields(base, false) };
  if (!after) return insertOrder(base);
  /* 후불 상세본 = 감수 요청권 한 장을 쓴다. 장부에 먼저 올리고(자격·한 달·하루 한도 확인) 주문을 저장한다 */
  try { await reserve(meta.hubToken, `ny:${p.key}` as ReviewKind, base.ref_no, base.name, p.price); }
  catch (e) { if (e instanceof HubError) throw new FlowError(e.message, e.status); throw e; }
  try { return await insertOrder(base); }
  catch (e) { await cancelRequest(base.ref_no).catch(() => undefined); throw e; }
}

/**
 * 후불 상세본의 복채 — 고객이 「보냈어요」를 누르면 주문에도 적는다.
 * 금액이 있으면 결제 상태를 「송금 완료 신고」로 바꾼다 → 관리 화면의 입금 확인, 기존 알림 메일이 그대로 쓰인다.
 * 0원(이번엔 마음만)은 메모만 남긴다. 이미 입금 확인된 주문은 건드리지 않는다.
 */
export async function markTipOnOrder(refNo: string, amount: number, payer: string | null): Promise<void> {
  const o = await getByRef(refNo);
  if (!o) return;
  const p = getProduct(o.product_key);
  if (!p || p.pay !== "after" || o.payment_status === "confirmed") return;
  if (amount > 0) await updateById(o.id, { price: amount, payment_status: "claimed", payer_name: clip(payer, 20) || o.name, paid_claimed_at: new Date().toISOString() });
  else await updateById(o.id, { review_note: [o.review_note, "복채: 이번엔 마음만"].filter(Boolean).join(" · ") });
}

/**
 * 「회원·감수·복채」 화면에서 복채를 확인·되돌림·직접 기록했을 때 — 후불 주문의 결제 칸을 같이 맞춘다.
 * confirmed: 입금 확인(금액·보낸 분이 오면 함께 적는다) · none: 복채 기록을 처음으로
 */
export async function syncOrderFromTip(refNo: string, to: "confirmed" | "none", amount?: number | null, payer?: string | null): Promise<void> {
  const o = await getByRef(refNo);
  if (!o || getProduct(o.product_key)?.pay !== "after") return;
  if (to === "none") { await updateById(o.id, { payment_status: "none", price: 0, payer_name: null }); return; }
  await updateById(o.id, {
    payment_status: "confirmed", paid_confirmed_at: new Date().toISOString(),
    ...(amount && amount > 0 ? { price: amount } : {}), ...(payer ? { payer_name: clip(payer, 20) } : {}),
  });
}

export async function claimPayment(token: string, payerName: string): Promise<OrderRow> {
  const o = await getByToken(token);
  if (!o) throw new FlowError("신청 내역을 찾지 못했습니다.", 404);
  const p = getProduct(o.product_key)!;
  if (o.payment_status !== "pending") return o;            // 이미 신고·확인된 건은 그대로 돌려준다(두 번 눌러도 안전)
  const payer = clip(payerName, 20);
  if (!payer) throw new InputError("입금하신 분의 이름을 적어 주세요.");
  if (p.pay === "claim" && (await countByDevice(o.device_code, 24)) > 12) throw new FlowError("오늘 신청이 많아 잠시 확인이 필요합니다. 카카오톡 채널로 접수번호를 보내 주세요.", 429);
  /* 안전장치: 한 장 상품은 「입금 완료」만으로 바로 만들지만(AI 비용 발생), 입금 확인이 안 된 건이 하루 한도를 넘게 쌓이면
     자동 생성을 멈추고 「입금 확인 뒤 생성」으로 돌린다 — 입금 없이 버튼만 누르는 일이 몰려도 AI 비용이 한도 안에 머문다. */
  const auto = AUTO_ON_CLAIM && p.pay === "claim" && (await countUnconfirmedClaims(24, CLAIM_PRODUCTS)) < MAX_UNCONFIRMED_AUTO;
  const row = await updateById(o.id, { payment_status: "claimed", payer_name: payer, paid_claimed_at: new Date().toISOString(), status: auto ? "queued" : "awaiting_payment" });
  /* 송금 알림이 「입금 완료」보다 먼저 와 있었다면 지금 맞춰 본다 */
  if (!auto && p.pay === "claim") {
    const hit = (await listOpenNotices(6)).find((n) => n.amount === row.price && nameMatches(payer, n.text));
    if (hit) { await markNoticeMatched(hit.key, row.ref_no); return confirmAndQueue(row); }
  }
  return row;
}

/**
 * 멤버(카톡 채널 친구) 무료 발행 — 한 장 상품만 (2026-12-31~).
 * 입금 대기 중인 주문을 「무료」로 바꾸고 생성 대기로 넘긴다. 생성은 990원 길과 똑같이 generateCard 가 한다.
 *
 * 멤버인지는 브라우저가 알려 준다(public/member.js · 신뢰 방식). 그래서 AI 비용은 여기서 두 겹으로 막는다:
 *   ① 한 기기에서 상품마다 정해진 장수(기본 5장 — 가족·친구 것까지, 이번 시즌 동안 · 만들다 실패한 건은 세지 않는다)   ② 하루 전체 건수(기본 30건)
 * 한도를 넘으면 무료로 열지 않고 사유를 알려 준다 — 고객은 990원 송금 길로 계속 받을 수 있다.
 */
export async function claimMemberFree(token: string, source?: string): Promise<OrderRow> {
  const o = await getByToken(token);
  if (!o) throw new FlowError("신청 내역을 찾지 못했습니다.", 404);
  const p = getProduct(o.product_key)!;
  if (!isMemberFreeProduct(p)) throw new FlowError("이 상품은 멤버 무료 대상이 아닙니다.", 400);
  if (o.payment_status !== "pending" || o.status !== "awaiting_payment") return o;   // 이미 무료로 열렸거나 결제 신고·확인·취소된 건은 그대로(두 번 눌러도 안전)
  const lim = memberLimits();
  if (!lim.enabled) throw new FlowError("지금은 멤버 무료 발행을 잠시 쉬고 있습니다. 아래 990원 송금으로 바로 받으실 수 있어요.", 403);
  const seasonStart = new Date(`${SEASON.preStart}T00:00:00+09:00`).toISOString();
  if (o.device_code && (await countMemberFree({ productKeys: MEMBER_PRODUCTS, sinceIso: seasonStart, device: o.device_code, productKey: p.key, skipFailed: true })) >= lim.perDevice)
    throw new FlowError(`이 기기에서 받을 수 있는 무료 ${lim.perDevice}장을 모두 받으셨어요. 더 받으시려면 아래 990원 송금으로 받을 수 있습니다.`, 409);
  const dayAgo = new Date(Date.now() - 24 * 3600_000).toISOString();
  if ((await countMemberFree({ productKeys: MEMBER_PRODUCTS, sinceIso: dayAgo })) >= lim.dailyMax)
    throw new FlowError("오늘 준비한 멤버 무료분이 모두 나갔습니다. 내일 다시 오시거나, 아래 990원 송금으로 지금 받으실 수 있어요.", 429);
  return updateById(o.id, { price: 0, payment_status: "none", status: "queued", paid_claimed_at: new Date().toISOString(), review_note: `멤버 무료(${clip(source, 12) || "chadd"})` });
}

/** 입금 확인 처리 — 한 장 상품은 생성 대기(queued)로. 실제 생성은 바로 이어서 하거나, 고객 화면이 열려 있으면 화면이 건다 */
async function confirmAndQueue(o: OrderRow): Promise<OrderRow> {
  const status = o.status === "awaiting_payment" || o.status === "cancelled" ? "queued" : o.status;
  return updateById(o.id, { payment_status: "confirmed", paid_confirmed_at: new Date().toISOString(), status });
}

/**
 * 폰에서 넘어온 송금 알림 처리(app/api/newyear/pay-notice).
 * 맞는 주문이 있으면 입금 확인 → 한 장 상품은 바로 생성. 없으면 알림을 남겨 두고 「입금 완료」 때 다시 맞춘다.
 */
export async function handlePayNotice(text: string, at?: string): Promise<{ result: "matched" | "kept" | "duplicate" | "ignored"; ref?: string; amount?: number | null }> {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
  const amount = parseAmount(clean);
  if (!clean || !amount) return { result: "ignored", amount };
  const key = noticeKey(clean, at);
  const order = pickOrder(amount, clean, await listUnconfirmedClaims(24));
  if (!(await saveNotice({ key, amount, text: clean, matched: order?.ref_no ?? null, at: new Date().toISOString() }))) return { result: "duplicate", amount };
  if (!order) return { result: "kept", amount };
  const row = await confirmAndQueue(order);
  const p = getProduct(row.product_key)!;
  if (!p.review && row.status === "queued") await generateCard(row.share_token).catch(() => undefined);
  return { result: "matched", ref: row.ref_no, amount };
}

/** 한 장 상품 자동 생성. 누가 몇 번을 부르든 한 주문에 한 번만 돈다. */
export async function generateCard(token: string): Promise<OrderRow> {
  const cur = await getByToken(token);
  if (!cur) throw new FlowError("신청 내역을 찾지 못했습니다.", 404);
  const p = getProduct(cur.product_key)!;
  if (p.review || p.pay === "free") return cur;
  /* 만들 수 있는 주문: 송금 완료를 누른 건 · 입금 확인된 건 · 멤버 무료로 연 건 */
  if (!(cur.payment_status === "claimed" || cur.payment_status === "confirmed" || isMemberFreeOrder(p, cur.payment_status))) throw new FlowError("입금 완료를 먼저 눌러 주세요.", 402);
  const o = await beginGeneration(token);
  if (!o) return (await getByToken(token)) ?? cur;          // 이미 만들었거나 만드는 중
  try {
    const brief = String((o.computed as { brief?: string } | null)?.brief ?? "");
    const r = await runDraft(draftCtx(p, o, brief), 0);
    const content = { ...(o.content ?? {}), ...r.values };
    const check = checkContent(p.key, content);
    if (!check.ok) throw new DraftError(`빈 칸 ${check.empty.length} · 미치환 ${check.bracket.length}`);
    return await updateById(o.id, { content, content_source: `ai:${r.via}`, status: "ready", gen_error: null, delivered_at: new Date().toISOString() });
  } catch (e) {
    return updateById(o.id, { status: "failed", gen_error: e instanceof Error ? e.message.slice(0, 300) : "오류" });
  }
}

/* ───────────── 관리자(감수) ───────────── */

async function need(id: string): Promise<{ o: OrderRow; p: Product }> {
  const o = await getById(id);
  if (!o) throw new FlowError("주문을 찾지 못했습니다.", 404);
  return { o, p: getProduct(o.product_key)! };
}

export async function adminSetPayment(id: string, to: "confirmed" | "rejected" | "refunded"): Promise<OrderRow> {
  const { o } = await need(id);
  if (to === "confirmed") {
    const status = o.status === "awaiting_payment" ? "queued" : o.status === "cancelled" ? "queued" : o.status;
    const row = await updateById(id, { payment_status: "confirmed", paid_confirmed_at: new Date().toISOString(), status });
    /* 한 장 상품: 입금 확인과 동시에 서버가 바로 만든다 — 고객이 화면을 닫아 두었어도 다시 들어오면 결과가 있다 */
    const p = getProduct(o.product_key)!;
    if (p.pay === "after") await syncTipFromOrder(o.ref_no, "confirmed").catch(() => undefined);   // 후불: 감수 요청 장부의 복채도 「확인」으로
    if (!p.review && p.pay === "claim" && row.status === "queued") return generateCard(row.share_token);
    return row;
  }
  /* 후불 상세본: 복채 신고가 실제 입금과 맞지 않으면 「아직」으로 되돌릴 뿐, 이미 전달한 리포트는 닫지 않는다 */
  if (getProduct(o.product_key)?.pay === "after") {
    await syncTipFromOrder(o.ref_no, "none").catch(() => undefined);
    return updateById(id, { payment_status: "none", price: 0, payer_name: null });
  }
  return updateById(id, { payment_status: to, status: "cancelled" });
}

export { draftPartCount };

/** 상세본 초안 — 한 번에 한 묶음. 관리자 화면이 묶음 수만큼 차례로 부른다(함수 26초 제한 때문). */
export async function adminDraftPart(id: string, part: number): Promise<{ order: OrderRow; missing: string[]; usage?: { input: number; output: number } }> {
  const { o, p } = await need(id);
  /* 승인해서 고객에게 열린 상세본은 AI 가 다시 쓰지 못하게 막는다 — 감수하지 않은 글이 그대로 고객에게 보이지 않도록 */
  if (p.review && o.status === "ready") throw new FlowError("이미 승인해 전달한 주문입니다. 「다시 감수로」 돌린 뒤 초안을 만드세요.", 409);
  const brief = String((o.computed as { brief?: string } | null)?.brief ?? "");
  const r = await runDraft(draftCtx(p, o, brief, part), part);
  const content = { ...(o.content ?? {}), ...r.values };
  const done = part >= draftPartCount(p.key) - 1;
  let status = o.status;
  if (p.review) status = done || o.status === "review" ? "review" : "generating";              // 상세본: 마지막 묶음까지 차면 감수 대기
  else if (done && o.status !== "ready" && checkContent(p.key, content).ok) status = "ready";   // 한 장: 관리자가 대신 만들어 준 경우 바로 전달 가능
  const order = await updateById(id, { content, content_source: `ai:${r.via}`, status, gen_error: null, ...(status === "ready" && !o.delivered_at ? { delivered_at: new Date().toISOString() } : {}) });
  return { order, missing: r.missing, usage: r.usage };
}

export async function adminSave(id: string, values: FieldValues, note?: string): Promise<OrderRow> {
  const { o } = await need(id);
  const content = { ...(o.content ?? {}) };
  for (const [k, v] of Object.entries(values)) if (typeof v === "string") content[k] = v.slice(0, 600);
  return updateById(id, { content, ...(note !== undefined ? { review_note: note.slice(0, 500) } : {}), ...(o.status === "queued" || o.status === "failed" || o.status === "generating" ? { status: "review" as const } : {}) });
}

export async function adminApprove(id: string): Promise<OrderRow> {
  const { o, p } = await need(id);
  const content = { ...(o.content ?? {}), ...(p.review ? sysFields(o, true) : {}) };
  const check = checkContent(p.key, content);
  if (!check.ok) throw new FlowError(`아직 승인할 수 없습니다 — 빈 칸 ${check.empty.length}개, 대괄호가 남은 칸 ${check.bracket.length}개`, 409);
  if (!(o.payment_status === "confirmed" || o.payment_status === "none")) throw new FlowError("입금 확인 전입니다. 먼저 입금을 확인해 주세요.", 409);
  return updateById(id, { content, status: "ready", reviewer: REVIEWER, reviewed_at: new Date().toISOString() });
}

export async function adminSetStatus(id: string, action: "reopen" | "delivered" | "cancel" | "requeue"): Promise<OrderRow> {
  await need(id);
  if (action === "reopen") return updateById(id, { status: "review" });
  if (action === "delivered") return updateById(id, { delivered_at: new Date().toISOString() });
  if (action === "requeue") return updateById(id, { status: "queued", gen_error: null, gen_attempts: 0 });   // 시도 횟수도 되돌려야 다시 만들 수 있다
  return updateById(id, { status: "cancelled" });
}
