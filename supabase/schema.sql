-- BOOK MART — Supabase 스키마
-- Supabase 대시보드 → SQL Editor 에 붙여 넣고 한 번 실행하세요. 여러 번 실행해도 안전합니다.
--
-- 모든 테이블은 같은 모양입니다.
--   user_id  : 행의 주인 (auth.uid())
--   id       : 앱이 만든 행 id
--   data     : 행 내용 전체 (jsonb)
--   updated_at : 서버가 기록하는 수정 시각 (동기화 기준)
--   deleted  : 소프트 삭제 표시
-- Row Level Security 로 "자기 행만" 읽고 쓸 수 있습니다.
-- (캐릭터 목록 Characters 는 사용자 데이터가 아니라 앱에 포함된 정적 데이터여서 테이블이 없습니다: src/data/characters.ts)

create or replace function public.bookmart_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'books', 'reading_notes', 'reading_blocks', 'reading_sessions', 'templates',
    'user_collections', 'reward_transactions', 'store_settings', 'user_settings'
  ] loop
    execute format($f$
      create table if not exists public.%I (
        user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
        id text not null,
        data jsonb not null,
        updated_at timestamptz not null default now(),
        deleted boolean not null default false,
        primary key (user_id, id)
      )$f$, t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "bookmart own rows" on public.%I', t);
    execute format($f$
      create policy "bookmart own rows" on public.%I
        for all to authenticated
        using ((select auth.uid()) = user_id)
        with check ((select auth.uid()) = user_id)$f$, t);
    execute format('create index if not exists %I on public.%I (user_id, updated_at)', t || '_sync_idx', t);
    execute format('drop trigger if exists bookmart_touch on public.%I', t);
    execute format('create trigger bookmart_touch before insert or update on public.%I for each row execute function public.bookmart_touch()', t);
  end loop;
end $$;

-- 이미지 저장소: 비공개 버킷, <user_id>/<파일> 경로만 본인이 접근
insert into storage.buckets (id, name, public)
values ('bookmart-images', 'bookmart-images', false)
on conflict (id) do nothing;

drop policy if exists "bookmart images read" on storage.objects;
drop policy if exists "bookmart images insert" on storage.objects;
drop policy if exists "bookmart images update" on storage.objects;
drop policy if exists "bookmart images delete" on storage.objects;

create policy "bookmart images read" on storage.objects for select to authenticated
  using (bucket_id = 'bookmart-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "bookmart images insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'bookmart-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "bookmart images update" on storage.objects for update to authenticated
  using (bucket_id = 'bookmart-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "bookmart images delete" on storage.objects for delete to authenticated
  using (bucket_id = 'bookmart-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
