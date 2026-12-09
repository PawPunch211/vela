-- =============================================================================
-- VELA — play & community helpers
-- Points are still only given by server-side code (triggers / security definer
-- functions below). Clients can never write to points_ledger.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Like counter on posts (maintained by trigger, not writable by clients)
-- -----------------------------------------------------------------------------
alter table public.posts add column like_count integer not null default 0;

create or replace function public.likes_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set like_count = like_count + 1 where id = new.post_id;
  else
    update public.posts set like_count = greatest(like_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;

create trigger likes_after_change after insert or delete on public.likes
  for each row execute function public.likes_sync();

-- Users cannot like posts of people they blocked / who blocked them.
drop policy "likes: like" on public.likes;
create policy "likes: like" on public.likes for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.posts p where p.id = post_id
                          and not p.is_hidden and public.can_view_user(auth.uid(), p.user_id)));

-- -----------------------------------------------------------------------------
-- Points for challenges and battle votes (once per challenge / battle)
-- -----------------------------------------------------------------------------
create or replace function public.challenge_entries_award()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_points integer;
begin
  select points into v_points from public.challenges where id = new.challenge_id;
  if v_points is not null then
    insert into public.points_ledger (user_id, amount, reason, ref_type, ref_id)
    values (new.user_id, v_points, 'challenge', 'challenge', new.challenge_id)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger challenge_entries_after_insert after insert on public.challenge_entries
  for each row execute function public.challenge_entries_award();

create or replace function public.battle_votes_award()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.points_ledger (user_id, amount, reason, ref_type, ref_id)
  values (new.user_id, 2, 'battle_vote', 'battle', new.battle_id)
  on conflict do nothing;
  return new;
end;
$$;

create trigger battle_votes_after_insert after insert on public.battle_votes
  for each row execute function public.battle_votes_award();

-- Challenge entries must point to the user's own post/outfit.
drop policy "challenge_entries: enter" on public.challenge_entries;
create policy "challenge_entries: enter" on public.challenge_entries for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.challenges c where c.id = challenge_id and c.is_active
                          and c.starts_at <= now() and (c.ends_at is null or c.ends_at > now()))
              and (post_id is null or exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()))
              and (outfit_id is null or exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = auth.uid())));

-- Withdrawing would allow re-entering; points are protected by the ledger's
-- unique index, but we simply don't allow withdrawing.
drop policy "challenge_entries: withdraw" on public.challenge_entries;

-- -----------------------------------------------------------------------------
-- Quiz: check an answer on the server and award points once per question
-- -----------------------------------------------------------------------------
create or replace function public.answer_quiz(p_question uuid, p_choice integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_correct smallint;
  v_explanation text;
  v_points integer;
  v_prev public.quiz_attempts;
  v_is_correct boolean;
  v_awarded boolean := false;
begin
  if v_user is null then raise exception 'not authenticated'; end if;

  select a.correct_index, a.explanation, q.points
    into v_correct, v_explanation, v_points
  from public.quiz_questions q
  join public.quiz_answers a on a.question_id = q.id
  where q.id = p_question and q.is_active;
  if v_correct is null then raise exception 'question not found'; end if;

  select * into v_prev from public.quiz_attempts where user_id = v_user and question_id = p_question;
  if found then
    return jsonb_build_object('correct', v_prev.is_correct, 'correct_index', v_correct,
                              'explanation', v_explanation, 'points_awarded', 0, 'already_answered', true);
  end if;

  v_is_correct := p_choice = v_correct;
  insert into public.quiz_attempts (user_id, question_id, chosen_index, is_correct)
  values (v_user, p_question, p_choice, v_is_correct);

  if v_is_correct then
    insert into public.points_ledger (user_id, amount, reason, ref_type, ref_id)
    values (v_user, v_points, 'quiz', 'quiz_question', p_question)
    on conflict do nothing;
    v_awarded := found;
  end if;

  return jsonb_build_object('correct', v_is_correct, 'correct_index', v_correct,
                            'explanation', v_explanation,
                            'points_awarded', case when v_awarded then v_points else 0 end,
                            'already_answered', false);
end;
$$;

revoke execute on function public.answer_quiz(uuid, integer) from public, anon;
grant execute on function public.answer_quiz(uuid, integer) to authenticated;

revoke execute on function public.likes_sync() from public, anon, authenticated;
revoke execute on function public.challenge_entries_award() from public, anon, authenticated;
revoke execute on function public.battle_votes_award() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Follower / following counts (counts only, respects blocks)
-- -----------------------------------------------------------------------------
create or replace function public.profile_stats(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.is_blocked(auth.uid(), p_user) then null else jsonb_build_object(
    'followers', (select count(*) from public.follows where following_id = p_user and status = 'accepted'),
    'following', (select count(*) from public.follows where follower_id = p_user and status = 'accepted'),
    'posts', (select count(*) from public.posts where user_id = p_user and not is_hidden)
  ) end;
$$;

revoke execute on function public.profile_stats(uuid) from public, anon;
grant execute on function public.profile_stats(uuid) to authenticated;

-- Seed a few guess-the-brand style questions only via the dashboard (they need
-- real, licensed images). Nothing is seeded here on purpose.

-- The blocker may still see the basic profile of people they blocked
-- (so they can find them in "Geblokkeerde accounts" and unblock).
drop policy "profiles: read" on public.profiles;
create policy "profiles: read" on public.profiles for select to authenticated
  using (id = auth.uid()
         or not public.is_blocked(auth.uid(), id)
         or exists (select 1 from public.blocks b where b.blocker_id = auth.uid() and b.blocked_id = profiles.id));

-- Moodboard items may only reference the user's own wardrobe items.
drop policy "moodboard_items: insert own" on public.moodboard_items;
create policy "moodboard_items: insert own" on public.moodboard_items for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.moodboards m where m.id = moodboard_id and m.user_id = auth.uid())
              and (wardrobe_item_id is null
                   or exists (select 1 from public.wardrobe_items w where w.id = wardrobe_item_id and w.user_id = auth.uid())));
