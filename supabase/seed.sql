-- Kode Pagi Studio Mini Store: Core Catalog Seed Data (Idempotent)

-- Categories (4 groups)
insert into public.categories (slug, name_id, name_en, sort_order) values
  ('web', 'Website & Toko', 'Websites & Stores', 1),
  ('brand', 'Identitas Brand', 'Brand Identity', 2),
  ('growth', 'Optimasi & Rawat', 'Growth & Care', 3),
  ('apps', 'Aplikasi & SaaS', 'Apps & SaaS', 4)
on conflict (slug) do update set
  name_id = excluded.name_id,
  name_en = excluded.name_en,
  sort_order = excluded.sort_order;

-- 6 Fixed-Price Service Packages
with cat as (select id, slug from public.categories)
insert into public.packages (
  slug, category_id, name_id, name_en, summary_id, summary_en,
  deliverables_id, deliverables_en, base_price, base_days,
  is_monthly, rush_allowed, image_path, image_alt_id, image_alt_en, sort_order
)
values
  (
    'landing-page',
    (select id from cat where slug = 'web'),
    'Landing Page',
    'Landing Page',
    'Halaman penawaran tunggal yang cepat dan fokus konversi WhatsApp.',
    'Fast single-page offer built to drive WhatsApp inquiries.',
    array['Desain responsif 1 halaman', 'Integrasi tombol WhatsApp', 'Form atau tautan penawaran', 'Optimasi kecepatan dasar'],
    array['1-page responsive layout', 'Direct WhatsApp button integration', 'Lead capture section', 'Baseline speed setup'],
    1500000, 5, false, true, '/images/packages/landing-page.webp',
    'Ilustrasi antarmuka halaman penawaran ringkas di layar laptop',
    'Illustration of a focused single-page landing layout on a laptop',
    1
  ),
  (
    'company-profile',
    (select id from cat where slug = 'web'),
    'Company Profile Website',
    'Company Profile Website',
    'Situs profil usaha hingga 5 halaman dengan struktur kredibel.',
    'Credible multi-page company profile website with clear service sections.',
    array['Hingga 5 halaman utama', 'Profil tim dan layanan', 'Peta lokasi dan kontak', 'Panduan kelola konten'],
    array['Up to 5 structured pages', 'Team and service overview', 'Location map and contact block', 'Content update guide'],
    4000000, 10, false, true, '/images/packages/company-profile.webp',
    'Ilustrasi tata letak profil perusahaan multi-halaman',
    'Illustration of a multi-page company profile website layout',
    2
  ),
  (
    'online-store',
    (select id from cat where slug = 'web'),
    'Online Store Setup',
    'Online Store Setup',
    'Katalog produk siap jual dengan pesanan langsung ke WhatsApp.',
    'Ready-to-sell product catalog with direct WhatsApp order checkout.',
    array['Katalog produk dengan kategori', 'Keranjang ringkas ke WhatsApp', 'Halaman detail produk bersih', 'Pelatihan input produk'],
    array['Categorized product catalog', 'Simple cart to WhatsApp checkout', 'Clean product detail pages', 'Product upload walkthrough'],
    8000000, 18, false, true, '/images/packages/online-store.webp',
    'Ilustrasi etalase toko daring dan keranjang belanja sederhana',
    'Illustration of an online storefront catalog and simple checkout drawer',
    3
  ),
  (
    'brand-kit',
    (select id from cat where slug = 'brand'),
    'Logo and Brand Kit',
    'Logo and Brand Kit',
    'Sistem visual dasar agar usaha tampil konsisten di semua media.',
    'Foundational visual kit so your business looks consistent everywhere.',
    array['2 konsep logo utama', 'Palet warna & aturan tipografi', 'Panduan penggunaan ringkas', 'Berkas vektor SVG & PNG'],
    array['2 primary logo directions', 'Color palette and type pairing rules', 'Concise brand usage sheet', 'Scalable SVG and PNG exports'],
    2000000, 7, false, true, '/images/packages/brand-kit.webp',
    'Ilustrasi panduan warna, huruf, dan grid logo brand',
    'Illustration of a brand kit showing palette swatches, type scale, and logo grid',
    4
  ),
  (
    'maintenance',
    (select id from cat where slug = 'growth'),
    'Website Maintenance (monthly)',
    'Website Maintenance (monthly)',
    'Pembaruan berkala, cadangan rutin, dan pemantauan uptime bulanan.',
    'Scheduled updates, regular backups, and monthly uptime checks.',
    array['Pemantauan uptime harian', 'Cadangan mingguan terjadwal', 'Perbaikan bug minor bulanan', 'Laporan status ringkas'],
    array['Daily uptime monitoring', 'Scheduled weekly backups', 'Minor monthly bug fixes', 'Concise monthly status summary'],
    500000, 3, true, false, '/images/packages/maintenance.webp',
    'Ilustrasi perisai pemeliharaan sistem dan cadangan situs web',
    'Illustration of scheduled website care, monitoring checks, and backups',
    5
  ),
  (
    'seo-starter',
    (select id from cat where slug = 'growth'),
    'SEO Starter',
    'SEO Starter',
    'Audit teknis dan penataan struktur agar mudah ditemukan di pencarian.',
    'Technical audit and on-page structure for clearer search visibility.',
    array['Audit kecepatan dan indeks', 'Penataan heading & metadata', 'Peta situs & struktur skema', 'Daftar prioritas perbaikan'],
    array['Speed and indexing audit', 'Heading and metadata cleanup', 'Sitemap and structured data setup', 'Prioritized improvement checklist'],
    1500000, 14, false, true, '/images/packages/seo-starter.webp',
    'Ilustrasi grafik pencarian dan struktur metadata halaman',
    'Illustration of search structure inspection and metadata optimization',
    6
  ),
  (
    'erp-system',
    (select id from cat where slug = 'apps'),
    'Sistem ERP Kustom',
    'Custom ERP System',
    'Sistem operasional terpadu untuk inventori, pembelian, tagihan, dan persetujuan multi-peran.',
    'Unified operations suite for inventory, purchasing, invoicing, and multi-role approvals.',
    array['Modul inventori & pembelian', 'Hak akses & persetujuan multi-peran', 'Faktur & laporan operasional', 'Log audit & ekspor data CSV'],
    array['Inventory & purchasing modules', 'Multi-role access & approvals', 'Invoicing & operational reports', 'Audit trail & CSV data export'],
    25000000, 35, false, true, '/images/packages/erp-system.webp',
    'Ilustrasi dasbor modul inventori, faktur, dan persetujuan ERP',
    'Illustration of an integrated ERP dashboard with inventory and approvals',
    7
  ),
  (
    'productivity-app',
    (select id from cat where slug = 'apps'),
    'Aplikasi Produktivitas Tim',
    'Productivity & Issue Tracker',
    'Alur kerja tim seperti Jira dengan papan Kanban, sprint backlog, status tugas, dan notifikasi.',
    'Jira-style team workflow app with Kanban boards, sprint backlog, custom statuses, and alerts.',
    array['Papan Kanban & sprint backlog', 'Status tugas & prioritas kustom', 'Ruang kerja & izin anggota tim', 'Riwayat aktivitas & notifikasi'],
    array['Kanban boards & sprint backlog', 'Custom task statuses & priorities', 'Team workspace & member permissions', 'Activity feed & real-time alerts'],
    18000000, 28, false, true, '/images/packages/productivity-app.webp',
    'Ilustrasi papan Kanban sprint, tiket tugas, dan penanda status kerja tim',
    'Illustration of a Jira-style Kanban sprint board and task issue cards',
    8
  ),
  (
    'saas-mvp',
    (select id from cat where slug = 'apps'),
    'Platform SaaS Kustom',
    'Custom SaaS Platform',
    'Produk SaaS siap peluncuran dengan akun multi-tenant, paket langganan, dan panel admin.',
    'Launch-ready SaaS product featuring multi-tenant workspaces, billing hooks, and admin metrics.',
    array['Autentikasi multi-tenant & organisasi', 'Integrasi gerbang bayar & kuota paket', 'Dasbor pemakaian & analitik pelanggan', 'Panel admin & dokumentasi API'],
    array['Multi-tenant workspace authentication', 'Subscription billing & plan quota hooks', 'Customer usage metrics dashboard', 'Admin console & REST API endpoints'],
    22000000, 30, false, true, '/images/packages/saas-mvp.webp',
    'Ilustrasi arsitektur platform SaaS multi-tenant dan panel langganan',
    'Illustration of a multi-tenant SaaS workspace and subscription panel',
    9
  )
on conflict (slug) do update set
  category_id = excluded.category_id,
  name_id = excluded.name_id,
  name_en = excluded.name_en,
  summary_id = excluded.summary_id,
  summary_en = excluded.summary_en,
  deliverables_id = excluded.deliverables_id,
  deliverables_en = excluded.deliverables_en,
  base_price = excluded.base_price,
  base_days = excluded.base_days,
  is_monthly = excluded.is_monthly,
  rush_allowed = excluded.rush_allowed,
  image_path = excluded.image_path,
  image_alt_id = excluded.image_alt_id,
  image_alt_en = excluded.image_alt_en,
  sort_order = excluded.sort_order,
  is_active = true;

-- Timeline steps (sum MUST strictly match base_days per package)
delete from public.timeline_steps;

insert into public.timeline_steps (package_id, step_key, label_id, label_en, days, sort_order)
select id, v.step_key, v.label_id, v.label_en, v.days, v.sort_order
from public.packages p
join (
  values
    ('landing-page', 'brief', 'Brief & materi', 'Brief & content', 1, 1),
    ('landing-page', 'design', 'Desain tata letak', 'Layout design', 1, 2),
    ('landing-page', 'build', 'Pengembangan', 'Build', 2, 3),
    ('landing-page', 'launch', 'Peluncuran', 'Launch', 1, 4),

    ('company-profile', 'brief', 'Brief & struktur', 'Brief & structure', 1, 1),
    ('company-profile', 'design', 'Desain halaman', 'Page design', 3, 2),
    ('company-profile', 'build', 'Pengembangan', 'Build', 4, 3),
    ('company-profile', 'review', 'Revisi & uji', 'Review & QA', 1, 4),
    ('company-profile', 'launch', 'Peluncuran', 'Launch', 1, 5),

    ('online-store', 'brief', 'Brief & katalog', 'Brief & catalog', 2, 1),
    ('online-store', 'design', 'Desain toko', 'Store design', 4, 2),
    ('online-store', 'build', 'Pengembangan toko', 'Store build', 8, 3),
    ('online-store', 'review', 'Uji pesanan', 'Order QA', 2, 4),
    ('online-store', 'launch', 'Peluncuran', 'Launch', 2, 5),

    ('brand-kit', 'brief', 'Brief identitas', 'Brand brief', 1, 1),
    ('brand-kit', 'design', 'Eksplorasi logo & panduan', 'Logo & kit design', 4, 2),
    ('brand-kit', 'review', 'Revisi final', 'Final review', 1, 3),
    ('brand-kit', 'launch', 'Serah terima berkas', 'Asset handover', 1, 4),

    ('maintenance', 'onboarding', 'Penyiapan pemantauan & backup', 'Monitoring & backup setup', 3, 1),

    ('seo-starter', 'brief', 'Audit awal', 'Baseline audit', 2, 1),
    ('seo-starter', 'build', 'Perbaikan teknis & skema', 'Technical & schema updates', 8, 2),
    ('seo-starter', 'review', 'Validasi indeks', 'Index verification', 2, 3),
    ('seo-starter', 'launch', 'Laporan & panduan', 'Report handover', 2, 4),

    ('erp-system', 'brief', 'Pemetaan proses & skema data', 'Workflow & data modeling', 4, 1),
    ('erp-system', 'design', 'Arsitektur UI & peran', 'Role & UI architecture', 6, 2),
    ('erp-system', 'build', 'Pengembangan modul inti', 'Core module engineering', 17, 3),
    ('erp-system', 'review', 'UAT & pengujian peran', 'UAT & permission QA', 5, 4),
    ('erp-system', 'launch', 'Deploy & serah terima', 'Deployment & handover', 3, 5),

    ('productivity-app', 'brief', 'Alur kerja & struktur tiket', 'Workflow & ticket schema', 3, 1),
    ('productivity-app', 'design', 'Desain papan & interaksi', 'Board & interaction design', 5, 2),
    ('productivity-app', 'build', 'Pengembangan aplikasi & hak akses', 'App & permission build', 14, 3),
    ('productivity-app', 'review', 'Uji beban & alur tugas', 'Workflow & QA pass', 4, 4),
    ('productivity-app', 'launch', 'Peluncuran & panduan tim', 'Launch & team guide', 2, 5),

    ('saas-mvp', 'brief', 'Spesifikasi tenant & paket', 'Tenant & plan specification', 3, 1),
    ('saas-mvp', 'design', 'Desain produk & dasbor', 'Product & dashboard design', 5, 2),
    ('saas-mvp', 'build', 'Pengembangan inti & penagihan', 'Core & billing engineering', 15, 3),
    ('saas-mvp', 'review', 'Uji keamanan & langganan', 'Security & billing QA', 4, 4),
    ('saas-mvp', 'launch', 'Rilis produksi & pemantauan', 'Production release setup', 3, 5)
) as v(slug, step_key, label_id, label_en, days, sort_order) on v.slug = p.slug;

-- Add-ons
insert into public.addons (slug, name_id, name_en, description_id, description_en, price, extra_days, target_step_key, is_active) values
  ('copywriting', 'Penulisan Naskah', 'Copywriting', 'Penulisan teks halaman utama yang jelas dan ringkas.', 'Clear, concise headline and page copy.', 500000, 2, 'design', true),
  ('extra-page', 'Halaman Tambahan', 'Extra page', 'Satu halaman konten baru di luar batas paket.', 'One additional structured page beyond base scope.', 300000, 1, 'build', true),
  ('seo-basic', 'Pengaturan SEO Dasar', 'Basic SEO Setup', 'Judul, deskripsi meta, dan peta situs dasar.', 'Page metadata, Open Graph, and XML sitemap setup.', 400000, 1, 'build', true),
  ('contact-form', 'Formulir Kontak Email', 'Contact form with email alert', 'Formulir pertanyaan tervalidasi ke email Anda.', 'Validated inquiry form delivered to your inbox.', 250000, 1, 'build', true),
  ('extra-language', 'Bahasa Tambahan', 'Extra language', 'Dukungan dwibahasa dengan tombol pengalih.', 'Full second-language routing and toggle support.', 600000, 3, 'build', true),
  ('logo-animation', 'Animasi Logo', 'Logo animation', 'Animasi pembuka ringan format SVG/CSS.', 'Lightweight vector opening motion for web headers.', 700000, 2, 'design', true),
  ('sso-rbac', 'SSO & Kontrol Akses Role', 'SSO & Role Access Control', 'Login Google/Microsoft SSO dan aturan izin per divisi.', 'Google/Microsoft SSO login with granular team permissions.', 2500000, 4, 'build', true),
  ('api-integration', 'Integrasi API & Webhook', 'API & Webhook Sync', 'Sinkronisasi data dengan akuntansi, pembayaran, atau CRM eksternal.', 'Two-way sync with accounting, payment, or external CRM APIs.', 3000000, 5, 'build', true),
  ('mobile-pwa', 'Mode PWA & Offline', 'Installable PWA Mode', 'Aplikasi web dapat dipasang di perangkat dengan dukungan cache offline.', 'Installable web app wrapper with offline queue resilience.', 2000000, 3, 'build', true)
on conflict (slug) do update set
  name_id = excluded.name_id,
  name_en = excluded.name_en,
  description_id = excluded.description_id,
  description_en = excluded.description_en,
  price = excluded.price,
  extra_days = excluded.extra_days,
  target_step_key = excluded.target_step_key,
  is_active = true;

-- Package <-> Add-on links (strict compatibility rules)
delete from public.package_addons;

insert into public.package_addons (package_id, addon_id)
select p.id, a.id
from public.packages p
join public.addons a on (
  (p.slug = 'landing-page' and a.slug in ('copywriting', 'seo-basic', 'contact-form', 'extra-language'))
  or (p.slug = 'company-profile' and a.slug in ('copywriting', 'extra-page', 'seo-basic', 'contact-form', 'extra-language'))
  or (p.slug = 'online-store' and a.slug in ('copywriting', 'extra-page', 'seo-basic', 'extra-language'))
  or (p.slug = 'brand-kit' and a.slug in ('logo-animation', 'copywriting'))
  or (p.slug = 'seo-starter' and a.slug in ('copywriting', 'extra-page'))
  or (p.slug in ('erp-system', 'productivity-app', 'saas-mvp') and a.slug in ('sso-rbac', 'api-integration', 'mobile-pwa', 'extra-language'))
);

-- Finder Questions, Options, Weights (idempotent clean refresh)
delete from public.finder_questions;

with q1 as (
  insert into public.finder_questions (sort_order, text_id, text_en)
  values (1, 'Apa kebutuhan utama Anda?', 'What do you need?')
  returning id
),
q2 as (
  insert into public.finder_questions (sort_order, text_id, text_en)
  values (2, 'Berapa kisaran anggaran Anda?', 'What is your budget?')
  returning id
),
q3 as (
  insert into public.finder_questions (sort_order, text_id, text_en)
  values (3, 'Seberapa cepat proyek ini dibutuhkan?', 'How fast do you need it?')
  returning id
),
opts_q1 as (
  insert into public.finder_options (question_id, label_id, label_en, sort_order, budget_max, days_max)
  select id, l_id, l_en, so, null::int, null::int from q1, (
    values
      ('Tampil di internet', 'Online presence', 1),
      ('Jual produk online', 'Sell products', 2),
      ('Identitas brand & logo', 'Brand identity', 3),
      ('Perbaiki situs yang ada', 'Improve existing site', 4),
      ('Aplikasi ERP, produktivitas, atau SaaS', 'Custom ERP, team app, or SaaS', 5)
  ) as t(l_id, l_en, so)
  returning id, label_en
),
opts_q2 as (
  insert into public.finder_options (question_id, label_id, label_en, sort_order, budget_max, days_max)
  select id, l_id, l_en, so, bmax, null::int from q2, (
    values
      ('Di bawah Rp 2 jt', 'Under Rp 2M', 1, 2000000),
      ('Rp 2 – 5 jt', 'Rp 2–5M', 2, 5000000),
      ('Rp 5 – 15 jt', 'Rp 5–15M', 3, 15000000),
      ('Di atas Rp 15 jt', 'Rp 15M+', 4, null)
  ) as t(l_id, l_en, so, bmax)
  returning id
),
opts_q3 as (
  insert into public.finder_options (question_id, label_id, label_en, sort_order, budget_max, days_max)
  select id, l_id, l_en, so, null::int, dmax from q3, (
    values
      ('Dalam 1 minggu', 'Within 1 week', 1, 7),
      ('Dalam 1 bulan', 'Within 1 month', 2, 30),
      ('Tidak buru-buru', 'No rush', 3, null)
  ) as t(l_id, l_en, so, dmax)
  returning id
)
insert into public.finder_weights (option_id, package_id, points)
select o.id, p.id, w.points
from opts_q1 o
join (
  values
    ('Online presence', 'landing-page', 3),
    ('Online presence', 'company-profile', 2),
    ('Sell products', 'online-store', 3),
    ('Brand identity', 'brand-kit', 3),
    ('Improve existing site', 'maintenance', 2),
    ('Improve existing site', 'seo-starter', 2),
    ('Custom ERP, team app, or SaaS', 'productivity-app', 3),
    ('Custom ERP, team app, or SaaS', 'saas-mvp', 3),
    ('Custom ERP, team app, or SaaS', 'erp-system', 3)
) as w(opt_en, pkg_slug, points) on w.opt_en = o.label_en
join public.packages p on p.slug = w.pkg_slug;

