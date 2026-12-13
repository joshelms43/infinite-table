-- DRAFT for supabase/deal-ladder.sql: kept OUT of supabase/ and NEVER run by the night worker.
-- NIGHT-PLAN item 3. Josh: if you OK it, move this file to supabase/deal-ladder.sql and run it
-- in the Supabase SQL editor AFTER supabase/home.sql (it needs the 30 ladder bot accounts that
-- home.sql already makes for Settlers). Plain statements, no DO blocks, safe to re-run.
--
-- Deal reuses the Settlers ladder accounts: each gets a fixed Deal rating from
-- tools/dealladder.js (3000 seeded games, full brain anchored at 2000, about +/-50 per rung).
-- The Deal skill each bot plays at would go next to it in shared/pass.js (rating.deal + dealSkill).
--   bot          deal skill   deal elo
--   kirra_w        0.88       1957
--   jono_b         0.76       1893
--   tash22         0.64       1832
--   lozza          0.52       1755
--   bec.r           0.4       1695
--   dazza88        0.28       1628
--   shell_c        0.16       1577
--   jacko          0.04       1491
--   tilly.p       -0.07       1472
--   macca         -0.17       1400
--   robbo         -0.27       1337
--   steph_k       -0.38       1291
--   hamo          -0.48       1205
--   deano         -0.58       1181
--   pip           -0.69       1092
--   kez           -0.79       1033
--   fitzy         -0.89       932
--   nat.j            -1       830
--   brett_w       -1.07       724
--   mel.o         -1.14       703
--   sully         -1.21       612
--   kylie_t       -1.28       518
--   benno         -1.35       429
--   gemma.s       -1.42       374
--   woody         -1.49       254
--   tazz          -1.56       202
--   clancy        -1.63       172
--   ruby_d         -1.7       154
--   gaz           -1.77       24
--   noosa_nic     -1.77       24
-- Bazza, Shazza and Davo play the full brain (skill 1, measured 2000). home.sql still rates
-- them 1100 for Deal; this file moves them to 2000. Drop those three rows to keep 1100.

insert into ratings (user_id, game, elo, fixed)
select v.id::uuid, 'deal', v.elo, true
from (values
  ('ba22a000-0000-4000-8000-000000000001', 2000),
  ('5a22a000-0000-4000-8000-000000000002', 2000),
  ('da70a000-0000-4000-8000-000000000003', 2000),
  ('b0700000-0000-4000-8000-000000000001', 1957),
  ('b0700000-0000-4000-8000-000000000002', 1893),
  ('b0700000-0000-4000-8000-000000000003', 1832),
  ('b0700000-0000-4000-8000-000000000004', 1755),
  ('b0700000-0000-4000-8000-000000000005', 1695),
  ('b0700000-0000-4000-8000-000000000006', 1628),
  ('b0700000-0000-4000-8000-000000000007', 1577),
  ('b0700000-0000-4000-8000-000000000008', 1491),
  ('b0700000-0000-4000-8000-000000000009', 1472),
  ('b0700000-0000-4000-8000-000000000010', 1400),
  ('b0700000-0000-4000-8000-000000000011', 1337),
  ('b0700000-0000-4000-8000-000000000012', 1291),
  ('b0700000-0000-4000-8000-000000000013', 1205),
  ('b0700000-0000-4000-8000-000000000014', 1181),
  ('b0700000-0000-4000-8000-000000000015', 1092),
  ('b0700000-0000-4000-8000-000000000016', 1033),
  ('b0700000-0000-4000-8000-000000000017', 932),
  ('b0700000-0000-4000-8000-000000000018', 830),
  ('b0700000-0000-4000-8000-000000000019', 724),
  ('b0700000-0000-4000-8000-000000000020', 703),
  ('b0700000-0000-4000-8000-000000000021', 612),
  ('b0700000-0000-4000-8000-000000000022', 518),
  ('b0700000-0000-4000-8000-000000000023', 429),
  ('b0700000-0000-4000-8000-000000000024', 374),
  ('b0700000-0000-4000-8000-000000000025', 254),
  ('b0700000-0000-4000-8000-000000000026', 202),
  ('b0700000-0000-4000-8000-000000000027', 172),
  ('b0700000-0000-4000-8000-000000000028', 154),
  ('b0700000-0000-4000-8000-000000000029', 24),
  ('b0700000-0000-4000-8000-000000000030', 24)
) as v(id, elo)
where exists (select 1 from profiles p where p.id = v.id::uuid)
on conflict (user_id, game) do update set elo = excluded.elo, fixed = true;

-- check: expect 33 rows, all fixed, elo from 24 to 2000
select count(*) as deal_bots, min(elo) as lowest, max(elo) as highest, bool_and(fixed) as all_fixed
from ratings
where game = 'deal'
  and (user_id::text like 'b0700000-%' or user_id::text in (
    'ba22a000-0000-4000-8000-000000000001',
    '5a22a000-0000-4000-8000-000000000002',
    'da70a000-0000-4000-8000-000000000003'));
