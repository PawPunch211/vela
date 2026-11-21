-- =============================================================================
-- VELA — initial schema
-- Every table has Row Level Security enabled. Points can only be changed by
-- server-side code (security definer functions / Edge Functions with the
-- service role). Products only come from affiliate feeds (service role writes).
-- =============================================================================

create extension if not exists citext with schema extensions;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Profiles (public part: what other users may see)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username extensions.citext unique
    check (username ~ '^[a-zA-Z0-9_.]{3,24}$'),
  display_name text check (char_length(display_name) <= 60),
  bio text check (char_length(bio) <= 280),
  avatar_path text,
  is_private boolean not null default false,
  points integer not null default 0,            -- only changed by points_ledger trigger
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Style profile (private part: only the owner can see this)
-- -----------------------------------------------------------------------------
create table public.style_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  country text,
  language text,
  age_range text check (age_range in ('18-24', '25-34', '35-44', '45-54', '55+')),
  styles text[] not null default '{}',
  colors text[] not null default '{}',
  fit text[] not null default '{}',
  budget text check (budget in ('low', 'medium', 'high', 'luxury')),
  brands text[] not null default '{}',
  interests text[] not null default '{}',
  -- privacy settings
  allow_personalized_ai boolean not null default true,
  allow_location_weather boolean not null default false,
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger style_profiles_updated_at before update on public.style_profiles
  for each row execute function public.set_updated_at();

-- Create the profile rows automatically when somebody signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.style_profiles (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Social graph: follows and blocks
-- -----------------------------------------------------------------------------
create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index follows_following_idx on public.follows (following_id);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on public.blocks (blocked_id);

-- True when either user has blocked the other.
create or replace function public.is_blocked(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

-- May `viewer` see content of `owner`? (own content, or public profile, or accepted follower; never when blocked)
create or replace function public.can_view_user(viewer uuid, owner uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    viewer = owner
    or (
      not public.is_blocked(viewer, owner)
      and (
        not coalesce((select p.is_private from public.profiles p where p.id = owner), true)
        or exists (
          select 1 from public.follows f
          where f.follower_id = viewer and f.following_id = owner and f.status = 'accepted'
        )
      )
    );
$$;

-- New follow requests to private profiles start as 'pending'.
create or replace function public.follows_set_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_blocked(new.follower_id, new.following_id) then
    raise exception 'blocked';
  end if;
  if (select is_private from public.profiles where id = new.following_id) then
    new.status := 'pending';
  else
    new.status := 'accepted';
  end if;
  return new;
end;
$$;

create trigger follows_before_insert before insert on public.follows
  for each row execute function public.follows_set_status();

-- Blocking someone removes follows in both directions.
create or replace function public.blocks_cleanup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.follows
  where (follower_id = new.blocker_id and following_id = new.blocked_id)
     or (follower_id = new.blocked_id and following_id = new.blocker_id);
  return new;
end;
$$;

create trigger blocks_after_insert after insert on public.blocks
  for each row execute function public.blocks_cleanup();

-- -----------------------------------------------------------------------------
-- Products (ONLY from affiliate feeds — written with the service role)
-- -----------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  feed_source text not null,                     -- e.g. 'awin', 'tradetracker'
  external_id text not null,
  name text not null,
  brand text not null,
  price numeric(10, 2) not null check (price >= 0),
  currency text not null default 'EUR',
  image_url text not null,
  product_url text not null,                     -- affiliate purchase link
  shop_name text not null,
  category text,
  colors text[] not null default '{}',
  styles text[] not null default '{}',
  country_codes text[] not null default '{}',
  in_stock boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (feed_source, external_id)
);
create index products_category_idx on public.products (category) where in_stock;

create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Wardrobe
-- -----------------------------------------------------------------------------
create table public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  image_path text not null,                      -- storage: wardrobe/{user_id}/...
  name text,
  category text check (category in (
    'top', 'bottom', 'dress', 'outerwear', 'shoes', 'bag', 'accessory', 'jewelry', 'swimwear', 'activewear', 'other'
  )),
  subcategory text,
  colors text[] not null default '{}',
  material text,
  styles text[] not null default '{}',
  seasons text[] not null default '{}',
  brand text,                                    -- entered by the user / detected label, never invented
  times_worn integer not null default 0 check (times_worn >= 0),
  last_worn_at date,
  ai_status text not null default 'pending' check (ai_status in ('pending', 'done', 'failed', 'skipped')),
  ai_raw jsonb,
  favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index wardrobe_items_user_idx on public.wardrobe_items (user_id, created_at desc);

create trigger wardrobe_items_updated_at before update on public.wardrobe_items
  for each row execute function public.set_updated_at();

create table public.wear_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  item_id uuid not null references public.wardrobe_items (id) on delete cascade,
  worn_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index wear_logs_item_idx on public.wear_logs (item_id);

create or replace function public.wear_logs_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid := coalesce(new.item_id, old.item_id);
begin
  update public.wardrobe_items w
  set times_worn = (select count(*) from public.wear_logs l where l.item_id = target),
      last_worn_at = (select max(worn_on) from public.wear_logs l where l.item_id = target)
  where w.id = target;
  return null;
end;
$$;

create trigger wear_logs_after_change after insert or delete on public.wear_logs
  for each row execute function public.wear_logs_sync();

-- -----------------------------------------------------------------------------
-- Outfits (AI-generated or manual). Items reference either the user's own
-- wardrobe or a product from the products table — nothing else.
-- -----------------------------------------------------------------------------
create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  occasion text,
  style text,
  budget text,
  source text not null default 'manual' check (source in ('manual', 'studio', 'daily')),
  weather jsonb,
  saved boolean not null default false,
  created_at timestamptz not null default now()
);
create index outfits_user_idx on public.outfits (user_id, created_at desc);

create table public.outfit_items (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null references public.outfits (id) on delete cascade,
  wardrobe_item_id uuid references public.wardrobe_items (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  slot text,                                     -- e.g. 'top', 'shoes'
  note text,
  position smallint not null default 0,
  check ((wardrobe_item_id is null) <> (product_id is null))
);
create index outfit_items_outfit_idx on public.outfit_items (outfit_id);

-- -----------------------------------------------------------------------------
-- Community
-- -----------------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  outfit_id uuid references public.outfits (id) on delete set null,
  image_path text not null,                      -- storage: posts/{user_id}/...
  caption text check (char_length(caption) <= 500),
  is_hidden boolean not null default false,      -- set by moderation (service role)
  created_at timestamptz not null default now()
);
create index posts_user_idx on public.posts (user_id, created_at desc);
create index posts_created_idx on public.posts (created_at desc) where not is_hidden;

create table public.likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('post', 'user')),
  target_id uuid not null,
  reason text not null check (reason in ('spam', 'nudity', 'harassment', 'hate', 'violence', 'self_harm', 'ip', 'other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'actioned', 'dismissed')),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Points (server-side only)
-- -----------------------------------------------------------------------------
create table public.points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount <> 0),
  reason text not null,
  ref_type text,
  ref_id uuid,
  created_at timestamptz not null default now()
);
create index points_ledger_user_idx on public.points_ledger (user_id, created_at desc);
-- A user can earn points for the same thing only once.
create unique index points_ledger_once_idx on public.points_ledger (user_id, reason, ref_id)
  where ref_id is not null and amount > 0;

create or replace function public.points_ledger_apply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set points = points + new.amount where id = new.user_id;
  if (select points from public.profiles where id = new.user_id) < 0 then
    raise exception 'insufficient points';
  end if;
  return new;
end;
$$;

create trigger points_ledger_after_insert after insert on public.points_ledger
  for each row execute function public.points_ledger_apply();

-- Only callable by the service role (Edge Functions).
create or replace function public.award_points(
  p_user uuid, p_amount integer, p_reason text, p_ref_type text default null, p_ref_id uuid default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_amount <= 0 or p_amount > 1000 then
    raise exception 'invalid amount';
  end if;
  insert into public.points_ledger (user_id, amount, reason, ref_type, ref_id)
  values (p_user, p_amount, p_reason, p_ref_type, p_ref_id)
  on conflict do nothing;
  return found;
end;
$$;

-- -----------------------------------------------------------------------------
-- Play: challenges, battles, quizzes
-- -----------------------------------------------------------------------------
create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  kind text not null default 'style' check (kind in ('style', 'wardrobe', 'community', 'style_this_item')),
  image_url text,
  points integer not null default 10 check (points between 1 and 500),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.challenge_entries (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  post_id uuid references public.posts (id) on delete set null,
  outfit_id uuid references public.outfits (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (challenge_id, user_id)
);

create table public.battles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  post_a uuid not null references public.posts (id) on delete cascade,
  post_b uuid not null references public.posts (id) on delete cascade,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null default now() + interval '1 day',
  created_at timestamptz not null default now(),
  check (post_a <> post_b)
);

create table public.battle_votes (
  battle_id uuid not null references public.battles (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  choice text not null check (choice in ('a', 'b')),
  created_at timestamptz not null default now(),
  primary key (battle_id, user_id)
);

-- Question text and options are readable; answers live in a separate table
-- that clients cannot read. Answers are checked by an Edge Function.
create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('fashion_quiz', 'guess_the_brand')),
  question text not null,
  image_url text,
  options text[] not null check (array_length(options, 1) between 2 and 6),
  points integer not null default 5 check (points between 1 and 100),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.quiz_answers (
  question_id uuid primary key references public.quiz_questions (id) on delete cascade,
  correct_index smallint not null,
  explanation text
);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id uuid not null references public.quiz_questions (id) on delete cascade,
  chosen_index smallint not null,
  is_correct boolean not null,
  created_at timestamptz not null default now(),
  unique (user_id, question_id)
);

-- -----------------------------------------------------------------------------
-- Rewards & giveaways
-- -----------------------------------------------------------------------------
create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  image_url text,
  cost_points integer not null check (cost_points > 0),
  stock integer check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  reward_id uuid not null references public.rewards (id) on delete restrict,
  points_spent integer not null,
  status text not null default 'requested' check (status in ('requested', 'fulfilled', 'cancelled')),
  created_at timestamptz not null default now()
);

-- Redeem a reward with your own points. Runs on the server (security definer).
create or replace function public.redeem_reward(p_reward uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_cost integer;
  v_id uuid;
begin
  if v_user is null then raise exception 'not authenticated'; end if;

  select cost_points into v_cost from public.rewards
  where id = p_reward and is_active and (stock is null or stock > 0)
  for update;
  if v_cost is null then raise exception 'reward not available'; end if;

  perform 1 from public.profiles where id = v_user and points >= v_cost for update;
  if not found then raise exception 'insufficient points'; end if;

  insert into public.reward_redemptions (user_id, reward_id, points_spent)
  values (v_user, p_reward, v_cost) returning id into v_id;

  insert into public.points_ledger (user_id, amount, reason, ref_type, ref_id)
  values (v_user, -v_cost, 'reward_redeemed', 'reward_redemption', v_id);

  update public.rewards set stock = stock - 1 where id = p_reward and stock is not null;
  return v_id;
end;
$$;

-- Giveaways are only visible after legal approval and can NEVER require a purchase.
create table public.giveaways (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  image_url text,
  terms_url text,                                -- link to the official terms & conditions
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  legal_approved boolean not null default false,
  legal_approved_at timestamptz,
  requires_purchase boolean not null default false check (requires_purchase = false),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table public.giveaway_entries (
  giveaway_id uuid not null references public.giveaways (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (giveaway_id, user_id)
);

-- -----------------------------------------------------------------------------
-- Beauty & lifestyle
-- -----------------------------------------------------------------------------
create table public.moodboards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null,
  theme text check (theme in ('fashion', 'hair', 'makeup', 'skincare', 'lifestyle')),
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.moodboard_items (
  id uuid primary key default gen_random_uuid(),
  moodboard_id uuid not null references public.moodboards (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  image_path text,                               -- storage: moodboards/{user_id}/...
  wardrobe_item_id uuid references public.wardrobe_items (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  note text,
  position smallint not null default 0,
  created_at timestamptz not null default now()
);

-- Log of AI requests (history + rate limiting). Written by Edge Functions only.
create table public.ai_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('analyze_item', 'style_studio', 'daily_outfit', 'beauty_advice')),
  input jsonb,
  output jsonb,
  created_at timestamptz not null default now()
);
create index ai_requests_user_idx on public.ai_requests (user_id, kind, created_at desc);

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.style_profiles enable row level security;
alter table public.follows enable row level security;
alter table public.blocks enable row level security;
alter table public.products enable row level security;
alter table public.wardrobe_items enable row level security;
alter table public.wear_logs enable row level security;
alter table public.outfits enable row level security;
alter table public.outfit_items enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.reports enable row level security;
alter table public.points_ledger enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_entries enable row level security;
alter table public.battles enable row level security;
alter table public.battle_votes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_answers enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.rewards enable row level security;
alter table public.reward_redemptions enable row level security;
alter table public.giveaways enable row level security;
alter table public.giveaway_entries enable row level security;
alter table public.moodboards enable row level security;
alter table public.moodboard_items enable row level security;
alter table public.ai_requests enable row level security;

-- profiles: basic public info is visible to signed-in users unless blocked.
create policy "profiles: read" on public.profiles for select to authenticated
  using (id = auth.uid() or not public.is_blocked(auth.uid(), id));
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Users may not touch points or other server-managed columns.
revoke update on public.profiles from authenticated, anon;
grant update (username, display_name, bio, avatar_path, is_private, onboarding_completed)
  on public.profiles to authenticated;

-- style_profiles: owner only.
create policy "style_profiles: read own" on public.style_profiles for select to authenticated
  using (user_id = auth.uid());
create policy "style_profiles: update own" on public.style_profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- follows
create policy "follows: read involved or visible" on public.follows for select to authenticated
  using (follower_id = auth.uid() or following_id = auth.uid()
         or (status = 'accepted' and public.can_view_user(auth.uid(), following_id)));
create policy "follows: follow" on public.follows for insert to authenticated
  with check (follower_id = auth.uid());
create policy "follows: accept request" on public.follows for update to authenticated
  using (following_id = auth.uid()) with check (following_id = auth.uid() and status = 'accepted');
create policy "follows: unfollow or remove follower" on public.follows for delete to authenticated
  using (follower_id = auth.uid() or following_id = auth.uid());
revoke update on public.follows from authenticated, anon;
grant update (status) on public.follows to authenticated;

-- blocks: only the blocker sees/manages their blocks.
create policy "blocks: read own" on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy "blocks: create" on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy "blocks: remove" on public.blocks for delete to authenticated using (blocker_id = auth.uid());

-- products: read-only for app users (writes only via service role / feed import).
create policy "products: read" on public.products for select to authenticated using (true);

-- wardrobe: owner only.
create policy "wardrobe: read own" on public.wardrobe_items for select to authenticated using (user_id = auth.uid());
create policy "wardrobe: insert own" on public.wardrobe_items for insert to authenticated with check (user_id = auth.uid());
create policy "wardrobe: update own" on public.wardrobe_items for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "wardrobe: delete own" on public.wardrobe_items for delete to authenticated using (user_id = auth.uid());
revoke update on public.wardrobe_items from authenticated, anon;
grant update (name, category, subcategory, colors, material, styles, seasons, brand, favorite)
  on public.wardrobe_items to authenticated;

create policy "wear_logs: read own" on public.wear_logs for select to authenticated using (user_id = auth.uid());
create policy "wear_logs: insert own" on public.wear_logs for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.wardrobe_items w where w.id = item_id and w.user_id = auth.uid()));
create policy "wear_logs: delete own" on public.wear_logs for delete to authenticated using (user_id = auth.uid());

-- outfits: owner, or visible when shared in a post the viewer may see.
create policy "outfits: read" on public.outfits for select to authenticated
  using (user_id = auth.uid()
         or exists (select 1 from public.posts p
                    where p.outfit_id = outfits.id and not p.is_hidden
                      and public.can_view_user(auth.uid(), p.user_id)));
create policy "outfits: insert own" on public.outfits for insert to authenticated with check (user_id = auth.uid());
create policy "outfits: update own" on public.outfits for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "outfits: delete own" on public.outfits for delete to authenticated using (user_id = auth.uid());

create policy "outfit_items: read" on public.outfit_items for select to authenticated
  using (exists (select 1 from public.outfits o where o.id = outfit_id));   -- inherits outfits RLS
create policy "outfit_items: write own" on public.outfit_items for insert to authenticated
  with check (
    exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = auth.uid())
    and (wardrobe_item_id is null
         or exists (select 1 from public.wardrobe_items w where w.id = wardrobe_item_id and w.user_id = auth.uid()))
  );
create policy "outfit_items: delete own" on public.outfit_items for delete to authenticated
  using (exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = auth.uid()));

-- posts
create policy "posts: read" on public.posts for select to authenticated
  using (user_id = auth.uid() or (not is_hidden and public.can_view_user(auth.uid(), user_id)));
create policy "posts: insert own" on public.posts for insert to authenticated with check (user_id = auth.uid());
create policy "posts: update own" on public.posts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "posts: delete own" on public.posts for delete to authenticated using (user_id = auth.uid());
revoke update on public.posts from authenticated, anon;
grant update (caption) on public.posts to authenticated;

-- likes
create policy "likes: read" on public.likes for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));
create policy "likes: like" on public.likes for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id));
create policy "likes: unlike" on public.likes for delete to authenticated using (user_id = auth.uid());

-- reports: users can file reports and see their own; moderation uses the service role.
create policy "reports: create" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "reports: read own" on public.reports for select to authenticated using (reporter_id = auth.uid());

-- points: read own history only. No insert/update/delete policies → server only.
create policy "points: read own" on public.points_ledger for select to authenticated using (user_id = auth.uid());

-- challenges & battles: readable, managed by admins (service role).
create policy "challenges: read" on public.challenges for select to authenticated using (is_active);
create policy "challenge_entries: read" on public.challenge_entries for select to authenticated
  using (user_id = auth.uid() or public.can_view_user(auth.uid(), user_id));
create policy "challenge_entries: enter" on public.challenge_entries for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.challenges c where c.id = challenge_id and c.is_active
                          and c.starts_at <= now() and (c.ends_at is null or c.ends_at > now())));
create policy "challenge_entries: withdraw" on public.challenge_entries for delete to authenticated
  using (user_id = auth.uid());

create policy "battles: read" on public.battles for select to authenticated using (starts_at <= now());
create policy "battle_votes: read" on public.battle_votes for select to authenticated using (true);
create policy "battle_votes: vote" on public.battle_votes for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.battles b where b.id = battle_id
                          and b.starts_at <= now() and b.ends_at > now()));

-- quizzes: questions readable; answers never readable by clients.
create policy "quiz_questions: read" on public.quiz_questions for select to authenticated using (is_active);
create policy "quiz_attempts: read own" on public.quiz_attempts for select to authenticated using (user_id = auth.uid());
-- (quiz_answers has RLS enabled and no policies on purpose.)

-- rewards
create policy "rewards: read" on public.rewards for select to authenticated using (is_active);
create policy "reward_redemptions: read own" on public.reward_redemptions for select to authenticated
  using (user_id = auth.uid());

-- giveaways: only visible once legally approved. Entering is free (no purchase).
create policy "giveaways: read approved" on public.giveaways for select to authenticated
  using (legal_approved and requires_purchase = false);
create policy "giveaway_entries: read own" on public.giveaway_entries for select to authenticated
  using (user_id = auth.uid());
create policy "giveaway_entries: enter" on public.giveaway_entries for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.giveaways g where g.id = giveaway_id
                          and g.legal_approved and g.requires_purchase = false
                          and g.starts_at <= now() and g.ends_at > now()));

-- moodboards
create policy "moodboards: read" on public.moodboards for select to authenticated
  using (user_id = auth.uid() or (is_public and public.can_view_user(auth.uid(), user_id)));
create policy "moodboards: insert own" on public.moodboards for insert to authenticated with check (user_id = auth.uid());
create policy "moodboards: update own" on public.moodboards for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "moodboards: delete own" on public.moodboards for delete to authenticated using (user_id = auth.uid());

create policy "moodboard_items: read" on public.moodboard_items for select to authenticated
  using (exists (select 1 from public.moodboards m where m.id = moodboard_id));
create policy "moodboard_items: insert own" on public.moodboard_items for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.moodboards m where m.id = moodboard_id and m.user_id = auth.uid()));
create policy "moodboard_items: delete own" on public.moodboard_items for delete to authenticated
  using (user_id = auth.uid());

-- ai_requests: read own history; written by Edge Functions only.
create policy "ai_requests: read own" on public.ai_requests for select to authenticated using (user_id = auth.uid());

-- =============================================================================
-- Function permissions
-- =============================================================================
revoke execute on function public.award_points(uuid, integer, text, text, uuid) from public, anon, authenticated;
grant execute on function public.award_points(uuid, integer, text, text, uuid) to service_role;

revoke execute on function public.redeem_reward(uuid) from public, anon;
grant execute on function public.redeem_reward(uuid) to authenticated;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.points_ledger_apply() from public, anon, authenticated;
revoke execute on function public.wear_logs_sync() from public, anon, authenticated;
revoke execute on function public.follows_set_status() from public, anon, authenticated;
revoke execute on function public.blocks_cleanup() from public, anon, authenticated;

-- Anonymous (not signed-in) visitors get nothing.
revoke all on all tables in schema public from anon;

-- =============================================================================
-- Storage buckets (all private; the app uses signed URLs)
-- Files live under "<bucket>/<user_id>/<filename>".
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('wardrobe', 'wardrobe', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic']),
  ('posts', 'posts', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic']),
  ('avatars', 'avatars', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('moodboards', 'moodboards', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

-- Owners can upload/read/update/delete files in their own folder.
create policy "storage: owner read" on storage.objects for select to authenticated
  using (bucket_id in ('wardrobe', 'posts', 'avatars', 'moodboards')
         and (storage.foldername(name))[1] = auth.uid()::text);
create policy "storage: owner insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('wardrobe', 'posts', 'avatars', 'moodboards')
              and (storage.foldername(name))[1] = auth.uid()::text);
create policy "storage: owner update" on storage.objects for update to authenticated
  using (bucket_id in ('wardrobe', 'posts', 'avatars', 'moodboards')
         and (storage.foldername(name))[1] = auth.uid()::text);
create policy "storage: owner delete" on storage.objects for delete to authenticated
  using (bucket_id in ('wardrobe', 'posts', 'avatars', 'moodboards')
         and (storage.foldername(name))[1] = auth.uid()::text);

-- Others may read post images of users they are allowed to see.
create policy "storage: read visible posts" on storage.objects for select to authenticated
  using (bucket_id = 'posts'
         and public.can_view_user(auth.uid(), ((storage.foldername(name))[1])::uuid));

-- Avatars are visible to every signed-in user, unless one blocked the other.
create policy "storage: read avatars" on storage.objects for select to authenticated
  using (bucket_id = 'avatars'
         and not public.is_blocked(auth.uid(), ((storage.foldername(name))[1])::uuid));
