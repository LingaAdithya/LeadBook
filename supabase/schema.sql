-- Run this in your Supabase SQL Editor to set up the database schema.

create extension if not exists "pgcrypto";

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text not null,
  property_requirement text not null,
  budget text not null,
  buying_timeline text not null,
  customer_message text not null,

  -- AI Analysis output
  summary text not null,
  customer_intent text not null,
  key_requirements jsonb not null default '[]'::jsonb,
  objections jsonb not null default '[]'::jsonb,
  recommended_next_action text not null,
  suggested_response text not null,

  -- AI Prioritization
  priority_score integer not null check (priority_score >= 0 and priority_score <= 100),
  priority_tier text not null check (priority_tier in ('Hot', 'Warm', 'Cold')),
  urgency_reason text not null,

  created_at timestamptz not null default now()
);

create index if not exists idx_leads_priority_score
  on public.leads (priority_score desc, created_at desc);

create index if not exists idx_leads_priority_tier
  on public.leads (priority_tier);

create table if not exists public.lead_messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lead_messages_lead_id
  on public.lead_messages (lead_id, created_at asc);

-- Optional: Row Level Security (enable if exposing anon key directly to clients).
-- Since this app accesses Supabase only via Next.js server API routes using
-- SUPABASE_SERVICE_ROLE_KEY, RLS is bypassed safely on the server.
alter table public.leads enable row level security;
alter table public.lead_messages enable row level security;
