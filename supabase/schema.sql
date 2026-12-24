-- Run this in your Supabase SQL Editor to set up or upgrade the Leadbook schema.
-- Safe to run on both fresh databases and existing installations.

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

  -- Sales Intelligence (Features 1–4)
  score_breakdown jsonb not null default '[]'::jsonb,
  subtext_signal jsonb not null default '{"status":"ALIGNED","stated":"","observed":"","verdict":""}'::jsonb,
  objection_tags jsonb not null default '[]'::jsonb,
  cluster_key text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Backward-compatible column upgrades for existing tables
alter table public.leads
  add column if not exists score_breakdown jsonb not null default '[]'::jsonb,
  add column if not exists subtext_signal jsonb not null default '{"status":"ALIGNED","stated":"","observed":"","verdict":""}'::jsonb,
  add column if not exists objection_tags jsonb not null default '[]'::jsonb,
  add column if not exists cluster_key text,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_leads_priority_score
  on public.leads (priority_score desc, created_at desc);

create index if not exists idx_leads_priority_tier
  on public.leads (priority_tier);

create index if not exists idx_leads_cluster_key
  on public.leads (cluster_key);

create table if not exists public.lead_messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lead_messages_lead_id
  on public.lead_messages (lead_id, created_at asc);

-- Feature 1: Score Re-ranking & Audit Trail
create table if not exists public.lead_updates (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  note text not null,
  previous_score integer not null check (previous_score >= 0 and previous_score <= 100),
  new_score integer not null check (new_score >= 0 and new_score <= 100),
  delta integer not null,
  previous_tier text not null check (previous_tier in ('Hot', 'Warm', 'Cold')),
  new_tier text not null check (new_tier in ('Hot', 'Warm', 'Cold')),
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lead_updates_lead_id
  on public.lead_updates (lead_id, created_at desc);

-- Feature 2: Objection Playbook (saved winning angles per normalized objection tag)
create table if not exists public.objection_playbooks (
  id uuid primary key default gen_random_uuid(),
  tag text not null,
  winning_angle text not null,
  source_lead_id uuid references public.leads(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_objection_playbooks_tag
  on public.objection_playbooks (tag, created_at desc);

-- Row Level Security (server API routes use SUPABASE_SERVICE_ROLE_KEY)
alter table public.leads enable row level security;
alter table public.lead_messages enable row level security;
alter table public.lead_updates enable row level security;
alter table public.objection_playbooks enable row level security;
