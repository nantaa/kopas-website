-- Working-day schedule calibration + privacy-first negotiation metadata & counter-offer tracking

-- 1. Expand quote statuses and add strictly non-PII negotiation columns
alter table public.quotes
  drop constraint if exists quotes_status_check;

alter table public.quotes
  add constraint quotes_status_check
  check (status in ('new', 'negotiating', 'contacted', 'won', 'closed'));

alter table public.quotes
  add column if not exists pace text not null default 'standard'
    check (pace in ('rush', 'standard', 'flexible')),
  add column if not exists payment_terms text not null default 'dp_50_50'
    check (payment_terms in ('dp_50_50', 'dp_30_70', 'milestone_30_40_30', 'phased_3x', 'full_100', 'monthly')),
  add column if not exists target_budget int null
    check (target_budget is null or target_budget >= 0),
  add column if not exists target_launch_date date null,
  add column if not exists tradeoff_codes text[] not null default '{}',
  add column if not exists negotiation_status text not null default 'none'
    check (negotiation_status in ('none', 'requested', 'counter_sent', 'accepted', 'declined')),
  add column if not exists agreed_total int null
    check (agreed_total is null or agreed_total >= 0),
  add column if not exists agreed_days int null
    check (agreed_days is null or agreed_days > 0),
  add column if not exists agreed_payment_terms text null
    check (agreed_payment_terms is null or agreed_payment_terms in ('dp_50_50', 'dp_30_70', 'milestone_30_40_30', 'phased_3x', 'full_100', 'monthly'));

-- 2. Allow negotiation telemetry names cleanly
alter table public.events
  drop constraint if exists events_name_check;

alter table public.events
  add constraint events_name_check
  check (name in (
    'page_view', 'package_view', 'quote_started', 'addon_toggled', 'quote_saved',
    'whatsapp_click', 'finder_started', 'finder_completed', 'language_changed',
    'negotiation_opened', 'tradeoff_applied', 'quote_negotiated'
  ));

-- 3. Calibrate base_days & timeline_steps across packages to voted working-day schedule
update public.packages set base_days = 10 where slug in ('brand-kit', 'seo-starter');
update public.packages set base_days = 12 where slug = 'company-profile';
update public.packages set base_days = 20 where slug = 'online-store';
update public.packages set base_days = 35 where slug = 'productivity-app';
update public.packages set base_days = 40 where slug = 'saas-mvp';
update public.packages set base_days = 50 where slug = 'erp-system';

update public.addons set extra_days = 5 where slug = 'sso-rbac';
update public.addons set extra_days = 6 where slug = 'api-integration';

delete from public.timeline_steps
where package_id in (
  select id from public.packages where slug in (
    'company-profile', 'online-store', 'brand-kit', 'seo-starter',
    'erp-system', 'productivity-app', 'saas-mvp'
  )
);

insert into public.timeline_steps (package_id, step_key, label_id, label_en, days, sort_order)
select id, v.step_key, v.label_id, v.label_en, v.days, v.sort_order
from public.packages p
join (
  values
    ('company-profile', 'brief', 'Brief & struktur', 'Brief & structure', 1, 1),
    ('company-profile', 'design', 'Desain halaman', 'Page design', 3, 2),
    ('company-profile', 'build', 'Pengembangan', 'Build', 5, 3),
    ('company-profile', 'review', 'Revisi & uji', 'Review & QA', 2, 4),
    ('company-profile', 'launch', 'Peluncuran', 'Launch', 1, 5),

    ('online-store', 'brief', 'Brief & katalog', 'Brief & catalog', 2, 1),
    ('online-store', 'design', 'Desain toko', 'Store design', 4, 2),
    ('online-store', 'build', 'Pengembangan toko', 'Store build', 9, 3),
    ('online-store', 'review', 'Uji pesanan', 'Order QA', 3, 4),
    ('online-store', 'launch', 'Peluncuran', 'Launch', 2, 5),

    ('brand-kit', 'brief', 'Brief identitas', 'Brand brief', 1, 1),
    ('brand-kit', 'design', 'Eksplorasi logo & panduan', 'Logo & kit design', 5, 2),
    ('brand-kit', 'review', 'Revisi final', 'Final review', 3, 3),
    ('brand-kit', 'launch', 'Serah terima berkas', 'Asset handover', 1, 4),

    ('seo-starter', 'brief', 'Audit awal', 'Baseline audit', 2, 1),
    ('seo-starter', 'build', 'Perbaikan teknis & skema', 'Technical & schema updates', 4, 2),
    ('seo-starter', 'review', 'Validasi indeks', 'Index verification', 2, 3),
    ('seo-starter', 'launch', 'Laporan & panduan', 'Report handover', 2, 4),

    ('erp-system', 'brief', 'Pemetaan proses & skema data', 'Workflow & data modeling', 6, 1),
    ('erp-system', 'design', 'Arsitektur UI & peran', 'Role & UI architecture', 8, 2),
    ('erp-system', 'build', 'Pengembangan modul inti', 'Core module engineering', 25, 3),
    ('erp-system', 'review', 'UAT & pengujian peran', 'UAT & permission QA', 8, 4),
    ('erp-system', 'launch', 'Deploy & serah terima', 'Deployment & handover', 3, 5),

    ('productivity-app', 'brief', 'Alur kerja & struktur tiket', 'Workflow & ticket schema', 4, 1),
    ('productivity-app', 'design', 'Desain papan & interaksi', 'Board & interaction design', 6, 2),
    ('productivity-app', 'build', 'Pengembangan aplikasi & hak akses', 'App & permission build', 17, 3),
    ('productivity-app', 'review', 'Uji beban & alur tugas', 'Workflow & QA pass', 5, 4),
    ('productivity-app', 'launch', 'Peluncuran & panduan tim', 'Launch & team guide', 3, 5),

    ('saas-mvp', 'brief', 'Spesifikasi tenant & paket', 'Tenant & plan specification', 4, 1),
    ('saas-mvp', 'design', 'Desain produk & dasbor', 'Product & dashboard design', 7, 2),
    ('saas-mvp', 'build', 'Pengembangan inti & penagihan', 'Core & billing engineering', 20, 3),
    ('saas-mvp', 'review', 'Uji keamanan & langganan', 'Security & billing QA', 6, 4),
    ('saas-mvp', 'launch', 'Rilis produksi & pemantauan', 'Production release setup', 3, 5)
) as v(slug, step_key, label_id, label_en, days, sort_order) on v.slug = p.slug;

-- 4. Fix seo-starter invalid copywriting/extra-page compatibility & allow logo-animation on landing/company
delete from public.package_addons
where package_id in (select id from public.packages where slug in ('seo-starter', 'landing-page', 'company-profile'));

insert into public.package_addons (package_id, addon_id)
select p.id, a.id
from public.packages p
join public.addons a on (
  (p.slug = 'landing-page' and a.slug in ('copywriting', 'seo-basic', 'contact-form', 'extra-language', 'logo-animation'))
  or (p.slug = 'company-profile' and a.slug in ('copywriting', 'extra-page', 'seo-basic', 'contact-form', 'extra-language', 'logo-animation'))
);

-- 5. Align Finder Q3 constraints to real working-day periods
update public.finder_options set days_max = 5 where label_en = 'Within 1 week';
update public.finder_options set days_max = 22 where label_en = 'Within 1 month';

