-- BLog: database structure snapshot, taken Dec 14, 2026 from the Supabase project "My Apps".
-- Structure only: no data and no secret values. Run on a new, empty Supabase project.

set check_function_bodies = off;

create extension if not exists pg_cron;

create extension if not exists pg_net;

create extension if not exists pg_stat_statements;

create extension if not exists pgcrypto;

create extension if not exists supabase_vault;

create extension if not exists "uuid-ossp";

create table public.beers (
  id uuid not null,
  user_id uuid not null,
  name text not null,
  brewery_name text,
  brewery_city text,
  brewery_region text,
  brewery_country text,
  brewery_type text,
  brewery_website text,
  brewery_lat double precision,
  brewery_lng double precision,
  open_brewery_db_id text,
  style text,
  style_family text,
  abv numeric(4,1),
  ibu integer,
  barcode text,
  image_url text,
  description text,
  created_at timestamp with time zone not null,
  untappd_bid text,
  srm numeric(4,1),
  est_fields text[] not null
);

create table public.checkins (
  id uuid not null,
  user_id uuid not null,
  beer_id uuid not null,
  rating numeric(3,2),
  serving_style text,
  size_ml integer,
  venue_name text,
  venue_city text,
  flavour_tags text[],
  notes text,
  photo_url text,
  checked_in_at timestamp with time zone not null,
  created_at timestamp with time zone not null,
  untappd_checkin_id text,
  untappd_photo_url text
);

create table public.user_badges (
  id uuid not null,
  user_id uuid not null,
  badge_key text not null,
  level integer not null,
  earned_at timestamp with time zone not null
);

create table public.venues (
  id uuid not null,
  user_id uuid not null,
  name text not null,
  city text,
  region text,
  country text,
  kind text,
  lat double precision,
  lng double precision,
  osm_id text,
  created_at timestamp with time zone not null,
  approx boolean not null
);

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$
;

alter table public.beers alter column created_at set default now();

alter table public.beers alter column est_fields set default '{}'::text[];

alter table public.beers alter column id set default gen_random_uuid();

alter table public.beers alter column user_id set default auth.uid();

alter table public.checkins alter column checked_in_at set default now();

alter table public.checkins alter column created_at set default now();

alter table public.checkins alter column flavour_tags set default '{}'::text[];

alter table public.checkins alter column id set default gen_random_uuid();

alter table public.checkins alter column user_id set default auth.uid();

alter table public.user_badges alter column earned_at set default now();

alter table public.user_badges alter column id set default gen_random_uuid();

alter table public.user_badges alter column user_id set default auth.uid();

alter table public.venues alter column approx set default false;

alter table public.venues alter column created_at set default now();

alter table public.venues alter column id set default gen_random_uuid();

alter table public.venues alter column user_id set default auth.uid();

alter table public.beers add constraint beers_pkey PRIMARY KEY (id);

alter table public.checkins add constraint checkins_pkey PRIMARY KEY (id);

alter table public.checkins add constraint checkins_rating_check CHECK (((rating >= 0.25) AND (rating <= (5)::numeric) AND ((rating * (4)::numeric) = trunc((rating * (4)::numeric)))));

alter table public.user_badges add constraint user_badges_pkey PRIMARY KEY (id);

alter table public.user_badges add constraint user_badges_user_id_badge_key_level_key UNIQUE (user_id, badge_key, level);

alter table public.venues add constraint venues_pkey PRIMARY KEY (id);

alter table public.venues add constraint venues_user_id_name_key UNIQUE (user_id, name);

alter table public.beers add constraint beers_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.checkins add constraint checkins_beer_id_fkey FOREIGN KEY (beer_id) REFERENCES beers(id) ON DELETE CASCADE;

alter table public.checkins add constraint checkins_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.user_badges add constraint user_badges_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

alter table public.venues add constraint venues_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE UNIQUE INDEX beers_untappd_bid_key ON public.beers USING btree (user_id, untappd_bid);

CREATE INDEX beers_user_id_barcode_idx ON public.beers USING btree (user_id, barcode);

CREATE INDEX checkins_beer_id_idx ON public.checkins USING btree (beer_id);

CREATE UNIQUE INDEX checkins_untappd_id_key ON public.checkins USING btree (user_id, untappd_checkin_id);

CREATE INDEX checkins_user_id_checked_in_at_idx ON public.checkins USING btree (user_id, checked_in_at DESC);

alter table public.beers enable row level security;

alter table public.checkins enable row level security;

alter table public.user_badges enable row level security;

alter table public.venues enable row level security;

create policy "own beers" on public.beers as permissive for all to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));

create policy "own checkins" on public.checkins as permissive for all to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));

create policy "own badges" on public.user_badges as permissive for all to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));

create policy "own venues" on public.venues as permissive for all to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));

create policy "photos add own" on storage.objects as permissive for insert to authenticated with check (((bucket_id = 'photos'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));

create policy "photos change own" on storage.objects as permissive for update to authenticated using (((bucket_id = 'photos'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text))) with check (((bucket_id = 'photos'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));

create policy "photos delete own" on storage.objects as permissive for delete to authenticated using (((bucket_id = 'photos'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));

create policy "photos read own" on storage.objects as permissive for select to authenticated using (((bucket_id = 'photos'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));

revoke all on table public.beers from anon, authenticated;

revoke all on table public.checkins from anon, authenticated;

revoke all on table public.user_badges from anon, authenticated;

revoke all on table public.venues from anon, authenticated;

grant maintain, references, trigger, truncate on table public.beers to anon;

grant delete, insert, maintain, references, select, trigger, truncate, update on table public.beers to authenticated;

grant maintain, references, trigger, truncate on table public.beers to service_role;

grant maintain, references, trigger, truncate on table public.checkins to anon;

grant delete, insert, maintain, references, select, trigger, truncate, update on table public.checkins to authenticated;

grant maintain, references, trigger, truncate on table public.checkins to service_role;

grant maintain, references, trigger, truncate on table public.user_badges to anon;

grant delete, insert, maintain, references, select, trigger, truncate, update on table public.user_badges to authenticated;

grant maintain, references, trigger, truncate on table public.user_badges to service_role;

grant maintain, references, trigger, truncate on table public.venues to anon;

grant delete, insert, maintain, references, select, trigger, truncate, update on table public.venues to authenticated;

grant maintain, references, trigger, truncate on table public.venues to service_role;

revoke all on function public.rls_auto_enable() from public, anon, authenticated, service_role;
grant execute on function public.rls_auto_enable() to public;

insert into storage.buckets (id, name, public) values ('photos', 'photos', 'f') on conflict (id) do nothing;
