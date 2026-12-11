-- Migration 001: Add edited_brief, model_name, and updated_at to public.analyses
-- Safe to run multiple times (non-destructive).

alter table public.analyses
  add column if not exists model_name text,
  add column if not exists edited_brief jsonb,
  add column if not exists updated_at timestamp with time zone default timezone('utc'::text, now()) not null;
