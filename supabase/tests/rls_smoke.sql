-- RLS smoke test. Runs against a local Postgres (see scripts/test-db.sh).
\set ON_ERROR_STOP 0
insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111','a@x'),('22222222-2222-2222-2222-222222222222','b@x');
update profiles set username='anna', is_private=true where id='11111111-1111-1111-1111-111111111111';
insert into products (feed_source, external_id, name, brand, price, image_url, product_url, shop_name) values ('awin','1','Blazer','Brand',99,'http://i','http://p','Shop');
insert into giveaways (title, description, starts_at, ends_at) values ('Hidden','x', now()-interval '1 day', now()+interval '1 day');
insert into giveaways (title, description, starts_at, ends_at, legal_approved) values ('Visible','x', now()-interval '1 day', now()+interval '1 day', true);
insert into posts (user_id, image_path) values ('11111111-1111-1111-1111-111111111111','1111/p.jpg');

set role authenticated;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', false);
\echo '--- B: try to give self points (expect permission denied x3)'
update profiles set points = 9999 where id = auth.uid();
insert into points_ledger (user_id, amount, reason) values (auth.uid(), 100, 'cheat');
select award_points(auth.uid(), 100, 'cheat');
\echo '--- B: update own username ok'
update profiles set username='bella' where id = auth.uid();
\echo '--- B: cannot read A style profile (expect 0)'
select count(*) from style_profiles where user_id='11111111-1111-1111-1111-111111111111';
\echo '--- B: A private, post invisible (expect 0)'
select count(*) from posts;
\echo '--- B: follow A -> pending'
insert into follows (follower_id, following_id) values (auth.uid(), '11111111-1111-1111-1111-111111111111');
select status from follows;
\echo '--- B: cannot insert products (expect denied/RLS)'
insert into products (feed_source, external_id, name, brand, price, image_url, product_url, shop_name) values ('x','2','Fake','Fake',1,'i','p','s');
\echo '--- B: giveaways visible (expect only Visible)'
select title from giveaways;
\echo '--- B: cannot insert legal_approved giveaway'
insert into giveaways (title, description, starts_at, ends_at, legal_approved) values ('mine','x', now(), now()+interval '1 day', true);
\echo '--- B: quiz answers unreadable (expect 0)'
select count(*) from quiz_answers;
\echo '--- B: report A'
insert into reports (target_type, target_id, reason) values ('user','11111111-1111-1111-1111-111111111111','spam');
select count(*) as my_reports from reports;

select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', false);
\echo '--- A: accept follow'
update follows set status='accepted' where follower_id='22222222-2222-2222-2222-222222222222';
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', false);
\echo '--- B: now sees post (expect 1)'
select count(*) from posts;
\echo '--- B blocks A: follow removed, post invisible (expect 0,0)'
insert into blocks (blocker_id, blocked_id) values (auth.uid(), '11111111-1111-1111-1111-111111111111');
select (select count(*) from follows) f, (select count(*) from posts) p;
reset role;
\echo '--- service: award points twice for same ref (expect t, f, points=10)'
select award_points('22222222-2222-2222-2222-222222222222', 10, 'quiz', 'quiz', '33333333-3333-3333-3333-333333333333');
select award_points('22222222-2222-2222-2222-222222222222', 10, 'quiz', 'quiz', '33333333-3333-3333-3333-333333333333');
select points from profiles where id='22222222-2222-2222-2222-222222222222';
insert into rewards (title, cost_points, stock) values ('Gift', 5, 1);
set role authenticated;
\echo '--- B redeem (ok), redeem again (out of stock)'
select redeem_reward((select id from rewards limit 1)) is not null as ok;
select redeem_reward((select id from rewards limit 1));
select points from profiles where id=auth.uid();

-- ---- play & community (migration 2) ----
reset role;
insert into auth.users (id, email) values ('44444444-4444-4444-4444-444444444444','c@x');
insert into posts (id, user_id, image_path) values ('55555555-5555-5555-5555-555555555555','44444444-4444-4444-4444-444444444444','4444/p.jpg');
set role authenticated;
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', false);
\echo '--- like public post -> like_count 1'
insert into likes (post_id) values ('55555555-5555-5555-5555-555555555555');
select like_count from posts where id='55555555-5555-5555-5555-555555555555';
\echo '--- cannot set like_count (expect permission denied)'
update posts set like_count = 999 where id='55555555-5555-5555-5555-555555555555';
\echo '--- quiz: wrong then again (no points), points unchanged'
select answer_quiz((select id from quiz_questions where question like 'Which fabric%'), 0)->>'correct' as first_try;
select answer_quiz((select id from quiz_questions where question like 'Which fabric%'), 1)->>'already_answered' as second_try;
\echo '--- quiz: correct answer gives 5 points'
select (answer_quiz((select id from quiz_questions where question like 'Which neckline%'), 2))->>'points_awarded' as pts;
\echo '--- challenge entry gives points'
insert into challenge_entries (challenge_id) values ((select id from challenges where title='Monochrome Monday'));
select points from profiles where id = auth.uid();
\echo '--- stats'
select profile_stats('44444444-4444-4444-4444-444444444444');
