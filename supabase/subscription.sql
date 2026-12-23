create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null check (plan in ('monthly', 'yearly')),
  expires_at timestamptz not null
);

create table if not exists public.vouchers (
  code text primary key,
  plan text not null check (plan in ('monthly', 'yearly')),
  created_at timestamptz not null default now(),
  used_by uuid references auth.users (id) on delete set null,
  used_at timestamptz
);

alter table public.subscriptions enable row level security;
alter table public.vouchers enable row level security;

drop policy if exists "read own subscription" on public.subscriptions;
create policy "read own subscription" on public.subscriptions
  for select to authenticated using (auth.uid() = user_id);

create or replace function public.create_voucher(p_plan text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := 'RL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
begin
  insert into vouchers (code, plan) values (v_code, p_plan);
  return v_code;
end;
$$;

revoke all on function public.create_voucher(text) from public, anon, authenticated;

create or replace function public.redeem_voucher(p_code text)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_plan text;
  v_days interval;
  v_expires timestamptz;
begin
  if v_user is null then
    raise exception 'Masuk dulu';
  end if;

  update vouchers set used_by = v_user, used_at = now()
  where code = upper(trim(p_code)) and used_by is null
  returning plan into v_plan;

  if v_plan is null then
    raise exception 'Kode tidak valid atau sudah dipakai';
  end if;

  v_days := case v_plan when 'yearly' then interval '365 days' else interval '30 days' end;

  insert into subscriptions as s (user_id, plan, expires_at)
  values (v_user, v_plan, now() + v_days)
  on conflict (user_id) do update
    set plan = excluded.plan,
        expires_at = greatest(s.expires_at, now()) + v_days
  returning s.expires_at into v_expires;

  return v_expires;
end;
$$;

revoke all on function public.redeem_voucher(text) from public, anon;
grant execute on function public.redeem_voucher(text) to authenticated;
