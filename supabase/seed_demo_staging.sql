-- STAGING DEMO DATA ONLY — NEVER RUN ON PRODUCTION
-- Seeds 30 days of synthetic funnel events with natural day-to-day variance

do $$
declare
  v_day int;
  v_idx int;
  v_session uuid;
  v_base_ts timestamptz;
  v_locale text;
  v_slug text;
  v_slugs text[] := array['landing-page', 'company-profile', 'online-store', 'brand-kit', 'seo-starter', 'maintenance'];
begin
  for v_day in 0..29 loop
    for v_idx in 1..(18 + (v_day % 7)) loop
      v_session := gen_random_uuid();
      v_base_ts := (now() - (v_day || ' days')::interval) - ((v_idx * 17) || ' minutes')::interval;
      v_locale := case when v_idx % 3 = 0 then 'en' else 'id' end;
      v_slug := v_slugs[1 + ((v_day + v_idx) % 6)];

      insert into public.events (session_id, name, props, locale, path, created_at)
      values (v_session, 'page_view', '{}'::jsonb, v_locale, '/' || v_locale, v_base_ts);

      if v_idx % 5 <= 2 then
        insert into public.events (session_id, name, props, locale, path, created_at)
        values (v_session, 'package_view', jsonb_build_object('slug', v_slug), v_locale, '/' || v_locale || '/packages/' || v_slug, v_base_ts + interval '25 seconds');
      end if;

      if v_idx % 10 <= 2 then
        insert into public.events (session_id, name, props, locale, path, created_at)
        values (v_session, 'quote_started', jsonb_build_object('slug', v_slug), v_locale, '/' || v_locale || '/quote', v_base_ts + interval '55 seconds');
      end if;

      if v_idx % 7 = 0 then
        insert into public.events (session_id, name, props, locale, path, created_at)
        values (v_session, 'finder_started', '{}'::jsonb, v_locale, '/' || v_locale || '/finder', v_base_ts + interval '40 seconds');
        insert into public.events (session_id, name, props, locale, path, created_at)
        values (v_session, 'finder_completed', jsonb_build_object('result', v_slug), v_locale, '/' || v_locale || '/finder', v_base_ts + interval '70 seconds');
      end if;

      if v_idx % 8 = 0 then
        insert into public.events (session_id, name, props, locale, path, created_at)
        values (v_session, 'quote_saved', jsonb_build_object('slug', v_slug, 'addons_count', 1, 'rush', false, 'total', 2000000), v_locale, '/' || v_locale || '/quote', v_base_ts + interval '90 seconds');
        insert into public.events (session_id, name, props, locale, path, created_at)
        values (v_session, 'whatsapp_click', jsonb_build_object('source', 'quote'), v_locale, '/' || v_locale || '/quote', v_base_ts + interval '95 seconds');
      end if;
    end loop;
  end loop;
end $$;

