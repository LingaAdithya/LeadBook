-- Run this in your Supabase SQL Editor to set up or upgrade the Leadbook schema.
-- Safe to run on both fresh databases and existing installations.

create extension if not exists "pgcrypto";

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  name text not null,
  location text not null,
  property_requirement text not null,
  budget text not null default 'Not specified',
  buying_timeline text not null default 'Not specified',
  customer_message text not null,
  phone text,
  email text,
  source text not null default 'Manual',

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
  add column if not exists owner_id uuid references auth.users(id) on delete cascade,
  add column if not exists phone text,
  add column if not exists email text,
  add column if not exists source text not null default 'Manual',
  add column if not exists score_breakdown jsonb not null default '[]'::jsonb,
  add column if not exists subtext_signal jsonb not null default '{"status":"ALIGNED","stated":"","observed":"","verdict":""}'::jsonb,
  add column if not exists objection_tags jsonb not null default '[]'::jsonb,
  add column if not exists cluster_key text,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_leads_owner_email
  on public.leads (owner_id, lower(email))
  where email is not null;

create index if not exists idx_leads_owner_phone
  on public.leads (owner_id, phone)
  where phone is not null;

create index if not exists idx_leads_owner_priority
  on public.leads (owner_id, priority_score desc, created_at desc);

create index if not exists idx_leads_priority_score
  on public.leads (priority_score desc, created_at desc);

create index if not exists idx_leads_priority_tier
  on public.leads (priority_tier);

create index if not exists idx_leads_cluster_key
  on public.leads (cluster_key);

create table if not exists public.lead_messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  owner_id uuid references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

alter table public.lead_messages
  add column if not exists owner_id uuid references auth.users(id) on delete cascade;

create index if not exists idx_lead_messages_lead_id
  on public.lead_messages (lead_id, created_at asc);

-- Feature 1: Score Re-ranking & Audit Trail
create table if not exists public.lead_updates (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  owner_id uuid references auth.users(id) on delete cascade,
  note text not null,
  previous_score integer not null check (previous_score >= 0 and previous_score <= 100),
  new_score integer not null check (new_score >= 0 and new_score <= 100),
  delta integer not null,
  previous_tier text not null check (previous_tier in ('Hot', 'Warm', 'Cold')),
  new_tier text not null check (new_tier in ('Hot', 'Warm', 'Cold')),
  reason text not null,
  created_at timestamptz not null default now()
);

alter table public.lead_updates
  add column if not exists owner_id uuid references auth.users(id) on delete cascade;

create index if not exists idx_lead_updates_lead_id
  on public.lead_updates (lead_id, created_at desc);

-- Feature 2: Objection Playbook (saved winning angles per normalized objection tag)
create table if not exists public.objection_playbooks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  tag text not null,
  winning_angle text not null,
  source_lead_id uuid references public.leads(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.objection_playbooks
  add column if not exists owner_id uuid references auth.users(id) on delete cascade;

create index if not exists idx_objection_playbooks_owner_tag
  on public.objection_playbooks (owner_id, tag, created_at desc);

-- RAG Chunks (PostgreSQL full-text tsvector + tag hybrid search; swappable to pgvector)
create table if not exists public.lead_chunks (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  owner_id uuid references auth.users(id) on delete cascade,
  chunk_type text not null check (chunk_type in ('inquiry', 'analysis', 'update', 'objections', 'reply')),
  tags text[] not null default '{}',
  content text not null,
  search_vector tsvector generated always as (to_tsvector('english', coalesce(content, ''))) stored,
  created_at timestamptz not null default now()
);

create index if not exists idx_lead_chunks_owner_lead
  on public.lead_chunks (owner_id, lead_id);

create index if not exists idx_lead_chunks_fts
  on public.lead_chunks using gin (search_vector);

-- MCP API Tokens (per-user, SHA-256 hashed, scoped, revocable)
create table if not exists public.mcp_tokens (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  token_hash text not null unique,
  token_prefix text not null,
  scope text not null default 'read' check (scope in ('read', 'read_write')),
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_mcp_tokens_owner
  on public.mcp_tokens (owner_id, created_at desc);

create index if not exists idx_mcp_tokens_hash
  on public.mcp_tokens (token_hash);

-- MCP Audit Log
create table if not exists public.mcp_audit_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  token_id uuid references public.mcp_tokens(id) on delete set null,
  tool_name text not null,
  status text not null check (status in ('ok', 'error', 'denied')),
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists idx_mcp_audit_logs_owner
  on public.mcp_audit_logs (owner_id, created_at desc);

-- Row Level Security (server API routes use SUPABASE_SERVICE_ROLE_KEY and strictly enforce owner_id)
alter table public.leads enable row level security;
alter table public.lead_messages enable row level security;
alter table public.lead_updates enable row level security;
alter table public.objection_playbooks enable row level security;
alter table public.lead_chunks enable row level security;
alter table public.mcp_tokens enable row level security;
alter table public.mcp_audit_logs enable row level security;
