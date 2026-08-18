-- ============================================================================
-- EKLEKTOS TEENS CHOIR - DATABASE SCHEMA
-- Paste this script into Supabase SQL Editor and click "Run"
-- ============================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. REGISTRATIONS TABLE
create table if not exists public.registrations (
    id uuid default uuid_generate_v4() primary key,
    full_name text not null,
    email text not null,
    voice_type text not null check (voice_type in ('Soprano', 'Alto', 'Tenor', 'Bass')),
    status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
    telegram_message_id bigint,
    telegram_chat_id text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. USERS TABLE (Approved Choir Members)
create table if not exists public.users (
    id uuid default uuid_generate_v4() primary key,
    registration_id uuid references public.registrations(id) on delete set null,
    full_name text not null,
    email text unique not null,
    username text unique not null,
    password_hash text not null,
    voice_type text not null,
    must_change_password boolean default true not null,
    role text default 'member' not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. SONGS & REPERTOIRE TABLE
create table if not exists public.songs (
    id uuid default uuid_generate_v4() primary key,
    title text not null,
    category text default 'Hymn / Worship',
    key_signature text default 'C Major',
    tempo text default 'Medium',
    lyrics text not null,
    audio_url text,
    sheet_url text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. SYSTEM SETTINGS TABLE (Stores telegram chat id if set via /setup)
create table if not exists public.settings (
    key text primary key,
    value text not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Sample initial songs
insert into public.songs (title, category, key_signature, tempo, lyrics)
values
('Total Praise', 'Worship Anthem', 'Db Major', 'Slow / Powerful', 'Lord, I will lift mine eyes unto the hills\nFrom whence cometh my help\nMy help cometh from the Lord\nThe Lord which made heaven and earth.\n\nYou are the strength of my life\nI lift my hands in total praise to You.\nAmen, Amen, Amen...'),
('Hallelujah Chorus', 'Classical / Sacred', 'D Major', 'Allegro', 'Hallelujah! Hallelujah! Hallelujah! Hallelujah! Hallelujah!\nFor the Lord God Omnipotent reigneth.\nThe kingdom of this world\nIs become the kingdom of our Lord,\nAnd of His Christ;\nAnd He shall reign for ever and ever,\nKing of Kings, and Lord of Lords!\nHallelujah!')
on conflict do nothing;

-- Set up Row Level Security (RLS) policies or leave disabled for service role
alter table public.registrations enable row level security;
alter table public.users enable row level security;
alter table public.songs enable row level security;
alter table public.settings enable row level security;

-- Allow service role full access (API uses Service Key)
create policy "Service Role Full Access Registrations" on public.registrations for all using (true) with check (true);
create policy "Service Role Full Access Users" on public.users for all using (true) with check (true);
create policy "Service Role Full Access Songs" on public.songs for all using (true) with check (true);
create policy "Service Role Full Access Settings" on public.settings for all using (true) with check (true);
