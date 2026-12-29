-- FocusTown 3D Commercial Supabase PostgreSQL Schema & RLS Policies

-- 用户档案、装扮资产与桌宠成长系统
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  auth_provider text not null default 'email',
  wechat_openid text unique,
  wechat_unionid text,
  nickname text not null default '深夜旅人',
  region text not null default '🇨🇳',
  beans integer not null default 120,
  avatar_config jsonb not null default '{}'::jsonb,
  unlocked_items text[] not null default array[
    'hairStyle:short', 'headwear:none', 'eyewear:none', 'outfit:hoodie',
    'deskProp:coffee', 'deskProp:orange_cat',
    'theme:rainy_cafe', 'theme:night_study', 'theme:coastal_train',
    'theme:forest_lib', 'theme:sakura_rooftop', 'theme:space_pod',
    'theme:snow_chalet', 'theme:harbor_cafe', 'theme:manhattan_park', 'theme:nyc_winter',
    'theme:jiangnan_teahouse', 'theme:shanghai_bund', 'theme:beijing_siheyuan'
  ],
  pet_bond integer not null default 10,
  pet_name text not null default '小橘',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 专注历史记录
create table if not exists focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  mode text not null,
  status_tag text not null,
  task_note text,
  book_id uuid,
  duration_minutes integer not null,
  beans_earned integer not null,
  room_theme text not null,
  completed_at timestamptz default now()
);

-- 虚拟书架
create table if not exists books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  title text not null,
  author text,
  total_pages integer not null default 200,
  current_page integer not null default 0,
  cover_color text not null default '#D97706',
  total_focus_minutes integer not null default 0,
  status text not null default 'reading',
  updated_at timestamptz default now()
);

-- 开启行级安全策略（RLS）：仅账号本人可读写自己的云端档案与专注记录
alter table profiles enable row level security;
alter table focus_sessions enable row level security;
alter table books enable row level security;

drop policy if exists "Users can view own profile" on profiles;
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
drop policy if exists "Users can upsert own profile" on profiles;
create policy "Users can upsert own profile" on profiles for insert with check (auth.uid() = id);
drop policy if exists "Users can update own profile" on profiles;
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

drop policy if exists "Users manage own sessions" on focus_sessions;
create policy "Users manage own sessions" on focus_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own books" on books;
create policy "Users manage own books" on books for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ==================== v17 统一账号与全量数据持久化表 ====================
-- 支持「微信扫码登录 / 微信内授权 / 微信小程序 wx.login / 邮箱账号」全量档案跨设备持久化
-- （包含咖啡豆、专注记录、签到热力图、每日手账、AI 学习计划、今日任务、虚拟书架、装扮与桌宠亲密度）
create table if not exists focustown_accounts (
  account_key text primary key,
  user_id text not null,
  provider text not null check (provider in ('wechat', 'email')),
  email text,
  wechat_openid text unique,
  wechat_unionid text,
  nickname text not null default '深夜旅人',
  avatar_url text,
  password_salt text,
  password_hash text,
  snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_focustown_accounts_openid on focustown_accounts (wechat_openid);
create index if not exists idx_focustown_accounts_unionid on focustown_accounts (wechat_unionid);
create index if not exists idx_focustown_accounts_updated on focustown_accounts (updated_at desc);

-- 建议在 Cloud Run 配置 SUPABASE_SERVICE_ROLE_KEY（仅服务端访问，不暴露给浏览器）
alter table focustown_accounts enable row level security;

