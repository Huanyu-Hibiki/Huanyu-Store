-- 二期表结构演进（经 codebase-design Design-It-Twice 融合收敛）：
-- 1) 原地加固 products（双版本展示字段 + DB 级跨列唯一防撞触发器 + included_skills 预留槽位）
-- 2) 新增 entitlement_grants（多源独立合约现态，按规范化邮箱支持预授权，多源并存不覆盖历史）
-- 3) 新增 entitlement_events（不可变追加审计账本 + idempotency_key 防双兑与 Webhook 重放）
-- 4) 新增 redemption_codes（批次化哈希单次兑换码）
-- 全部语句幂等，由 scripts/migrate.mjs 单事务应用。

-- ============================================================================
-- A. products 原地演进与数据库级不变量
-- ============================================================================

alter table products
  add column if not exists category text not null default '未分类',
  add column if not exists listed boolean not null default true,
  add column if not exists license text,
  add column if not exists free_highlights jsonb not null default '[]'::jsonb,
  add column if not exists pro_highlights jsonb not null default '[]'::jsonb,
  add column if not exists included_skills jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_has_skill_chk') then
    alter table products add constraint products_has_skill_chk
      check (free_skill is not null or paid_skill is not null);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_distinct_skills_chk') then
    alter table products add constraint products_distinct_skills_chk
      check (free_skill is null or paid_skill is null or free_skill <> paid_skill);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_canonical_names_chk') then
    alter table products add constraint products_canonical_names_chk
      check (
        id ~ '^[a-z0-9][a-z0-9-]*$'
        and (free_skill is null or free_skill ~ '^[a-z0-9][a-z0-9-]*$')
        and (paid_skill is null or paid_skill ~ '^[a-z0-9][a-z0-9-]*$')
      );
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_category_chk') then
    alter table products add constraint products_category_chk
      check (length(btrim(category)) between 1 and 64);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_license_chk') then
    alter table products add constraint products_license_chk
      check (license is null or length(btrim(license)) between 1 and 64);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_prices_obj_chk') then
    alter table products add constraint products_prices_obj_chk
      check (jsonb_typeof(prices) = 'object');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_highlights_arr_chk') then
    alter table products add constraint products_highlights_arr_chk
      check (
        jsonb_typeof(free_highlights) = 'array'
        and jsonb_typeof(pro_highlights) = 'array'
        and jsonb_typeof(included_skills) = 'array'
      );
  end if;
end $$;

-- 跨列全局命名空间守卫：单列 UNIQUE 无法拦住 商品 A.free_skill = 商品 B.paid_skill 或撞他商品 id；
-- 抛出 SQLSTATE 23505 与既有 upsertProduct 唯一冲突映射无缝衔接。
create or replace function enforce_products_disjoint_skills() returns trigger language plpgsql as $$
begin
  if exists (
    select 1 from products p
    where p.id <> case when tg_op = 'UPDATE' then old.id else new.id end
      and (
        p.id in (new.free_skill, new.paid_skill)
        or p.free_skill in (new.id, new.free_skill, new.paid_skill)
        or p.paid_skill in (new.id, new.free_skill, new.paid_skill)
      )
  ) then
    raise exception using
      errcode = '23505',
      constraint = 'products_skill_namespace_uniq',
      message = 'skill name already belongs to another product';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_products_disjoint_skills on products;
create trigger trg_products_disjoint_skills
  before insert or update of id, free_skill, paid_skill on products
  for each row execute function enforce_products_disjoint_skills();

create index if not exists products_listed_idx
  on products (category, created_at, id)
  where listed = true;

-- ============================================================================
-- B. entitlement_grants（多源独立权益合约现态）
-- ============================================================================

create table if not exists entitlement_grants (
  id uuid primary key,
  grantee_email text not null check (
    grantee_email = lower(btrim(grantee_email)) and length(grantee_email) between 3 and 254
  ),
  user_id uuid references users (id),
  target_skill text not null check (
    target_skill = '*' or target_skill ~ '^[a-z0-9][a-z0-9-]*$'
  ),
  status text not null check (
    status in ('lifetime', 'active', 'canceling', 'past_due', 'revoked')
  ),
  plan text check (plan is null or (length(btrim(plan)) between 1 and 32)),
  renews_at timestamptz,
  ends_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  source_type text not null check (source_type in ('redemption', 'manual', 'checkout')),
  source_provider text not null default 'internal' check (length(btrim(source_provider)) between 1 and 32),
  source_ref text not null check (length(btrim(source_ref)) between 1 and 128),
  note text check (note is null or length(note) <= 500),
  granted_by text check (
    granted_by is null or (granted_by = lower(btrim(granted_by)) and length(granted_by) <= 254)
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_type, source_provider, source_ref),
  check (status <> 'lifetime' or (expires_at is null and renews_at is null and ends_at is null)),
  check (status <> 'canceling' or expires_at is not null),
  check ((status = 'revoked') = (revoked_at is not null))
);

create index if not exists entitlement_grants_email_idx
  on entitlement_grants (grantee_email);
create index if not exists entitlement_grants_target_status_idx
  on entitlement_grants (target_skill, status);

-- ============================================================================
-- C. entitlement_events（不可变追加审计账本 + 幂等键）
-- ============================================================================

create table if not exists entitlement_events (
  id uuid primary key,
  grant_id uuid not null references entitlement_grants (id) on delete restrict,
  event_type text not null check (
    event_type in (
      'granted', 'renewed', 'marked_canceling', 'marked_past_due',
      'reactivated', 'revoked', 'refunded'
    )
  ),
  prev_status text check (
    prev_status is null or prev_status in ('lifetime', 'active', 'canceling', 'past_due', 'revoked')
  ),
  next_status text not null check (
    next_status in ('lifetime', 'active', 'canceling', 'past_due', 'revoked')
  ),
  expires_at timestamptz,
  actor_type text not null check (actor_type in ('user', 'publisher', 'webhook', 'system')),
  actor_id text not null check (length(btrim(actor_id)) between 1 and 254),
  idempotency_key text unique,
  reason text check (reason is null or length(reason) <= 500),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  occurred_at timestamptz not null default now()
);

create index if not exists entitlement_events_grant_time_idx
  on entitlement_events (grant_id, occurred_at desc);

create or replace function prevent_entitlement_event_mutation() returns trigger language plpgsql as $$
begin
  raise exception 'entitlement_events is append-only';
end;
$$;

drop trigger if exists entitlement_events_immutable on entitlement_events;
create trigger entitlement_events_immutable
  before update or delete on entitlement_events
  for each row execute function prevent_entitlement_event_mutation();

-- ============================================================================
-- D. redemption_codes（批次化哈希单次兑换码）
-- ============================================================================

create table if not exists redemption_codes (
  id uuid primary key,
  batch_id uuid not null,
  code_hash char(64) not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  code_hint text not null check (length(code_hint) between 1 and 16),
  target_skill text not null check (
    target_skill = '*' or target_skill ~ '^[a-z0-9][a-z0-9-]*$'
  ),
  grant_status text not null default 'lifetime' check (grant_status in ('lifetime', 'active')),
  plan text check (plan is null or length(btrim(plan)) between 1 and 32),
  duration_days int,
  expires_at timestamptz,
  note text check (note is null or length(note) <= 500),
  created_by text not null check (
    created_by = lower(btrim(created_by)) and length(created_by) between 3 and 254
  ),
  created_at timestamptz not null default now(),
  redeemed_by text check (
    redeemed_by is null or (redeemed_by = lower(btrim(redeemed_by)) and length(redeemed_by) between 3 and 254)
  ),
  redeemed_at timestamptz,
  grant_id uuid references entitlement_grants (id),
  revoked_at timestamptz,
  check (
    (grant_status = 'lifetime' and duration_days is null)
    or (grant_status = 'active' and duration_days between 1 and 3650)
  ),
  check ((redeemed_at is null) = (redeemed_by is null)),
  check ((redeemed_at is null) = (grant_id is null)),
  check (not (redeemed_at is not null and revoked_at is not null))
);

create index if not exists redemption_codes_batch_idx
  on redemption_codes (batch_id, created_at);
create index if not exists redemption_codes_redeemed_by_idx
  on redemption_codes (redeemed_by)
  where redeemed_by is not null;
create index if not exists redemption_codes_available_idx
  on redemption_codes (target_skill)
  where redeemed_at is null and revoked_at is null;
