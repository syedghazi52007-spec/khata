-- KhataPro Offline — Supabase Single-Device License Schema
-- Run this entire file in Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.licenses (
  id uuid primary key default gen_random_uuid(),
  license_key text not null unique,
  customer_name text default '',
  customer_phone text default '',
  device_id text default null,
  status text not null default 'unused' check (status in ('unused', 'active', 'revoked')),
  max_devices integer not null default 1 check (max_devices >= 1),
  activated_at timestamptz default null,
  expires_at timestamptz default null, -- NULL = lifetime license
  notes text default '',
  created_at timestamptz not null default now()
);

-- Strict security: Enable Row Level Security with ZERO public policies.
-- Anon / browser users cannot read, list, update, or insert license keys directly.
-- Only the Edge Function using SUPABASE_SERVICE_ROLE_KEY can call the RPC below.
alter table public.licenses enable row level security;

-- Revoke direct table access from anon & authenticated roles
revoke all on table public.licenses from public, anon, authenticated;

-- Atomic single-device activation function with row-level lock (FOR UPDATE).
-- Prevents race conditions if two devices try activating the same key simultaneously.
create or replace function public.activate_license_atomic(
  p_license_key text,
  p_device_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.licenses%rowtype;
  v_key text;
  v_dev text;
begin
  v_key := upper(trim(coalesce(p_license_key, '')));
  v_dev := trim(coalesce(p_device_id, ''));

  if length(v_key) < 6 or length(v_dev) < 10 then
    return jsonb_build_object('ok', false, 'code', 'bad_request', 'message', 'Invalid license key or device ID.');
  end if;

  -- Lock the row so two simultaneous requests cannot both claim the key
  select * into v_row
  from public.licenses
  where upper(license_key) = v_key
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'invalid_key', 'message', 'License key not found.');
  end if;

  if v_row.status = 'revoked' then
    return jsonb_build_object('ok', false, 'code', 'revoked', 'message', 'This license key has been revoked.');
  end if;

  if v_row.expires_at is not null and v_row.expires_at < now() then
    return jsonb_build_object('ok', false, 'code', 'expired', 'message', 'This license key has expired.');
  end if;

  -- Case 1: Brand new key -> bind permanently to this device
  if v_row.status = 'unused' or v_row.device_id is null then
    update public.licenses
    set device_id = v_dev,
        status = 'active',
        activated_at = now()
    where id = v_row.id
    returning * into v_row;

    return jsonb_build_object(
      'ok', true,
      'code', 'activated',
      'license_key', v_row.license_key,
      'device_id', v_row.device_id,
      'customer_name', coalesce(v_row.customer_name, ''),
      'activated_at', v_row.activated_at,
      'expires_at', v_row.expires_at
    );
  end if;

  -- Case 2: Already active on this SAME device -> allow re-activation (e.g. Windows reinstall on same PC)
  if v_row.device_id = v_dev then
    return jsonb_build_object(
      'ok', true,
      'code', 'reactivated_same_device',
      'license_key', v_row.license_key,
      'device_id', v_row.device_id,
      'customer_name', coalesce(v_row.customer_name, ''),
      'activated_at', v_row.activated_at,
      'expires_at', v_row.expires_at
    );
  end if;

  -- Case 3: Already bound to a DIFFERENT device -> BLOCK
  return jsonb_build_object(
    'ok', false,
    'code', 'already_used',
    'message', 'This license key is already activated on another device.'
  );
end;
$$;

-- Lock down RPC execution strictly to service_role (Edge Function only)
revoke all on function public.activate_license_atomic(text, text) from public, anon, authenticated;
grant execute on function public.activate_license_atomic(text, text) to service_role;

-- Helpful Admin Snippets (run manually when needed):
-- 1) Add a single lifetime key:
--    insert into public.licenses (license_key, customer_name, customer_phone)
--    values ('KP-ABCD-1234-EFGH', 'Ali Traders', '03001234567');
--
-- 2) Revoke a leaked key:
--    update public.licenses set status = 'revoked' where license_key = 'KP-ABCD-1234-EFGH';
--
-- 3) Reset a key if a legitimate buyer bought a new laptop:
--    update public.licenses set status = 'unused', device_id = null, activated_at = null
--    where license_key = 'KP-ABCD-1234-EFGH';
