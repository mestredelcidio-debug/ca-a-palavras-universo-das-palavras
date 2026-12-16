-- Supabase schema for player cloud saves and durable Google Play entitlements.
create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  player_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.purchase_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  purchase_token_hash text not null unique,
  order_id text,
  product_kind text not null check (product_kind in ('consumable','non_consumable')),
  grant_data jsonb not null default '{}'::jsonb,
  verified_at timestamptz not null default now()
);

create index if not exists purchase_ledger_user_id_idx on public.purchase_ledger(user_id);
create index if not exists purchase_ledger_product_id_idx on public.purchase_ledger(product_id);

alter table public.player_profiles enable row level security;
alter table public.purchase_ledger enable row level security;

drop policy if exists "Players can read own profile" on public.player_profiles;
create policy "Players can read own profile" on public.player_profiles
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Players can create own profile" on public.player_profiles;
create policy "Players can create own profile" on public.player_profiles
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Players can update own profile" on public.player_profiles;
create policy "Players can update own profile" on public.player_profiles
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Players can read own purchase history" on public.purchase_ledger;
create policy "Players can read own purchase history" on public.purchase_ledger
  for select to authenticated using (auth.uid() = user_id);

create or replace function public.apply_verified_purchase(
  p_user_id uuid,
  p_product_id text,
  p_purchase_token_hash text,
  p_order_id text,
  p_product_kind text,
  p_grant_data jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.purchase_ledger%rowtype;
  v_inserted integer;
  v_data jsonb;
  v_coins integer;
  v_items jsonb;
  v_avatars jsonb;
  v_themes jsonb;
  v_bonus jsonb;
  v_item jsonb;
  v_item_id text;
  v_quantity integer;
begin
  select * into v_existing from public.purchase_ledger
  where purchase_token_hash = p_purchase_token_hash;
  if found then
    if v_existing.user_id <> p_user_id then raise exception 'PURCHASE_TOKEN_OWNED_BY_ANOTHER_ACCOUNT'; end if;
    return jsonb_build_object('applied', false, 'grant_data', v_existing.grant_data);
  end if;

  insert into public.purchase_ledger (
    user_id, product_id, purchase_token_hash, order_id, product_kind, grant_data
  ) values (
    p_user_id, p_product_id, p_purchase_token_hash, p_order_id, p_product_kind, p_grant_data
  ) on conflict (purchase_token_hash) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    select * into v_existing from public.purchase_ledger
    where purchase_token_hash = p_purchase_token_hash;
    if v_existing.user_id <> p_user_id then raise exception 'PURCHASE_TOKEN_OWNED_BY_ANOTHER_ACCOUNT'; end if;
    return jsonb_build_object('applied', false, 'grant_data', v_existing.grant_data);
  end if;

  insert into public.player_profiles(user_id, player_data)
  values (p_user_id, jsonb_build_object(
    'uid', p_user_id::text, 'coins', 0, 'ownedShopItems', '{}'::jsonb,
    'unlockedAvatars', jsonb_build_array('capivara'),
    'unlockedThemes', jsonb_build_array('tropical')
  )) on conflict (user_id) do nothing;

  select player_data into v_data from public.player_profiles
  where user_id = p_user_id for update;

  v_coins := greatest(0, coalesce((v_data->>'coins')::integer, 0))
    + greatest(0, coalesce((p_grant_data->>'coins')::integer, 0));
  v_items := coalesce(v_data->'ownedShopItems', '{}'::jsonb);
  v_avatars := coalesce(v_data->'unlockedAvatars', '["capivara"]'::jsonb);
  v_themes := coalesce(v_data->'unlockedThemes', '["tropical"]'::jsonb);

  v_bonus := coalesce(p_grant_data->'bonusItems', '[]'::jsonb);
  for v_item in select value from jsonb_array_elements(v_bonus) loop
    v_item_id := v_item->>'itemId';
    v_quantity := greatest(0, coalesce((v_item->>'quantity')::integer, 0));
    if v_item_id is not null and v_quantity > 0 then
      v_items := jsonb_set(v_items, array[v_item_id],
        to_jsonb(greatest(0, coalesce((v_items->>v_item_id)::integer, 0)) + v_quantity), true);
    end if;
  end loop;

  select coalesce(jsonb_agg(to_jsonb(item_id)), '[]'::jsonb) into v_avatars
  from (select distinct item_id from (
    select jsonb_array_elements_text(v_avatars) as item_id
    union all select jsonb_array_elements_text(coalesce(p_grant_data->'avatarIds', '[]'::jsonb))
  ) a) b;

  select coalesce(jsonb_agg(to_jsonb(item_id)), '[]'::jsonb) into v_themes
  from (select distinct item_id from (
    select jsonb_array_elements_text(v_themes) as item_id
    union all select jsonb_array_elements_text(coalesce(p_grant_data->'themeIds', '[]'::jsonb))
  ) a) b;

  update public.player_profiles set player_data = jsonb_set(
    jsonb_set(jsonb_set(jsonb_set(v_data, '{coins}', to_jsonb(v_coins), true),
      '{ownedShopItems}', v_items, true), '{unlockedAvatars}', v_avatars, true),
      '{unlockedThemes}', v_themes, true),
    updated_at = now()
  where user_id = p_user_id;

  return jsonb_build_object('applied', true, 'grant_data', p_grant_data);
end;
$$;

revoke all on function public.apply_verified_purchase(uuid, text, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.apply_verified_purchase(uuid, text, text, text, text, jsonb)
  to service_role;
