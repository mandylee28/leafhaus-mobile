-- Leafhaus — Singapore menu migration
-- Run in the Supabase Dashboard: SQL Editor > New query > paste > Run.
-- Adds the SGD price per drink and the first Singapore store (JEM).
-- Safe to run more than once: the column add and the store insert are
-- guarded, and the price updates just set the same values again.
--
-- The mobile app already works before this runs: until the migration,
-- it falls back to the built-in SGD prices for database drinks.

alter table public.drinks add column if not exists price_sgd numeric(10, 2);

update public.drinks set price_sgd = 4.90 where id = 1; -- Jasmine Matcha Pure Tea
update public.drinks set price_sgd = 6.90 where id = 2; -- Jasmine Green Milk Tea
update public.drinks set price_sgd = 6.90 where id = 3; -- Brown Sugar Pearl Milk Tea
update public.drinks set price_sgd = 4.90 where id = 4; -- White Peach Oolong Tea
update public.drinks set price_sgd = 4.90 where id = 5; -- Mango Green Tea
update public.drinks set price_sgd = 6.90 where id = 6; -- Roasted Oolong Milk Tea
update public.drinks set price_sgd = 4.50 where id = 7; -- Lemon Honey Black Tea

insert into public.stores (name) values ('Leafhaus SG JEM')
on conflict (name) do nothing;

notify pgrst, 'reload schema';
