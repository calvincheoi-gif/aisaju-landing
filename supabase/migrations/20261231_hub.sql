-- ═══════════════════════════════════════════════════════════════════════════
-- 회원 · 방문 도장 · 감수 요청 장부 · 후불 복채  (2026-12-31 · 사이트 역할 전환 2단계)
--
--   새 표 4개만 더한다. 기존 표(newyear_orders · consultations · members)는 바꾸지 않는다.
--     hub_members           이름·연락처로 가입한 회원 (등급: member 회원 · acq 지인 · regular 단골)
--     hub_member_devices    회원 ↔ 브라우저 연결 (쿠키 값의 SHA-256만 둔다)
--     hub_invites           소장님이 만드는 지인 초대 주소
--     hub_review_requests   감수 요청 장부 — 하루 4건·한 달 한도·복채 기록이 모두 여기서 나온다
--   네 표 모두 RLS를 켜고 공개 정책을 두지 않는다 → 사이트 서버(service_role)만 읽고 쓴다.
--   알림: 새 감수 요청(3종) · 복채 알림(입문 리포트)은 기존 접수 알림과 같은 웹훅으로 보낸다.
--         (새해운 상세본의 복채 알림은 newyear_orders 의 기존 알림이 그대로 맡는다)
--   운영 DB 적용(2026-12-31): hub_members_review_requests · hub_notify_function_revoke_execute · hub_notify_plain_labels
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.hub_members (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  name        text not null,
  phone       text not null unique,                       -- 국내는 숫자만(01012345678), 해외는 +국가번호부터
  tier        text not null default 'member' check (tier in ('member','acq','regular')),
  invite_code text,
  first_day   date not null,                              -- 가입한 날 (한국 날짜)
  last_day    date not null,                              -- 마지막으로 온 날
  visit_days  integer not null default 1,                 -- 서로 다른 날 방문한 수 (가입일 포함)
  channel     boolean not null default false,             -- 카톡 채널 친구로 알려진 브라우저에서 왔는가 (참고용)
  note        text
);

create table if not exists public.hub_member_devices (
  token_hash   text primary key,
  member_id    uuid not null references public.hub_members(id) on delete cascade,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists hub_member_devices_member_idx on public.hub_member_devices (member_id);

create table if not exists public.hub_invites (
  code       text primary key,
  label      text,
  tier       text not null default 'acq' check (tier in ('acq','regular')),
  max_uses   integer not null default 1,
  used       integer not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create table if not exists public.hub_review_requests (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  day_kst    date not null,                               -- 요청한 날 (한국 날짜)
  member_id  uuid references public.hub_members(id) on delete set null,
  kind       text not null check (kind in ('ny:tojeong-detail','ny:saju-premium','cs:reportOnly')),
  ref_no     text not null unique,                        -- 접수번호 (NY-… · CS-…)
  name       text,
  suggest    integer,                                     -- 요청할 때 보여 준 제안 복채(원)
  status     text not null default 'open' check (status in ('open','cancelled')),
  tip_state  text not null default 'none' check (tip_state in ('none','zero','claimed','confirmed')),
  tip_amount integer,
  tip_payer  text,
  tip_at     timestamptz
);
create index if not exists hub_review_requests_day_idx    on public.hub_review_requests (day_kst);
create index if not exists hub_review_requests_member_idx on public.hub_review_requests (member_id, day_kst);

alter table public.hub_members         enable row level security;
alter table public.hub_member_devices  enable row level security;
alter table public.hub_invites         enable row level security;
alter table public.hub_review_requests enable row level security;

-- ── 알림 ────────────────────────────────────────────────────────────────────
-- 기존 접수 알림과 같은 설정표(notify_config)·같은 웹훅(메일 스크립트)을 쓴다.
-- 스크립트는 모르는 표 이름이 오면 제목을 「[접수] 표 이름」, 본문을 「항목: 값」 나열로 보낸다(2026-12-31 시험 메일로 확인).
-- 그래서 표 이름 자리에 읽기 쉬운 제목을, 항목 이름에 한글을 넣는다. (항목은 이름 길이 → 가나다 순으로 나열된다)
--   새 감수 요청(3종 모두)   → [접수] 감수 요청(후불) · 리포트 · 이름
--   입문 리포트의 복채 알림  → [접수] 복채 알림 · 리포트 · 금액 · 보낸 분
--   새해운 상세본의 복채 알림은 newyear_orders 의 기존 알림(「송금 완료 신고」)이 그대로 맡는다.
create or replace function public.notify_hub_request()
returns trigger language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare v_url text; v_secret text; v_enabled text; v_report text; v_label text; v_record jsonb;
begin
  v_report := case new.kind when 'ny:tojeong-detail' then '토정비결 상세본' when 'ny:saju-premium' then '사주명리 2027 새해운 프리미엄'
                            when 'cs:reportOnly' then '개인 종합 입문 리포트' else new.kind end;
  if tg_op = 'INSERT' then
    v_label := '감수 요청(후불) · ' || v_report || ' · ' || coalesce(new.name, '');
    v_record := jsonb_build_object(
      '구분', '새 감수 요청입니다. 결제 없이 접수됐고, 복채는 전달 뒤에 받습니다.',
      '이름', coalesce(new.name, ''),
      '리포트', v_report,
      '접수번호', new.ref_no,
      '제안 복채', case when new.suggest is null then '-' else to_char(new.suggest, 'FM999,999,999') || '원' end,
      '처리 화면', case when new.kind like 'ny:%' then 'https://aisajulab.com/admin/newyear' else 'https://aisajulab.com/admin' end);
  else
    if not (new.tip_state = 'claimed' and old.tip_state is distinct from 'claimed') or new.kind not like 'cs:%' then return new; end if;
    v_label := '복채 알림 · ' || v_report || ' · ' || to_char(coalesce(new.tip_amount, 0), 'FM999,999,999') || '원 · ' || coalesce(new.tip_payer, '');
    v_record := jsonb_build_object(
      '구분', '복채를 보냈다는 알림입니다. 통장·카카오페이 받은 내역과 맞춰 본 뒤 「복채 확인」을 눌러 주세요.',
      '금액', to_char(coalesce(new.tip_amount, 0), 'FM999,999,999') || '원',
      '이름', coalesce(new.name, ''),
      '리포트', v_report,
      '보낸 분', coalesce(new.tip_payer, ''),
      '접수번호', new.ref_no,
      '처리 화면', 'https://aisajulab.com/admin/hub');
  end if;
  select value into v_url     from public.notify_config where key = 'webhook_url';
  select value into v_secret  from public.notify_config where key = 'webhook_secret';
  select value into v_enabled from public.notify_config where key = 'enabled';
  if coalesce(v_enabled,'false') <> 'true' or coalesce(v_url,'') = '' then return new; end if;
  perform net.http_post(
    url     := v_url || '?key=' || v_secret,
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body    := jsonb_build_object('type','INSERT','table', v_label, 'schema','public','record', v_record),
    timeout_milliseconds := 8000
  );
  return new;
exception when others then
  return new;                                             -- 알림 실패가 요청·복채 기록을 막지 않도록
end $$;

drop trigger if exists trg_notify_hub_request_ins on public.hub_review_requests;
create trigger trg_notify_hub_request_ins after insert on public.hub_review_requests
  for each row execute function public.notify_hub_request();
drop trigger if exists trg_notify_hub_request_tip on public.hub_review_requests;
create trigger trg_notify_hub_request_tip after update of tip_state on public.hub_review_requests
  for each row execute function public.notify_hub_request();

-- 새 알림 함수는 트리거로만 쓰인다 — 바깥 역할(anon·authenticated)이 직접 부를 수 없게 실행 권한을 거둔다. 트리거 동작에는 영향이 없다.
revoke execute on function public.notify_hub_request() from public, anon, authenticated;
