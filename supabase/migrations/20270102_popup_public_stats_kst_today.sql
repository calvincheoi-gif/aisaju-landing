-- 2027-01-02 · 인사 띠의 「오늘 N명」 — 한국 시간 하루(00:00~24:00 KST) 기준으로 센다
--
-- 전: last_seen::date = (now() at time zone 'Asia/Seoul')::date
--     DB 시간대가 UTC 라 왼쪽은 UTC 날짜, 오른쪽은 한국 날짜였다 → 한국 시간 00:00~09:00 방문이 빠졌고,
--     그 시간대에는 오늘 수가 0 으로 나와 손님 인사 띠 자체가 뜨지 않았다.
-- 후: 한국 시간 오늘 00:00 ~ 내일 00:00 사이의 last_seen 을 센다.
--
-- 쓰는 곳: public/visitor.js (인사 띠). 운영 DB에는 2027-01-02 13:47 적용(Supabase 이력 이름 popup_public_stats_kst_today).
-- 세는 대상은 그대로다 — popup_visitors 의 기기 수(운영자 기기·자동 수집 포함). 통계(events_clean)의 실방문자 수와는 다른 숫자다.

create or replace function public.popup_public_stats()
 returns jsonb
 language sql
 security definer
 set search_path to 'public'
as $function$
  select jsonb_build_object(
    'today_visits', (
      select count(*) from popup_visitors
      where last_seen >= (date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')
        and last_seen <  (date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul') + interval '1 day'
    ),
    'total_visitors', (select count(*) from popup_visitors)
  );
$function$;
