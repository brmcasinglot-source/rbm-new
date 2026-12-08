-- Enable "Remember me" for password sign-ins.
-- Device tokens are stored as hashes and expire after 30 days.

create table if not exists public.auth_trusted_devices (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.auth_credentials(id) on delete cascade,
  token_hash    text not null unique,
  expires_at    timestamptz not null,
  last_used_at  timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

alter table public.auth_trusted_devices enable row level security;
revoke all on table public.auth_trusted_devices from public, anon, authenticated;
grant all on table public.auth_trusted_devices to service_role;
