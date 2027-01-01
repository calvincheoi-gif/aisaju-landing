/**
 * 회원 · 감수 요청권 · 후불 복채 — 화면 문구 5개 국어 (2026-12-31, 다른 언어 화면도 후불로)
 *
 * 쓰는 법:  const d = hubDict(lang);  d.joinTitle · d.seats(3, 4) · …
 *   · 굵게 보일 부분은 **이렇게** 적는다 — components/hub/rich.tsx 의 rich() 가 <b>로 바꾼다.
 *   · 금액은 부르는 쪽이 formatPrice(값, lang) 으로 만들어 넘긴다(9,900원 · 9,900 KRW …).
 *   · 서버가 돌려주는 안내(가입 오류 · 요청 불가 사유)는 code 로 받아 여기 문구로 보여 준다 — 서버 문장은 한국어뿐이다.
 * 문구를 고치려면 이 파일만 고친다. 새 언어를 더하려면 DICT 에 한 묶음을 더한다.
 */
import type { Lang } from "@/lib/i18n";
import type { HubTier, ReviewKind } from "./policy";
import { levelText, tierNames, type LevelKey } from "./levels";

export interface HubDict {
  tier: Record<HubTier, string>;
  kind: Record<ReviewKind, string>;
  /* 상태 한 장 */
  notMember: string; nameOf: (masked: string) => string; seats: (left: number, max: number) => string;
  special: string; stampsAria: (n: number, need: number) => string; stampsDone: string; stampsMore: string;
  monthLeft: (left: number, quota: number) => string;
  /* 가입 칸 */
  joinAria: string; joinTitle: string; joinDesc: (days: number) => string;
  nameLabel: string; namePh: string; phoneLabel: string; phonePh: string; phoneHint: string;
  consent: string; privacy: string; needAgree: string; busy: string; joinBtn: string; joinFail: string;
  err: Record<string, string>;
  /* 문지기 */
  gateLoading: string; gateLoadFail: string; gateTitle: string; gateSteps: [string, string, string]; gateNote: (dailyMax: number) => string;
  visitTitle: string; visitDesc: string; chBtn: string; chBtnSub: string; meanwhile: { label: string; href: string };
  reason: { join: string; visit: (need: number, days: number) => string; month: (quota: number) => string; today: (max: number) => string; off: string };
  /* 복채 칸 */
  tipTitle: string; tipDesc: (suggest: string) => string; optSuggest: string; optHalf: string; optCustom: string; amountPh: string; amountAria: string;
  payerLabel: string; payerHint: string; payerPh: string;
  kakaoPay: (amount: string | null) => string; bankCopy: (bank: string, account: string) => string; bankCopied: (bank: string, account: string, holder: string) => string;
  kakaoHint: string; sentBtn: (amount: string | null) => string; sending: string; zeroBtn: string; needPayer: string; tipFail: string; net: string; tipFoot: (ref: string) => string;
  thanksClaimed: (amount: string) => string; thanksConfirmed: (amount: string) => string; afterNote: string; reviewBtn: string; zeroTitle: string; zeroDesc: string; sendTip: string;
  /* 복채 보내기 화면 */
  bkTitle: string; bkSub: string; refLabel: string; find: string; finding: string; refHint: string; badRef: string; notFound: string;
  /* 내 현황 */
  meTitle: string; meSub: string; loading: string; loadFail: string; inviteArrived: string; inviteApplied: string;
  reqTitle: string; reqCan: string; reqVisit: string; reqToday: string; reqMonth: string; reqOff: string;
  suggestTag: (price: string) => string; tipLink: string; recentTitle: string; recentFallback: string;
  tiersTitle: string; tiers: (o: { free: number; days: number; m1: number; m2: number }) => [string, string, string, string]; tiersNote: (dailyMax: number) => string;
  /* 등급 카드 (2027-01-01) — 등급 이름은 lib/hub/levels.ts 에서 온다. 여기는 카드 안의 말만 */
  lv: {
    now: string; ladderAria: string; acqNote: string;
    chTitle: string; chDesc: (free: number) => string; chBtn: string; chDone: string;
    joinTitle: (got: number, need: number) => string; joinDesc: (monthly: number) => string; joinBtn: string; joinWait: string; joinDone: string;
    specialTitle: (name: string) => string; specialDesc: (monthly: number) => string;
    next: Record<LevelKey, string>;
  };
  leave: string; withdraw: string; askLeaveTitle: string; askWithdrawTitle: string; askLeaveDesc: string; askWithdrawDesc: string;
  doLeave: string; doWithdraw: string; keep: string; doneLeave: string; doneWithdraw: string; actFail: string;
  /* 상담 신청서의 후불 안내 */
  cw: {
    pkgAfter: string; suggest: (price: string) => string; totalAfter: string; gateNote: (total: string) => string;
    submit: string; checking: string; waitJoin: string; waitVisit: string; waitToday: string; waitMonth: string; waitOff: string; gateErr: string;
    doneTitle: string; refHint: string; kakaoHint: string; cardTitle: string; cardDesc: (lead: string, total: string) => string; lead: string;
    steps: [string, string, [string, string, string]]; cardFoot: string; summary: (total: string) => string;
  };
}

/** 등급 이름 — lib/hub/levels.ts 한 곳에서 온다(등급표의 굵은 이름 · tier 칸) */
const N: Record<Lang, Record<LevelKey, string>> = { ko: levelText("ko").name, en: levelText("en").name, ja: levelText("ja").name, zh: levelText("zh").name, fr: levelText("fr").name };

const ko: HubDict = {
  tier: tierNames("ko"),
  kind: { "ny:tojeong-detail": "토정비결 상세본", "ny:saju-premium": "사주명리 2027 새해운 프리미엄", "cs:reportOnly": "개인 종합 입문 리포트" },
  notMember: "아직 회원이 아니에요", nameOf: (m) => `${m} 님`, seats: (left, max) => `오늘 남은 자리 ${left}/${max}`,
  special: "방문 조건 없이 감수 요청을 낼 수 있습니다.", stampsAria: (n, need) => `방문 도장 ${n}/${need}`,
  stampsDone: "방문 도장을 모두 모았습니다.", stampsMore: "다른 날 한 번 더 오시면 감수 요청권이 열립니다.",
  monthLeft: (left, quota) => `이번 달 감수 요청 ${left}건 남음 (한 달 ${quota}건)`,
  joinAria: "회원 가입", joinTitle: "이름과 연락처만 적으면 회원입니다",
  joinDesc: (days) => `비밀번호도 인증 문자도 없습니다. 가입한 날을 포함해 서로 다른 날 ${days}번 오시면 소장 감수 요청권이 열립니다.`,
  nameLabel: "이름", namePh: "예: 홍길동", phoneLabel: "휴대폰 번호", phonePh: "010-1234-5678",
  phoneHint: "폰을 바꾸셨다면 같은 이름·번호를 다시 적으면 이어집니다. 해외 번호는 +국가번호부터 적어 주세요.",
  consent: "이름·연락처를 회원 확인과 감수 리포트 전달 안내에 쓰는 데 동의합니다.", privacy: "개인정보처리방침",
  needAgree: "개인정보 수집·이용에 동의해 주세요.", busy: "처리 중…", joinBtn: "회원 가입하기", joinFail: "가입하지 못했습니다.",
  err: {
    name_short: "이름을 두 글자 이상 적어 주세요.", phone: "휴대폰 번호를 확인해 주세요. 예: 010-1234-5678 (해외 번호는 +국가번호부터)",
    agree: "개인정보 수집·이용에 동의해 주세요.",
    name: "이 연락처는 다른 이름으로 가입돼 있습니다. 가입 때 적은 이름으로 다시 적어 주세요. 기억나지 않으면 카카오톡 채널로 알려 주세요.",
    busy: "지금 가입이 몰리고 있습니다. 잠시 뒤 다시 시도해 주세요.",
  },
  gateLoading: "회원 상태를 확인하고 있습니다…", gateLoadFail: "회원 상태를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.",
  gateTitle: "소장 감수 리포트는 회원에게 엽니다",
  gateSteps: ["아래에서 **가입**합니다(이름·연락처).", "**다른 날 한 번 더** 들르면 감수 요청권이 열립니다.", "요청하면 최형철 소장이 직접 감수해 전달합니다. **복채는 받아 본 뒤, 마음 가는 만큼**입니다."],
  gateNote: (n) => `감수 요청은 하루 ${n}건 선착순입니다. 소장님께 초대 주소를 받으셨다면 방문 조건 없이 바로 열립니다.`,
  visitTitle: "가입됐습니다. 오늘이 첫 번째 도장이에요",
  visitDesc: "내일이든 모레든 **다른 날 한 번 더** 오시면 감수 요청권이 열립니다. 그동안 AI 한 장 요약은 바로 받아 보실 수 있어요.",
  chBtn: "카톡 채널 추가하기", chBtnSub: "월·목 아침 소식이 오면 다시 들르기 쉬워요", meanwhile: { label: "AI 한 장 요약 먼저 받기", href: "/2027?utm=gate" },
  reason: {
    join: "감수 요청은 회원만 낼 수 있습니다. 이름과 연락처로 가입해 주세요.",
    visit: (need, days) => `가입 뒤 서로 다른 날 ${need}번 방문하시면 감수 요청권이 열립니다. 지금 ${days}번째 방문입니다 — 내일 다시 들러 주세요.`,
    month: (q) => `이번 달 감수 요청(${q}건)을 모두 쓰셨습니다. 다음 달 1일에 다시 열립니다.`,
    today: (max) => `오늘 감수 요청은 마감됐습니다(하루 ${max}건 선착순). 내일 0시에 다시 열립니다.`,
    off: "지금은 감수 요청을 잠시 쉬고 있습니다. 카카오톡 채널로 문의해 주세요.",
  },
  tipTitle: "복채는 마음 가는 만큼",
  tipDesc: (s) => `받아 보시고 도움이 되셨다면 보내 주세요. 제안 복채는 **${s}**이고, **0원도 괜찮습니다.**`,
  optSuggest: "제안", optHalf: "절반", optCustom: "직접 적기", amountPh: "금액", amountAria: "복채 금액 직접 적기",
  payerLabel: "보내시는 분 이름", payerHint: "· 카카오페이·은행에 표시되는 이름", payerPh: "예: 홍길동",
  kakaoPay: (a) => `카카오페이로 ${a ?? "복채"} 보내기`, bankCopy: (bank, account) => `계좌이체 — ${bank} ${account} 복사`,
  bankCopied: (bank, account, holder) => `계좌번호를 복사했습니다 — ${bank} ${account} (${holder})`,
  kakaoHint: "카카오페이에서는 금액을 직접 적어 보내시면 됩니다.", sentBtn: (a) => `복채 ${a ?? ""} 보냈어요`, sending: "전하는 중…",
  zeroBtn: "이번엔 마음만 전할게요 (0원)", needPayer: "보내시는 분의 이름을 적어 주세요.", tipFail: "알리지 못했습니다. 잠시 뒤 다시 눌러 주세요.",
  net: "네트워크가 불안정합니다. 다시 눌러 주세요.", tipFoot: (ref) => `접수번호 ${ref} · 현금영수증이 필요하시면 카카오톡 채널로 알려 주세요.`,
  thanksClaimed: (a) => `고맙습니다. 복채 ${a} 보내셨다고 전했습니다`, thanksConfirmed: (a) => `고맙습니다. 복채 ${a} 잘 받았습니다`,
  afterNote: "궁금한 점이 남았다면 접수번호와 함께 카카오톡 채널로 물어 주세요. 후기 한 줄도 큰 힘이 됩니다.", reviewBtn: "후기 한 줄 남기기",
  zeroTitle: "마음 고맙게 받았습니다", zeroDesc: "복채는 언제든 마음이 움직일 때 보내 주셔도 됩니다. 후기 한 줄을 남겨 주시면 다음 분께 큰 도움이 됩니다.", sendTip: "복채 보내기",
  bkTitle: "복채 보내기", bkSub: "소장 감수 리포트는 먼저 받아 보시고, 복채는 마음 가는 만큼 보내 주시면 됩니다. 0원도 괜찮습니다.",
  refLabel: "접수번호", find: "찾기", finding: "찾는 중…", refHint: "신청 화면이나 받으신 카톡 안내에 적힌 번호입니다.",
  badRef: "접수번호를 확인해 주세요. 예: NY-270105-1234 또는 CS-270105-1234", notFound: "접수번호를 찾지 못했습니다.",
  meTitle: "내 현황", meSub: "등급과 방문 도장, 소장 감수 요청권을 한곳에서 봅니다.", loading: "불러오는 중…", loadFail: "불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.",
  inviteArrived: "초대 주소로 오셨습니다. 아래에서 가입하시면 방문 조건 없이 감수 요청권이 열립니다.",
  inviteApplied: "초대 주소가 적용됐습니다. 방문 조건 없이 감수 요청을 낼 수 있습니다.",
  reqTitle: "소장 감수 리포트 요청", reqCan: "지금 요청하실 수 있습니다. 복채는 받아 본 뒤 마음 가는 만큼입니다.", reqVisit: "다른 날 한 번 더 오시면 열립니다.",
  reqToday: "오늘은 마감됐습니다. 내일 0시에 다시 열립니다.", reqMonth: "이번 달 요청을 모두 쓰셨습니다.", reqOff: "지금은 요청을 받지 않습니다.",
  suggestTag: (p) => `제안 복채 ${p}`, tipLink: "받아 본 리포트의 복채 보내기", recentTitle: "이 기기에서 신청한 내역", recentFallback: "신청",
  tiersTitle: "등급마다 받는 것",
  tiers: ({ free, days, m1, m2 }) => [
    `**${N.ko.guest}** — 오늘의 기운 · 주역 새해 카드 · 오행 진단 · 읽을거리 · 무료 1문 1답`,
    `**${N.ko.friend}**(카톡 채널 친구) — 토정비결·사주명리 한 장 요약 무료(가족·친구 ${free}장까지) · AI 오행 해설`,
    `**${N.ko.member}**(가입 + 서로 다른 날 ${days}번 방문) — 소장 감수 리포트 요청, 복채는 받아 본 뒤 자율 · 한 달 ${m1}건`,
    `**${N.ko.acq}·${N.ko.regular}**(소장님 초대·지정) — 방문 조건 없이 요청, 먼저 처리 · 한 달 ${m2}건`,
  ],
  tiersNote: (n) => `감수 요청은 하루 ${n}건 선착순입니다. 상담은 예전처럼 따로 신청합니다.`,
  lv: {
    now: "지금 등급", ladderAria: "등급 순서", acqNote: "지인은 소장님이 초대하신 분께 드리는 표식입니다.",
    chTitle: "카톡 채널 추가", chDesc: (free) => `AI 한 장 요약 · 오행 해설 무료(가족·친구 ${free}장까지)`, chBtn: "추가하기", chDone: "채널 친구",
    joinTitle: (got, need) => `가입 + 방문 도장 ${got}/${need}`, joinDesc: (m) => `소장 감수 리포트 요청 · 한 달 ${m}건 · 복채는 받아 본 뒤 자율`,
    joinBtn: "가입하기", joinWait: "다른 날 한 번 더", joinDone: "열림",
    specialTitle: (name) => `${name} — 방문 조건 없음`, specialDesc: (m) => `소장 감수 리포트 요청 · 한 달 ${m}건 · 먼저 처리`,
    next: {
      guest: "다음은 **친구** — 카톡 채널을 추가하면 AI 한 장이 무료로 열립니다.",
      friend: "다음은 **회원** — 이름·연락처로 가입하고 다른 날 한 번 더 오시면 됩니다.",
      pre: "다음은 **회원** — 다른 날 한 번 더 오시면 감수 요청권이 열립니다.",
      member: "다음은 **단골** — 상담·리포트를 이용하신 분을 소장님이 단골로 모십니다.",
      acq: "소장님이 초대하신 **지인**입니다. 방문 조건 없이 먼저 챙겨 드립니다.",
      regular: "가장 높은 등급입니다. 늘 고맙습니다.",
    },
  },
  leave: "이 기기에서 나가기", withdraw: "회원 탈퇴", askLeaveTitle: "이 기기에서 나갈까요?", askWithdrawTitle: "회원에서 탈퇴할까요?",
  askLeaveDesc: "이 브라우저의 연결만 끊습니다. 회원 기록과 도장은 남아 있어, 같은 이름·연락처로 다시 가입하면 그대로 이어집니다.",
  askWithdrawDesc: "이름·연락처와 방문 도장, 기기 연결을 지웁니다. 이미 내신 감수 요청은 그대로 전해 드립니다. 다시 가입하면 도장은 처음부터 모읍니다.",
  doLeave: "나가기", doWithdraw: "탈퇴하기", keep: "그대로 두기",
  doneLeave: "이 기기에서 나갔습니다. 같은 이름·연락처로 다시 가입하면 그대로 이어집니다.", doneWithdraw: "탈퇴했습니다. 이름·연락처와 이 기기의 연결을 지웠습니다.",
  actFail: "처리하지 못했습니다. 잠시 뒤 다시 눌러 주세요.",
  cw: {
    pkgAfter: "후불 · 복채 자율", suggest: (p) => `제안 ${p}`, totalAfter: "제안 복채 · 받아 본 뒤 자율",
    gateNote: (t) => `감수 요청권으로 신청합니다. **결제는 없습니다** — 리포트를 받아 보신 뒤 복채를 마음 가는 만큼 보내 주세요(제안 ${t}, 0원도 괜찮습니다).`,
    submit: "감수 요청하기 · 복채는 받아 본 뒤", checking: "회원 상태를 확인하고 있습니다…", waitJoin: "회원 가입 뒤 요청할 수 있습니다",
    waitVisit: "다른 날 한 번 더 오시면 요청할 수 있습니다", waitToday: "오늘 감수 요청은 마감됐습니다", waitMonth: "이번 달 감수 요청을 모두 쓰셨습니다", waitOff: "지금은 감수 요청을 받지 않습니다",
    gateErr: "지금은 감수 요청을 받지 못했습니다. 잠시 뒤 다시 눌러 주세요.",
    doneTitle: "감수 요청이 접수되었습니다", refHint: "리포트 전달과 복채 안내에 쓰이니 그대로 보관해 주세요.",
    kakaoHint: "누르면 접수번호가 복사되고 대화창이 열립니다. 붙여넣어 보내 주세요 — 리포트가 준비되면 이 대화창으로 보내 드립니다.",
    cardTitle: "결제는 없습니다",
    cardDesc: (lead, total) => `최형철 소장이 직접 감수해 ${lead}에 카카오톡으로 보내 드립니다. 받아 보시고 도움이 되셨다면 **복채를 마음 가는 만큼** 보내 주세요. 제안 복채는 ${total}이고, 0원도 괜찮습니다.`,
    lead: "3일 이내",
    steps: ["위 노란 버튼으로 **접수번호를 카카오톡 채널에 보내** 둡니다.", "리포트가 준비되면 같은 대화창으로 받습니다.", ["받아 본 뒤 ", "복채 보내기", "에서 금액을 정해 보냅니다."]],
    cardFoot: "먼저 낸 돈이 없으므로 환불 절차도 없습니다. 요청을 거두시려면 접수번호를 채널로 보내 주세요.",
    summary: (t) => `결제: 후불 — 복채는 받아 본 뒤 자율 (제안 ${t})`,
  },
};

const en: HubDict = {
  tier: tierNames("en"),
  kind: { "ny:tojeong-detail": "Tojeong New Year reading (detailed)", "ny:saju-premium": "Saju 2027 New Year Premium", "cs:reportOnly": "Personal full report (starter)" },
  notMember: "You're not a member yet", nameOf: (m) => m, seats: (left, max) => `Today's slots ${left}/${max}`,
  special: "You can request a review without the visit condition.", stampsAria: (n, need) => `Visit stamps ${n}/${need}`,
  stampsDone: "You've collected all visit stamps.", stampsMore: "Come back on another day and review requests open.",
  monthLeft: (left, quota) => `${left} review request${left === 1 ? "" : "s"} left this month (${quota} per month)`,
  joinAria: "Sign up", joinTitle: "Just your name and mobile number",
  joinDesc: (days) => `No password, no verification text. Visit on ${days} different days (sign-up day included) and you can request an expert-reviewed report.`,
  nameLabel: "Name", namePh: "e.g. Jane Kim", phoneLabel: "Mobile number", phonePh: "+1 512 555 1234",
  phoneHint: "Outside Korea, start with + and your country code. New phone? Enter the same name and number to reconnect.",
  consent: "I agree to the use of my name and number to recognise me as a member and to notify me about my reviewed report.", privacy: "Privacy policy",
  needAgree: "Please agree to the collection and use of your information.", busy: "Working…", joinBtn: "Sign up", joinFail: "Sign-up failed. Please try again.",
  err: {
    name_short: "Please enter a name of at least two characters.", phone: "Please check the mobile number. Outside Korea, start with + and your country code.",
    agree: "Please agree to the collection and use of your information.",
    name: "This number is registered under a different name. Please enter the name you signed up with, or message us on KakaoTalk.",
    busy: "Sign-ups are busy right now. Please try again shortly.",
  },
  gateLoading: "Checking your membership…", gateLoadFail: "Couldn't load your membership. Please reopen this page shortly.",
  gateTitle: "Expert-reviewed reports are open to members",
  gateSteps: ["**Sign up** below (name and mobile number).", "Come back on **another day** and review requests open.", "The expert reviews your report himself. **You receive it first, then pay what you feel.**"],
  gateNote: (n) => `Review requests are first come, first served — ${n} a day. With an invitation link from the expert, they open right away.`,
  visitTitle: "You're in. Today is your first stamp",
  visitDesc: "Come back **on another day** — tomorrow or later — and review requests open. Meanwhile, the free five-elements test is ready any time.",
  chBtn: "Add our KakaoTalk channel", chBtnSub: "Messages on Mon & Thu make it easy to come back", meanwhile: { label: "Try the free five-elements test", href: "/ohaeng/" },
  reason: {
    join: "Review requests are for members. Please sign up with your name and mobile number.",
    visit: (need, days) => `Review requests open after visits on ${need} different days. This is visit ${days} — please come back tomorrow.`,
    month: (q) => `You've used this month's review request${q === 1 ? "" : "s"} (${q}). They reopen on the 1st of next month.`,
    today: (max) => `Today's review requests are full (${max} a day, first come, first served). They reopen at midnight, Korea time.`,
    off: "Review requests are paused for now. Please message us on KakaoTalk.",
  },
  tipTitle: "Pay what you feel",
  tipDesc: (s) => `If the report helped, send what feels right. The suggested amount is **${s}**, and **zero is fine too.**`,
  optSuggest: "Suggested", optHalf: "Half", optCustom: "Your amount", amountPh: "Amount", amountAria: "Enter your own amount",
  payerLabel: "Sender's name", payerHint: "· as shown on KakaoPay or your bank", payerPh: "e.g. Jane Kim",
  kakaoPay: (a) => (a ? `Send ${a} with KakaoPay` : "Send with KakaoPay"), bankCopy: (bank, account) => `Bank transfer — copy ${bank} ${account}`,
  bankCopied: (bank, account, holder) => `Account number copied — ${bank} ${account} (${holder})`,
  kakaoHint: "In KakaoPay, type the amount yourself.", sentBtn: (a) => (a ? `I've sent ${a}` : "I've sent it"), sending: "Sending…",
  zeroBtn: "Just my thanks this time (0)", needPayer: "Please enter the sender's name.", tipFail: "Couldn't send the notice. Please try again shortly.",
  net: "The network seems unstable. Please try again.", tipFoot: (ref) => `Reference ${ref} · Need a cash receipt? Message us on KakaoTalk.`,
  thanksClaimed: (a) => `Thank you. We've noted that you sent ${a}`, thanksConfirmed: (a) => `Thank you. We received ${a}`,
  afterNote: "Any questions left? Message us on KakaoTalk with your reference number. A one-line review also means a lot.", reviewBtn: "Leave a one-line review",
  zeroTitle: "Thank you — received with gratitude", zeroDesc: "You're welcome to send something any time you feel like it. A one-line review would help the next person a great deal.", sendTip: "Send a contribution",
  bkTitle: "Send your contribution", bkSub: "You receive the expert-reviewed report first, then send whatever feels right. Zero is fine too.",
  refLabel: "Reference number", find: "Find", finding: "Finding…", refHint: "It's on your request screen and in the KakaoTalk message you received.",
  badRef: "Please check the reference number, e.g. NY-270105-1234 or CS-270105-1234", notFound: "We couldn't find that reference number.",
  meTitle: "My status", meSub: "Your tier, visit stamps and review requests in one place.", loading: "Loading…", loadFail: "Couldn't load. Please reopen this page shortly.",
  inviteArrived: "You came through an invitation link. Sign up below and review requests open without the visit condition.",
  inviteApplied: "Invitation applied. You can request a review without the visit condition.",
  reqTitle: "Request an expert-reviewed report", reqCan: "You can request now. You receive it first, then pay what you feel.", reqVisit: "Opens when you come back on another day.",
  reqToday: "Full for today. Reopens at midnight, Korea time.", reqMonth: "You've used this month's requests.", reqOff: "Requests are paused for now.",
  suggestTag: (p) => `suggested ${p}`, tipLink: "Send a contribution for a report you received", recentTitle: "Requests made on this device", recentFallback: "Request",
  tiersTitle: "What each tier gets",
  tiers: ({ free, days, m1, m2 }) => [
    `**${N.en.guest}** — today's energy · five-elements test · readings · free one-question answer`,
    `**${N.en.friend}** (KakaoTalk channel friend) — AI element reading free · one-page New Year readings free (in Korean, up to ${free})`,
    `**${N.en.member}** (sign-up + visits on ${days} different days) — expert-reviewed report requests, pay what you feel after · ${m1} a month`,
    `**${N.en.acq} · ${N.en.regular}** (named by the expert) — requests without the visit condition, handled first · ${m2} a month`,
  ],
  tiersNote: (n) => `Review requests are first come, first served — ${n} a day. Consultations are booked separately, as before.`,
  lv: {
    now: "Your tier", ladderAria: "Tier order", acqNote: "“Invited” marks people the expert has invited personally.",
    chTitle: "Add the KakaoTalk channel", chDesc: (free) => `AI element reading free · one-page New Year readings free (in Korean, up to ${free})`, chBtn: "Add", chDone: "Channel friend",
    joinTitle: (got, need) => `Sign up + visit stamps ${got}/${need}`, joinDesc: (m) => `Expert-reviewed report requests · ${m} a month · pay what you feel after`,
    joinBtn: "Sign up", joinWait: "Come back another day", joinDone: "Open",
    specialTitle: (name) => `${name} — no visit condition`, specialDesc: (m) => `Expert-reviewed report requests · ${m} a month · handled first`,
    next: {
      guest: "Next: **Friend** — add the KakaoTalk channel and the AI readings open for free.",
      friend: "Next: **Member** — sign up with your name and number, then come back on another day.",
      pre: "Next: **Member** — come back on another day and review requests open.",
      member: "Next: **Regular** — the expert names consultation and report clients as regulars.",
      acq: "You were **invited** by the expert — no visit condition, and your requests are handled first.",
      regular: "This is the highest tier. Thank you, always.",
    },
  },
  leave: "Sign out on this device", withdraw: "Delete my membership", askLeaveTitle: "Sign out on this device?", askWithdrawTitle: "Delete your membership?",
  askLeaveDesc: "Only this browser is disconnected. Your membership and stamps stay — sign up again with the same name and number to reconnect.",
  askWithdrawDesc: "Your name, number, visit stamps and device links are deleted. Requests you've already made are still delivered. If you sign up again, stamps start over.",
  doLeave: "Sign out", doWithdraw: "Delete", keep: "Keep as is",
  doneLeave: "Signed out on this device. Sign up again with the same name and number to reconnect.", doneWithdraw: "Membership deleted. Your name, number and this device's link are removed.",
  actFail: "Something went wrong. Please try again shortly.",
  cw: {
    pkgAfter: "Pay after · your call", suggest: (p) => `suggested ${p}`, totalAfter: "Suggested amount · pay after, your call",
    gateNote: (t) => `You're using a member's review request. **No payment now** — after you receive the report, send what feels right (suggested ${t}; zero is fine too).`,
    submit: "Request a review · pay after you receive it", checking: "Checking your membership…", waitJoin: "Sign up to request",
    waitVisit: "Come back on another day to request", waitToday: "Today's review requests are full", waitMonth: "You've used this month's requests", waitOff: "Review requests are paused",
    gateErr: "We couldn't take your request just now. Please try again shortly.",
    doneTitle: "Your review request is in", refHint: "Keep this number — it's used for delivery and for your contribution.",
    kakaoHint: "Tap to copy the reference number and open the chat. Paste and send it — the report arrives in this chat when it's ready.",
    cardTitle: "No payment now",
    cardDesc: (lead, total) => `The expert reviews your report himself and sends it by KakaoTalk ${lead}. If it helped, **send what feels right**. The suggested amount is ${total}, and zero is fine too.`,
    lead: "within 3 days",
    steps: ["Use the yellow button above to **send your reference number to our KakaoTalk channel**.", "When the report is ready, it arrives in the same chat.", ["After reading it, choose an amount at ", "Send your contribution", "."]],
    cardFoot: "Nothing was paid up front, so there is no refund process. To withdraw the request, send the reference number to the channel.",
    summary: (t) => `Payment: after delivery — voluntary amount (suggested ${t})`,
  },
};

const ja: HubDict = {
  tier: tierNames("ja"),
  kind: { "ny:tojeong-detail": "土亭秘訣 詳細版", "ny:saju-premium": "四柱命理 2027 新年運プレミアム", "cs:reportOnly": "個人総合レポート(入門)" },
  notMember: "まだ会員ではありません", nameOf: (m) => `${m} さん`, seats: (left, max) => `本日の残り枠 ${left}/${max}`,
  special: "来訪条件なしで監修依頼を出せます。", stampsAria: (n, need) => `来訪スタンプ ${n}/${need}`,
  stampsDone: "来訪スタンプがそろいました。", stampsMore: "別の日にもう一度お越しいただくと、監修依頼が開きます。",
  monthLeft: (left, quota) => `今月の監修依頼 残り${left}件(月${quota}件)`,
  joinAria: "会員登録", joinTitle: "お名前と携帯番号だけで会員登録",
  joinDesc: (days) => `パスワードも認証SMSもありません。登録日を含めて別々の日に${days}回お越しいただくと、専門家監修レポートを依頼できます。`,
  nameLabel: "お名前", namePh: "例: 山田 花子", phoneLabel: "携帯電話番号", phonePh: "+81 90 1234 5678",
  phoneHint: "韓国以外の番号は + と国番号から入力してください。機種変更の際は、同じお名前・番号を入力すると引き継がれます。",
  consent: "会員の確認と監修レポートのお届け案内のために、氏名・連絡先を利用することに同意します。", privacy: "プライバシーポリシー",
  needAgree: "個人情報の収集・利用に同意してください。", busy: "処理中…", joinBtn: "会員登録する", joinFail: "登録できませんでした。もう一度お試しください。",
  err: {
    name_short: "お名前を2文字以上で入力してください。", phone: "携帯番号をご確認ください。韓国以外の番号は + と国番号から入力します。",
    agree: "個人情報の収集・利用に同意してください。",
    name: "この番号は別のお名前で登録されています。登録時のお名前を入力するか、カカオトークでお知らせください。",
    busy: "ただいま登録が混み合っています。少し後でお試しください。",
  },
  gateLoading: "会員状況を確認しています…", gateLoadFail: "会員状況を読み込めませんでした。少し後で開き直してください。",
  gateTitle: "専門家監修レポートは会員の方にご用意しています",
  gateSteps: ["下で**会員登録**します(お名前・携帯番号)。", "**別の日にもう一度**お越しいただくと、監修依頼が開きます。", "専門家が直接監修してお届けします。**先に受け取り、お気持ちは後から**で結構です。"],
  gateNote: (n) => `監修依頼は1日${n}件・先着順です。専門家から招待リンクを受け取った方は、すぐにご利用いただけます。`,
  visitTitle: "登録できました。今日が最初のスタンプです",
  visitDesc: "明日以降、**別の日にもう一度**お越しいただくと監修依頼が開きます。それまでは無料の五行診断をお試しください。",
  chBtn: "カカオチャンネルを追加", chBtnSub: "月・木の朝のお知らせで戻りやすくなります", meanwhile: { label: "無料の五行診断を試す", href: "/ohaeng/" },
  reason: {
    join: "監修依頼は会員の方のみご利用いただけます。お名前と携帯番号でご登録ください。",
    visit: (need, days) => `別々の日に${need}回お越しいただくと監修依頼が開きます。今回は${days}回目です。明日またお越しください。`,
    month: (q) => `今月の監修依頼(${q}件)は使い切りました。来月1日に再開します。`,
    today: (max) => `本日の監修依頼は締め切りました(1日${max}件・先着順)。韓国時間の0時に再開します。`,
    off: "ただいま監修依頼をお休みしています。カカオトークでお問い合わせください。",
  },
  tipTitle: "お気持ちはご自由に",
  tipDesc: (s) => `お役に立ちましたら、お気持ちをお送りください。目安は**${s}**で、**0でも構いません。**`,
  optSuggest: "目安", optHalf: "半分", optCustom: "金額を入力", amountPh: "金額", amountAria: "金額を入力",
  payerLabel: "送金者のお名前", payerHint: "· カカオペイ・銀行に表示される名前", payerPh: "例: 山田 花子",
  kakaoPay: (a) => (a ? `カカオペイで${a}を送る` : "カカオペイで送る"), bankCopy: (bank, account) => `銀行振込 — ${bank} ${account} をコピー`,
  bankCopied: (bank, account, holder) => `口座番号をコピーしました — ${bank} ${account}(${holder})`,
  kakaoHint: "カカオペイでは金額をご自身で入力してください。", sentBtn: (a) => (a ? `${a}を送りました` : "送りました"), sending: "送信中…",
  zeroBtn: "今回は気持ちだけお伝えします(0)", needPayer: "送金者のお名前を入力してください。", tipFail: "お知らせできませんでした。少し後でもう一度お試しください。",
  net: "通信が不安定です。もう一度お試しください。", tipFoot: (ref) => `受付番号 ${ref} · 現金領収証が必要な場合はカカオトークでお知らせください。`,
  thanksClaimed: (a) => `ありがとうございます。${a}のご送金を承りました`, thanksConfirmed: (a) => `ありがとうございます。${a}を確かに受け取りました`,
  afterNote: "ご不明な点は受付番号を添えてカカオトークでお尋ねください。一言レビューも大きな励みになります。", reviewBtn: "一言レビューを書く",
  zeroTitle: "お気持ち、ありがたく受け取りました", zeroDesc: "お気持ちはいつでも結構です。一言レビューをいただけると、次の方の助けになります。", sendTip: "お気持ちを送る",
  bkTitle: "お気持ちを送る", bkSub: "専門家監修レポートは先に受け取り、お気持ちは後からご自由にお送りください。0でも構いません。",
  refLabel: "受付番号", find: "検索", finding: "検索中…", refHint: "申込完了画面や、受け取ったカカオトークの案内に記載された番号です。",
  badRef: "受付番号をご確認ください。例: NY-270105-1234 または CS-270105-1234", notFound: "受付番号が見つかりませんでした。",
  meTitle: "マイ状況", meSub: "等級・来訪スタンプ・監修依頼をまとめて確認できます。", loading: "読み込み中…", loadFail: "読み込めませんでした。少し後で開き直してください。",
  inviteArrived: "招待リンクからお越しいただきました。下で登録すると、来訪条件なしで監修依頼が開きます。",
  inviteApplied: "招待リンクが適用されました。来訪条件なしで監修依頼を出せます。",
  reqTitle: "専門家監修レポートの依頼", reqCan: "今すぐ依頼できます。先に受け取り、お気持ちは後からご自由に。", reqVisit: "別の日にもう一度お越しいただくと開きます。",
  reqToday: "本日は締め切りました。韓国時間の0時に再開します。", reqMonth: "今月の依頼は使い切りました。", reqOff: "ただいま依頼を受け付けていません。",
  suggestTag: (p) => `目安 ${p}`, tipLink: "受け取ったレポートのお気持ちを送る", recentTitle: "この端末で申し込んだ履歴", recentFallback: "申込",
  tiersTitle: "等級ごとの内容",
  tiers: ({ free, days, m1, m2 }) => [
    `**${N.ja.guest}** — 今日の気 · 五行診断 · 読みもの · 無料の一問一答`,
    `**${N.ja.friend}**(カカオトークチャンネルの友だち) — AI五行解説が無料 · 新年運の一枚要約が無料(韓国語・${free}枚まで)`,
    `**${N.ja.member}**(登録+別々の日に${days}回来訪) — 専門家監修レポートの依頼、お気持ちは受け取り後にご自由に · 月${m1}件`,
    `**${N.ja.acq}・${N.ja.regular}**(専門家の招待・指定) — 来訪条件なしで依頼、優先対応 · 月${m2}件`,
  ],
  tiersNote: (n) => `監修依頼は1日${n}件・先着順です。相談はこれまでどおり別途お申し込みください。`,
  lv: {
    now: "現在の等級", ladderAria: "等級の順番", acqNote: "「ご招待」は専門家が直接ご招待した方のしるしです。",
    chTitle: "カカオチャンネルを追加", chDesc: (free) => `AI五行解説が無料 · 新年運の一枚要約が無料(韓国語・${free}枚まで)`, chBtn: "追加する", chDone: "チャンネルの友だち",
    joinTitle: (got, need) => `登録 + 来訪スタンプ ${got}/${need}`, joinDesc: (m) => `専門家監修レポートの依頼 · 月${m}件 · お気持ちは受け取り後に`,
    joinBtn: "登録する", joinWait: "別の日にもう一度", joinDone: "利用可",
    specialTitle: (name) => `${name} — 来訪条件なし`, specialDesc: (m) => `専門家監修レポートの依頼 · 月${m}件 · 優先対応`,
    next: {
      guest: "次は**友だち** — カカオチャンネルを追加するとAIの一枚要約が無料になります。",
      friend: "次は**会員** — お名前と連絡先で登録し、別の日にもう一度お越しください。",
      pre: "次は**会員** — 別の日にもう一度お越しいただくと監修依頼が開きます。",
      member: "次は**常連** — 相談・レポートをご利用の方を専門家が常連としてお迎えします。",
      acq: "専門家が**ご招待**した方です。来訪条件なしで、優先して対応します。",
      regular: "最上位の等級です。いつもありがとうございます。",
    },
  },
  leave: "この端末でログアウト", withdraw: "退会する", askLeaveTitle: "この端末でログアウトしますか?", askWithdrawTitle: "退会しますか?",
  askLeaveDesc: "このブラウザの連携だけを解除します。会員記録とスタンプは残り、同じお名前・番号で登録し直すと引き継がれます。",
  askWithdrawDesc: "お名前・番号・来訪スタンプ・端末の連携を削除します。すでに出した監修依頼はそのままお届けします。再登録するとスタンプは最初からになります。",
  doLeave: "ログアウト", doWithdraw: "退会する", keep: "そのままにする",
  doneLeave: "この端末でログアウトしました。同じお名前・番号で登録し直すと引き継がれます。", doneWithdraw: "退会しました。お名前・番号とこの端末の連携を削除しました。",
  actFail: "処理できませんでした。少し後でもう一度お試しください。",
  cw: {
    pkgAfter: "後払い · お気持ちで", suggest: (p) => `目安 ${p}`, totalAfter: "目安 · 受け取り後にご自由に",
    gateNote: (t) => `会員の監修依頼としてお申し込みいただきます。**今はお支払い不要です** — レポートを受け取った後、お気持ちをお送りください(目安 ${t}、0でも構いません)。`,
    submit: "監修を依頼する · お気持ちは受け取り後に", checking: "会員状況を確認しています…", waitJoin: "会員登録後に依頼できます",
    waitVisit: "別の日にもう一度お越しいただくと依頼できます", waitToday: "本日の監修依頼は締め切りました", waitMonth: "今月の監修依頼は使い切りました", waitOff: "ただいま監修依頼を受け付けていません",
    gateErr: "ただいま依頼を受け付けられませんでした。少し後でもう一度お試しください。",
    doneTitle: "監修依頼を受け付けました", refHint: "レポートのお届けとお気持ちのご案内に使います。そのまま保管してください。",
    kakaoHint: "押すと受付番号がコピーされ、トーク画面が開きます。貼り付けて送信してください — レポートができ次第、このトークにお届けします。",
    cardTitle: "今はお支払い不要です",
    cardDesc: (lead, total) => `専門家が直接監修し、${lead}にカカオトークでお届けします。お役に立ちましたら、**お気持ちをご自由に**お送りください。目安は${total}で、0でも構いません。`,
    lead: "3日以内",
    steps: ["上の黄色いボタンで**受付番号をカカオトークチャンネルに送って**おきます。", "レポートができ次第、同じトークでお届けします。", ["受け取った後、「", "お気持ちを送る", "」で金額を決めてお送りください。"]],
    cardFoot: "先にお支払いいただいた金額がないため、返金手続きはありません。依頼を取り下げる場合は受付番号をチャンネルにお送りください。",
    summary: (t) => `お支払い: 後払い — お気持ち(目安 ${t})`,
  },
};

const zh: HubDict = {
  tier: tierNames("zh"),
  kind: { "ny:tojeong-detail": "土亭秘诀 详细版", "ny:saju-premium": "四柱命理 2027 新年运势高级版", "cs:reportOnly": "个人综合报告(入门)" },
  notMember: "你还不是会员", nameOf: (m) => m, seats: (left, max) => `今日剩余名额 ${left}/${max}`,
  special: "无需到访条件即可提交审核申请。", stampsAria: (n, need) => `到访印章 ${n}/${need}`,
  stampsDone: "到访印章已集齐。", stampsMore: "改天再来一次，即可开启审核申请。",
  monthLeft: (left, quota) => `本月还可申请审核 ${left} 次(每月 ${quota} 次)`,
  joinAria: "注册会员", joinTitle: "只需姓名和手机号即可成为会员",
  joinDesc: (days) => `无需密码，也不发验证短信。包含注册当天在内，在不同的 ${days} 天到访，即可申请专家审核报告。`,
  nameLabel: "姓名", namePh: "例: 王小明", phoneLabel: "手机号码", phonePh: "+86 138 0013 8000",
  phoneHint: "韩国以外的号码请从 + 和国家区号开始填写。更换手机后，填写相同的姓名和号码即可恢复。",
  consent: "我同意将姓名和联系方式用于确认会员身份及通知审核报告的交付。", privacy: "隐私政策",
  needAgree: "请同意收集和使用个人信息。", busy: "处理中…", joinBtn: "注册会员", joinFail: "注册失败，请重试。",
  err: {
    name_short: "姓名请至少填写两个字。", phone: "请确认手机号码。韩国以外的号码请从 + 和国家区号开始填写。",
    agree: "请同意收集和使用个人信息。",
    name: "该号码已用其他姓名注册。请填写注册时的姓名，或通过 KakaoTalk 联系我们。",
    busy: "目前注册较为集中，请稍后再试。",
  },
  gateLoading: "正在确认会员状态…", gateLoadFail: "无法读取会员状态，请稍后重新打开。",
  gateTitle: "专家审核报告面向会员开放",
  gateSteps: ["在下方**注册**(姓名、手机号)。", "**改天再来一次**，即可开启审核申请。", "由专家亲自审核后交付。**先收到报告，酬金随心。**"],
  gateNote: (n) => `审核申请每天 ${n} 份，先到先得。若收到专家的邀请链接，可立即使用。`,
  visitTitle: "注册成功，今天是第一枚印章",
  visitDesc: "明天或之后，**改天再来一次**即可开启审核申请。在此之前，可以先体验免费的五行测试。",
  chBtn: "添加 KakaoTalk 频道", chBtnSub: "周一、周四早晨的消息会提醒你回来", meanwhile: { label: "先体验免费五行测试", href: "/ohaeng/" },
  reason: {
    join: "审核申请仅限会员。请用姓名和手机号注册。",
    visit: (need, days) => `在不同的 ${need} 天到访后即可开启审核申请。现在是第 ${days} 次到访，请明天再来。`,
    month: (q) => `本月的审核申请(${q} 次)已用完。下月 1 日重新开放。`,
    today: (max) => `今日审核申请已满(每天 ${max} 份，先到先得)。韩国时间 0 点重新开放。`,
    off: "目前暂停受理审核申请，请通过 KakaoTalk 咨询。",
  },
  tipTitle: "酬金随心",
  tipDesc: (s) => `如果报告对你有帮助，请随心支付。建议金额为**${s}**，**0 也可以。**`,
  optSuggest: "建议", optHalf: "一半", optCustom: "自定金额", amountPh: "金额", amountAria: "填写自定金额",
  payerLabel: "付款人姓名", payerHint: "· KakaoPay 或银行显示的姓名", payerPh: "例: 王小明",
  kakaoPay: (a) => (a ? `用 KakaoPay 支付 ${a}` : "用 KakaoPay 支付"), bankCopy: (bank, account) => `银行转账 — 复制 ${bank} ${account}`,
  bankCopied: (bank, account, holder) => `已复制账号 — ${bank} ${account}(${holder})`,
  kakaoHint: "在 KakaoPay 中请自行输入金额。", sentBtn: (a) => (a ? `我已支付 ${a}` : "我已支付"), sending: "发送中…",
  zeroBtn: "这次只表达谢意(0)", needPayer: "请填写付款人姓名。", tipFail: "未能发送通知，请稍后再试。",
  net: "网络不稳定，请重试。", tipFoot: (ref) => `受理编号 ${ref} · 如需现金收据，请通过 KakaoTalk 告知。`,
  thanksClaimed: (a) => `谢谢。已记录你支付了 ${a}`, thanksConfirmed: (a) => `谢谢。已收到 ${a}`,
  afterNote: "如还有疑问，请附上受理编号通过 KakaoTalk 咨询。一句评价也是莫大的鼓励。", reviewBtn: "留下一句评价",
  zeroTitle: "心意已收到，谢谢", zeroDesc: "酬金随时都可以支付。留下一句评价，会对下一位很有帮助。", sendTip: "支付酬金",
  bkTitle: "支付酬金", bkSub: "专家审核报告先交付，酬金之后随心支付，0 也可以。",
  refLabel: "受理编号", find: "查找", finding: "查找中…", refHint: "申请完成页面或收到的 KakaoTalk 通知中的编号。",
  badRef: "请确认受理编号。例: NY-270105-1234 或 CS-270105-1234", notFound: "未找到该受理编号。",
  meTitle: "我的状态", meSub: "在这里查看等级、到访印章和审核申请。", loading: "加载中…", loadFail: "加载失败，请稍后重新打开。",
  inviteArrived: "你是通过邀请链接进入的。在下方注册后，无需到访条件即可申请审核。",
  inviteApplied: "邀请链接已生效，无需到访条件即可申请审核。",
  reqTitle: "申请专家审核报告", reqCan: "现在可以申请。先收到报告，酬金随心。", reqVisit: "改天再来一次即可开启。",
  reqToday: "今日已满，韩国时间 0 点重新开放。", reqMonth: "本月的申请已用完。", reqOff: "目前暂停受理。",
  suggestTag: (p) => `建议 ${p}`, tipLink: "为已收到的报告支付酬金", recentTitle: "本设备的申请记录", recentFallback: "申请",
  tiersTitle: "各等级的内容",
  tiers: ({ free, days, m1, m2 }) => [
    `**${N.zh.guest}** — 今日运势 · 五行测试 · 读物 · 免费一问一答`,
    `**${N.zh.friend}**(KakaoTalk 频道好友) — AI 五行解读免费 · 新年运势一页摘要免费(韩语，最多 ${free} 张)`,
    `**${N.zh.member}**(注册 + 在不同的 ${days} 天到访) — 可申请专家审核报告，收到后酬金随心 · 每月 ${m1} 次`,
    `**${N.zh.acq}·${N.zh.regular}**(由专家邀请或指定) — 无需到访条件即可申请，优先处理 · 每月 ${m2} 次`,
  ],
  tiersNote: (n) => `审核申请每天 ${n} 份，先到先得。咨询仍需另行申请。`,
  lv: {
    now: "当前等级", ladderAria: "等级顺序", acqNote: "“受邀”是专家亲自邀请者的标识。",
    chTitle: "添加 KakaoTalk 频道", chDesc: (free) => `AI 五行解读免费 · 新年运势一页摘要免费(韩语，最多 ${free} 张)`, chBtn: "添加", chDone: "频道好友",
    joinTitle: (got, need) => `注册 + 到访印章 ${got}/${need}`, joinDesc: (m) => `申请专家审核报告 · 每月 ${m} 次 · 收到后酬金随心`,
    joinBtn: "注册", joinWait: "改天再来一次", joinDone: "已开启",
    specialTitle: (name) => `${name} — 无需到访条件`, specialDesc: (m) => `申请专家审核报告 · 每月 ${m} 次 · 优先处理`,
    next: {
      guest: "下一级是**好友** — 添加 KakaoTalk 频道后，AI 一页摘要免费开放。",
      friend: "下一级是**会员** — 用姓名和联系方式注册，改天再来一次即可。",
      pre: "下一级是**会员** — 改天再来一次，审核申请即可开启。",
      member: "下一级是**老客户** — 使用过咨询或报告的客户，由专家指定为老客户。",
      acq: "您是专家亲自**邀请**的客人。无需到访条件，并优先处理。",
      regular: "这是最高等级。一直以来，谢谢您。",
    },
  },
  leave: "在本设备退出", withdraw: "注销会员", askLeaveTitle: "要在本设备退出吗？", askWithdrawTitle: "要注销会员吗？",
  askLeaveDesc: "仅解除此浏览器的关联。会员记录和印章会保留，用相同的姓名和号码重新注册即可恢复。",
  askWithdrawDesc: "将删除姓名、号码、到访印章和设备关联。已提交的审核申请仍会照常交付。重新注册后印章从头开始。",
  doLeave: "退出", doWithdraw: "注销", keep: "保持不变",
  doneLeave: "已在本设备退出。用相同的姓名和号码重新注册即可恢复。", doneWithdraw: "已注销。姓名、号码及本设备的关联已删除。",
  actFail: "处理失败，请稍后再试。",
  cw: {
    pkgAfter: "先看后付 · 随心", suggest: (p) => `建议 ${p}`, totalAfter: "建议金额 · 收到后随心支付",
    gateNote: (t) => `将以会员的审核申请名额提交。**现在无需付款** — 收到报告后请随心支付酬金(建议 ${t}，0 也可以)。`,
    submit: "申请审核 · 收到后再付", checking: "正在确认会员状态…", waitJoin: "注册会员后即可申请",
    waitVisit: "改天再来一次即可申请", waitToday: "今日审核申请已满", waitMonth: "本月的审核申请已用完", waitOff: "目前暂停受理审核申请",
    gateErr: "暂时无法受理申请，请稍后再试。",
    doneTitle: "审核申请已受理", refHint: "交付报告和酬金说明时会用到，请妥善保存。",
    kakaoHint: "点击后会复制受理编号并打开对话窗口。请粘贴发送 — 报告完成后将在此对话中交付。",
    cardTitle: "现在无需付款",
    cardDesc: (lead, total) => `由专家亲自审核，${lead}通过 KakaoTalk 交付。如果对你有帮助，请**随心支付酬金**。建议金额为 ${total}，0 也可以。`,
    lead: "3 天内",
    steps: ["用上方的黄色按钮**把受理编号发送到 KakaoTalk 频道**。", "报告完成后，会在同一对话中交付。", ["收到后，在「", "支付酬金", "」中确定金额并支付。"]],
    cardFoot: "由于没有预付款，因此没有退款流程。如需撤回申请，请把受理编号发送到频道。",
    summary: (t) => `付款: 后付 — 酬金随心(建议 ${t})`,
  },
};

const fr: HubDict = {
  tier: tierNames("fr"),
  kind: { "ny:tojeong-detail": "Tojeong — lecture détaillée du Nouvel An", "ny:saju-premium": "Saju 2027 — Nouvel An Premium", "cs:reportOnly": "Rapport complet (rapport d'entrée)" },
  notMember: "Vous n'êtes pas encore membre", nameOf: (m) => m, seats: (left, max) => `Places du jour ${left}/${max}`,
  special: "Vous pouvez demander une relecture sans condition de visite.", stampsAria: (n, need) => `Tampons de visite ${n}/${need}`,
  stampsDone: "Tous les tampons de visite sont réunis.", stampsMore: "Revenez un autre jour et les demandes de relecture s'ouvrent.",
  monthLeft: (left, quota) => `${left} demande${left > 1 ? "s" : ""} de relecture restante${left > 1 ? "s" : ""} ce mois-ci (${quota} par mois)`,
  joinAria: "Inscription", joinTitle: "Votre nom et votre numéro de mobile suffisent",
  joinDesc: (days) => `Ni mot de passe ni SMS de vérification. Venez ${days} jours différents (jour d'inscription compris) et vous pourrez demander un rapport relu par l'expert.`,
  nameLabel: "Nom", namePh: "ex. : Marie Dupont", phoneLabel: "Numéro de mobile", phonePh: "+33 6 12 34 56 78",
  phoneHint: "Hors de Corée, commencez par + et l'indicatif du pays. Nouveau téléphone ? Saisissez le même nom et le même numéro pour retrouver votre compte.",
  consent: "J'accepte que mon nom et mon numéro servent à me reconnaître comme membre et à m'informer de la remise du rapport relu.", privacy: "Politique de confidentialité",
  needAgree: "Veuillez accepter la collecte et l'utilisation de vos informations.", busy: "En cours…", joinBtn: "S'inscrire", joinFail: "L'inscription a échoué. Veuillez réessayer.",
  err: {
    name_short: "Veuillez saisir un nom d'au moins deux caractères.", phone: "Veuillez vérifier le numéro. Hors de Corée, commencez par + et l'indicatif du pays.",
    agree: "Veuillez accepter la collecte et l'utilisation de vos informations.",
    name: "Ce numéro est enregistré sous un autre nom. Saisissez le nom utilisé à l'inscription ou écrivez-nous sur KakaoTalk.",
    busy: "Beaucoup d'inscriptions en ce moment. Réessayez dans un instant.",
  },
  gateLoading: "Vérification de votre statut…", gateLoadFail: "Impossible de charger votre statut. Rouvrez la page dans un instant.",
  gateTitle: "Les rapports relus par l'expert sont réservés aux membres",
  gateSteps: ["**Inscrivez-vous** ci-dessous (nom et numéro de mobile).", "Revenez **un autre jour** et les demandes de relecture s'ouvrent.", "L'expert relit lui-même votre rapport. **Vous le recevez d'abord, puis vous donnez ce que vous voulez.**"],
  gateNote: (n) => `Les demandes de relecture sont limitées à ${n} par jour, par ordre d'arrivée. Avec un lien d'invitation de l'expert, elles s'ouvrent tout de suite.`,
  visitTitle: "C'est fait. Aujourd'hui, votre premier tampon",
  visitDesc: "Revenez **un autre jour**, demain ou plus tard, et les demandes de relecture s'ouvrent. En attendant, le test gratuit des cinq phases est disponible.",
  chBtn: "Ajouter la chaîne KakaoTalk", chBtnSub: "Les messages du lundi et du jeudi vous aident à revenir", meanwhile: { label: "Essayer le test gratuit des cinq phases", href: "/ohaeng/" },
  reason: {
    join: "Les demandes de relecture sont réservées aux membres. Inscrivez-vous avec votre nom et votre numéro de mobile.",
    visit: (need, days) => `Les demandes de relecture s'ouvrent après des visites sur ${need} jours différents. C'est votre visite n° ${days} — revenez demain.`,
    month: (q) => `Vous avez utilisé ${q > 1 ? "vos demandes" : "votre demande"} de relecture de ce mois (${q}). Réouverture le 1er du mois prochain.`,
    today: (max) => `Les demandes de relecture du jour sont complètes (${max} par jour, par ordre d'arrivée). Réouverture à minuit, heure de Corée.`,
    off: "Les demandes de relecture sont en pause. Écrivez-nous sur KakaoTalk.",
  },
  tipTitle: "Donnez ce que vous voulez",
  tipDesc: (s) => `Si le rapport vous a aidé, envoyez ce qui vous semble juste. Le montant suggéré est de **${s}**, et **zéro convient aussi.**`,
  optSuggest: "Suggéré", optHalf: "Moitié", optCustom: "Votre montant", amountPh: "Montant", amountAria: "Saisir votre montant",
  payerLabel: "Nom de l'expéditeur", payerHint: "· tel qu'affiché sur KakaoPay ou votre banque", payerPh: "ex. : Marie Dupont",
  kakaoPay: (a) => (a ? `Envoyer ${a} avec KakaoPay` : "Envoyer avec KakaoPay"), bankCopy: (bank, account) => `Virement — copier ${bank} ${account}`,
  bankCopied: (bank, account, holder) => `Numéro de compte copié — ${bank} ${account} (${holder})`,
  kakaoHint: "Dans KakaoPay, saisissez vous-même le montant.", sentBtn: (a) => (a ? `J'ai envoyé ${a}` : "J'ai envoyé"), sending: "Envoi…",
  zeroBtn: "Seulement mes remerciements cette fois (0)", needPayer: "Veuillez saisir le nom de l'expéditeur.", tipFail: "Impossible d'envoyer l'avis. Réessayez dans un instant.",
  net: "Le réseau semble instable. Veuillez réessayer.", tipFoot: (ref) => `Référence ${ref} · Besoin d'un reçu ? Écrivez-nous sur KakaoTalk.`,
  thanksClaimed: (a) => `Merci. Nous avons noté votre envoi de ${a}`, thanksConfirmed: (a) => `Merci. Nous avons bien reçu ${a}`,
  afterNote: "Une question ? Écrivez-nous sur KakaoTalk avec votre numéro de référence. Un avis d'une ligne compte aussi beaucoup.", reviewBtn: "Laisser un avis d'une ligne",
  zeroTitle: "Merci, c'est reçu avec gratitude", zeroDesc: "Vous pouvez envoyer quelque chose quand vous le souhaitez. Un avis d'une ligne aiderait beaucoup la personne suivante.", sendTip: "Envoyer une contribution",
  bkTitle: "Envoyer votre contribution", bkSub: "Vous recevez d'abord le rapport relu par l'expert, puis vous envoyez ce qui vous semble juste. Zéro convient aussi.",
  refLabel: "Numéro de référence", find: "Chercher", finding: "Recherche…", refHint: "Il figure sur l'écran de votre demande et dans le message KakaoTalk reçu.",
  badRef: "Veuillez vérifier le numéro de référence, ex. : NY-270105-1234 ou CS-270105-1234", notFound: "Numéro de référence introuvable.",
  meTitle: "Mon statut", meSub: "Votre niveau, vos tampons de visite et vos demandes de relecture au même endroit.", loading: "Chargement…", loadFail: "Chargement impossible. Rouvrez la page dans un instant.",
  inviteArrived: "Vous arrivez par un lien d'invitation. Inscrivez-vous ci-dessous et les demandes de relecture s'ouvrent sans condition de visite.",
  inviteApplied: "Invitation appliquée. Vous pouvez demander une relecture sans condition de visite.",
  reqTitle: "Demander un rapport relu par l'expert", reqCan: "Vous pouvez demander maintenant. Vous recevez d'abord, puis vous donnez ce que vous voulez.", reqVisit: "S'ouvre quand vous revenez un autre jour.",
  reqToday: "Complet pour aujourd'hui. Réouverture à minuit, heure de Corée.", reqMonth: "Vous avez utilisé vos demandes de ce mois.", reqOff: "Les demandes sont en pause.",
  suggestTag: (p) => `suggéré ${p}`, tipLink: "Envoyer une contribution pour un rapport reçu", recentTitle: "Demandes faites sur cet appareil", recentFallback: "Demande",
  tiersTitle: "Ce que chaque niveau reçoit",
  tiers: ({ free, days, m1, m2 }) => [
    `**${N.fr.guest}** — énergie du jour · test des cinq phases · lectures · réponse gratuite à une question`,
    `**${N.fr.friend}** (ami de la chaîne KakaoTalk) — lecture IA des cinq phases offerte · résumés du Nouvel An offerts (en coréen, jusqu'à ${free})`,
    `**${N.fr.member}** (inscription + visites sur ${days} jours différents) — demandes de rapport relu par l'expert, contribution libre après réception · ${m1} par mois`,
    `**${N.fr.acq} · ${N.fr.regular}** (désigné par l'expert) — demandes sans condition de visite, traitées en priorité · ${m2} par mois`,
  ],
  tiersNote: (n) => `Les demandes de relecture sont limitées à ${n} par jour, par ordre d'arrivée. Les consultations se réservent séparément, comme avant.`,
  lv: {
    now: "Votre niveau", ladderAria: "Ordre des niveaux", acqNote: "« Invité » désigne les personnes que l'expert a invitées personnellement.",
    chTitle: "Ajouter la chaîne KakaoTalk", chDesc: (free) => `Lecture IA des cinq phases offerte · résumés du Nouvel An offerts (en coréen, jusqu'à ${free})`, chBtn: "Ajouter", chDone: "Ami de la chaîne",
    joinTitle: (got, need) => `Inscription + tampons de visite ${got}/${need}`, joinDesc: (m) => `Demandes de rapport relu par l'expert · ${m} par mois · contribution libre après réception`,
    joinBtn: "S'inscrire", joinWait: "Revenez un autre jour", joinDone: "Ouvert",
    specialTitle: (name) => `${name} — sans condition de visite`, specialDesc: (m) => `Demandes de rapport relu par l'expert · ${m} par mois · traitées en priorité`,
    next: {
      guest: "Ensuite : **Ami** — ajoutez la chaîne KakaoTalk et les lectures IA deviennent gratuites.",
      friend: "Ensuite : **Membre** — inscrivez-vous avec votre nom et votre numéro, puis revenez un autre jour.",
      pre: "Ensuite : **Membre** — revenez un autre jour et les demandes de relecture s'ouvrent.",
      member: "Ensuite : **Habitué** — l'expert désigne comme habitués les clients des consultations et rapports.",
      acq: "Vous êtes **invité** par l'expert : pas de condition de visite, et vos demandes passent en priorité.",
      regular: "C'est le niveau le plus élevé. Merci, toujours.",
    },
  },
  leave: "Se déconnecter sur cet appareil", withdraw: "Supprimer mon inscription", askLeaveTitle: "Se déconnecter sur cet appareil ?", askWithdrawTitle: "Supprimer votre inscription ?",
  askLeaveDesc: "Seul ce navigateur est dissocié. Votre inscription et vos tampons restent : réinscrivez-vous avec le même nom et le même numéro pour les retrouver.",
  askWithdrawDesc: "Votre nom, votre numéro, vos tampons et les liens d'appareil sont supprimés. Les demandes déjà envoyées restent traitées. En cas de réinscription, les tampons repartent de zéro.",
  doLeave: "Se déconnecter", doWithdraw: "Supprimer", keep: "Ne rien changer",
  doneLeave: "Déconnecté sur cet appareil. Réinscrivez-vous avec le même nom et le même numéro pour retrouver votre compte.", doneWithdraw: "Inscription supprimée. Votre nom, votre numéro et le lien de cet appareil sont effacés.",
  actFail: "Une erreur est survenue. Réessayez dans un instant.",
  cw: {
    pkgAfter: "Paiement après · libre", suggest: (p) => `suggéré ${p}`, totalAfter: "Montant suggéré · après réception, libre",
    gateNote: (t) => `Vous utilisez une demande de relecture de membre. **Rien à payer maintenant** — après réception du rapport, envoyez ce qui vous semble juste (suggéré ${t} ; zéro convient aussi).`,
    submit: "Demander la relecture · contribution après réception", checking: "Vérification de votre statut…", waitJoin: "Inscrivez-vous pour demander",
    waitVisit: "Revenez un autre jour pour demander", waitToday: "Les demandes du jour sont complètes", waitMonth: "Vos demandes de ce mois sont utilisées", waitOff: "Les demandes de relecture sont en pause",
    gateErr: "Nous n'avons pas pu enregistrer votre demande. Réessayez dans un instant.",
    doneTitle: "Votre demande de relecture est enregistrée", refHint: "Conservez ce numéro : il sert à la remise du rapport et à votre contribution.",
    kakaoHint: "Le bouton copie le numéro de référence et ouvre la discussion. Collez-le et envoyez — le rapport arrivera dans cette discussion dès qu'il sera prêt.",
    cardTitle: "Rien à payer maintenant",
    cardDesc: (lead, total) => `L'expert relit lui-même votre rapport et l'envoie par KakaoTalk ${lead}. S'il vous a aidé, **envoyez ce qui vous semble juste**. Le montant suggéré est de ${total}, et zéro convient aussi.`,
    lead: "sous 3 jours",
    steps: ["Avec le bouton jaune ci-dessus, **envoyez votre numéro de référence à notre chaîne KakaoTalk**.", "Dès que le rapport est prêt, il arrive dans la même discussion.", ["Après lecture, choisissez un montant sur ", "Envoyer votre contribution", "."]],
    cardFoot: "Rien n'a été payé d'avance : il n'y a donc pas de remboursement à demander. Pour retirer la demande, envoyez le numéro de référence à la chaîne.",
    summary: (t) => `Paiement : après réception — contribution libre (suggéré ${t})`,
  },
};

const DICT: Record<Lang, HubDict> = { ko, en, ja, zh, fr };

/** 그 언어의 문구 묶음 — 모르는 언어면 한국어 */
export const hubDict = (lang: Lang | string | undefined): HubDict => DICT[(lang as Lang) ?? "ko"] ?? ko;
